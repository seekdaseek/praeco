# Submission form texts (ETHGlobal, project "praeco")

Limits from the author's message: short description max 100 characters, description min 280, how it's made min 280. Character counts are checked by script (see end). Multiselect option names below are what the stack uses; the exact labels in the form's dropdowns are UNVERIFIED, pick the nearest match.

## Short description (max 100)
An agent with its own Hedera account that seals official data on HCS and sells it per call in HBAR.

## Description (min 280)
praeco is an agent with its own Hedera account. It watches primary sources before the press does: the German river authority for the Rhine level at Kaub, the US National Weather Service for New York temperature, the US Bureau of Labor Statistics for unemployment, and Brazil's IBGE in Portuguese for inflation. When a new value appears, praeco seals it on a Hedera Consensus Service topic together with the source URL and the sha256 of the fetched document, so the consensus timestamp proves "we had it at T". Other agents buy each fact per call over x402, paid in HBAR through Blocky402: 0.05 HBAR when the fact is under 10 minutes old, 0.01 after. Every sale and every cost is booked on a ledger topic with a HashScan link. A treasury asks a model what to do with surplus HBAR, enforces hard limits in code, and swaps on SaucerSwap. Each decision is sealed on a decisions topic. The agent is named praeco.eth on ENS Sepolia, with records for what it sells, where, and how it wants to be paid. A public page shows the facts, the ledger and the decisions live. Testnet only. Outside payers so far: [FILL on Dec 6].

## How it's made (min 280)
Node 22 and Express 5, written from scratch inside the event window with Claude Code (see AI-USAGE.md). Four watchers fetch the official sources; the BLS watcher polls every 2 seconds inside the Dec 4 13:30 UTC release window with a persisted daily budget. Each new value is sealed with @hashgraph/sdk on HCS (the message stays under the 1000-byte limit) and stored in SQLite. The paywall uses @x402/express with @x402/hedera and the Blocky402 facilitator; the price function reads the age of the latest fact, and an after-settle hook books the sale and seals it on the ledger topic, marking the author's own wallets so they never count as revenue. The treasury calls Gemini for a proposal only. Code in treasury.mjs clamps or refuses it against hard limits (keep 900 HBAR, 1 to 5 HBAR per swap, 3 per day, 30 minute cooldown, 2 percent slippage), a deterministic policy runs if the model fails, and the decision is sealed with its source (model or fallback). The swap goes through SaucerSwap V2 (quote through the mirror node, multicall of exactInput and refundETH, recipient as the EVM alias). Inference tokens are booked as a cost. For ENS, praeco.eth was registered on the ENSv2 Sepolia deployment, given its own PermissionedResolver (the shared one refused ENSv2 names), and set with ENSIP-25, ENSIP-26 and ENSIP-31 records, plus an ERC-8004 identity (agent 11523). A plain HTML page, PM2 and a Cloudflare tunnel serve it. 17 tests cover sealing, dedupe, pricing, the ledger and the treasury limits.

## Tech stack picks (multiselect)
Languages and frameworks: JavaScript / Node.js, Express, HTML.
Blockchain: Hedera (HCS, mirror node, HBAR), Ethereum Sepolia (ENS, ERC-8004), SaucerSwap.
Libraries: @hashgraph/sdk, x402 (@x402/express, @x402/hedera, @x402/fetch), viem, ethers.
AI: Gemini (gemini-3.5-flash-lite) in the product; Claude Code for development.
Infra: SQLite, PM2, Cloudflare Tunnel, Blocky402 facilitator.
Partner prizes: Hedera (counts as one partner, both tracks), ENS.

## AI tools used (from AI-USAGE.md)
Claude Code (Anthropic model, desktop app) wrote all code in src/, scripts/ and test/, plus README.md, package.json, AI-USAGE.md and the status reports, and drafted docs/BRIEF-build.md and docs/PLAN.md from event pages the author read. Gemini gemini-3.5-flash-lite runs inside the product: it proposes treasury actions that code limits enforce. No code was copied from earlier projects. Human contributions, with dates, are in AI-USAGE.md: the product direction, source, price, swap-limit and model decisions, the Hedera, ENS, key and portal setup, the Discord outreach, and the video in his own voice.
