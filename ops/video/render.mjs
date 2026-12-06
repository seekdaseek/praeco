// Renders the SILENT visuals for the demo video to match the author's own voice recording, then muxes both.
// Visuals only: slides from docs/video-script.md, live captures of the site, HashScan pages, terminal-style captures of real command output. No TTS, no music, no speed change.
// Usage: node ops/video/render.mjs [voice.m4a] [--measure-only] [--skip-capture]
//   env WORK=<dir> (default: a temp dir), OUT=<mp4> (default /Volumes/D/agenticmarkets/video/praeco.mp4)
// Needs: ffmpeg/ffprobe, Google Chrome, Node 22+, the repo's .env only for the live buy.mjs capture (QA wallet, not printed).
import { execFileSync, spawnSync } from 'node:child_process'; import { existsSync, mkdirSync, mkdtempSync, writeFileSync, readFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
import { launch } from './cdp.mjs';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..'); const args = process.argv.slice(2);
const VOICE = args.find((a) => a.endsWith('.m4a')) || execFileSync('sh', ['-c', 'ls -t /Volumes/D/agenticmarkets/*.m4a | head -1']).toString().trim();
const WORK = process.env.WORK || mkdtempSync(join(tmpdir(), 'praeco-video-')); const OUT = process.env.OUT || '/Volumes/D/agenticmarkets/video/praeco.mp4'; mkdirSync(WORK, { recursive: true }); mkdirSync(dirname(OUT), { recursive: true });
const FPS = 30, SITE = 'https://praeco.ochinimus.app', MARGIN = 0.35; const W = (f) => join(WORK, f);

// ---------- 1. measure the paragraphs in the voice file ----------
const dur = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', VOICE]).toString());
const sd = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', VOICE, '-af', 'silencedetect=noise=-40dB:d=0.5', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
const starts = [...sd.matchAll(/silence_start: ([\d.]+)/g)].map((m) => +m[1]), ends = [...sd.matchAll(/silence_end: ([\d.]+) \| silence_duration: ([\d.]+)/g)].map((m) => [+m[1], +m[2]]);
const gaps = starts.map((s, i) => ({ s, e: ends[i] ? ends[i][0] : dur, d: ends[i] ? ends[i][1] : dur - s }));
const lead = gaps.find((g) => g.s < 0.05), trail = gaps.find((g) => g.e >= dur - 0.15 && g.s > 1);
const between = gaps.filter((g) => g !== lead && g !== trail && g.d >= 1.5); const speechStart = lead ? lead.e : 0, speechEnd = trail ? trail.s : dur;
const bounds = [speechStart, ...between.flatMap((g) => [g.s, g.e]), speechEnd]; const paras = []; for (let i = 0; i < bounds.length; i += 2) paras.push({ s: bounds[i], e: bounds[i + 1] });
console.log(`voice ${VOICE}: ${dur.toFixed(2)} s; ${paras.length} paragraphs (gaps of 1.5 s or more split them)`);
const NAMES = ['intro', 'live page', 'BLS 41 s', 'Rhizo-paid AI swap', 'Spread swap both ways', 'ENS roles', 'buyer snippet paid call + close'];
paras.forEach((p, i) => console.log(`  ${i + 1} ${NAMES[i] || '?'}: ${p.s.toFixed(2)} -> ${p.e.toFixed(2)} = ${(p.e - p.s).toFixed(2)} s`));
if (paras.length !== 7) { console.error('expected 7 paragraphs; stop'); process.exit(1); }
// each segment = paragraph with a little of its surrounding silence; the audio is cut, never stretched
const segs = paras.map((p) => ({ s: Math.max(0, p.s - MARGIN), e: Math.min(dur, p.e + MARGIN) })); let cum = 0; const T = [0]; for (const g of segs) { cum += g.e - g.s; T.push(cum); }
const frameB = T.map((t) => Math.round(t * FPS)); const sceneFrames = segs.map((_, i) => frameB[i + 1] - frameB[i]);
console.log(`total after trimming the gaps between paragraphs: ${cum.toFixed(2)} s (${(dur - cum).toFixed(2)} s of silence removed)`); if (args.includes('--measure-only')) process.exit(0);

// ---------- 2. captures ----------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const css = `*{box-sizing:border-box}body{margin:0;width:1920px;height:1080px;background:#0d1117;color:#e6edf3;font-family:-apple-system,"Helvetica Neue",Arial,sans-serif;overflow:hidden}.bar{position:absolute;left:0;right:0;bottom:0;height:96px;background:#010409;border-top:2px solid #1f6f50;display:flex;align-items:center;justify-content:space-between;padding:0 48px;font-size:32px;color:#c9d1d9}.bar b{color:#7ee2b8;font-weight:600}.bar small{font-size:24px;color:#8b949e}`;
const bar = (cap) => `<div class="bar"><span>${cap}</span><small>praeco · ETHGlobal Agentic Markets · Hedera testnet</small></div>`;
const html = (body) => `<!doctype html><meta charset=utf-8><style>${css}</style>${body}`;
const slideHtml = (title, bullets, cap, big = false) => html(`<div style="padding:130px 150px"><div style="color:#7ee2b8;font-size:30px;letter-spacing:.12em;text-transform:uppercase">praeco</div><h1 style="font-size:${big ? 104 : 84}px;margin:22px 0 60px;line-height:1.08">${esc(title)}</h1><ul style="font-size:50px;line-height:1.5;padding-left:44px;margin:0">${bullets.map((b) => `<li style="margin-bottom:22px">${esc(b)}</li>`).join('')}</ul></div>${bar(cap)}`);
const termHtml = (lines, cap, banner = '') => html(`<div style="margin:70px 90px 0;border-radius:16px;background:#0b0f14;border:2px solid #30363d;height:830px;overflow:hidden"><div style="height:56px;background:#1c2128;display:flex;align-items:center;padding:0 22px;gap:12px"><i style="width:18px;height:18px;border-radius:9px;background:#ff5f56"></i><i style="width:18px;height:18px;border-radius:9px;background:#ffbd2e"></i><i style="width:18px;height:18px;border-radius:9px;background:#27c93f"></i><span style="margin-left:24px;font-size:24px;color:#8b949e">Terminal: praeco</span></div>${banner ? `<div style="background:#3b2f00;color:#ffd866;font-size:30px;padding:14px 30px;border-bottom:2px solid #6b5400">${esc(banner)}</div>` : ''}<pre style="margin:0;padding:26px 34px;font:25px/1.42 Menlo,Monaco,monospace;white-space:pre-wrap;word-break:break-all;color:#d6dde6">${lines.join('\n')}</pre></div>${bar(cap)}`);
const framed = (imgPath, cap) => html(`<div style="height:984px;display:flex;align-items:center;justify-content:center"><img src="file://${imgPath}" style="max-width:1860px;max-height:950px;border:2px solid #30363d;border-radius:8px"></div>${bar(cap)}`);
const run = (cmd, a, env = {}) => { const r = spawnSync(cmd, a, { cwd: ROOT, encoding: 'utf8', env: { ...process.env, ...env }, timeout: 180000 }); return (r.stdout || '') + (r.stderr || ''); };
const prompt = (c) => `<span style="color:#7ee2b8">praeco $</span> ${esc(c)}`;
const dim = (t) => `<span style="color:#8b949e">${esc(t)}</span>`;
const hs = (id) => `https://hashscan.io/testnet/transaction/${id.replace('@', '-').replace(/\.(\d+)$/, '-$1')}`;
const J = async (u) => (await fetch(u)).json();

const pending = []; const shots = {}; // scene index -> [{kind, file, w (weight), cap}]
const ORD = { 's1.png': 1, 'page-top.png': 1, 's2.png': 1, 'sec-speed-f.png': 2, 'h-bls.png': 3, 's3.png': 1, 'sec-dec.png': 2, 'sec-ledger-a.png': 1, 'sec-ledger-b.png': 3, 'h-rhizo.png': 3, 'h-swap.png': 4, 'h-dectopic.png': 5, 't-limits.png': 6, 'sec-ledger-a-f.png': 1, 'h-spread-cost.png': 2, 'h-spread-sale.png': 3, 's4.png': 1, 't-roles.png': 2, 't-spread.png': 3, 't-buy1.png': 1, 't-buy2.png': 2, 'sec-ledger-b-f.png': 3, 's5.png': 4 };
const base = (f) => f.split('/').pop(); const pngSize = (f) => { const d = readFileSync(f); return { w: d.readUInt32BE(16), h: d.readUInt32BE(20) }; };
const add = (sc, s) => (shots[sc] ||= []).push(s);
const b = await launch({ width: 1920, height: 1080 }); let paidTx = null;
const frameFile = async (name, htmlStr) => { const f = W(name); const hf = W(name.replace('.png', '.html')); writeFileSync(hf, htmlStr); await b.size(1920, 1080, 1); await b.cmd('Page.navigate', { url: 'file://' + hf }); await sleep(900); await b.shot(f, { x: 0, y: 0, width: 1920, height: 1080 }); return f; };
const rejectCookies = () => b.eval(`(() => { const x = [...document.querySelectorAll('button')].find((e) => e.innerText.trim().toUpperCase() === 'REJECT'); if (x) { x.click(); return 1; } return 0; })()`);
const hashscan = async (name, id, cap, waitText = 'SUCCESS') => { const f = W(name); await b.size(1280, 656, 1.5); await b.goto(hs(id), { waitText, settle: 2500 }); await rejectCookies(); await sleep(800); const { w, h } = await b.fullPage(f); return { kind: 'scroll', file: f, cap, h: Math.round(h * 1.5), w: Math.round(w * 1.5) }; };
try {
  // slides (text from docs/video-script.md)
  add(0, { kind: 'img', w: 1, file: await frameFile('s1.png', slideHtml('facts before the headline', ['praeco', 'an agent with its own Hedera account', 'official data, sealed on Hedera, sold per call in HBAR'], 'Slide 1', true)) });
  add(2, { kind: 'img', w: 25, file: await frameFile('s2.png', slideHtml('BLS unemployment rate, 4 Dec 2026', ['Published at 13:30:00 UTC', 'Sealed on Hedera 41.2 s later', 'The delay itself is sealed and public'], '')) });
  add(3, { kind: 'img', w: 20, file: await frameFile('s3.png', slideHtml('The treasury: model proposes, code decides', ['Keep 900 HBAR, 1 to 5 HBAR per swap, 3 a day', 'The model (Rhizo) is paid per call over x402', 'If it fails, a fixed policy takes over', 'Every decision is sealed on HCS'], '')) });
  add(5, { kind: 'img', w: 25, file: await frameFile('s4.png', slideHtml('ENS identity: praeco.eth on ENSv2 Sepolia', ['Three role names: watcher, treasurer, seller', 'The Hedera account signs its consent (ENSIP-28)', 'spread.buyers.praeco.eth, relationship: swap'], '')) });
  add(6, { kind: 'img', w: 22, file: await frameFile('s5.png', slideHtml('Testnet today', ['Everything is a transaction you can open', 'Outside payers so far: 0; swaps are labelled', 'Code and README: github.com/seekdaseek/praeco'], '')) });
  // terminal captures: real output of real commands
  const rolesOut = run('node', ['scripts/ens-roles.mjs', 'verify']).trim().split('\n').filter((l) => !/Warning|trace-warnings/.test(l)).map(esc);
  add(5, { kind: 'img', w: 46, file: await frameFile('t-roles.png', termHtml([prompt('node scripts/ens-roles.mjs verify'), '', ...rolesOut], 'ENS: role subnames and the ENSIP-28 owned account resolve through UniversalResolverV2 (Sepolia)')) });
  const spreadOut = run('node', ['scripts/ens-buyer.mjs', 'spread', '0.0.11695211', 'swap', 'x', '--verify-only']).trim().split('\n').map(esc);
  add(5, { kind: 'img', w: 29, file: await frameFile('t-spread.png', termHtml([prompt('node scripts/ens-buyer.mjs spread 0.0.11695211 swap x --verify-only'), '', ...spreadOut], 'ENS: spread.buyers.praeco.eth, relationship = swap (a barter with another team, not outside revenue)')) });
  const limits = readFileSync(join(ROOT, 'src/treasury.mjs'), 'utf8').split('\n'); const li = limits.findIndex((l) => l.startsWith('export const LIMITS'));
  add(3, { kind: 'img', w: 17, file: await frameFile('t-limits.png', termHtml([prompt('sed -n ' + (li + 1) + ',' + (li + 4) + 'p src/treasury.mjs'), '', esc(limits.slice(li, li + 4).join('\n'))], 'Limits live in code: the model only proposes, enforce() clamps or refuses')) });
  // the paid call: the repo's buyer script, QA wallet from .env (key never printed); the sale then shows on the ledger
  if (!existsSync(W('buy.txt'))) writeFileSync(W('buy.txt'), run('node', ['scripts/buy.mjs', 'kaub-rhine-level'], { BASE_URL: SITE })); // one real paid call, cached so a re-render does not pay again
  const buyOut = readFileSync(W('buy.txt'), 'utf8').trim().split('\n').filter((l) => !/Warning|trace-warnings/.test(l)); const body = buyOut.join('\n').slice(0, 900);
  const cmdLine = prompt('BUYER_ID=0.0.11716305 BUYER_KEY=******** node buy.mjs kaub-rhine-level'); const qa = 'QA TEST WALLET 0.0.11716305: the author\'s own account. Not revenue, labelled "own" on the ledger.';
  add(6, { kind: 'img', w: 14, file: await frameFile('t-buy1.png', termHtml([cmdLine], 'One paid call from the buyer snippet: HTTP 402, then payment in HBAR, then the fact', qa)) });
  add(6, { kind: 'img', w: 22, file: await frameFile('t-buy2.png', termHtml([cmdLine, '', esc(body), '', dim('402 quote -> signed HBAR payment via Blocky402 -> 200 with the fact')], 'The answer comes back after the payment settles', qa)) });
  // live site
  await b.size(1100, 900, 2); await b.goto(SITE + '/', { waitText: 'Treasury decisions', settle: 3500 }); await rejectCookies();
  await b.eval(`document.querySelectorAll('tr').forEach((r) => { const t = r.innerText; const h = [...r.querySelectorAll('a')].map((a) => a.href).join(' '); if (/1796530998|1796412582|1796463378/.test(h)) { r.style.outline = '3px solid #ffd866'; r.style.outlineOffset = '-2px'; r.style.background = 'rgba(255,216,102,.12)'; } })`);
  const kpi = await b.eval(`document.querySelector('#kpi').innerText.replace(/\\n+/g, ' | ')`); console.log('counters:', kpi);
  const decBottom = await b.eval(`(() => { const e = document.querySelector('#dec').closest('.card'); const r = e.getBoundingClientRect(); return Math.ceil(r.bottom + scrollY); })()`);
  await b.shot(W('page-top.png'), { x: 0, y: 0, width: 1100, height: decBottom + 20 }); add(1, { kind: 'scroll', file: W('page-top.png'), w: 100, cap: 'Live: ' + SITE + ': facts sealed, ledger, treasury decisions (testnet)', h: (decBottom + 20) * 2, w2: 2200, ease: true });
  const section = async (name, sel, cap, sc, wt, opt = {}) => { const f = W(name); const bb = JSON.parse(await b.eval(`(() => { const c = document.querySelector(${JSON.stringify(sel)}).closest('.card'); const h = c.previousElementSibling; const a = h.getBoundingClientRect(), z = c.getBoundingClientRect(); return JSON.stringify({ y: a.top + scrollY - 8, h: z.bottom - a.top + 16 }); })()`)); await b.shot(f, { x: 0, y: bb.y, width: 1100, height: opt.maxH ? Math.min(bb.h, opt.maxH) : bb.h }); if (opt.scroll) { add(sc, { kind: 'scroll', file: f, cap, w: wt }); return; } pending.push([name.replace('.png', '-f.png'), f, cap, sc, wt]); };
  const framedHtml = (f, cap) => framed(f, cap); // (kept for readability)
  await section('sec-speed.png', '#speed', 'Speed record: BLS 2026-M11 released 13:30:00 UTC on 4 Dec, sealed 41.2 s later (delay sealed on the decisions topic)', 2, 25);
  await section('sec-dec.png', '#dec', 'Treasury decisions: the highlighted swap was proposed by the model (via Rhizo, paid on-chain) and executed inside the limits', 3, 15, { scroll: true, maxH: 760 });
  await section('sec-ledger-a.png', '#ledger', 'Ledger: highlighted, the 0.01 HBAR we paid Spread and the 0.01 HBAR Spread paid us. Reciprocal (a barter), not outside revenue', 4, 30, { scroll: true });
  // the fresh sale from the paid call, highlighted on the page
  paidTx = (await J(SITE + '/api/overview')).sales[0]; const ptx = String(paidTx.tx).replace('@', '-').replace(/\.(\d+)$/, '-$1');
  await b.goto(SITE + '/', { waitText: 'Treasury decisions', settle: 3000 }); await rejectCookies();
  await b.eval(`document.querySelectorAll('tr').forEach((r) => { const h = [...r.querySelectorAll('a')].map((a) => a.href).join(' '); if (h.includes(${JSON.stringify(ptx)})) { r.style.outline = '3px solid #ffd866'; r.style.outlineOffset = '-2px'; r.style.background = 'rgba(255,216,102,.12)'; } })`);
  await section('sec-ledger-b.png', '#ledger', 'The new sale from the paid call, on the ledger with its HashScan link: our own QA wallet, labelled "operator test wallet (not revenue)"', 6, 36, { scroll: true, maxH: 620 });
  // HashScan pages for every tx and topic named in the script
  const tm = await J('https://testnet.mirrornode.hedera.com/api/v1/topics/0.0.11716279/messages/108'); const t0 = tm.chunk_info.initial_transaction_id; const bls = `${t0.account_id}@${t0.transaction_valid_start}`;
  add(2, { ...(await hashscan('h-bls.png', bls, 'HashScan: the BLS value sealed on the facts topic 0.0.11716279, message 108, consensus 13:30:41 UTC')), w: 50 });
  add(3, { ...(await hashscan('h-rhizo.png', '0.0.7162784@1796530996.831282734', 'HashScan: praeco pays Rhizo for the model answer (HBAR, via Blocky402)')), w: 17 });
  add(3, { ...(await hashscan('h-swap.png', '0.0.10386821@1796530998.883623938', 'HashScan: the SaucerSwap swap the model proposed, 5 HBAR, SUCCESS')), w: 17 });
  { const f = W('h-dectopic.png'); await b.size(1280, 656, 1.5); await b.goto('https://hashscan.io/testnet/topic/0.0.11716281', { waitText: 'Topic', settle: 3500 }); await rejectCookies(); await sleep(800); const m = await b.fullPage(f); add(3, { kind: 'scroll', w: 14, file: f, cap: 'HashScan: decisions topic 0.0.11716281, every decision sealed with its reason', h: Math.round(m.h * 1.5), w2: Math.round(m.w * 1.5) }); }
  add(4, { ...(await hashscan('h-spread-cost.png', '0.0.7162784@1796412582.208468313', 'HashScan: praeco pays Spread 0.01 HBAR for one signal (0.0.10386821 to 0.0.11695211)')), w: 35 });
  add(4, { ...(await hashscan('h-spread-sale.png', '0.0.7162784@1796463378.651616370', 'HashScan: Spread pays praeco 0.01 HBAR for one fact (0.0.11695211 to 0.0.10386821)')), w: 35 });
  for (const [n, f, cap, sc, wt] of pending) add(sc, { kind: 'img', w: wt, file: await frameFile(n, framed(f, cap)) });
} finally { await b.close(); }

// ---------- 3. render each shot to an exact frame count, then scenes, then mux ----------
const ff = (a) => { const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...a], { encoding: 'utf8' }); if (r.status !== 0) throw new Error('ffmpeg: ' + r.stderr.slice(-600)); };
const sceneFiles = []; const barCache = new Map();
for (let sc = 0; sc < 7; sc++) {
  const finalList = [...shots[sc]].sort((x, y) => ORD[base(x.file)] - ORD[base(y.file)]);
  // weights -> frames
  const tw = finalList.reduce((a, s) => a + s.w, 0); let acc = 0, prev = 0; const parts = [];
  for (const [i, s] of finalList.entries()) { acc += s.w; const end = i === finalList.length - 1 ? sceneFrames[sc] : Math.round((acc / tw) * sceneFrames[sc]); parts.push(end - prev); prev = end; }
  const files = [];
  for (const [i, s] of finalList.entries()) {
    const n = parts[i]; const out = W(`seg-${sc}-${i}.mp4`); const D = n / FPS; const fade = `fade=t=in:st=0:d=0.25,fade=t=out:st=${Math.max(0, D - 0.25).toFixed(3)}:d=0.25`;
    if (s.kind === 'img') ff(['-loop', '1', '-framerate', String(FPS), '-i', s.file, '-vf', `scale=1920:1080,format=yuv420p,${fade}`, '-frames:v', String(n), '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-r', String(FPS), out]);
    else {
      let bf = barCache.get(s.cap); if (!bf) { bf = W(`bar-${barCache.size}.png`); const bh = W(`bar-${barCache.size}.html`); writeFileSync(bh, html(`<div style="position:absolute;inset:0;background:#0d1117"></div>${bar(esc(s.cap))}`)); const bb2 = await launch({ width: 1920, height: 1080 }); try { await bb2.size(1920, 1080, 1); await bb2.cmd('Page.navigate', { url: 'file://' + bh }); await sleep(800); await bb2.shot(bf, { x: 0, y: 984, width: 1920, height: 96 }); } finally { await bb2.close(); } barCache.set(s.cap, bf); }
      const ps = pngSize(s.file); const ih = Math.round(1920 * (ps.h / ps.w)); const travel = Math.max(0, ih - 984); const hold = 1.2; const sd2 = Math.max(0.1, D - 2 * hold); const yexp = travel ? `'min(${travel},max(0,${travel}*(t-${hold})/${sd2.toFixed(3)}))'` : '0';
      ff(['-loop', '1', '-framerate', String(FPS), '-i', s.file, '-loop', '1', '-framerate', String(FPS), '-i', bf, '-filter_complex', `[0:v]scale=1920:-2,crop=1920:984:0:${yexp}[a];[1:v]format=rgba[b];[a][b]overlay=0:984,format=yuv420p,${fade}`, '-frames:v', String(n), '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-r', String(FPS), out]);
    }
    files.push(out);
  }
  const list2 = W(`scene-${sc}.txt`); writeFileSync(list2, files.map((f) => `file '${f}'`).join('\n')); const sf = W(`scene-${sc}.mp4`); ff(['-f', 'concat', '-safe', '0', '-i', list2, '-c', 'copy', sf]); sceneFiles.push(sf);
  console.log(`scene ${sc + 1}: ${sceneFrames[sc]} frames = ${(sceneFrames[sc] / FPS).toFixed(2)} s, ${finalList.length} shots (${parts.join('+')} frames)`);
}
writeFileSync(W('scenes.txt'), sceneFiles.map((f) => `file '${f}'`).join('\n')); ff(['-f', 'concat', '-safe', '0', '-i', W('scenes.txt'), '-c', 'copy', W('video-silent.mp4')]);
const chain = segs.map((g, i) => `[0:a]atrim=${g.s.toFixed(4)}:${g.e.toFixed(4)},asetpts=PTS-STARTPTS[a${i}]`).join(';') + ';' + segs.map((_, i) => `[a${i}]`).join('') + `concat=n=7:v=0:a=1[o]`;
ff(['-i', VOICE, '-filter_complex', chain, '-map', '[o]', '-c:a', 'aac', '-b:a', '192k', W('voice-trimmed.m4a')]);
ff(['-i', W('video-silent.mp4'), '-i', W('voice-trimmed.m4a'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'copy', '-movflags', '+faststart', '-t', String(cum.toFixed(3)), OUT]);
console.log('wrote', OUT, 'work dir', WORK);
