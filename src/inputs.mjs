// The agent buys inputs from third-party x402 sellers on Hedera, paying from its OWN account; every purchase is a cost on the ledger.
import { x402Client } from '@x402/core/client';
import { wrapFetchWithPayment } from '@x402/fetch';
import { createClientHederaSigner } from '@x402/hedera';
import { ExactHederaScheme } from '@x402/hedera/exact/client';
import { PrivateKey } from '@hiero-ledger/sdk';
import { loadEnv } from './env.mjs';
import { recordCost } from './ledger.mjs';
import { db } from './store.mjs';

// Hard limits on what the agent may spend on inputs (tinybar). Each seller has its own cap; anything else is refused.
export const INPUT_LIMITS = { maxPerDay: 4,
  allowedSellers: [
    { prefix: 'https://bazaar-shop.haw.blockydevs.dev/api/', maxTinybar: 20_000_000 },
    // Spread (another team), barter agreed in Discord 2026-12-04: 0.01 HBAR quoted, capped at 0.05 HBAR.
    { prefix: 'https://spread-agent.vercel.app/', maxTinybar: 5_000_000, note: 'barter with Spread' },
    // Rhizo (another team): paid LLM inference, 0.0653 HBAR quoted on testnet (2026-12-04), capped at 0.1 HBAR.
    { prefix: 'https://api.rhizo.reza.dev/v1/', maxTinybar: 10_000_000, note: 'Rhizo inference' } ] };
export const sellerFor = (url, L = INPUT_LIMITS) => L.allowedSellers.find((x) => url.startsWith(x.prefix));
export const KIND_CAP = { input: 4, inference: 8 }; // purchases per rolling 24 h, per cost kind
export function inputAllowed(url, spentToday, L = INPUT_LIMITS, cap = L.maxPerDay) {
  if (!sellerFor(url, L)) return 'seller not on the allowlist';
  if (spentToday >= cap) return 'daily input purchase cap reached';
  return null;
}
// Checks a decoded 402 quote against the seller's cap and our network. Returns null when acceptable, else the reason.
export function quoteAllowed(quote, seller, network) {
  const a = (quote?.accepts || []).find((x) => x.network === network && x.asset === '0.0.0' && x.scheme === 'exact');
  if (!a) return 'no HBAR exact offer on ' + network;
  if (BigInt(a.amount) > BigInt(seller.maxTinybar)) return `quote ${a.amount} tinybar is above the cap ${seller.maxTinybar}`;
  return null;
}
export async function buyInput(url, { fetchImpl, record = recordCost, method = 'GET', json = null, kind = 'input' } = {}) {
  const e = loadEnv(); const f = fetchImpl || fetch; const net = `hedera:${e.HEDERA_NETWORK}`;
  const n = db.prepare("SELECT COUNT(*) c FROM costs WHERE kind=? AND asset='HBAR' AND ts>=?").get(kind, new Date(Date.now() - 24 * 3600e3).toISOString()).c;
  const no = inputAllowed(url, n, INPUT_LIMITS, KIND_CAP[kind] ?? INPUT_LIMITS.maxPerDay); if (no) throw new Error(no);
  const init = json ? { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(json) } : { method };
  const seller = sellerFor(url);
  // Free pre-flight: read the 402 quote (base64 payment-required header) and refuse before any signing if it breaks the cap.
  const pre = await f(url, init); let quote = null;
  try { quote = JSON.parse(Buffer.from(pre.headers.get('payment-required') || '', 'base64').toString()); } catch {}
  if (pre.status === 402) { const bad = quoteAllowed(quote, seller, net); if (bad) throw new Error(bad); }
  const offer = (quote?.accepts || []).find((x) => x.network === net && x.asset === '0.0.0');
  const signer = createClientHederaSigner(e.HEDERA_ACCOUNT_ID, PrivateKey.fromStringECDSA(e.HEDERA_PRIVATE_KEY.replace(/^0x/, '')), { network: net });
  const client = x402Client.fromConfig({ schemes: [{ network: net, client: new ExactHederaScheme(signer) }],
    spendControls: { allowedAssets: [{ network: net, asset: '0.0.0', maxAmountPerPayment: String(seller.maxTinybar) }] },
    // A client takes the FIRST offer it can pay; Rhizo lists USDC first and our account holds no such USDC, so keep only native-HBAR offers on our network.
    policies: [(v, reqs) => reqs.filter((r) => r.asset === '0.0.0' && r.network === net)] });
  const res = await wrapFetchWithPayment(f, client)(url, init);
  const text = await res.text();
  let pr = {}; try { pr = JSON.parse(Buffer.from(res.headers.get('payment-response') || '', 'base64').toString()); } catch {}
  if (!res.ok) { // a failed call can still have settled: book the cost so the ledger matches HashScan
    if (pr.transaction) await record({ kind, amount: 'settled, call failed', asset: 'HBAR', tx: pr.transaction, note: `paid but HTTP ${res.status} from ${new URL(url).host}` });
    throw new Error(`input HTTP ${res.status}`); }
  const body = (() => { try { return JSON.parse(text); } catch { return { text }; } })();
  const hbar = offer ? String(Number(offer.amount) / 1e8) : 'see tx';
  await record({ kind, amount: hbar, asset: 'HBAR', tx: pr.transaction || null, note: `paid ${kind === 'inference' ? 'inference' : 'input'} from ${new URL(url).host}${seller.note ? ' (' + seller.note + ')' : ''}${offer ? ' payTo ' + offer.payTo : ''}` });
  return { body, tx: pr.transaction || null, quote: offer || null };
}
