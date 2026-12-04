import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
const have = existsSync(new URL('../mcp/node_modules/@modelcontextprotocol', import.meta.url)); // run `cd mcp && npm i` first; skipped otherwise
test('praeco-mcp: list_facts maps the catalog, buy_fact validates input before any payment', { skip: !have && 'mcp deps not installed (cd mcp && npm i)' }, async () => {
  const { listFacts, buyFact, buildServer } = await import('../mcp/praeco-mcp.mjs');
  const cat = { network: 'hedera:testnet', payTo: '0.0.1', items: [{ path: '/fact/w1', title: 'T', price: { freshUnder10min: '5000000', otherwise: '1000000', unit: 'tinybar' }, latestSealed: { sourceId: 's', fetchedAt: 'f', hcs: { sequence: 7, consensusTimestamp: '1.2' }, value: 'must not leak' } }] };
  const out = await listFacts(async () => ({ ok: true, json: async () => cat }));
  assert.equal(out.items[0].item, 'w1'); assert.equal(out.items[0].latestSealed.hcsSequence, 7); assert.equal(JSON.stringify(out).includes('must not leak'), false);
  await assert.rejects(buyFact('../etc/passwd', { env: { BUYER_ID: '0.0.1', BUYER_KEY: 'x' } }), /catalog item name/);
  await assert.rejects(buyFact('kaub-rhine-level', { env: {} }), /BUYER_ID and BUYER_KEY/);
  assert.ok(buildServer());
});
