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
    { prefix: 'https://spread-agent.vercel.app/', maxTinybar: 5_000_000, note: 'barter with Spread' } ] };
export const sellerFor = (url, L = INPUT_LIMITS) => L.allowedSellers.find((x) => url.startsWith(x.prefix));
export function inputAllowed(url, spentToday, L = INPUT_LIMITS) {
  if (!sellerFor(url, L)) return 'seller not on the allowlist';
  if (spentToday >= L.maxPerDay) return 'daily input purchase cap reached';
  return null;
}
// Checks a decoded 402 quote against the seller's cap and our network. Returns null when acceptable, else the reason.
export function quoteAllowed(quote, seller, network) {
  const a = (quote?.accepts || []).find((x) => x.network === network && x.asset === '0.0.0' && x.scheme === 'exact');
  if (!a) return 'no HBAR exact offer on ' + network;
  if (BigInt(a.amount) > BigInt(seller.maxTinybar)) return `quote ${a.amount} tinybar is above the cap ${seller.maxTinybar}`;
  return null;
}
export async function buyInput(url, { fetchImpl, record = recordCost } = {}) {
  const e = loadEnv(); const f = fetchImpl || fetch; const net = `hedera:${e.HEDERA_NETWORK}`;
  const n = db.prepare("SELECT COUNT(*) c FROM costs WHERE kind='input' AND ts>=?").get(new Date(Date.now() - 24 * 3600e3).toISOString()).c;
  const no = inputAllowed(url, n); if (no) throw new Error(no);
  const seller = sellerFor(url);
  // Free pre-flight: read the 402 quote (base64 payment-required header) and refuse before any signing if it breaks the cap.
  const pre = await f(url); let quote = null;
  try { quote = JSON.parse(Buffer.from(pre.headers.get('payment-required') || '', 'base64').toString()); } catch {}
  if (pre.status === 402) { const bad = quoteAllowed(quote, seller, net); if (bad) throw new Error(bad); }
  const offer = (quote?.accepts || []).find((x) => x.network === net && x.asset === '0.0.0');
  const signer = createClientHederaSigner(e.HEDERA_ACCOUNT_ID, PrivateKey.fromStringECDSA(e.HEDERA_PRIVATE_KEY.replace(/^0x/, '')), { network: net });
  const client = x402Client.fromConfig({ schemes: [{ network: net, client: new ExactHederaScheme(signer) }],
    spendControls: { allowedAssets: [{ network: net, asset: '0.0.0', maxAmountPerPayment: String(seller.maxTinybar) }] } });
  const res = await wrapFetchWithPayment(f, client)(url);
  const text = await res.text(); if (!res.ok) throw new Error(`input HTTP ${res.status}`);
  let pr = {}; try { pr = JSON.parse(Buffer.from(res.headers.get('payment-response') || '', 'base64').toString()); } catch {}
  const body = (() => { try { return JSON.parse(text); } catch { return { text }; } })();
  const hbar = offer ? String(Number(offer.amount) / 1e8) : 'see tx';
  await record({ kind: 'input', amount: hbar, asset: 'HBAR', tx: pr.transaction || null, note: `paid input from ${new URL(url).host}${seller.note ? ' (' + seller.note + ')' : ''}${offer ? ' payTo ' + offer.payTo : ''}` });
  return { body, tx: pr.transaction || null, quote: offer || null };
}
