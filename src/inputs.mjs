// The agent buys inputs from third-party x402 sellers on Hedera, paying from its OWN account; every purchase is a cost on the ledger.
import { x402Client } from '@x402/core/client';
import { wrapFetchWithPayment } from '@x402/fetch';
import { createClientHederaSigner } from '@x402/hedera';
import { ExactHederaScheme } from '@x402/hedera/exact/client';
import { PrivateKey } from '@hiero-ledger/sdk';
import { loadEnv } from './env.mjs';
import { recordCost } from './ledger.mjs';
import { db } from './store.mjs';

// Hard limits on what the agent may spend on inputs (tinybar). Placeholders until the author sets them.
export const INPUT_LIMITS = { maxPerPaymentTinybar: 20_000_000, maxPerDay: 4,
  allowedSellers: ['https://bazaar-shop.haw.blockydevs.dev/api/'] };
export function inputAllowed(url, spentToday, L = INPUT_LIMITS) {
  if (!L.allowedSellers.some((p) => url.startsWith(p))) return 'seller not on the allowlist';
  if (spentToday >= L.maxPerDay) return 'daily input purchase cap reached';
  return null;
}
export async function buyInput(url, { fetchImpl, record = recordCost } = {}) {
  const e = loadEnv();
  const n = db.prepare("SELECT COUNT(*) c FROM costs WHERE kind='input' AND ts>=?").get(new Date(Date.now() - 24 * 3600e3).toISOString()).c;
  const no = inputAllowed(url, n); if (no) throw new Error(no);
  const signer = createClientHederaSigner(e.HEDERA_ACCOUNT_ID, PrivateKey.fromStringECDSA(e.HEDERA_PRIVATE_KEY.replace(/^0x/, '')), { network: `hedera:${e.HEDERA_NETWORK}` });
  const client = x402Client.fromConfig({ schemes: [{ network: `hedera:${e.HEDERA_NETWORK}`, client: new ExactHederaScheme(signer) }],
    spendControls: { allowedAssets: [{ network: `hedera:${e.HEDERA_NETWORK}`, asset: '0.0.0', maxAmountPerPayment: String(INPUT_LIMITS.maxPerPaymentTinybar) }] } });
  const res = await wrapFetchWithPayment(fetchImpl || fetch, client)(url);
  const text = await res.text(); if (!res.ok) throw new Error(`input HTTP ${res.status}`);
  let pr = {}; try { pr = JSON.parse(Buffer.from(res.headers.get('payment-response') || '', 'base64').toString()); } catch {}
  const body = (() => { try { return JSON.parse(text); } catch { return { text }; } })();
  await record({ kind: 'input', amount: pr.amount || 'see tx', asset: 'HBAR', tx: pr.transaction || null, note: `paid input from ${new URL(url).host}` });
  return { body, tx: pr.transaction || null };
}
