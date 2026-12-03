# praeco — facts before the headline

An agent with its own Hedera account. It watches primary sources, seals each new value on Hedera Consensus Service (the HCS consensus timestamp proves "we had it at T"), and sells the value per call over x402 (HBAR, settled by the Blocky402 facilitator).

Status: **testnet** (account 0.0.10386821). Built for ETHGlobal Agentic Markets, Building from Scratch. Specs and AI attribution: `docs/`, `AI-USAGE.md`.

## What runs (each line was executed on testnet)
- Watchers: Rhine level at Kaub (WSV, German), Central Park temperature (NWS), US unemployment rate (BLS; with a free API key polled every 2 s inside the 4 Dec 2026 13:29:55-13:50Z release window, budget 450/day), Brazil IPCA inflation (IBGE, Portuguese, every 30 min).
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
Items: `kaub-rhine-level`, `nyc-central-park-temp`, `us-unemployment-rate`, `brazil-ipca-monthly`. The response carries the value, the document sha256 and the HCS topic/sequence to check on HashScan.

## Identity (ENS + ERC-8004), Sepolia
- `praeco.eth` on the ENSv2 Sepolia deployment (owner: the agent's own EOA), resolved through UniversalResolverV2 (`node scripts/ens-verify.mjs`). Records: ENSIP-26 `agent-context` (what it sells, x402 endpoint, HCS topic ids) and `agent-endpoint[web]`; ENSIP-25 `agent-registration[<ERC-7930 registry>][11523]=1` linking to the ERC-8004 IdentityRegistry entry (agent #11523, card at `/.well-known/agent-card.json`); ENSIP-31 `payment-preference` = HBAR on Hedera (ERC-7930 chain id 296); address records for ETH and Hedera (coin type 296 | 0x80000000).
- ENSv2 gotchas measured: the registrar is paid in a mintable test USDC, the shared PublicResolverV2 refuses ENSv2 names (`canModifyName` false), so a per-account PermissionedResolver proxy is deployed through the VerifiableFactory and set on the name; its batch `multicall` reverted, the records are sent one by one. Scripts: `scripts/ens-register.mjs`, `ens-resolver.mjs`, `ens-records.mjs`, `erc8004-register.mjs`.
- ENS ids are read from ENS's `contracts-v2` repo deployment `sepolia-official-v1-20260525-r2` (copied to `ens/deployment-sepolia.json`). ENS clients other than the ENSv2 UniversalResolver were not tested.

## Setup
```bash
git clone https://github.com/seekdaseek/praeco && cd praeco && npm ci
cp /dev/null .env && chmod 600 .env   # then fill: HEDERA_NETWORK=testnet HEDERA_ACCOUNT_ID=0.0.x HEDERA_PRIVATE_KEY=<ecdsa hex>
node scripts/create-topics.mjs         # creates the facts, ledger, decisions HCS topics -> topics.json
node src/server.mjs                    # watchers + x402 server on :3045 + treasury timer
npm test                               # 15 tests: sealing, dedupe, 402 pricing, ledger, limits, fallback, page
```
Optional: `GEMINI_API_KEY` (model-proposed treasury decisions, Gemini free tier), `BLS_API_KEY` (fast BLS polling), `TREASURY_HOURS` (default 6, 0 disables).

## Architecture
`src/watchers.mjs` (fetch + deterministic parse) -> `src/tick.mjs` (dedupe on the source's own id, seal) -> `src/seal.mjs` (HCS) -> `src/store.mjs` (SQLite) -> `src/app.mjs` (Express, x402 paywall, public page `/`, `/api/overview`, ledger hook) . `src/treasury.mjs` + `src/saucer.mjs` (SaucerSwap V2 testnet), `src/inputs.mjs` (paid inputs), `src/ledger.mjs` (costs). `src/server.mjs` runs it all.

## How the agent decides (treasury)
Every 6 hours `runTreasury()` builds a state (HBAR balance, swaps in the last 24 h, last swap time, latest facts, live SaucerSwap quote) and asks a model (Gemini `gemini-3.5-flash-lite`) for `{action, amount_hbar, reason}`. The proposal is never trusted: `enforce()` in code clamps or refuses it against hard limits (`LIMITS` in `src/treasury.mjs`: HBAR reserve to keep, min/max per swap, swaps per day, cooldown, 2% slippage floor on the QuoterV2 quote, one pool, one router). If the model is unavailable, returns junk, or no key is set, a deterministic policy (swap half the surplus above the reserve, capped) is used and the decision says `fallback`. The decision, the reason (text plus its sha256), the limits id and the swap tx are sealed on the decisions topic `0.0.11716281`; inference tokens are booked as a cost (free tier, so the amount is token counts, not money) on the ledger topic. Executed once on testnet: 5 HBAR -> 11.719013 USDC (decisions topic sequence 1). Live proof of the model path: decision #3 on the decisions topic (`src=model`, Gemini 3.5 flash-lite) executed 5 HBAR -> 11.704104 USDC quoted, tx on HashScan; its inference cost is entry #4 on the ledger topic. Decision #1 was the deterministic fallback; #2 was a fallback hold after Gemini 2.5 flash answered 404 (closed to new users).

## Economic model
Revenue: per-call HBAR (0.05 fresh, 0.01 stale). Costs, all booked on the ledger topic: inference tokens, paid inputs (spend-capped, seller allowlist; **no third-party input purchased yet**: the only live Hedera-testnet seller found, Blocky's demo shop, demands a smart-contract executor authorization; its executor 0.0.11141171 is a 187-byte selector-routed proxy and the authorization format was not found; a Discord barter offer is drafted in `docs/`), Hedera fees (not yet itemised). Treasury: surplus HBAR above a reserve is swapped to USDC on SaucerSwap. Revenue from payers other than the operator: **none so far** (the page shows this live).
