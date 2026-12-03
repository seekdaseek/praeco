// Resolves praeco.eth through the ENSv2 UniversalResolver on Sepolia (read-only) and prints what a client sees.
import { createPublicClient, http, namehash, encodeFunctionData, decodeFunctionResult, parseAbi } from 'viem'; import { sepolia } from 'viem/chains'; import { readFileSync } from 'node:fs';
const J = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url))); const D = J('../ens/deployment-sepolia.json').contracts; const st = J('../ens/state.json');
const c = createPublicClient({ chain: sepolia, transport: http('https://ethereum-sepolia-rpc.publicnode.com') });
const dns = '0x06' + Buffer.from('praeco').toString('hex') + '03' + Buffer.from('eth').toString('hex') + '00'; const node = namehash('praeco.eth');
const prof = parseAbi(['function text(bytes32,string) view returns (string)', 'function addr(bytes32,uint256) view returns (bytes)', 'function addr(bytes32) view returns (address)', 'function data(bytes32,string) view returns (bytes)']);
const q = async (fn, args) => { try { return await q0(fn, args); } catch (e) { return 'ERR ' + (e.shortMessage || e.message).slice(0, 110); } };
const q0 = async (fn, args) => { const call = encodeFunctionData({ abi: prof, functionName: fn, args }); const [res] = await c.readContract({ address: D.UniversalResolverV2.address, abi: D.UniversalResolverV2.abi, functionName: 'resolve', args: [dns, call] }); return decodeFunctionResult({ abi: prof, functionName: fn, data: res }); };
const registry = '0x0001000003aa36a7148004a818bfb912233c491871b3d84c89a494bd9e';
for (const k of ['description', 'url', 'agent-endpoint[web]', `agent-registration[${registry}][${st.agentId}]`]) console.log(k.length > 40 ? 'agent-registration[…][' + st.agentId + ']' : k, '=>', await q('text', [node, k]));
console.log('agent-context =>', (await q('text', [node, 'agent-context'])).slice(0, 200) + '…');
console.log('payment-preference =>', await q('data', [node, 'payment-preference']));
console.log('addr(60) =>', await q('addr', [node, 60n]));
console.log('addr(hedera 296) =>', await q('addr', [node, BigInt(0x80000000) | 296n]));
