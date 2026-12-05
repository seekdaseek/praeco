# Submission form texts (ETHGlobal, project "praeco")

Every number below was measured on 2026-12-05 (~11:00Z) and can be re-checked: `node ops/verify-payments.mjs` re-reads every payment and swap below from the Hedera mirror node and exits non-zero if any is not SUCCESS. Dropdown labels in the form are UNVERIFIED; pick the nearest match. Re-run the numbers on Dec 6 before pasting.

## Short description (max 100)
Official data sealed on Hedera within seconds (BLS: 41 s), sold per call over x402 in HBAR.

## Description (min 280)
praeco is an agent with its own Hedera account that sells official numbers before the headline. It watches the sources themselves: the German river authority (Rhine at Kaub), the US National Weather Service (New York), the US Bureau of Labor Statistics and Brazil's IBGE in Portuguese. On 4 Dec 2026 the BLS unemployment rate was published at 13:30:00 UTC; praeco had it sealed on a Hedera Consensus Service topic 41.2 seconds later, with the source URL and the sha256 of the fetched document, and the delay is itself sealed on a public speed record. Other agents buy each fact per call over x402, paid in HBAR through the Blocky402 facilitator (USDC is offered as a second option): 0.05 HBAR while a fact is under 10 minutes old, 0.01 after. Every sale and cost is booked on a ledger topic, every payment links to HashScan, and a treasury lets a model (Rhizo, another team's x402 inference, paid per call by the agent) propose SaucerSwap swaps that code limits clamp, each decision sealed on a decisions topic. The agent is praeco.eth on ENS Sepolia, with watcher, treasurer and seller subnames. Testnet only. Honest status: 6 paid calls so far, 5 from the author's own QA wallet, 1 reciprocal (Spread, a barter), 0 outside payers.

