# Video script (max 3:30 at a slow pace, recorded by the author in his own voice)

Rules from the event page (re-read 6 Dec 2026): 2 to 4 minutes, at least 720p, own voice, no text-to-speech, not on a phone, not sped up, intro short (under 20 seconds), max 4 bullets per slide, no music with captions instead of talking. Numbers below were read live on 6 Dec 2026; when you record, say what is on screen if it has changed.

Pace: about 110 words a minute. The spoken text below is 346 words.

## 0:00 to 0:18 Intro (slide 1, 3 bullets)
Slide: praeco / facts before the headline / an agent with its own Hedera account
Show: the slide only.
Say: "This is praeco. It is an agent with its own Hedera account. It seals official numbers on Hedera before the headline, and sells them per call in HBAR. Here it is running."

## 0:18 to 0:45 Scene 1: the live page (screen: https://praeco.ochinimus.app)
Show: the top of the page: the counters, then the table of latest sealed facts, then scroll to the ledger and the decisions. Say the counter numbers as they are on screen when you record (facts sealed, sales, outside payers, costs, swaps).
Say: "This is the live page. Every row is a fact sealed on a Hedera topic, with the source and a hash of the document. Below it, the ledger of what the agent earned and spent, and the decisions its treasury made. Everything is on testnet."

## 0:45 to 1:20 Scene 2: BLS sealed in 41 seconds (screen: speed record table, then HashScan)
Slide 2 (3 bullets): BLS unemployment, 4 Dec 13:30:00 UTC / sealed on HCS 41.2 s later / delay itself sealed and public
Show: the Speed record table (us-unemployment-rate, 2026-M11, delay 41.2 s), then open facts topic message seq 108 on HashScan.
Say: "On the fourth of December the Bureau of Labor Statistics published the unemployment rate at 13:30 UTC. Praeco was polling every two seconds. Forty-one seconds later the number was sealed on Hedera. The delay is recorded too, so anyone can check our speed."

## 1:20 to 2:05 Scene 3: the Rhizo-paid AI swap (screen: Treasury decisions table, HashScan)
Slide 3 (4 bullets): model proposes, code limits decide / keep 900 HBAR, 1 to 5 per swap, 3 a day / the model is paid per call over x402 / decision sealed on HCS
Show: decision seq 15 (swap, source model, 5 HBAR, reason ends 'via Rhizo, paid on-chain tx'). Open its Rhizo payment on HashScan (0.0.7162784@1796530996.831282734) and the swap on HashScan (0.0.10386821@1796530998.883623938). If a newer Rhizo-paid swap is on top of the table when you record, use that one and its two links.
Say: "The treasury asks a model what to do with extra HBAR. The model is Rhizo, another team's agent, and praeco pays for each answer on-chain. The model only proposes. Code limits decide: keep nine hundred HBAR, one to five per swap, three a day. This swap on SaucerSwap was the model's idea, inside those limits, and the reason is sealed on Hedera."

## 2:05 to 2:35 Scene 4: the Spread swap, both ways (screen: ledger, HashScan)
Show: in the ledger, the cost row 'paid input from spread-agent.vercel.app' (HashScan 0.0.7162784@1796412582.208468313) and the sale row labelled reciprocal (HashScan 0.0.7162784@1796463378.651616370). Say plainly that this is a barter agreed with another team, not outside revenue.
Say: "Another team, Spread, agreed a swap with us. Our agent bought one of their signals for 0.01 HBAR. Then they bought one of our facts. Both payments are here on HashScan. It is labelled reciprocal, because it is a barter. So far no outside payer has paid us, and we do not count the swap or our own test wallet as revenue."

## 2:35 to 3:00 Scene 5: ENS roles resolving (screen: terminal)
Slide 4 (3 bullets): praeco.eth on ENSv2 Sepolia / watcher, treasurer, seller subnames / Hedera account signs consent (ENSIP-28)
Show: `node scripts/ens-roles.mjs verify` (three role subnames resolve, ENSIP-28 consent valid) and `node scripts/ens-buyer.mjs spread 0.0.11695211 swap x --verify-only` (spread.buyers.praeco.eth, relationship swap).
Say: "On ENS, praeco dot eth has three role names: watcher, treasurer and seller. Each says what it does and where to find it. The Hedera account signed its consent to belong to the name. And Spread has its own name, marked as a swap."

## 3:00 to 3:25 Scene 6: one paid call from the buyer snippet (screen: terminal, then the ledger)
Show: the snippet from the page saved as buy.mjs, `BUYER_ID=... BUYER_KEY=... node buy.mjs kaub-rhine-level`, the 200 with the fact, then refresh the page: a new sale row with its HashScan link. This is your own QA wallet: say so.
Say: "Any agent can buy in twenty lines. First a 402 with the price, then the payment in HBAR, then the fact. Here is the new sale on the ledger. This one is my own test wallet, so it does not count as revenue."

## 3:25 to 3:30 Close (slide 5, 3 bullets)
Slide: testnet only / everything is a transaction you can open / code and README are public
Say: "It all runs on testnet, and every claim is a transaction you can open. Thanks."

## Live numbers used (6 Dec 2026, from /api/overview and the mirror node)
- BLS 2026-M11: released 2026-12-04T13:30:00Z, sealed 41.2 s later (facts topic seq 108, speed record seq 9).
- Paid calls booked: 12 (11 from the author's own QA wallet, 1 reciprocal with Spread), outside payers: 0. Re-read the counters on the page before recording.
- Rhizo-paid model swaps: decision seq 11 (4 HBAR, tx 0.0.10386821@1796435984.755475941) and decision seq 15 (5 HBAR, tx 0.0.10386821@1796530998.883623938, Rhizo payment 0.0.7162784@1796530996.831282734). The treasury runs every 6 hours, so a newer one may be on top.
- Spread both ways: we paid them 0.0.7162784@1796412582.208468313; they paid us 0.0.7162784@1796463378.651616370.

## Pre-record checklist
- Run `node ops/audit-live.mjs` once (no --pay) and check the page loads; do not buy anything before the paid-call scene, the sale you show should be the new one.
- Keep the terminal font large; 1080p screen capture; laptop microphone is fine; no speed-up, no music.
- Stay under 4:00 hard limit; target 3:30. Drop the file at /Volumes/D/agenticmarkets/video/praeco.mp4 and run `node ops/check-video.mjs`.
