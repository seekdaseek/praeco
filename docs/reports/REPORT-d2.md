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