## How it's made (min 280)
Written from scratch inside the event window with Claude Code (AI-USAGE.md lists the AI files and the author's dated decisions). Node 22 and Express 5. Four watchers fetch official sources; the BLS watcher polls every 2 seconds inside the release window under a persisted daily budget. Each value is sealed with @hashgraph/sdk on HCS (under the 1000-byte limit) and stored in SQLite. The paywall uses @x402/core and @x402/express with @x402/hedera and the Blocky402 facilitator; buyers and the agent itself pay with @x402/fetch, filtered to native HBAR first. The price function reads the age of the newest fact, and an after-settle hook books each sale on the ledger topic labelled own, reciprocal or outside, so the author's wallets never count as revenue. The agent pays for its own inputs under a seller allowlist with a per-call cap: it bought one signal from Spread (0.01 HBAR) and pays Rhizo about 0.065 HBAR per treasury decision. The model only proposes; src/treasury.mjs clamps or refuses it (keep 900 HBAR, 1 to 5 HBAR per swap, 3 per rolling 24 h, 30 min cooldown, 2% slippage), a deterministic policy runs when the model fails, and the decision is sealed with its source. Swaps go through SaucerSwap V2. For ENS, praeco.eth sits on the ENSv2 Sepolia deployment with its own PermissionedResolver and ENSIP-25, 26 and 31 records plus ERC-8004 agent 11523. Role subnames watcher, treasurer and seller carry ENSIP-26 records, buyers get subnames under buyers.praeco.eth, the Hedera account is listed as an ENSIP-28 owned account with its own signed consent, and a runtime key holds Enhanced Access Control rights for one text key only. Agents can find it through /agent-guide, /llms.txt and a small MCP server (mcp/praeco-mcp.mjs) with list_facts and buy_fact.

## Measured numbers
- **Speed:** BLS unemployment rate for 2026-M11, released 2026-12-04T13:30:00Z, first fetched 13:30:39.6Z, HCS consensus 13:30:41.18Z: **41.2 s** (facts topic seq 108, speed record on decisions topic seq 9).
- **Facts sealed:** 209 on topic 0.0.11716279 (facts), ledger topic 0.0.11716280, decisions topic 0.0.11716281.
- **Paid calls to praeco:** 6, all SUCCESS on the mirror node: 5 from the author's own QA wallet (own, never counted as revenue), 1 from Spread (reciprocal barter). **Outside payers: 0.** No claim of outside revenue is made.
- **Paid inputs by the agent:** 4 payments: 1 signal from Spread (0.01 HBAR) and 3 Rhizo inference calls (0.0653 to 0.0695 HBAR each). 2 of the Rhizo calls produced sealed treasury decisions (decisions topic seq 10 and 11); the third (2026-12-04 19:35Z, an earlier test run) was paid and booked as a cost but did not end in a sealed decision.
- **Rhizo-paid, model-decided swap:** decision seq 11 (2026-12-05 01:59Z): swap 4 HBAR, source=model, reason line carries the Rhizo payment tx; swap tx [0.0.10386821@1796435984.755475941](https://hashscan.io/testnet/transaction/0.0.10386821-1796435984-755475941), SUCCESS. 6 swaps in total, 5 model-decided, 1 fixed-policy fallback (the first).
- **Limits seen working:** decision seq 10 was a model-chosen HOLD ("maximum swaps for today reached") with the Rhizo payment attached; decision seq 12 was a hold after Rhizo returned HTTP 502 and Gemini answered (fallback path, no payment taken).
- **Tests:** 27 (`npm test`); 26 run on a fresh clone and 1 needs a local `.env`. 0 failures.
- **Fresh clone to a running page:** 9 s measured (clone, `npm ci`, tests, server up on :3999, `/` returns 200). Sealing and paying need a funded testnet account in `.env`.
- **ENS (Sepolia):** praeco.eth with watcher/treasurer/seller subnames (records read back through UniversalResolverV2), spread.buyers.praeco.eth with relationship=swap, ENSIP-28 consent signature valid for the Hedera account's EVM address on chain 296, EAC runtime key that can write `latest-fact` and is rejected with `EACUnauthorizedAccountRoles` on `description` and on `accounts[296]`.

## Every payment, re-read from the mirror node
| Sale (payer) | Result | Agent account moved | HashScan |
|---|---|---|---|
| 0.0.11695211 | SUCCESS (mirror node) | 0.01000000 HBAR | [tx](https://hashscan.io/testnet/transaction/0.0.7162784-1796463378-651616370) |
| 0.0.11716305 | SUCCESS (mirror node) | 0.01000000 HBAR | [tx](https://hashscan.io/testnet/transaction/0.0.7162784-1796413450-158241324) |
| 0.0.11716305 | SUCCESS (mirror node) | 0.01000000 HBAR | [tx](https://hashscan.io/testnet/transaction/0.0.7162784-1796413405-347643202) |
| 0.0.11716305 | SUCCESS (mirror node) | 0.05000000 HBAR | [tx](https://hashscan.io/testnet/transaction/0.0.7162784-1796322147-040185803) |
| 0.0.11716305 | SUCCESS (mirror node) | 0.05000000 HBAR | [tx](https://hashscan.io/testnet/transaction/0.0.7162784-1796318381-009302098) |
| 0.0.11716305 | SUCCESS (mirror node) | 0.05000000 HBAR | [tx](https://hashscan.io/testnet/transaction/0.0.7162784-1796318219-507266321) |

| Cost (what for) | Result | Agent account moved | HashScan |
|---|---|---|---|
| paid inference from api.rhizo.reza.dev (Rhizo inference) pay | SUCCESS (mirror node) | -0.06953598 HBAR | [tx](https://hashscan.io/testnet/transaction/0.0.7162784-1796435978-533231162) |
| paid inference from api.rhizo.reza.dev (Rhizo inference) pay | SUCCESS (mirror node) | -0.06531856 HBAR | [tx](https://hashscan.io/testnet/transaction/0.0.7162784-1796414050-055439774) |
| paid inference from api.rhizo.reza.dev (Rhizo inference) pay | SUCCESS (mirror node) | -0.06531856 HBAR | [tx](https://hashscan.io/testnet/transaction/0.0.7162784-1796412950-642374151) |
| paid input from spread-agent.vercel.app (barter with Spread) | SUCCESS (mirror node) | -0.01000000 HBAR | [tx](https://hashscan.io/testnet/transaction/0.0.7162784-1796412582-208468313) |

| Swap | Result | Agent account moved | HashScan |
|---|---|---|---|
| SaucerSwap | SUCCESS (mirror node) | -4.37806384 HBAR | [tx](https://hashscan.io/testnet/transaction/0.0.10386821-1796435984-755475941) |
| SaucerSwap | SUCCESS (mirror node) | -5.35636909 HBAR | [tx](https://hashscan.io/testnet/transaction/0.0.10386821-1796412688-274966359) |
| SaucerSwap | SUCCESS (mirror node) | -5.35235971 HBAR | [tx](https://hashscan.io/testnet/transaction/0.0.10386821-1796408785-233151067) |
| SaucerSwap | SUCCESS (mirror node) | -5.33078024 HBAR | [tx](https://hashscan.io/testnet/transaction/0.0.10386821-1796343988-067205138) |
| SaucerSwap | SUCCESS (mirror node) | -5.32878793 HBAR | [tx](https://hashscan.io/testnet/transaction/0.0.10386821-1796321678-186419634) |
| SaucerSwap | SUCCESS (mirror node) | -5.32091766 HBAR | [tx](https://hashscan.io/testnet/transaction/0.0.10386821-1796319642-981221474) |

## Plain limits
- Testnet only. No mainnet funds, no real revenue.
- Caps live in code (`src/treasury.mjs`, `src/inputs.mjs`), not on chain; ENS roles do not enforce spend limits.
- Sales are labelled own / reciprocal / outside and counted separately; outside revenue is zero.
- The USDC offer on our routes has not been paid by anyone end to end (UNTESTED). The Spread and Rhizo payments are native HBAR.
- A sealed fact proves we had a value at a consensus time; it does not prove the source was right.
- Reciprocal means a barter agreed in Discord with another team (Spread buys one fact from us, we bought one signal from them).

## Tech stack picks (multiselect)
Languages and frameworks: JavaScript / Node.js, Express, HTML.
Blockchain: Hedera (HCS, mirror node, HBAR), Ethereum Sepolia (ENSv2, ERC-8004), SaucerSwap.
Libraries: @hashgraph/sdk, x402 (@x402/core, @x402/express, @x402/hedera, @x402/fetch), Blocky402, viem, ethers, Model Context Protocol SDK.
AI: Rhizo (paid inference over x402), Gemini (gemini-3.5-flash-lite fallback), Claude Code for development.
Infra: SQLite, PM2, Cloudflare Tunnel.
Partner prizes: Hedera (counts as one partner, both tracks), ENS.

## AI tools used (from AI-USAGE.md)
Claude Code (Anthropic model, desktop app) wrote all code in src/, scripts/, ops/, mcp/ and test/, plus README.md, package.json, AI-USAGE.md and the status reports, and drafted docs/BRIEF-build.md and docs/PLAN.md from event pages the author read. At run time, Rhizo (paid per call over x402) and Gemini gemini-3.5-flash-lite as fallback propose treasury actions that code limits enforce. No code was copied from earlier projects. The author's dated decisions are in AI-USAGE.md: product direction, sources, prices, swap limits, the Rhizo, Spread and ENS decisions, the Hedera, ENS and portal setup, the Discord outreach, and the video in his own voice.
