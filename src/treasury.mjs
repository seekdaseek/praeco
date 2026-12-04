// Treasury: one decision per run. A model proposes; hard limits (code, not prompt) decide what may execute; a deterministic policy is the fallback.
import { createHash } from 'node:crypto';
import { Client, PrivateKey } from '@hashgraph/sdk';
import { quote, balanceHbar, swapHbarForUsdc, SAUCER } from './saucer.mjs';
import { submit as hcsSubmit } from './seal.mjs';
import { recordCost } from './ledger.mjs';
import { addDecision, swapsSince, allFacts } from './store.mjs';
import { loadEnv } from './env.mjs';

// HARD LIMITS. Defaults are placeholders until the author sets them (see REPORT-d1.md).
export const LIMITS = { keepHbar: 900, minSwapHbar: 1, maxSwapHbar: 5, maxSwapsPerDay: 3, cooldownMin: 30, maxSlippagePct: 2, pool: 'WHBAR/USDC fee 3000 on SaucerSwap V2 testnet', router: SAUCER.router };
export const limitsId = (l = LIMITS) => createHash('sha256').update(JSON.stringify(l)).digest('hex').slice(0, 12);

// Pure: what may execute, given a proposal and the state. Returns the clamped amount or the reasons it is refused.
export function enforce(proposal, st, L = LIMITS) {
  const why = [];
  if (proposal.action !== 'swap') return { ok: false, amount: 0, why: ['action is hold'] };
  let a = Number(proposal.amount_hbar);
  if (!Number.isFinite(a) || a <= 0) return { ok: false, amount: 0, why: ['amount invalid'] };
  a = Math.min(a, L.maxSwapHbar, Math.max(0, st.balanceHbar - L.keepHbar));
  if (a < L.minSwapHbar) why.push(`amount ${a.toFixed(2)} under minimum ${L.minSwapHbar} (balance ${st.balanceHbar.toFixed(2)}, keep ${L.keepHbar})`);
  if (st.swapsToday >= L.maxSwapsPerDay) why.push(`daily swap cap ${L.maxSwapsPerDay} reached`);
  if (st.lastSwapMs != null && st.nowMs - st.lastSwapMs < L.cooldownMin * 60e3) why.push(`cooldown ${L.cooldownMin} min`);
  return why.length ? { ok: false, amount: 0, why } : { ok: true, amount: Math.floor(a * 1e8) / 1e8, why: [] };
}
export const minOut = (quoteOut, L = LIMITS) => (BigInt(quoteOut) * BigInt(Math.round((100 - L.maxSlippagePct) * 100))) / 10000n;

// Deterministic fallback: swap half of the surplus above the reserve, up to the cap.
export function fallbackPolicy(st, L = LIMITS) {
  const surplus = st.balanceHbar - L.keepHbar;
  if (surplus < L.minSwapHbar) return { action: 'hold', reason: `fallback: surplus ${surplus.toFixed(2)} HBAR under the ${L.minSwapHbar} minimum` };
  return { action: 'swap', amount_hbar: Math.min(L.maxSwapHbar, surplus / 2), reason: `fallback: swap half of the ${surplus.toFixed(2)} HBAR surplus above the ${L.keepHbar} HBAR reserve, capped at ${L.maxSwapHbar}` };
}

