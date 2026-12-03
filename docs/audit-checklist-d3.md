# Dec 6 audit checklist (finish by 12:00Z, before the video; repo goes public only after it passes)

Each line: what to run, the pass condition. Mark PASS or FAIL with the observed output in REPORT-d3.md. Anything not run is UNTESTED.

## 1. Rules re-read (live)
- [ ] Open ethglobal.com/events/agenticmarkets/info/details and the prizes page in the author's browser. Diff against docs/BRIEF-build.md sections BINDING EVENT RULES and SUBMISSION FORM. Pass: no changed rule, or every change is handled and logged.
- [ ] Video limits: 2 to 4 min, 720p+, own voice, not sped up, intro under 20 s, max 4 bullets per slide (docs/video-script.md).
- [ ] Submission type "Partner Prizes only", max 3 partners (Hedera counts once, ENS). Per-partner fields filled from docs/partner-writeups.md; code links resolve once public.

## 2. Repo hygiene and provenance
- [ ] Fresh clone: `git clone https://github.com/seekdaseek/praeco.git <empty scratch dir>`, then `npm ci && npm test`. Pass: 17+ tests, 0 fail, no .env needed.
- [ ] `git log --format='%an <%ae>%n%cn <%ce>' | sort -u` shows only the seekdaseek noreply identity. `git log --format=%B | grep -i 'co-authored\|generated with'` is empty.
- [ ] Commit history spans the window (first commit after 2026-12-03T17:00Z) with many small commits. `git log --format='%ad' --date=iso | tail -1`.
- [ ] Secret scan of the whole history: for each key name in .env, a length-only check that no value appears (`git log -p` piped through a literal-value grep built from the VPS .env without printing it; first test the grep on a known-positive string, G1). Also no legal name, no gmail or proton address.
- [ ] AI-USAGE.md lists AI-generated files and dated human contributions; docs/ holds the brief, PLAN, every paste, every report, discord offer, submission-form, video script, write-ups.
- [ ] README: setup, architecture, economic model, how the agent decides; every claim run or marked UNTESTED; buyer snippet equals the page snippet.

## 3. Live endpoints (from outside the VPS)
- [ ] `/` 200 and renders facts, ledger, decisions; `/health` 200; `/catalog` 200; `/ledger` 200; `/api/overview` 200; `/.well-known/agent-card.json` and `/agent.json` 200.
- [ ] `/fact/<each watcher>` returns 402 with a `payment-required` header; base64-decode it: network hedera:testnet, asset 0.0.0, payTo 0.0.10386821, amount 5000000 (fresh) or 1000000 (stale) tinybar.
- [ ] Paid call with the QA buyer: `BUYER_ID=... BUYER_KEY=... node scripts/buy.mjs kaub-rhine-level` returns 200 with the fact; the sale shows on /ledger with a HashScan link.
- [ ] The README/page snippet, copied verbatim into an empty dir with `npm i`, returns 200 (not just scripts/buy.mjs).
- [ ] PM2: praeco and praeco-tunnel online, restarts 0 or explained; MemAvailable noted.

## 4. Hostile inputs (measured Dec 3 against the live site; rerun)
Baseline Dec 3: GET and HEAD on /fact/kaub-rhine-level = 402 (no HEAD bypass); POST, PUT, DELETE = 404; OPTIONS = 200; /fact/nope = 404; /fact/..%2f..%2fetc%2fpasswd = 400; trailing slash, upper-case and query string = 402; /.env, /src/app.mjs, /state/outsiders.md = 404.
- [ ] Rerun the same set; add a 10 kB path, a header with a forged `payment-signature` (expect 402 or 400, never 200), a replayed real payment header (expect refusal, no second fact served), an oversized `payment-signature`, and a malformed base64 header.
- [ ] Spend guard: the client in the snippet refuses a price above its cap (0.5 HBAR).
- [ ] Treasury: `node scripts/treasury-once.mjs --dry` never exceeds LIMITS; hostile model reply (test in test/treasury.test.mjs) is clamped.
- [ ] The page renders values with textContent only (grep public/index.html for innerHTML: expect none).

## 5. Ledger vs HashScan
- [ ] For every row on /ledger, open the HashScan tx link; amount, payer and payee match. Sum revenue and costs from /ledger, compare to the HBAR balance change of 0.0.10386821 on the mirror node (explain the swap amounts and fees).
- [ ] Ledger topic 0.0.11716280: message count equals the sales and cost rows booked. Decisions topic 0.0.11716281: each decision row's HCS # exists and its reason sha matches.
- [ ] Facts topic 0.0.11716279: for 3 random facts, fetch the HCS message from the mirror node and compare source URL, value and sha256 to the page row; re-fetch the source and compare the sha when the source is static (BLS row from Dec 4).
- [ ] Decision 3 (src=model) swap tx 0.0.10386821@1796321678.186419634 is SUCCESS on HashScan.
- [ ] Outside payers: list only payers not in OWN (0.0.10386821, 0.0.11716305, 0.0.10387590) with HashScan links. If zero, say zero on the page, README and form. Do not claim revenue from own wallets.

## 6. ENS and identity
- [ ] `node scripts/ens-verify.mjs` resolves praeco.eth through UniversalResolverV2: agent-context, agent-endpoint[web], agent-registration[...][11523], payment-preference 0x0001000002012800, addr(60), addr(Hedera coin type). Values equal what the live site serves (no hard-coded mismatch).
- [ ] ERC-8004: tokenURI of agent 11523 on 0x8004A818BFB912233c491871b3d84c89A494BD9e returns the live /.well-known/agent-card.json URL; the card's registrations entry matches.
- [ ] Live demo link in the form is https://praeco.ochinimus.app and answers from outside.

## 7. Dec 4 BLS (feeds sections 3 and 5)
- [ ] state/bls-delay.txt on the VPS and state/window.log: first sighting time, HCS consensus time, delay vs 13:30:00Z. Record in REPORT-d2.md. Pass target: sealed within 60 s; if not, state the real number everywhere (video, description).

## 8. Before submitting
- [ ] Make the repo public only after sections 1 to 7 pass. Re-run section 2's secret scan on the public clone.
- [ ] Retake the 3 screenshots (BLS row, any outside payer); fill the [FILL] values in video-script, submission-form, partner-writeups.
- [ ] Submit by 17:00Z (19:00 Chisinau); do not leave it for the last hour.
