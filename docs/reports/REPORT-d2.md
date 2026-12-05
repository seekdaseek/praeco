# REPORT D2 — started 2026-12-03 ~18:30Z (testnet)
## Outside payers (payers that are not the author's wallets)
Watcher: VPS cron every 5 min runs ops/outsiders.mjs, appending new foreign payers to /opt/praeco/state/outsiders.md with a HashScan link; I copy them here when I check. Own wallets excluded: 0.0.10386821, QA 0.0.11716305, 0.0.10387590.
- As of 18:30Z: 0 outside payers, 3 sales (all QA wallet). Discord offer posted by the author at 20:20 Chisinau (= 18:20Z).
(entries below, one per payment: time, payer, item, amount, HashScan link)

## Repo visibility
- Public for about one minute at ~18:22Z (I acted on the earlier "make public now"; the later message said private until Dec 6). Set back to PRIVATE at 18:23Z; unauthenticated web and API return 404 afterwards. History was scanned before: no keys, no legal name, no gmail/proton. Anyone who cloned in that minute keeps a copy. Make public only on Dec 6 after the audit.
- The last local commits are NOT pushed (a push command was blocked by the permission classifier); origin/main is at the earlier push.

## BLS Dec 4 13:30Z delay check
- The server logs every in-window poll to state/window.log; a cron at 13:52Z Dec 4 writes state/bls-delay.txt (ops/bls-delay.mjs: first sighting, HCS consensus time, delay vs 13:30:00Z). Not measured yet.
- Page buyer snippet: live on https://praeco.ochinimus.app (run verbatim against the live site with the QA buyer first: 200).

## D2 prep, 2026-12-03 ~20:40 Chisinau
- Assets in assets/: logo.svg + logo.png (512x512), banner.html + banner.png (1600x900), screenshot-1-facts.png, screenshot-2-ledger-decisions.png, screenshot-3-buy-snippet.png (taken from the live page, 1040 px wide crops), tech-stack.md. Dimension requirements of the ETHGlobal form are UNVERIFIED; I chose these sizes. Retake the screenshots on Dec 6 so they show the BLS row and any outside payer.
- docs/video-script.md: about 3:30, intro under 20 s, max 4 bullets per slide, covers BLS seal, model swap on HashScan, ENS resolution, paid call. Two [FILL] values (BLS delay, outside payers). NOT recorded.
- docs/partner-writeups.md: Hedera (one partner) and ENS, code-line links in the final public URL form (work only after the repo is public). Rating and comments are [AUTHOR] fields. Re-check line numbers after any later edit.
- Commits made locally after the push of 9de8cba: logo and banner, tech stack, screenshots, script and write-ups. NOT pushed yet.

## Submission form + Bloxchain, 2026-12-03 evening
- docs/submission-form.md: short 99 chars (max 100), description 1114 and how-it-is-made 1504 (min 280), stack picks, AI-tools text from AI-USAGE.md. Dropdown labels are UNVERIFIED. Outside-payer count is a [FILL] for Dec 6.
- BRIEF-build.md on disk has NO "SUBMISSION FORM" section (76 lines, ends at Status); I worked from the pasted message only.
- Bloxchain: SKIPPED. Read live from the official README (github.com/PracticalParticle/Bloxchain-Protocol): supported testnets are Sepolia, Base Sepolia, Optimism Sepolia, Arbitrum Sepolia, Arc Testnet, Robinhood Testnet; Hedera is not listed (0 mentions). Sepolia is supported, but the treasury and its swap live on Hedera testnet, so a Sepolia governed account cannot govern them. I did not check docs.bloxchain.app beyond HTTP 200.
- PUSH BLOCKED: `git push origin main` was denied twice by the permission classifier even with the author's explicit request. 7 commits are local only after 9de8cba.