export const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
// Model call (Gemini, free tier). The reply is only a PROPOSAL; enforce() decides what may run.
export const buildPrompt = (st, L) => {
  return `You are the treasury of a data-selling agent on Hedera. Decide whether to swap some HBAR earnings into USDC on SaucerSwap now.\nState: ${JSON.stringify(st)}\nHard limits (enforced in code, you cannot exceed them): ${JSON.stringify(L)}\nReply with ONLY JSON: {"action":"swap"|"hold","amount_hbar":number,"reason":"max 2 sentences"}`;
};
export async function askModel(st, L, key, fetchImpl = fetch, model = MODEL) {
  const prompt = buildPrompt(st, L);
  const r = await fetchImpl(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: 'POST', headers: { 'x-goog-api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0, maxOutputTokens: 400 } }), signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error('model HTTP ' + r.status);
  const j = await r.json(); const text = j.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || '';
  const m = text.match(/\{[\s\S]*\}/); if (!m) throw new Error('model returned no JSON');
  const out = JSON.parse(m[0]); if (!['swap', 'hold'].includes(out.action)) throw new Error('model action invalid');
  return { proposal: out, usage: { input_tokens: j.usageMetadata?.promptTokenCount || 0, output_tokens: j.usageMetadata?.candidatesTokenCount || 0 }, prompt };
}

// Paid inference through Rhizo (another team's x402 LLM on Hedera testnet): the agent pays HBAR from its own account per call; the payment is a ledger cost with a HashScan link.
export const RHIZO_URL = 'https://api.rhizo.reza.dev/v1/chat/completions'; export const RHIZO_MODEL = 'nvidia/nemotron-3.5-bolt';
// What may leave the box in a prompt to another team's service: public on-chain numbers only. No keys, no .env, no sold fact values.
export const publicState = (st) => ({ balanceHbar: Number(st.balanceHbar), swapsToday: Number(st.swapsToday), lastSwapMs: st.lastSwapMs == null ? null : Number(st.lastSwapMs), nowMs: Number(st.nowMs), usdcPerHbar: st.usdcPerHbar == null ? null : Number(st.usdcPerHbar) });
// Output of another service is untrusted: coerce to a bounded proposal; enforce() still applies every hard limit afterwards.
export function sanitizeProposal(out) {
  if (!out || typeof out !== 'object' || !['swap', 'hold'].includes(out.action)) throw new Error('rhizo action invalid');
  const amount = Number(out.amount_hbar); const reason = String(out.reason ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, 240);
  return { action: out.action, amount_hbar: Number.isFinite(amount) && amount > 0 ? Math.min(amount, 1e6) : 0, reason };
}
export async function askRhizo(st, L, { buy = null, network = process.env.HEDERA_NETWORK || 'testnet' } = {}) {
  if (network !== 'testnet') throw new Error('rhizo is used on testnet only');
  const prompt = buildPrompt(publicState(st), L); const doBuy = buy || (await import('./inputs.mjs')).buyInput;
  const r = await doBuy(RHIZO_URL, { method: 'POST', kind: 'inference', json: { model: RHIZO_MODEL, temperature: 0, max_tokens: 400, messages: [{ role: 'user', content: prompt }] } });
  const text = String(r.body?.choices?.[0]?.message?.content || '').slice(0, 4000);
  const m = text.match(/\{[\s\S]*\}/); if (!m) throw new Error("rhizo returned no JSON");
  return { proposal: sanitizeProposal(JSON.parse(m[0])), usage: null, paidTx: r.tx, via: 'rhizo' };
}

export async function runTreasury({ dryRun = false, deps = {} } = {}) {
  const env = deps.env || loadEnv(); const L = LIMITS; const now = Date.now();
  const bal = await (deps.balanceHbar || balanceHbar)(env.HEDERA_ACCOUNT_ID);
  const day = new Date(now - 24 * 3600e3).toISOString(); const sw = swapsSince(day);
  const facts = allFacts(3).map((f) => `${f.watcher}=${f.value}${f.unit}`);
  const st = { balanceHbar: bal, swapsToday: sw.c, lastSwapMs: sw.last ? Date.parse(sw.last) : null, nowMs: now, recentFacts: facts };
  const q1 = await (deps.quote || quote)(1e8); // USDC per 1 HBAR, live
  const stPrompt = { ...st, usdcPerHbar: Number(q1) / 10 ** SAUCER.usdcDecimals };
  let src = 'fallback', proposal = fallbackPolicy(st, L), usage = null, note = '';
  const key = env.GEMINI_API_KEY; const tried = [];
  // Order: Rhizo (paid on-chain input) first, then Gemini, then the deterministic policy. The reply is only a proposal; enforce() decides.
  if (deps.askRhizo || env.RHIZO_ENABLED === '1') {
    try { const m = await (deps.askRhizo || askRhizo)(stPrompt, L); proposal = m.proposal; usage = null; src = 'model'; note = `via Rhizo, paid on-chain${m.paidTx ? ' tx ' + m.paidTx : ''}`; }
    catch (e) { tried.push('rhizo failed (' + e.message + ')'); }
  }
  if (src !== 'model' && key) {
    try { const m = await (deps.askModel || askModel)(stPrompt, L, key); proposal = m.proposal; usage = m.usage; src = 'model'; note = tried.concat('via Gemini').join('; '); }
    catch (e) { note = tried.concat('model failed (' + e.message + '), deterministic fallback used').join('; '); proposal = fallbackPolicy(st, L); }
  } else if (src !== 'model') note = tried.concat(key ? [] : ['no model key set, deterministic fallback used']).join('; ');
  let verdict = enforce(proposal, st, L);
  const reason = `${proposal.reason || ''}${note ? ' [' + note + ']' : ''}`;
  const d = { ts: new Date(now).toISOString(), act: 'hold', src, amount_hbar: 0, min_out: null, quote_out: null, reason_sha: createHash('sha256').update(reason).digest('hex'), reason, tx: null, out: null, seq: null, limits_id: limitsId(L), why_not: verdict.ok ? null : verdict.why.join('; ') };
  if (verdict.ok) {
    const tiny = Math.round(verdict.amount * 1e8); const qOut = await (deps.quote || quote)(tiny); const mo = minOut(qOut, L);
    d.act = 'swap'; d.amount_hbar = verdict.amount; d.quote_out = qOut.toString(); d.min_out = mo.toString();
    if (!dryRun) {
      const client = deps.client || Client.forTestnet().setOperator(env.HEDERA_ACCOUNT_ID, PrivateKey.fromStringECDSA(env.HEDERA_PRIVATE_KEY.replace(/^0x/, '')));
      const r = await (deps.swap || swapHbarForUsdc)(client, env.HEDERA_ACCOUNT_ID, tiny, mo);
      d.tx = r.tx; d.out = r.status;
    }
  }
  if (usage && !dryRun) await recordCost({ kind: 'inference', amount: `${usage.input_tokens || 0}+${usage.output_tokens || 0} tokens`, asset: MODEL, note: 'treasury decision' }, deps.submit);
  if (!dryRun) {
    const msg = { v: 1, t: 'decision', at: d.ts, act: d.act, src, hbar: d.amount_hbar, q: d.quote_out, min: d.min_out, bal: Math.round(bal * 100) / 100, lim: d.limits_id, why: reason.slice(0, 260), whySha: d.reason_sha.slice(0, 16), tx: d.tx, res: d.out, refused: d.why_not ? d.why_not.slice(0, 160) : null };
    const s = await (deps.submit || hcsSubmit)('decisions', msg); d.seq = s.seq; addDecision(d);
  }
  return d;
}
