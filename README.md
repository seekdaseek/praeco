# praeco — facts before the headline

An agent with its own Hedera account. It watches primary sources, seals each new value on Hedera Consensus Service (the HCS consensus timestamp proves "we had it at T"), and sells the value per call over x402 (HBAR, settled by the Blocky402 facilitator).

Status: **testnet** (account 0.0.10386821). Built for ETHGlobal Agentic Markets, Building from Scratch. Specs and AI attribution: `docs/`, `AI-USAGE.md`.

## What runs (each line was executed)
- Watchers: Rhine level at Kaub (WSV), Central Park temperature (NWS), US unemployment rate (BLS, polled only in release windows: the BLS API allows ~25 keyless requests per day per IP).
- Seal: message = source URL, id, value, sha256 of the fetched document, fetch time, on topic `0.0.11716279`.
- Sell: `GET /fact/<watcher>` answers 402. Price: 0.05 HBAR if the value was fetched under 10 minutes ago, else 0.01 HBAR.
- Books: every settled payment is stored and sealed on the ledger topic `0.0.11716280`; `GET /ledger`. Wallets of the operator are flagged `ownWallet` and are not revenue.
- Free: `GET /catalog` (what is for sale plus sealed-proof metadata, no values), `GET /health`.
- Live endpoint: https://praeco.ochinimus.app/catalog

## Buy a fact in 2 minutes (testnet)
Needs a funded testnet account (portal.hedera.com), ECDSA key.
```bash
npm i @x402/core @x402/fetch @x402/hedera @hiero-ledger/sdk
```
```js
// buy.mjs  — BUYER_ID=0.0.x BUYER_KEY=<ecdsa hex> node buy.mjs kaub-rhine-level
import { x402Client } from '@x402/core/client';
import { wrapFetchWithPayment } from '@x402/fetch';
import { createClientHederaSigner } from '@x402/hedera';
import { ExactHederaScheme } from '@x402/hedera/exact/client';
import { PrivateKey } from '@hiero-ledger/sdk';
const signer = createClientHederaSigner(process.env.BUYER_ID,
  PrivateKey.fromStringECDSA(process.env.BUYER_KEY.replace(/^0x/, '')), { network: 'hedera:testnet' });
// HBAR is not a default asset: allow it explicitly, capped at 0.5 HBAR per payment.
const client = x402Client.fromConfig({ schemes: [{ network: 'hedera:testnet', client: new ExactHederaScheme(signer) }],
  spendControls: { allowedAssets: [{ network: 'hedera:testnet', asset: '0.0.0', maxAmountPerPayment: '50000000' }] } });
const res = await wrapFetchWithPayment(fetch, client)(`https://praeco.ochinimus.app/fact/${process.argv[2]}`);
console.log(res.status, await res.text());
```
Items: `kaub-rhine-level`, `nyc-central-park-temp`, `us-unemployment-rate`. The response carries the value, the document sha256 and the HCS topic/sequence to check on HashScan.

## Architecture
`src/watchers.mjs` (fetch + deterministic parse) -> `src/tick.mjs` (dedupe on the source's own id, seal) -> `src/seal.mjs` (HCS) -> `src/store.mjs` (SQLite) -> `src/app.mjs` (Express + x402 paywall, ledger hook). `src/server.mjs` runs it. Tests: `npm test` (7 pass).

## Economic model
Revenue: per-call HBAR. Costs: Hedera fees per sealed fact and per ledger entry (paid by the agent account), VPS. Model inference and paid inputs, the SaucerSwap treasury swap, and the decisions topic (`0.0.11716281`): **not built yet (UNTESTED / absent)**. Revenue from payers other than the operator: **none so far**.
