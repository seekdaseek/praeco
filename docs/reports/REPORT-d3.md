# REPORT D3, 2026-12-06 (testnet)
- Audit done, see docs/reports/AUDIT-final.md: 0 open FAIL; 2 found and fixed (first sale missing from the DB, fresh clone failed 3 tests); 3 UNTESTED (prizes page text, form fields, public README/links).
- Secret scan of the full history clean (positive control tested): no key, .env, legal name, gmail or proton string. Safe to make the repo public.
- Ledger = chain: 25 txs SUCCESS, 9 sales + 14 costs on the topic equal the page, balance equals the sum of mirror flows (927.6085 HBAR).
- Hostile inputs: no 200 without payment; replayed payment header refused; spend guard refuses.
- Counters: 10 paid calls (9 own QA, 1 reciprocal Spread), 0 outside payers, 323 facts, 8 swaps (3 Rhizo-paid model swaps), BLS 41.2 s.
- docs/video-script.md rewritten (346 spoken words, about 3:10 plus screen time); [FILL] removed from the script, form and write-ups. [AUTHOR] fields left for you.
- ops/check-video.mjs ready (tested on a good and a bad synthetic file); waits for /Volumes/D/agenticmarkets/video/praeco.mp4.
- Next: you make the repo public, I check README and links; you record; I run the video check.

## Video (6 Dec, after the audit)
- Voice: your REC-20261206120146.m4a, 186.97 s, 7 paragraphs split by silences: 16.18 / 20.83 / 23.42 / 34.93 / 27.28 / 22.31 / 20.82 s. Only the gaps between paragraphs were shortened (each keeps 0.35 s of silence on both sides, 16.28 s removed). No speed change, no music, no TTS.
- Visuals: `node ops/video/render.mjs` builds a silent 1920x1080 30 fps video (5 slides, live captures of the site, 7 HashScan pages, terminal captures of real command output), one scene per paragraph, each scene as long as its paragraph; muxed to `/Volumes/D/agenticmarkets/video/praeco.mp4`.
- `node ops/check-video.mjs`: PASS. 2:51 (170.7 s), 1920x1080 h264, aac audio, no silence of 4 s or more, audio and video lengths equal, 30 fps.
- Not verifiable by tool: that each shot inside a paragraph lines up with the words you said (no transcript tool here; scene boundaries match your paragraphs exactly, shot splits inside a scene are proportional to the script order). Watch it once.
- The capture ran the real buyer script with the QA wallet: 2 extra paid calls (0.05 HBAR each, own, labelled on screen and on the ledger). Sales are now 12 (11 own, 1 reciprocal), outside payers 0.
- Loudness: `node ops/video/normalize.mjs` (two-pass loudnorm, I=-16 LUFS, TP=-1.5, video copied, no speed change). Before: -33.7 LUFS, TP -12.6. After: -16.4 LUFS integrated, mean volume -16.9 dB, check-video PASS. Original kept as video/praeco.pre-loudnorm.mp4 (not for upload).
