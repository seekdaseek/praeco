// Buyer snippet: pay for one fact with HBAR over x402 (Blocky402 facilitator). Env: BUYER_ID, BUYER_KEY (ECDSA hex), BASE_URL.
import { x402Client } from '@x402/core/client';
import { wrapFetchWithPayment } from '@x402/fetch';
import { createClientHederaSigner } from '@x402/hedera';
import { ExactHederaScheme } from '@x402/hedera/exact/client';
import { PrivateKey } from '@hiero-ledger/sdk';
import { loadEnv } from '../src/env.mjs';
const e = loadEnv();
const id = process.env.BUYER_ID || e.QA_BUYER_ID, key = process.env.BUYER_KEY || e.QA_BUYER_KEY;
const signer = createClientHederaSigner(id, PrivateKey.fromStringECDSA(key.replace(/^0x/, '')), { network: 'hedera:testnet' });
// Spend control: HBAR is not a default asset, so allow it explicitly with a 0.5 HBAR per-payment cap.
const client = x402Client.fromConfig({ schemes: [{ network: 'hedera:testnet', client: new ExactHederaScheme(signer) }],
  spendControls: { allowedAssets: [{ network: 'hedera:testnet', asset: '0.0.0', maxAmountPerPayment: '50000000' }] } });
const pf = wrapFetchWithPayment(fetch, client);
const res = await pf(`${process.env.BASE_URL || 'http://127.0.0.1:3045'}/fact/${process.argv[2] || 'kaub-rhine-level'}`);
console.log(res.status, await res.text());
console.log('payment-response header length', (res.headers.get('payment-response') || '').length);
