# AUDIT-final: praeco, 2026-12-06 (read-only checks plus two paid test calls from the author's own QA wallet)

Method: every line was executed and its output observed; anything else is marked UNTESTED. Re-runnable scripts: `ops/audit-live.mjs`, `ops/audit-ledger.mjs`, `ops/verify-payments.mjs`, `ops/check-video.mjs`, `scripts/ens-roles.mjs verify`, `scripts/ens-verify.mjs`. Audited commit: `24f160f` (origin/main) plus the commits that follow it in this change.

## Result: 0 open FAIL. 2 FAILs found and fixed (F1, F2); 3 items UNTESTED (U1-U3) and 2 notes (N1, N2).

## 1. Rules re-read (live, in the author's Chrome)
- PASS ethglobal.com/events/agenticmarkets/info/details re-read at ~11:00Z: deadline Sun Dec 6 12:00 EST (= 17:00Z); video 2 to 4 minutes (auto-rejected otherwise), at least 720p, no speed-up, no TTS or AI voiceover, no phone recording, no music-with-text, intro short, at most 4 bullets per slide; Partner Prizes Only, up to 3 partners, Hedera counts once; Start Fresh, version control with small commits, AI attribution, spec files in the repo. Diff against docs/BRIEF-build.md: no rule changed. One wording is stricter than the brief: reliance on AI alone may now cost "partner prizes or finalist consideration" (brief said partner prizes). AI-USAGE.md already lists the author's dated contributions.
- U1 UNTESTED: the prizes page text did not extract (page body not readable by the tool), so the Hedera and ENS gate lists were not re-diffed today; they are as read on Dec 2 in BRIEF-build.md.
- U2 UNTESTED: the submission form fields themselves (only the author's dashboard shows them).

## 2. Repo hygiene and provenance
- PASS Fresh clone with `gh repo clone seekdaseek/praeco` into an empty directory, `npm ci`, `npm test`: 27 tests, 26 pass, 0 fail, 1 skipped (needs a local `.env`). HEAD of the clone equals local HEAD.
- PASS Identities: `git log --all` shows one identity, seekdaseek `<290621456+seekdaseek@users.noreply.github.com>`. `co-authored|generated with` in all messages: 0.
- PASS Window: first commit 2026-12-03 19:01:23 +0200 (= 17:01:23Z, after the 17:00Z start); 55+ small commits to Dec 5.
- PASS Secret scan of the FULL history (`git log --all -p`): (a) the literal values of every variable in the Mac `.env`, the VPS `.env` and `ens/runtime.key` (11 values of 10+ characters, not printed) were searched with `grep -F -f`. G1: the same scan run on a scratch repo where one of those values was committed and then deleted returned hits (positive control works). Result on the real history: the only matches are 4 values that are public identifiers (3 Hedera account ids and the agent's EVM address); the 7 secret-like values (private keys, API keys) have 0 hits. (b) Key-shaped strings (64-hex, PEM, `AIza`, `sk-`, Bearer, DER key prefixes): the only 64-hex strings outside `ens/` are one transaction hash and SQLite blobs of sealed facts; the rest are ABI/bytecode in the ENS deployment files. (c) Legal name, gmail, proton: 0 hits; the only email string in history is the noreply address. (d) Files ever committed: `state/praeco.db` was committed in two early commits and untracked on Dec 3; it holds sealed public facts and sales, no keys.
- N1 NOTE: the word "Chisinau" appears 39 times in docs and reports (time zone references). It is a city, not a name; history cannot be rewritten after the repo goes public, so this is left as is. Say if you want it removed from the current files.
- PASS README has setup, architecture, economic model, how the agent decides; the buyer snippet on the live page ran verbatim in an empty directory (`npm i` the four packages, run with the QA buyer): HTTP 200 with the fact.

## 3. Live endpoints (from outside the VPS, `ops/audit-live.mjs`, 42 checks first run, 45 with `--pay`)
- PASS 200 with a body: `/`, `/docs`, `/agent-guide`, `/agent-guide.md`, `/llms.txt`, `/buyers`, `/api/buyers`, `/api/overview`, `/health`, `/catalog`, `/ledger`, `/.well-known/agent-card.json`, `/agent.json`.
- PASS `/fact/<each of 4 watchers>`: 402 with a `payment-required` header; decoded: first offer hedera:testnet, asset 0.0.0, payTo 0.0.10386821, amount 1000000 (stale) or 5000000 (fresh), 2 offers (HBAR first, USDC second), no value in the body.
- PASS Paid call with the QA buyer (the snippet client, HBAR-only policy): 200, fact returned, `payment-response` header present; the sale appears on the ledger and on the topic.
- PASS PM2: `praeco` and `praeco-tunnel` online, restarts 0. MemAvailable 1.6 GB. Cron retry lines: 0.

## 4. Hostile inputs (same set as the Dec 3 baseline, plus new ones)
- PASS HEAD 402 (no bypass); POST/PUT/DELETE 404; OPTIONS 200; `/fact/nope` 404; `%2f` and `../` traversal 400/404; trailing slash, upper case, query string 402; `/.env`, `/src/app.mjs`, `/state/outsiders.md`, `/state/praeco.db`, `/ens/runtime.key`, `/package.json`, `/.git/config`, `/topics.json` all 404 with no secret text in the body.
- PASS 10 kB path 404; forged `payment-signature` 402; malformed base64 402; empty header 402; oversized (20 kB) header 431; forged v1 `x-payment` 402. Never 200, never a value in the body.
- PASS Replay: the real payment header captured from the paid call was sent again with a plain client: 402 (refused, new quote). Only one fact was served for one payment.
- PASS Spend guard: a client capped at 1 tinybar refuses the quote ("all payment requirements were filtered out").
- PASS Treasury dry run did not spend (swap count unchanged at 8 afterwards); a hostile model reply is clamped in `test/treasury.test.mjs`.
- PASS No `innerHTML` in `public/*.html` (0 in each of three pages).

## 5. Ledger vs chain (`ops/verify-payments.mjs`, `ops/audit-ledger.mjs`)
- PASS 25 booked transactions (10 sales, 7 paid inputs, 8 swaps) re-read from the mirror node: all SUCCESS, amounts and parties match.
- F1 FAIL, FIXED: the ledger topic held 9 sales while the page counted 8. Cause: the very first test sale (topic seq 1, 2026-12-03T17:09:55Z, tx 0.0.7162784@1796317786.499273101, mirror SUCCESS, 0.05 HBAR from QA wallet 0.0.11716305) was made before the SQLite file was recreated, so it existed on chain but not in the table. Fix: backup of the DB first (`/opt/backups/praeco-db-pre-backfill-20261206.db`), then one row inserted with the topic's own values (n=0). After: topic 9 sales + 14 costs = page 9 + 14 (later +1 own sale from the snippet test).
- PASS Decisions topic: every decision row on the page has its HCS # on the topic and the sha256 of its reason equals the page's hash (14 of 14).
- PASS 3 facts (seq 324, 317, 310) equal their HCS messages (watcher, id, source URL, document sha256).
- PASS Reconciliation: the sum of every mirror-node flow of 0.0.10386821 (461 transactions: transfers in 999.88, topic creation -1.27, account creation -24.58, 364 HCS submits -2.28, token association -2.03, reverted contract calls -0.35, 24 swap contract calls -41.76) equals the current balance 927.6085 HBAR exactly to 4 decimals.
- PASS Outside payers: 0, said so on the page ("0 outside payers"), README and form. Own: 0.0.11716305 (QA, 9 sales). Reciprocal: 0.0.11695211 (Spread). Reciprocal is labelled, never counted as outside.

## 6. ENS and identity
- PASS `scripts/ens-verify.mjs`: description, url, agent-endpoint[web], agent-registration[...][11523], agent-context, payment-preference 0x0001000002012800, addr(60), addr(Hedera 296) all resolve through UniversalResolverV2; they equal what the site serves.
- PASS `scripts/ens-roles.mjs verify`: watcher/treasurer/seller.praeco.eth resolve (endpoint and HCS topic per role); ENSIP-28 `accounts[296]` consent signature valid (EIP-712, recomputed locally), key = the Hedera account's own, expires 2027-12-05.
- PASS `spread.buyers.praeco.eth`: relationship=swap, first-purchase-tx and hedera-account records read back.
- PASS ERC-8004: `tokenURI(11523)` on 0x8004A818BFB912233c491871b3d84c89A494BD9e returns the live `/.well-known/agent-card.json`; the card's registrations entry is agent 11523 on that registry.
- PASS Enhanced Access Control demo: the runtime key writes `latest-fact`, and gets `EACUnauthorizedAccountRoles` on `description` and on `accounts[296]`; ENSIP-28 is a draft spec (README says so).

## 7. BLS Dec 4
- PASS `state/bls-delay.txt`: fetched 13:30:39.6Z, HCS consensus 13:30:41.18Z, 41.2 s after 13:30:00Z release (target under 60 s). Sealed speed record on the decisions topic (seq 9). 553 in-window polls logged.

## 8. Found while auditing, fixed in this change
- F2 FAIL, FIXED (earlier today, found by the fresh clone): without a `.env` the loader crashed and the budget file was not created without `state/`, so 3 tests failed on a fresh clone. Fixed; 27/27 locally, 26 + 1 skipped on a clean clone.
- Partner write-up code links had drifted after edits to `src/app.mjs` and `src/treasury.mjs`; re-anchored to current lines and extended with the ENS role, ENSIP-28 and EAC code. `[FILL]` removed (outside payers: 0). Rating and comments stay `[AUTHOR]` (the author's).
- N2 NOTE (not the repo): the Mac's system volume was 99% full during the audit (my scratch clones with `node_modules` filled it; I deleted only those scratch directories, 1.6 GB then 2.5 GB free). Free more space before recording the video.
- U3 UNTESTED: that README renders and the partner code-line links resolve; that needs the repo to be public. Done after the author makes it public.

## Remaining before submit (author)
1. Make github.com/seekdaseek/praeco public (secret scan clean, see section 2), then I verify README rendering and the line links.
2. Record the video (docs/video-script.md), drop it at `/Volumes/D/agenticmarkets/video/praeco.mp4`, run `node ops/check-video.mjs`.
3. Fill the `[AUTHOR]` rating/comments, paste the form texts from docs/submission-form.md, submit before 17:00Z.
