# Video script (2 to 4 minutes, recorded by the author in his own voice)

Rules from the event page: 2 to 4 minutes, at least 720p, own voice, no text-to-speech, not on a phone, not sped up, intro under 20 seconds, max 4 bullets per slide. Not recorded yet. Record after the Dec 6 audit.

Fill the two numbers marked [FILL] from the repo before recording: the BLS delay from REPORT-d2.md and the count of outside payers.

## 0:00 to 0:18 Intro (slide 1, 3 bullets)
Slide: praeco / facts before the headline / an agent with its own Hedera account
Say: "This is praeco. It has its own Hedera account. It reads primary sources, seals each value on Hedera with a consensus timestamp, and sells it per call in HBAR. Let me show it working."

## 0:18 to 0:55 The sealed fact (screen: praeco.ochinimus.app, then HashScan)
Slide 2 (4 bullets): watches 4 official sources / seals value + sha256 on HCS / consensus time is the proof / BLS unemployment, Dec 4
Show: page, table "Latest sealed facts". Open the BLS row (us-unemployment-rate), then its HCS message on HashScan.
Say: "On Friday the BLS published the US unemployment rate at 13:30 UTC. Praeco polled every two seconds inside the release window. The number was sealed on Hedera [FILL] seconds after release. The consensus timestamp on HashScan proves we had it at that moment, and the sha256 ties it to the document we fetched."

## 0:55 to 1:35 A paid call (screen: terminal)
Slide 3 (3 bullets): x402 over HTTP 402 / pays in HBAR via Blocky402 / 0.05 HBAR fresh, 0.01 stale
Show: `BUYER_ID=... BUYER_KEY=... node buy.mjs kaub-rhine-level` (the snippet from the page), the 200 response, then the new row in the ledger on the page with its HashScan link.
Say: "Any agent can buy with twenty lines. The first request gets a 402 with the price. The client pays in HBAR, and the answer comes back. The sale lands on the ledger, and the ledger is also a Hedera topic. Fresh facts cost 0.05 HBAR, older ones 0.01. Outside payers so far: [FILL]. My own test wallets are marked and never counted as revenue."

## 1:35 to 2:30 The model-decided swap (screen: Treasury decisions table, HashScan)
Slide 4 (4 bullets): Gemini proposes / limits in code decide / deterministic fallback / decision sealed on HCS
Show: decision 3 (src model, 5 HBAR), its HashScan transaction, the decisions topic message with the reason, and `src/treasury.mjs` LIMITS.
Say: "The treasury asks a model what to do with surplus HBAR. The model only proposes. Hard limits in code decide what may run: keep 900 HBAR, at most 5 HBAR per swap, 3 swaps a day, 30 minute cooldown, 2 percent slippage. If the model fails, a fixed policy takes over, and the decision says which one acted. This swap on SaucerSwap was proposed by the model. The reason is sealed on Hedera, and the inference tokens are booked as a cost."

## 2:30 to 3:10 ENS (screen: terminal, then the ENS records)
Slide 5 (4 bullets): praeco.eth on ENSv2 Sepolia / what it sells and where / payment preference HBAR / linked to ERC-8004 agent 11523
Show: `node scripts/ens-verify.mjs`, output of text records agent-context, agent-endpoint[web], agent-registration, payment-preference.
Say: "The name praeco.eth resolves through the ENSv2 universal resolver. The records say what it sells, the endpoint, the Hedera topics, and that it wants payment in HBAR on Hedera. Another agent can find and pay praeco from the name alone. Nothing here is hard-coded in the page: it reads the same records."

## 3:10 to 3:40 Close (slide 6, 3 bullets)
Slide: testnet today / ledger, facts and decisions all on HCS / repo public, README has setup and economics
Say: "Everything runs on Hedera testnet. Every claim you saw is a transaction you can open. The code and the README are public. Thanks."

## Pre-record checklist
- Pick the BLS row and note the delay from state/bls-delay.txt (REPORT-d2.md).
- Run buy.mjs once before recording so the ledger shows a fresh sale. Say honestly which payers are the author's own.
- 1080p screen capture, laptop microphone is fine, no speed-up, no music.
- Stay under 4:00. The script above reads at about 3:30.
