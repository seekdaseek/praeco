import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const run0 = promisify(execFile);
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
test('outside-payer watcher: logs a foreign payer once with a HashScan link, ignores own wallets', async () => {
  const sales = [{ ts: '2026-12-03T10:00:00Z', watcher: 'kaub-rhine-level', payer: '0.0.555', amount: '5000000', tx: '0.0.7162784@1796000000.123456789', ownWallet: false },
    { ts: '2026-12-03T10:01:00Z', watcher: 'kaub-rhine-level', payer: '0.0.11716305', amount: '5000000', tx: '0.0.7162784@1796000001.000000001', ownWallet: true }];
  const srv = http.createServer((q, r) => r.end(JSON.stringify({ network: 'testnet', sales, counts: { outsidePayers: 1 } }))); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const f = join(mkdtempSync(join(tmpdir(), 'out-')), 'o.md'); const env = { ...process.env, PRAECO_URL: `http://127.0.0.1:${srv.address().port}`, OUTSIDERS_FILE: f };
  try {
    const run = async () => (await run0('node', ['ops/outsiders.mjs'], { env })).stdout;
    assert.match(await run(), /new lines: 1/); assert.match(await run(), /new lines: 0/);
    const t = readFileSync(f, 'utf8'); assert.match(t, /hashscan\.io\/testnet\/transaction\/0\.0\.7162784-1796000000-123456789/); assert.ok(!t.includes('11716305'));
  } finally { srv.close(); }
});

import { test as t2 } from 'node:test';
t2('speed record: release matching, consensus parsing, delay', async () => {
  process.env.PRAECO_DB = process.env.PRAECO_DB || ':memory:';
  const { releaseFor, consensusMs, delaySeconds } = await import('../src/speed.mjs');
  const W = { x: { releases: ['2026-12-04T13:30:00Z'] } };
  assert.equal(releaseFor('x', '2026-12-04T13:30:39.634Z', W), '2026-12-04T13:30:00Z');
  assert.equal(releaseFor('x', '2026-12-04T13:29:00Z', W), null); assert.equal(releaseFor('x', '2026-12-04T14:10:00Z', W), null); assert.equal(releaseFor('nope', '2026-12-04T13:30:10Z', W), null);
  assert.equal(consensusMs('1796391041.179213199'), 1796391041179);
  assert.equal(delaySeconds('2026-12-04T13:30:00Z', '1796391041.179213199'), 41.2);
});
