// Buyers other than the author's own wallets, each with a subname under buyers.praeco.eth (records read live from ENSv2 Sepolia).
import { createPublicClient, http, encodeFunctionData, decodeFunctionResult, namehash, parseAbi } from 'viem'; import { sepolia } from 'viem/chains';
import { readFileSync } from 'node:fs';
const J = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url)));
export const labelFor = (payer) => String(payer).replace(/\./g, '-').toLowerCase();
// Partner teams get a readable label; everyone else gets their account id.
export const KNOWN_LABELS = { '0.0.11695211': 'spread', '0.0.11716689': 'rhizo' };
export const ensNameFor = (payer, parent = 'buyers.praeco.eth') => `${KNOWN_LABELS[payer] || labelFor(payer)}.${parent}`;
export function buyersFrom(sales, relationshipOf) {
  const by = new Map();
  for (const s of [...sales].sort((a, b) => a.ts.localeCompare(b.ts))) { // oldest first
    const rel = relationshipOf(s.payer); if (!s.payer || rel === 'own') continue;
    const b = by.get(s.payer) || { payer: s.payer, relationship: rel, firstTx: s.tx, firstTs: s.ts, purchases: 0, ensName: ensNameFor(s.payer) };
    b.purchases++; by.set(s.payer, b);
  }
  return [...by.values()];
}
const dnsName = (n) => '0x' + n.split('.').map((l) => l.length.toString(16).padStart(2, '0') + Buffer.from(l).toString('hex')).join('') + '00';
let pub, D; const cache = new Map();
// Reads the subname's `relationship` text record through UniversalResolverV2; null when it has none (or the read fails).
export async function ensRelationship(name, { force = false } = {}) {
  const hit = cache.get(name); if (!force && hit && Date.now() - hit.at < 60_000) return hit.v;
  let v = null;
  try {
    D ||= J('../ens/deployment-sepolia.json').contracts; pub ||= createPublicClient({ chain: sepolia, transport: http('https://ethereum-sepolia-rpc.publicnode.com') });
    const prof = parseAbi(['function text(bytes32,string) view returns (string)']);
    const call = encodeFunctionData({ abi: prof, functionName: 'text', args: [namehash(name), 'relationship'] });
    const [res] = await pub.readContract({ address: D.UniversalResolverV2.address, abi: D.UniversalResolverV2.abi, functionName: 'resolve', args: [dnsName(name), call] });
    v = decodeFunctionResult({ abi: prof, functionName: 'text', data: res }) || null;
  } catch { v = null; }
  cache.set(name, { at: Date.now(), v }); return v;
}
