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

## BINDING EVENT RULES (read live Dec 3 ~17:40Z, ethglobal.com/events/agenticmarkets/info/details)
- From Scratch: all project work starts after the hackathon start. "Any prior project-specific code, designs, or assets are not allowed" unless public libraries or starter kits. Do NOT copy any file from the delphi miner or AgentFeed. Know-how only.
- Version control through the event; large single commits or missing history may be disqualified.
- Repo must show the work was done in-window and clearly separate new vs reused (libraries, starter kits).
- AI: attribution required (which files/parts were AI-generated or assisted). "Submissions that rely entirely on AI without meaningful contributions from team members may not be eligible for partner prizes." So AI-USAGE.md must list HIS real contributions with dates: product direction, the source choices, pricing, the Hedera/ENS/portal setup, reviews and decisions he made, the Discord outreach, the video. Ask him to make the real calls (prices, which sources, the swap limits) and record them as his.
- Spec-driven workflow: include ALL spec files, prompts and planning artifacts in the repo (this brief, PLAN.md, every paste he sent, every REPORT).
- Video: 2 to 4 minutes, hard limit (upload fails otherwise; the Hedera 5-min line is overridden). At least 720p. His own voice, NO text-to-speech or AI voiceover, not recorded on a phone, not sped up, no music-with-captions instead of talking. Intro under 20 s. Max 4 bullets per slide.
- Submission: choose "Partner Prizes Only" (no live judging call). Up to 3 partners; Hedera counts as 1 even with both tracks. Per partner: how we used their tools, feedback, comments.
- Judging criteria (async round): Technicality, Originality, Practicality (usable today), Usability (UI/UX/DX), WOW factor. Give buyers a simple web page that shows the sealed facts, the HashScan links and the ledger live: that is the UX and WOW.
- Deadline Sun Dec 6 12:00 EST = 19:00 Chisinau = 17:00Z. Late not accepted.

## SUBMISSION FORM (project "praeco" created Dec 3 ~18:39Z, read live)
- Details: demo link, short description max 100 chars, description min 280 chars, "How it's made" min 280 chars, GitHub repos (must be public).
- Images: logo square (512x512 is fine), cover 16:9 (1600x900 is fine), screenshots minimum 3.
- Tech stack: multiselects for Ethereum dev tools, networks, languages, web frameworks, databases, design tools, other tech; plus a free-text "how AI tools were used" field (use AI-USAGE.md).
- Track & prizes: submission type "Partner Prizes only"; up to 3 partners; prize selection opens later.
- Optional 3rd partner, NEW on the prizes page: ParticleCS / Bloxchain Protocol, "Best Governed Agentic App" $1,000/$500/$250. Needs @bloxchain/contracts + @bloxchain/sdk with official deployment addresses, at least one governed Account on an officially supported network, public repo with tx links, and the 2-4 min video showing BOTH an allowed and a rejected action enforced on-chain, plus their feedback form. Our treasury guardrails fit the theme. Only do it if Bloxchain supports Hedera testnet or Sepolia AND it fits in 3 hours; otherwise skip.

## Standing rules
- Commits authored as seekdaseek only, never --no-verify, no Co-Authored-By trailers. ETHGlobal requires AI attribution and specs in the repo: put this brief and an AI-USAGE.md in the repo instead of commit trailers.
- Commit through the window, no single big commit.
- No secrets in chat or repo; keys in .env mode 600; check by length/sha only.
- Legal name never in the public repo; org = ochinimus, GitHub = seekdaseek.
- Every claim in README is something run or fetched; mark the rest UNTESTED.
- Report to /Volumes/D/agenticmarkets/REPORT-dN.md after each day, 10 lines max.

## Status
- Dec 2 07:10Z, read live on his dashboard: "You are fully confirmed to attend this event!" Stake done. Hacker Pack claimed, Discord connected.
- Track: Building from Scratch, SELECTED and verified by Claude on his dashboard Dec 3 18:58 Chisinau (survives reload).
- Hedera testnet, read on portal.hedera.com Dec 3 ~17:05Z: agent account 0.0.10386821, key type ECDSA (not ED25519, set HEDERA_KEY_TYPE=ECDSA), EVM 0xc1964db9fba9156d8c2339a96eb00a6fe57c943c, ~979 test HBAR. A second account 0.0.10387590 (~1,000 HBAR) exists: use it ONLY as a test buyer, never count it as revenue (his own wallet).
- .env in praeco/ holds HEDERA_NETWORK, HEDERA_ACCOUNT_ID, HEDERA_KEY_TYPE, HEDERA_PRIVATE_KEY, written by him from his terminal. Verify by length only.
- ENS: generate a fresh agent EOA, key into .env (mode 600), print only the address; he funds it with Sepolia ETH from the Google Cloud faucet; register the name only after funds land and he says go. Never use his personal wallets.
- Commit identity in this repo: 290621456+seekdaseek@users.noreply.github.com (repo-local), name seekdaseek.
- The brief file's mtime 18:30 Chisinau = 16:30Z is local time; it is a planning doc, not project code. Fine. If the dashboard or prize page shows otherwise when he selects it, stop and report before code.
