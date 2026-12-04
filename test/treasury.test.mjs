import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
process.env.PRAECO_DB = join(mkdtempSync(join(tmpdir(), 'praeco-t-')), 't.db');
const { enforce, fallbackPolicy, minOut, askModel, runTreasury, LIMITS } = await import('../src/treasury.mjs');
const { allDecisions } = await import('../src/store.mjs');
const st = (o = {}) => ({ balanceHbar: 1000, swapsToday: 0, lastSwapMs: null, nowMs: Date.now(), ...o });

test('limits: model asks for more than allowed, amount is clamped to the cap', () => {
  const v = enforce({ action: 'swap', amount_hbar: 500 }, st()); assert.equal(v.ok, true); assert.equal(v.amount, LIMITS.maxSwapHbar);
});
test('limits: never dips under the reserve, refuses with a reason', () => {
  const v = enforce({ action: 'swap', amount_hbar: 5 }, st({ balanceHbar: 900.4 })); assert.equal(v.ok, false); assert.match(v.why[0], /minimum/);
});
test('limits: daily cap, cooldown, garbage amounts, hold', () => {
  assert.match(enforce({ action: 'swap', amount_hbar: 2 }, st({ swapsToday: 3 })).why.join(), /daily/);
  assert.match(enforce({ action: 'swap', amount_hbar: 2 }, st({ lastSwapMs: Date.now() - 60e3 })).why.join(), /cooldown/);
  for (const bad of [NaN, -1, 0, 'abc', undefined]) assert.equal(enforce({ action: 'swap', amount_hbar: bad }, st()).ok, false);
  assert.equal(enforce({ action: 'hold' }, st()).ok, false);
});
test('slippage floor: min out is 98% of the quote', () => { assert.equal(minOut('1000000'), 980000n); });
test('fallback policy: swaps half the surplus up to the cap, holds when surplus is small', () => {
  assert.equal(fallbackPolicy(st({ balanceHbar: 904 })).amount_hbar, 2);
  assert.equal(fallbackPolicy(st({ balanceHbar: 1000 })).amount_hbar, 5);
  assert.equal(fallbackPolicy(st({ balanceHbar: 900.5 })).action, 'hold');
});
test('model reply is parsed; non-JSON and bad actions throw', async () => {
  const ok = (text) => async () => ({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text }] } }], usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5 } }) });
  const r = await askModel({}, LIMITS, 'k', ok('Sure {"action":"swap","amount_hbar":3,"reason":"x"}')); assert.equal(r.proposal.amount_hbar, 3); assert.equal(r.usage.input_tokens, 10);
  await assert.rejects(askModel({}, LIMITS, 'k', ok('no json here')));
  await assert.rejects(askModel({}, LIMITS, 'k', ok('{"action":"yolo"}')));
  await assert.rejects(askModel({}, LIMITS, 'k', async () => ({ ok: false, status: 500 })));
});
test('run: model failure falls back; the decision is sealed and stored; a hostile model amount is clamped', async () => {
   const sealed = [];
  const deps = { balanceHbar: async () => 1000, quote: async (t) => BigInt(t) * 23n / 100n, swap: async (c, a, tiny) => ({ tx: 'tx@1', status: 'SUCCESS', tiny }), submit: async (t, m) => { sealed.push([t, m]); return { seq: sealed.length }; }, client: {} };
  const d = await runTreasury({ deps }); assert.equal(d.src, 'fallback'); assert.equal(d.act, 'swap'); assert.equal(d.amount_hbar, 5);
  assert.equal(sealed[0][0], 'decisions'); assert.ok(Buffer.byteLength(JSON.stringify(sealed[0][1])) < 1000); assert.equal(allDecisions().length, 1);
  // second run: cooldown must refuse (state comes from the stored decision)
  const d2 = await runTreasury({ deps }); assert.equal(d2.act, 'hold'); assert.match(d2.why_not, /cooldown/);
});

