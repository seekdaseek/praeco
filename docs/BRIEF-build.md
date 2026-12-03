# BRIEF — AGENTIC MARKETS build chat (ETHGlobal Agentic Markets, async)

Written Dec 2 2026 ~07:10Z from the live event + prizes pages (read in his Brave that morning). Read /Volumes/D/agenticmarkets/PLAN.md (REVISED Dec 1 section) first. Lending is KILLED, do not build it.

## Hard dates (Chisinau = UTC+2)
- Hacking starts Thu Dec 3 19:00 (17:00Z). No project code before that.
- SUBMIT by Sun Dec 6 19:00 (17:00Z). Judging round 1 async from Dec 6 22:00. Closing Dec 10.
- Budget: his Claude Pro week resets Sunday. Build lean: deterministic code, few long runs, no re-reading whole repos, no screenshots loops. Video LAST.

## Rule change this event (read live)
Existing code is welcomed: tracks are From Scratch, Extend Open Source, Ship a Feature (private to public). Max 3 partner SDKs/prizes. Continuity-only prizes exist (Built on Hedera $1K split, Uniswap $2K) but we do not depend on them.

## Product: "facts before the headline" (working name: praeco)
An agent with its own Hedera account that:
1. Watches primary sources (stat offices in local language, regulator dockets, official results). TRACK = BUILDING FROM SCRATCH (select it on the dashboard first): the dashboard says you are only eligible for the prizes of the track you pick, and the prizes page marks only Built on Hedera $1K and Uniswap $2K as Continuity-only, so Most Profitable, Smartest DeFi and ENS sit with From Scratch. That means an EMPTY repo, git init after Dec 3 17:00Z. Use the delphi miner (/opt/delphi-agent/evidence/miner) only as know-how (which sources, release calendars, parsing pitfalls); write the watchers fresh, do not copy files.
2. Seals each new value on HCS (topic message: source URL, value, sha256 of the fetched document, fetch timestamp). The HCS consensus timestamp is the product: provable "we had it at T".
3. Sells each fact per call over x402 via Blocky402 (HBAR or USDC on Hedera) to agents that trade prediction markets. Price adapts: fresh (< 10 min) costs more, stale costs less.
4. Pays its own inputs from earnings: model inference (only for parsing ambiguous pages, deterministic first) and any paid data. Books: revenue/cost ledger published to a second HCS topic, every tx on HashScan.
5. Treasury: when HBAR balance passes a threshold it swaps on SaucerSwap to USDC (the DeFi action that makes Smartest DeFi possible), with spend limits and a decision log on HCS.

Crowded defaults to avoid: LLM news trader reading headlines; generic x402 data gateway. Our difference: primary sources before the press, sealed timestamps, local-language parsing.

## Prizes we target (3 partners max)
1. Hedera Most Profitable Agent ($4K/2K/1K). Gates: own Hedera account that earns AND spends; at least one payment for work and one paid input; revenue from counterparties OTHER than him (his wallets do not count); ledger viewable on HashScan; public repo with README covering setup, architecture, economic model; demo video max 5 min. Extra: mainnet with real revenue, revenue from other teams' agents, ledger on HCS, discoverable via directory, HCS-14 or ERC-8004 identity.
2. Hedera Smartest DeFi Agent (same partner, $4K/2K/1K). Gate: AI decides and executes at least one DeFi action on Hedera (the SaucerSwap treasury swap). Extra: live data, guardrails/spend limits, HCS audit trail, pays for its own data via x402.
3. ENS Best Integration of AI Agents with ENSv2 ($2K/1.5K/1K/500). Gates: agent name registered on Sepolia or Mainnet and resolving; ENS must clearly improve identity/discoverability; no hard-coded values; LIVE demo link required (video alone fails). Use ENSIP-25 (registry verification), ENSIP-26 agent text records (what it sells, x402 endpoint, HCS topic ids), ENSIP-31 payment preferences (HBAR/USDC on Hedera).
Uniswap is NOT targeted (no Uniswap on Hedera; SaucerSwap is not Uniswap). Tachi not targeted.

## The hardest gate: outside revenue
Plan it from hour one:
- Post the agent's endpoint, price and ENS name in the event Discord (#find-a-team and the Hedera channel) on Dec 3 evening, offering facts other teams' agents can buy for a few cents.
- Ship a 20-line buyer snippet (curl + Blocky402) in the README so another team can pay in 2 minutes.
- Count only payers that are not his wallets; show them in the ledger with HashScan links.
- If by Dec 5 18:00Z there are zero outside payers, say so to him at once; do not fake it with own wallets.

## Build order (stop at each gate, report)
D0 Dec 3 17:00Z: repo init (public at submit), Hedera testnet account via portal, HCS topics (facts, ledger, decisions), Blocky402 status read live, ENS Sepolia name registered.
D1 Dec 4: 3 watchers ported (pick sources with releases Dec 4-6, check calendars live), HCS sealing, x402 endpoint live behind Cloudflare tunnel on the VPS (check MemAvailable over 1,500 MB before deploy; pm2 delete+start+save, never pm2 restart).
D2 Dec 5: treasury swap on SaucerSwap with limits, ledger topic, ENS text records, buyer snippet, outside-payer push. Mainnet only if testnet path is green and he says yes (he has near-zero funds: HBAR for mainnet must be minimal).
D3 Dec 6 by 12:00Z: Claude's professional audit (rules re-read live, fresh clone, tests, hostile inputs, live endpoints, ledger vs HashScan), then video in HIS voice 2-4 min (max 5 for Hedera), then the five assets (logo, banner, 3 screenshots, video, tech stack) and per-partner fields: write-up, link to the exact code line, rating, feedback.

## Standing rules
- Commits authored as seekdaseek only, never --no-verify, no Co-Authored-By trailers. ETHGlobal requires AI attribution and specs in the repo: put this brief and an AI-USAGE.md in the repo instead of commit trailers.
- Commit through the window, no single big commit.
- No secrets in chat or repo; keys in .env mode 600; check by length/sha only.
- Legal name never in the public repo; org = ochinimus, GitHub = seekdaseek.
- Every claim in README is something run or fetched; mark the rest UNTESTED.
- Report to /Volumes/D/agenticmarkets/REPORT-dN.md after each day, 10 lines max.

## Status
- Dec 2 07:10Z, read live on his dashboard: "You are fully confirmed to attend this event!" Stake done. Hacker Pack claimed, Discord connected.
- Track: Building from Scratch (reasoning above). If the dashboard or prize page shows otherwise when he selects it, stop and report before code.
