// Minimal Chrome DevTools Protocol client (Node 22+ global WebSocket): launch headless Chrome, load a URL, screenshot a page or one element.
import { spawn } from 'node:child_process'; import { mkdtempSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'; const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function launch({ width = 1920, height = 1080, port = 9333 + Math.floor(Math.random() * 500) } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'praeco-cdp-')); const proc = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, `--window-size=${width},${height}`, '--force-device-scale-factor=1', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  let info; for (let i = 0; i < 60 && !info; i++) { await sleep(250); try { info = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json(); } catch {} }
  if (!info) { proc.kill(); throw new Error('chrome did not start'); }
  const ws = new WebSocket(info.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const pend = new Map(); const events = []; ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { const { r, j } = pend.get(d.id); pend.delete(d.id); d.error ? j(new Error(d.error.message)) : r(d.result); } else if (d.method) events.push(d.method); };
  const cmd = (method, params = {}) => new Promise((r, j) => { const i = ++id; pend.set(i, { r, j }); ws.send(JSON.stringify({ id: i, method, params })); });
  await cmd('Page.enable'); await cmd('Network.enable');
  const api = {
    cmd, sleep,
    async size(w, h, dsf = 1) { await cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dsf, mobile: false }); },
    async goto(url, { settle = 3000, waitText = null, timeout = 45000 } = {}) {
      await cmd('Page.navigate', { url }); const t0 = Date.now(); await sleep(1500);
      while (Date.now() - t0 < timeout) { const r = await cmd('Runtime.evaluate', { expression: 'document.readyState + "|" + document.body.innerText.length + "|" + (' + JSON.stringify(waitText) + ' ? document.body.innerText.includes(' + JSON.stringify(waitText) + ') : true)', returnByValue: true }); const [rs, len, ok] = r.result.value.split('|'); if (rs === 'complete' && Number(len) > 200 && ok === 'true') break; await sleep(500); }
      await sleep(settle);
    },
    async eval(expr) { const r = await cmd('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error('page eval: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text).slice(0, 300)); return r.result.value; },
    async shot(file, clip = null) { const p = { format: 'png', captureBeyondViewport: true }; if (clip) p.clip = { ...clip, scale: 1 }; const r = await cmd('Page.captureScreenshot', p); writeFileSync(file, Buffer.from(r.data, 'base64')); },
    async fullPage(file) { const m = await cmd('Page.getLayoutMetrics'); const h = Math.ceil(m.cssContentSize.height), w = Math.ceil(m.cssContentSize.width); await api.shot(file, { x: 0, y: 0, width: w, height: h }); return { w, h }; },
    async element(file, selector, pad = 16) { const b = await api.eval(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e) return null; const r = e.getBoundingClientRect(); return JSON.stringify({ x: r.x + scrollX, y: r.y + scrollY, w: r.width, h: r.height }); })()`); if (!b) throw new Error('no element ' + selector); const r = JSON.parse(b); const x = Math.max(0, r.x - pad), y = Math.max(0, r.y - pad); await api.shot(file, { x, y, width: r.w + 2 * pad, height: r.h + 2 * pad }); return { w: r.w + 2 * pad, h: r.h + 2 * pad }; },
    async close() { try { ws.close(); } catch {} proc.kill('SIGKILL'); },
  };
  return api;
}