## Status 2026-12-03 ~18:45Z
- Push confirmed by the author (origin/main equals local main before this commit). docs/BRIEF-build.md replaced with the 10,511-byte brief and committed.
- Outside payers: 0. VPS /opt/praeco/state/outsiders.md is empty or absent; praeco and praeco-tunnel online, restarts 0; 2 praeco crons present.
- Hostile probe of live site done (details in docs/audit-checklist-d3.md section 4): HEAD does not bypass the 402, bad methods 404, traversal 400, secrets paths 404.
- docs/audit-checklist-d3.md written (8 sections). Not run yet.
- BLS Dec 4 13:30Z: bls-delay cron set for 13:52Z; I read state/bls-delay.txt and window.log after that and record the delay here. Not measured yet.

## Dec 4 evening: BLS, Spread, Rhizo and additions (clock: server date Dec 4 ~19:30-20:00Z)
**BLS (measured, from the VPS state/bls-delay.txt):** value 4 (%), source id 2026-M11, first fetch 13:30:39.6Z (39.6 s after 13:30:00Z), HCS consensus 1796391041.179213199 = **41.2 s** after release, within 60 s: true. window.log: 553 polls 13:29:55-13:49:58Z, the early ones returned HTTP 503 from api.bls.gov and the keyed budget was reported spent at the end. The 41.2 s is measured against the nominal 13:30:00Z; how much of it is the BLS API publishing lag is not separable from our side. Sealed on the decisions topic as a speed record (seq 9, marked computed-later); the page shows it.

**Spread barter (cost side done, revenue side waiting):**
- Their 402 (read live): hedera:testnet, asset 0.0.0 (HBAR), exact scheme, amount 1,000,000 tinybar = 0.01 HBAR, payTo 0.0.11695211, feePayer 0.0.7162784 (Blocky402). Plain HBAR via Blocky402: yes.
- Allowlisted spread-agent.vercel.app with a 0.05 HBAR cap, pre-flight quote check before signing. The agent bought one signal from the VPS. Mirror node: SUCCESS, 0.0.10386821 -1,000,000 tinybar, 0.0.11695211 +1,000,000. Booked as input cost, ledger topic message 10.
- HashScan (cost): https://hashscan.io/testnet/transaction/0.0.7162784-1796412582-208468313
- Ledger HCS message: https://hashscan.io/testnet/topic/0.0.11716280/message/10
- Their purchase of a praeco fact: NOT yet seen (outsiders.md empty, 0 outside payers). Spread's buyer account is unknown; I set RECIPROCAL_ACCOUNTS on the VPS to 0.0.11695211 (their payTo) and 0.0.11716689 (Rhizo's payTo) on the assumption that each team buys from the same account it is paid on. UNVERIFIED: confirm the payer id when the first purchase lands; a wrong guess would show that buyer as `outside`.

**Rhizo inference (paid on-chain, verified):**
- Their testnet offers include HBAR (6,531,856 tinybar = 0.0653 HBAR per call). The first attempt failed because a default client takes the first offer (USDC, our account holds none) and got `invalid_exact_hedera_payload_preflight_failed`; fixed with a client policy that keeps only HBAR offers. Rhizo's upstream then answered 502 / 429 (free model capacity) with no payment taken (no transfer on the mirror node); a later call succeeded.
- Paid call: mirror node SUCCESS, 0.0.10386821 -6,531,856, 0.0.11716689 +6,531,856. HashScan: https://hashscan.io/testnet/transaction/0.0.7162784-1796412950-642374151. Booked as an `inference` cost with payTo in the note.
- Note: the builder said Rhizo serves "the same Gemini model". Their /v1/models lists google/gemini-3.5-flash-lite as mainnet-only; on testnet the models are nvidia/nemotron-3-super-120b, nvidia/nemotron-3.5-bolt, nvidia/minimax-m3.1-flash and poolside/laguna-xs-2.1. We use nemotron-3.5-bolt on testnet.
- Treasury order is now Rhizo (paid) -> Gemini -> fixed policy, switch RHIZO_ENABLED=1 on the VPS. Safety (his rules): the prompt carries only public numbers (balance, swaps, quote; no keys, no .env, no sold fact values), the reply is sanitised and every hard limit still applies in code, per-call cap 0.1 HBAR plus 8 calls/day, Rhizo refused unless the network is testnet. A paid call also books its cost if the call fails after settlement.
- A live treasury decision that used Rhizo: see the entry at the end of this section.

