# AI usage and human contributions

Rules followed (from the author's message of 2026-12-03, `docs/pastes/`): no code copied from earlier projects; AI-generated files and human contributions listed with dates; all specs, briefs, pastes and reports committed.

## Code provenance
All code in `src/`, `scripts/`, `test/` was written from scratch inside the hackathon window (repo initialised 2026-12-03 after 17:00Z) by Claude Code (Anthropic model, desktop app), directed by the author. No file was copied from earlier projects. The Delphi source-watcher project was used only as know-how (which sources exist); no file was reused. Third-party libraries are installed from npm (`@hashgraph/sdk`, `@x402/*`, `viem`, `express`, `ethers`) and their code is not vendored.

## AI-generated files (Claude Code)
`src/*.mjs`, `scripts/*.mjs`, `test/*.test.mjs`, `README.md`, `package.json`, this file, and the status reports in `docs/reports/`. `docs/BRIEF-build.md` and `docs/PLAN.md` were also drafted by earlier Claude sessions from event pages the author read, then accepted by the author.

## Human contributions (author, GitHub seekdaseek)
| Date | Contribution |
|---|---|
| 2026-12-01 | Chose to drop the lending-guardian idea and go with "facts before the headline" (recorded in docs/PLAN.md). |
| 2026-12-02 | Confirmed attendance, paid the stake, claimed the Hacker Pack, connected Discord; selected the Building from Scratch track. |
| 2026-12-03 | Created the Hedera testnet account 0.0.10386821 on the Hedera portal and wrote its credentials into `.env`. |
| 2026-12-03 | Decided the public hostname praeco.ochinimus.app and instructed the VPS deploy. |
| 2026-12-03 | Decided the rules for this build (docs/pastes/2026-12-03-rules-and-prize-gaps.md): own-account payments, model-decided swap inside hard limits, public page, README scope. |
| 2026-12-03 19:50 (Chisinau) | Decided: (1) paid input by BOTH routes: time-boxed work on the Blocky402 demo-shop executor format, plus a Discord barter offer he posts himself; (2) the treasury model is Gemini (free-tier project key, he created and stored it); (3) swap limits kept as proposed (keep 900 HBAR, 1-5 HBAR per swap, 3 per day, 30 min cooldown, 2% slippage); (4) prices kept (0.05 HBAR fresh, 0.01 HBAR stale, 10 min); (5) sources kept (Kaub, NYC, BLS) plus one local-language source if under 90 min. |
| 2026-12-03 ~19:15 (Chisinau) | Created a free BLS API key and a Gemini key and put both in the VPS .env; funded the agent's ENS address with 0.05 Sepolia ETH; said GO for ENS registration. |
| 2026-12-03 (after 19:50 Chisinau) | Open for the author to do himself: post the Discord offer (docs/discord-barter-offer.md), record the demo video in his own voice, choose the final submission wording. |
| 2026-12-03 20:20 (Chisinau) | Posted the Discord barter offer himself. Decided the GitHub repo stays PRIVATE until Dec 6 (after the audit). |
| 2026-12-04 21:30 (Chisinau) | Decided: (1) pay for model inference through Rhizo (another team's x402 LLM on Hedera testnet, api.rhizo.reza.dev) alongside Gemini, with Gemini as fallback and each inference booked as a cost on the ledger topic; (2) ENS subnames under buyers.praeco.eth for every outside or swap buyer, plus a /buyers page; (3) seal the publish-to-seal delay for every release (BLS first, 41 s on Dec 4) and show it on the page; (4) a /docs page; (5) swap sales labeled reciprocal, separate from outside. Also agreed the Spread barter in Discord: the agent buys one Spread signal (0.01 HBAR), Spread buys one praeco fact. |
| 2026-12-04 21:40 (Chisinau) | Decided: (1) /agent-guide (markdown, generated live) plus /llms.txt and the same file in the repo so agents discover us without a human; (2) a small MCP server (praeco-mcp) with buy_fact and list_facts that pays via x402; (3) accept USDC on Hedera testnet next to HBAR if Blocky402 supports it for our route in under 1 hour; (4) README and description lead with the edge: official sources sealed within seconds (BLS 41 s), local-language readers, public speed record; name @x402/core, @x402/hedera, @x402/fetch and Blocky402. Order: Spread barter, Rhizo inference, then these. |
| 2026-12-04 (Chisinau, evening) | Relayed from Discord: Rhizo's builder confirmed the testnet inference route (HBAR or USDC); decided to use the testnet route, pay per call, log each call as a cost with its HashScan link, and label a Rhizo purchase of a praeco fact as reciprocal. Posted in Discord himself and agreed the Spread barter. |
| 2026-12-05 (Chisinau, morning) | Brief D-1: booked Spread's purchase as a reciprocal sale and gave Spread the subname spread.buyers.praeco.eth (relationship swap); asked to check the decisions topic and the Rhizo retry; chose the ENS additions (role subnames watcher/treasurer/seller, ENSIP-28 owned account with signed consent, Enhanced Access Control for the agent's own text records); asked for a finalist-style submission text with measured numbers and plain limits, and fresh screenshots. |
| 2026-12-06 (Chisinau, morning) | Brief FINAL DAY: ordered the final audit (history secret scan, hostile inputs, live endpoints, ledger vs mirror, ENS resolution), the repo going public only after a clean scan, live numbers in the video script and form, the video scene list (live page, BLS 41 s, Rhizo-paid swap, Spread both ways, ENS roles, one paid call) and a check of the video file. Records the video in his own voice. |
| open | Product decisions still to be made by the author are listed in REPORT-d1.md; entries land here when made. |
