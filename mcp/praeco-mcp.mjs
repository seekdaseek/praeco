#!/usr/bin/env node
// praeco-mcp: an MCP server (stdio) with two tools. list_facts is free; buy_fact pays praeco per call in HBAR over x402 (Blocky402 facilitator).
// Env: BUYER_ID (Hedera account), BUYER_KEY (ECDSA hex), PRAECO_URL (default https://praeco.ochinimus.app), PRAECO_MAX_TINYBAR (per-call cap, default 10000000 = 0.1 HBAR).
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { x402Client } from '@x402/core/client';
import { wrapFetchWithPayment } from '@x402/fetch';
import { createClientHederaSigner } from '@x402/hedera';
import { ExactHederaScheme } from '@x402/hedera/exact/client';
import { PrivateKey } from '@hiero-ledger/sdk';

export const BASE = () => (process.env.PRAECO_URL || 'https://praeco.ochinimus.app').replace(/\/$/, '');
const text = (o) => ({ content: [{ type: 'text', text: typeof o === 'string' ? o : JSON.stringify(o, null, 1) }] });
const fail = (m) => ({ isError: true, content: [{ type: 'text', text: m }] });

export async function listFacts(fetchImpl = fetch) {
  const r = await fetchImpl(BASE() + '/catalog'); if (!r.ok) throw new Error('catalog HTTP ' + r.status);
  const c = await r.json();
  return { network: c.network, payTo: c.payTo, items: c.items.map((i) => ({ item: i.path.split('/').pop(), title: i.title, priceTinybar: i.price, latestSealed: { sourceId: i.latestSealed?.sourceId, fetchedAt: i.latestSealed?.fetchedAt, hcsSequence: i.latestSealed?.hcs?.sequence, consensusTimestamp: i.latestSealed?.hcs?.consensusTimestamp } })) };
}
export async function buyFact(item, { fetchImpl = fetch, env = process.env } = {}) {
  if (!/^[a-z0-9-]{1,60}$/.test(item)) throw new Error('item must be a catalog item name such as kaub-rhine-level');
  if (!env.BUYER_ID || !env.BUYER_KEY) throw new Error('BUYER_ID and BUYER_KEY (Hedera ECDSA key) are required to pay');
  const cap = String(env.PRAECO_MAX_TINYBAR || '10000000'); const net = 'hedera:testnet';
  const signer = createClientHederaSigner(env.BUYER_ID, PrivateKey.fromStringECDSA(env.BUYER_KEY.replace(/^0x/, '')), { network: net });
  const client = x402Client.fromConfig({ schemes: [{ network: net, client: new ExactHederaScheme(signer) }],
    spendControls: { allowedAssets: [{ network: net, asset: '0.0.0', maxAmountPerPayment: cap }] }, // HBAR is not a default asset
    policies: [(v, reqs) => reqs.filter((r) => r.asset === '0.0.0' && r.network === net)] }); // praeco lists HBAR first; keep only HBAR offers
  const res = await wrapFetchWithPayment(fetchImpl, client)(`${BASE()}/fact/${item}`);
  const body = await res.text(); if (!res.ok) throw new Error(`HTTP ${res.status}: ${body.slice(0, 200)}`);
  let pay = null; try { pay = JSON.parse(Buffer.from(res.headers.get('payment-response') || '', 'base64').toString()); } catch {}
  return { fact: JSON.parse(body), payment: pay && { transaction: pay.transaction, payer: pay.payer, hashscan: pay.transaction ? `https://hashscan.io/testnet/transaction/${pay.transaction.replace('@', '-').replace(/\.(\d+)$/, '-$1')}` : null } };
}

export function buildServer() {
  const s = new McpServer({ name: 'praeco-mcp', version: '0.1.0' });
  s.registerTool('list_facts', { description: 'List the sealed facts praeco sells (no payment): item names, prices in tinybar, and the latest HCS sequence and consensus timestamp for each. Values are not included.', inputSchema: {} },
    async () => { try { return text(await listFacts()); } catch (e) { return fail(String(e.message)); } });
  s.registerTool('buy_fact', { description: 'Buy one fact from praeco and pay for it in HBAR on Hedera via x402 (0.05 HBAR if fresh, else 0.01). Returns the value with its proof (source URL, sha256, HCS sequence and consensus time) and the payment transaction. Spends real testnet HBAR from BUYER_ID, capped per call.', inputSchema: { item: z.string().describe('catalog item, e.g. kaub-rhine-level, nyc-central-park-temp, us-unemployment-rate, brazil-ipca-monthly') } },
    async ({ item }) => { try { return text(await buyFact(item)); } catch (e) { return fail(String(e.message)); } });
  return s;
}
if (import.meta.url === `file://${process.argv[1]}`) await buildServer().connect(new StdioServerTransport());
