// Gives a buyer a subname under buyers.praeco.eth with text records (relationship, first purchase tx, Hedera account).
// Usage: node scripts/ens-buyer.mjs <label> <hederaAccountId> <outside|reciprocal|swap|own> <firstPurchaseTx> [--verify-only]
// The records live in praeco.eth's own PermissionedResolver; names under it are read through the same resolver.
import { createPublicClient, createWalletClient, http, encodeFunctionData, decodeFunctionResult, namehash, parseAbi } from 'viem'; import { privateKeyToAccount } from 'viem/accounts'; import { sepolia } from 'viem/chains';
import { readFileSync } from 'node:fs'; import { loadEnv } from '../src/env.mjs';
const [label, acct, rel, tx] = process.argv.slice(2); const verifyOnly = process.argv.includes('--verify-only');
if (!/^[a-z0-9-]{1,40}$/.test(label || '') || !/^0\.0\.\d+$/.test(acct || '') || !['outside', 'reciprocal', 'swap', 'own'].includes(rel) || !tx) { console.error('usage: ens-buyer.mjs <label a-z0-9-> <0.0.N> <outside|reciprocal|swap|own> <tx> [--verify-only]'); process.exit(2); }
const e = loadEnv(); const J = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url))); const D = J('../ens/deployment-sepolia.json').contracts; const st = J('../ens/state.json'); const IMPL = J('../ens/PermissionedResolverImpl.json');
const name = `${label}.buyers.${st.name}`, node = namehash(name); const t = http('https://ethereum-sepolia-rpc.publicnode.com');
const pub = createPublicClient({ chain: sepolia, transport: t });
const dnsName = (n) => '0x' + n.split('.').map((l) => l.length.toString(16).padStart(2, '0') + Buffer.from(l).toString('hex')).join('') + '00';
const prof = parseAbi(['function text(bytes32,string) view returns (string)']);
const read = async (key) => { const call = encodeFunctionData({ abi: prof, functionName: 'text', args: [node, key] }); const [res] = await pub.readContract({ address: D.UniversalResolverV2.address, abi: D.UniversalResolverV2.abi, functionName: 'resolve', args: [dnsName(name), call] }); return decodeFunctionResult({ abi: prof, functionName: 'text', data: res }); };
const recs = { relationship: rel, 'first-purchase-tx': tx, 'hedera-account': acct, description: `praeco buyer (${rel}), Hedera ${e.HEDERA_NETWORK}` };
if (!verifyOnly) {
  const w = createWalletClient({ account: privateKeyToAccount(e.ENS_AGENT_PRIVATE_KEY), chain: sepolia, transport: t });
  for (const [k, v] of Object.entries(recs)) { const data = encodeFunctionData({ abi: IMPL.abi, functionName: 'setText', args: [node, k, v] }); const h = await w.sendTransaction({ to: st.resolverProxy, data, gas: 2500000n }); const r = await pub.waitForTransactionReceipt({ hash: h }); if (r.status !== 'success') throw new Error('setText reverted ' + k + ' ' + h); console.log('set', k, h); }
}
for (const k of Object.keys(recs)) console.log(name, k, '=>', await read(k).catch((x) => 'ERR ' + (x.shortMessage || x.message).slice(0, 100)));