**Added this evening (all deployed, tests green: 26):**
- Speed record on the page and on the decisions topic for every scheduled release (src/speed.mjs).
- /agent-guide (markdown, generated live from state, the snippet is taken from the page), /llms.txt, /docs page, docs/agent-guide.md in the repo.
- /buyers page and /api/buyers; ENS subnames under buyers.praeco.eth (scripts/ens-buyer.mjs, ens-sync-buyers.mjs). Proven on Sepolia with a test subname for the QA wallet (qa-test.buyers.praeco.eth, relationship=own) resolved through UniversalResolverV2. These are not separately registered ENSv2 names: they resolve through the parent's own resolver. No outside buyer exists yet, so no real buyer subname.
- Sales are labelled own / reciprocal / outside, counted apart.
- USDC offer 0.0.429274 listed second after HBAR on every route (fresh 10,000 / stale 2,000 atomic = $0.01 / $0.002, placeholder prices for him to set). Blocky402 /supported lists hedera:testnet exact; Rhizo already takes this token through it. The agent account is associated with the token (tx 0.0.10386821@1796413352.556785884). **USDC payment end to end: UNTESTED** (no account of ours holds 0.0.429274; fund the QA buyer 0.0.11716305 from the Circle faucet to test). The HBAR path was re-tested after the change: 200.
- praeco-mcp (mcp/): list_facts, buy_fact. Executed through an MCP client: tools listed, catalog returned, bad item refused, one paid call 200 with tx 0.0.7162784@1796413450.158241324.
- README now leads with the 41 s BLS seal, local-language sources and the speed record, and names @x402/core, @x402/hedera, @x402/fetch and Blocky402.
- Decisions recorded in AI-USAGE.md (21:30 and 21:40 Chisinau, and the Rhizo/Spread agreements).
- Deploy state: all of the above runs on the VPS (pm2 delete+start). Local commits are NOT pushed (a push needs his terminal).

### Live treasury decision paid through Rhizo (Dec 4, 19:54Z), run once at his request
- Decision on the decisions topic 0.0.11716281, sequence 10, consensus 1796414058.258606041: act=hold, **src=model**, reason "maximum number of swaps for today has already been reached. [via Rhizo, paid on-chain tx 0.0.7162784@1796414050.055439774]". Message: https://hashscan.io/testnet/topic/0.0.11716281/message/10
- Rhizo payment HashScan: https://hashscan.io/testnet/transaction/0.0.7162784-1796414050-055439774 (mirror node: SUCCESS, 0.0.10386821 -6,531,856 tinybar, 0.0.11716689 +6,531,856).
- Cost on the ledger topic 0.0.11716280, sequence 15 (inference, 0.06531856 HBAR, payTo 0.0.11716689): https://hashscan.io/testnet/topic/0.0.11716280/message/15
- The model chose hold, so no swap this time. I did not check whether its stated reason (daily swap cap) matches the stored swap count; the hard limits in code are independent of it. Nothing more is run by hand: the 6-hourly timer takes over (Rhizo, then Gemini, then the fixed policy).
- nomen is stopped on purpose (RAM); left stopped.

### Check of decision seq 10's reason against the stored swap count (Dec 4, after the run)
- The model's reason ("maximum number of swaps for today has already been reached") was **correct, no prompt fix needed.** Stored swaps with a tx on Dec 4 UTC: 3 (decision 4 at 00:26:22Z, decision 7 at 18:26:22Z, decision 8 at 19:31:32Z) = LIMITS.maxSwapsPerDay 3. The rolling 24 h count at 19:54:12Z, which is what the code passes to the model as `swapsToday`, was also 3. (Source: VPS state/praeco.db, decisions table.)
- Wording to remember: `swapsToday` is a rolling 24 h count, not the UTC calendar day. Both agree today; they differ just after midnight UTC.
- Plan for the video swap (Dec 5, before 12:00Z): the rolling window drops the 00:26 swap after 00:26:22Z on Dec 5, so the count becomes 2 and a swap is allowed from then on (the 18:26 and 19:31 swaps age out on the evening of Dec 5). The 6-hourly timer fires at about 00:26, 06:26, 12:26 and 18:26Z and asks Rhizo first, so the 06:26Z run can produce it. The model may still choose hold; balance was 944.29 HBAR (keep 900), so up to 5 HBAR per swap is within limits. To retry by hand (each try pays Rhizo 0.0653 HBAR, 30 min cooldown after a swap):
  `ssh solwatch 'cd /opt/praeco && node --no-warnings scripts/treasury-once.mjs'`
  Done when the decisions table on https://praeco.ochinimus.app shows a row with action swap, by model, reason ending "via Rhizo, paid on-chain tx ...", and a HashScan swap tx. Not done yet.

