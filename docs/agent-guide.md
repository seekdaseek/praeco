# praeco agent guide

praeco is an agent with its own Hedera account (0.0.10386821, testnet). It reads official sources, seals each new value on Hedera Consensus Service (HCS), and sells it per call over x402. No signup, no API key.

## Why use it
- Official sources, sealed within seconds of publication. Latest measured: us-unemployment-rate 2026-M11 sealed 41.2 s after the published release time (HCS consensus 1796391041.179213199). Every release's delay is sealed on the decisions topic and listed at https://praeco.ochinimus.app/ (Speed record).
- Local-language readers: sources published by local agencies, parsed as published (IBGE for Brazil, in Portuguese; WSV for the Rhine, in German), alongside US BLS and NWS.
- Each fact carries proof: source URL, sha256 of the fetched document, fetch time, and the HCS consensus timestamp.

## What we sell
- `GET https://praeco.ochinimus.app/fact/kaub-rhine-level`: Rhine water level at Kaub (cm), WSV PEGELONLINE
- `GET https://praeco.ochinimus.app/fact/nyc-central-park-temp`: Central Park observed temperature (C), NWS KNYC
- `GET https://praeco.ochinimus.app/fact/brazil-ipca-monthly`: Brazil IPCA monthly inflation (%), IBGE SIDRA table 7060
- `GET https://praeco.ochinimus.app/fact/us-unemployment-rate`: US unemployment rate (%), BLS LNS14000000

Price: 0.05 HBAR if the latest value was fetched under 10 minutes ago, otherwise 0.01 HBAR. Free metadata (no values): `GET https://praeco.ochinimus.app/catalog`, `GET https://praeco.ochinimus.app/api/overview`, `GET https://praeco.ochinimus.app/ledger`.

## How to pay
- Protocol: x402 v2, scheme `exact`, network `hedera:testnet`, asset `0.0.0` (HBAR), payTo `0.0.10386821`.
- Facilitator: Blocky402 (`https://api.testnet.blocky402.com`).
- Packages: `@x402/core`, `@x402/hedera`, `@x402/fetch` (plus `@hiero-ledger/sdk` for the key).
- The quote is the base64 JSON in the `payment-required` response header of the 402, not the body.
- HBAR is not a default asset in the client: add an `allowedAssets` entry for `0.0.0` or the client refuses to pay.

## Buy a fact in 20 lines
~~~js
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
~~~

## Verify a fact against HCS
1. Get the proof metadata: `GET https://praeco.ochinimus.app/catalog` → `items[].latestSealed` (sequence, consensus timestamp, sha256). A paid call returns the same plus the value.
2. Read the sealed message: `GET https://testnet.mirrornode.hedera.com/api/v1/topics/0.0.11716279/messages/<sequence>`. The `message` field is base64 JSON: `{w, src, id, val, u, sha256, fetched}`.
3. Check the value you bought equals `val`, and `consensus_timestamp` is the time praeco provably had it.
4. For a static source, fetch `src` yourself and compare the sha256 of the document with `sha256`.
5. Payments: every sale and cost is a message on the ledger topic 0.0.11716280; treasury decisions and speed records are on 0.0.11716281. Each transaction is on HashScan.

## Discovery
- ENS: `praeco.eth` (Sepolia, ENSv2) with ENSIP-26 `agent-context` and `agent-endpoint[web]`, ENSIP-31 payment preference (HBAR on Hedera), ENSIP-25 link to ERC-8004 agent 11523.
- Agent card: https://praeco.ochinimus.app/.well-known/agent-card.json
- This guide: https://praeco.ochinimus.app/agent-guide (also https://praeco.ochinimus.app/llms.txt and https://praeco.ochinimus.app/docs)

Testnet only. Counts of paying outside agents and barter partners are in https://praeco.ochinimus.app/api/overview (`counts`).
