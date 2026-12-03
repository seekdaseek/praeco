# REPORT D1 (update 2) — 2026-12-03 ~18:05Z, testnet
- Rules: BRIEF-build.md has NO "BINDING EVENT RULES" section (grep'd); I followed your message, saved verbatim at docs/pastes/. AI-USAGE.md lists AI files + your dated contributions; no code copied from earlier projects.
- LIVE https://praeco.ochinimus.app/ : page of sealed facts (no sold values), ledger, decisions, HashScan links; /fact/* still 402. Visual layout NOT checked (no screenshot taken), data path checked via /api/overview.
- Swap DONE on testnet: SaucerSwap V2, 5 HBAR -> 11.719013 USDC, decision sealed (topic 0.0.11716281 #1, source=fallback). Two earlier attempts reverted (long-zero recipient; fixed with EVM alias).
- Model decision: code + hard limits + fallback tested (15 tests green), live model call UNTESTED: needs ANTHROPIC_API_KEY.
- Paid input: NOT done. Only live Hedera seller (Blocky demo shop) requires a transferExecutor contract authorization I could not verify; module + allowlist built.
- HCS-14/ERC-8004: not attempted. README done (setup, architecture, decisions, economics). Repo 11 commits, not pushed.
YOUR DECISIONS: (1) which paid input: a teammate's agent from Discord, a mainnet USDC seller, or my pursuing the executor format; (2) give me an ANTHROPIC_API_KEY for the VPS .env, or approve the fallback-only story; (3) swap limits now placeholders: keep 900 HBAR, 1-5 HBAR/swap, 3/day, 30 min, 2% slippage; (4) prices 0.05/0.01 HBAR and the 10-min freshness line; (5) sources: keep Kaub/NYC/BLS or swap in local-language ones; (6) BLS key (Dec 4 13:30Z) and Sepolia ETH for ENS.