### Bounded Dec 5 retry for the Rhizo-paid model swap (installed Dec 4 ~19:59Z, VPS crontab)
- Crontab backed up first: /opt/backups/crontab-pre-rhizo-retry-20261204T195947Z.txt (42 lines). Now 47 lines: the 42 plus 5 retry lines tagged `# praeco-rhizo-retry`, server time is UTC.
- Slots on Dec 5: 07:10, 08:10, 09:10, 10:10 and 11:00Z (the last one runs with `--last`). Each run (ops/rhizo-swap-retry.mjs, under flock and a 150 s timeout) first checks the decisions table for a swap since Dec 5 00:00Z with src=model, a tx and "via Rhizo" in the reason; if none it runs ONE treasury decision (Rhizo first, 0.0653 HBAR per try, max 5 tries = about 0.33 HBAR) and re-checks. On success, or on the last slot, it removes its own cron lines. Log: /opt/praeco/state/rhizo-retry.log.
- The 6-hourly timer (about 06:26Z) may already produce the swap before the first slot; then the 07:10 run logs "already done" and removes the lines without spending anything.
- Tested: the success predicate and the line removal in unit tests (27 green), the script syntax on the VPS, and `stripRetryLines` against the real crontab (would remove exactly the 5 lines, keeps the other 42). NOT run live: a real run would pay Rhizo and may swap.
- Manual removal if needed: `ssh solwatch 'crontab -l | grep -v praeco-rhizo-retry | crontab -'`. Check on Dec 5 afterwards that `crontab -l | grep -c praeco-rhizo-retry` prints 0.

## D-1 brief, 2026-12-05 ~12:30 Chisinau
- (1) Spread's 0.01 HBAR purchase was ALREADY booked by the server at 09:36Z as sale ledger seq 18, rel=reciprocal (mirror: SUCCESS, 0.0.11695211 -> 0.0.10386821). spread.buyers.praeco.eth written with relationship=swap (read back via UniversalResolverV2). Label map spread/rhizo added to src/buyers.mjs.
- (2) Decisions topic: mirror shows seq 1-12 (checked seq 9-12 messages); nothing was missing, the 3-message view was a first page. No fix needed.
- (3) Rhizo-paid model SWAP already landed: decision seq 11 (01:59Z), swap tx 0.0.10386821@1796435984.755475941 SUCCESS; seq 12 (07:59Z) was a hold after Rhizo HTTP 502 then Gemini. Retry cron lines removed by the script at 07:10Z ("already done"); `crontab -l | grep -c praeco-rhizo-retry` = 0.
- (4) ENS: watcher/treasurer/seller.praeco.eth records, ENSIP-28 accounts[296] + consent (signature valid, key = Hedera account's ECDSA key), EAC runtime key limited to `latest-fact` (allowed write ok; `description` and `accounts[296]` revert EACUnauthorizedAccountRoles). scripts/ens-roles.mjs; README states what EAC does not cover. ENSIP-28 is a draft spec.
- Found by a fresh-clone run: loadEnv crashed without .env and the budget file was not created without state/ (3 tests failed); fixed, 27 pass locally, 26 + 1 skipped on a fresh clone. Fresh clone to a running page 9 s.
- (5) docs/submission-form.md rewritten; ops/verify-payments.mjs re-checks 16 txs on the mirror node (0 not SUCCESS). (6) 3 screenshots retaken. Deployed to the VPS, /health 200.
- Open: 0 outside payers; USDC rail UNTESTED; Spread's buyer account assumed = 0.0.11695211 (matches the payment); audit Dec 6.