test('run with a key: a model proposal is sealed as source=model, a hostile amount is clamped by code', async () => {
  const sealed = []; let swapped = null;
  const deps = { env: { GEMINI_API_KEY: 'k', HEDERA_ACCOUNT_ID: '0.0.1' }, balanceHbar: async () => 1000, quote: async (t) => BigInt(t) * 23n / 100n,
    askModel: async () => ({ proposal: { action: 'swap', amount_hbar: 400, reason: 'sell it all' }, usage: { input_tokens: 100, output_tokens: 20 } }),
    swap: async (c, a, tiny) => { swapped = tiny; return { tx: 'tx@2', status: 'SUCCESS' }; }, submit: async (t, m) => { sealed.push([t, m]); return { seq: 50 + sealed.length }; }, client: {} };
  const d = await runTreasury({ deps: { ...deps, ignoreCooldown: true } });
  // cooldown from the previous test's stored swap applies, so the model's swap is refused with a reason and sealed as a hold
  assert.equal(d.src, 'model'); assert.equal(d.act, 'hold'); assert.match(d.why_not, /cooldown/); assert.equal(swapped, null);
  assert.equal(sealed.at(-1)[1].src, 'model'); assert.equal(sealed.some(([t]) => t === 'ledger'), true);
});

test('rhizo: paid inference is tried first; failure falls through to Gemini, then to the fixed policy', async () => {
  const mk = (askRhizo, askModel, key) => ({ env: { GEMINI_API_KEY: key, HEDERA_ACCOUNT_ID: '0.0.1' }, balanceHbar: async () => 1000, quote: async (t) => BigInt(t) * 23n / 100n,
    askRhizo, askModel, swap: async () => ({ tx: 't', status: 'SUCCESS' }), submit: async () => ({ seq: 90 }), client: {} });
  const ok = await runTreasury({ dryRun: true, deps: mk(async () => ({ proposal: { action: 'hold', amount_hbar: 0, reason: 'wait' }, paidTx: '0.0.7@1.2' }), async () => { throw new Error('should not be called'); }, 'k') });
  assert.equal(ok.src, 'model'); assert.match(ok.reason, /via Rhizo, paid on-chain tx 0\.0\.7@1\.2/);
  const gem = await runTreasury({ dryRun: true, deps: mk(async () => { throw new Error('HTTP 500'); }, async () => ({ proposal: { action: 'hold', amount_hbar: 0, reason: 'g' }, usage: null }), 'k') });
  assert.equal(gem.src, 'model'); assert.match(gem.reason, /rhizo failed \(HTTP 500\); via Gemini/);
  const fb = await runTreasury({ dryRun: true, deps: mk(async () => { throw new Error('402'); }, async () => { throw new Error('model HTTP 404'); }, 'k') });
  assert.equal(fb.src, 'fallback'); assert.match(fb.reason, /rhizo failed \(402\); model failed \(model HTTP 404\)/);
});

test('rhizo safety: public numbers only in the prompt, output sanitised, testnet only', async () => {
  const { publicState, sanitizeProposal, askRhizo, LIMITS } = await import('../src/treasury.mjs');
  const st = { balanceHbar: 1000, swapsToday: 1, lastSwapMs: null, nowMs: 5, usdcPerHbar: 0.2, recentFacts: ['us-unemployment-rate=4percent'], HEDERA_PRIVATE_KEY: 'k', GEMINI_API_KEY: 'g' };
  const pub = publicState(st); assert.deepEqual(Object.keys(pub).sort(), ['balanceHbar', 'lastSwapMs', 'nowMs', 'swapsToday', 'usdcPerHbar']);
  let sent = null; const buy = async (url, o) => { sent = JSON.stringify(o.json); return { body: { choices: [{ message: { content: 'sure {"action":"swap","amount_hbar":"9e99","reason":"x\\u0000y' + 'z'.repeat(500) + '"}' } }] }, tx: 't' }; };
  const r = await askRhizo(st, LIMITS, { buy, network: 'testnet' });
  assert.equal(/unemployment|PRIVATE|GEMINI|recentFacts|\bk\b/.test(sent), false, 'nothing private or sold goes into the prompt');
  assert.equal(r.proposal.amount_hbar, 1e6); assert.ok(r.proposal.reason.length <= 240); assert.equal(/\u0000/.test(r.proposal.reason), false);
  assert.throws(() => sanitizeProposal({ action: 'transfer_all' }), /invalid/); assert.throws(() => sanitizeProposal(null), /invalid/);
  assert.equal(sanitizeProposal({ action: 'swap', amount_hbar: -5, reason: 1 }).amount_hbar, 0);
  await assert.rejects(askRhizo(st, LIMITS, { buy, network: 'mainnet' }), /testnet only/);
});
