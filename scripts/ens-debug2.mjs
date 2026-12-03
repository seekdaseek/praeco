import { createPublicClient, http, namehash } from 'viem'; import { sepolia } from 'viem/chains'; import { readFileSync } from 'node:fs'; import { privateKeyToAccount } from 'viem/accounts'; import { loadEnv } from '../src/env.mjs';
const J = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url))); const IMPL = J('../ens/PermissionedResolverImpl.json'); const st = J('../ens/state.json'); const me = privateKeyToAccount(loadEnv().ENS_AGENT_PRIVATE_KEY).address;
const c = createPublicClient({ chain: sepolia, transport: http('https://ethereum-sepolia-rpc.publicnode.com') }); const A = st.resolverProxy;
const M = BigInt('0x' + '1'.repeat(32)); const ALL = M | (M << 128n);
const t = async (l, f, args) => { try { console.log(l, await c.readContract({ address: A, abi: IMPL.abi, functionName: f, args })); } catch (e) { console.log(l, 'ERR', (e.shortMessage || e.message).slice(0, 200)); } };
await t('hasRootRoles(ALL)', 'hasRootRoles', [ALL, me]); await t('hasRootRoles(M)', 'hasRootRoles', [M, me]);
try { await c.simulateContract({ address: A, abi: IMPL.abi, functionName: 'setText', args: [namehash('praeco.eth'), 'url', 'https://praeco.ochinimus.app'], account: me }); console.log('simulate setText OK'); } catch (e) { console.log('simulate setText', (e.shortMessage || e.message).slice(0, 300), e.cause?.data ?? e.cause?.cause?.data ?? ''); }
console.log(IMPL.abi.filter((x) => x.type === 'error').map((x) => x.name + '(' + x.inputs.map((i) => i.type).join(',') + ')').join(' | ').slice(0, 900));
const node = namehash('praeco.eth');
const evm = '0xc1964db9fba9156d8c2339a96eb00a6fe57c943c';
const tests = [['setText agent-context', 'setText', [node, 'agent-context', '{"a":1}']], ['setText long key', 'setText', [node, 'agent-registration[0x0001000003aa36a7148004a818bfb912233c491871b3d84c89a494bd9e][11523]', '1']],
  ['setData', 'setData', [node, 'payment-preference', '0x0001000002012800']], ['setAddr 60', 'setAddr', [node, 60n, me]], ['setAddr hedera coin', 'setAddr', [node, BigInt(0x80000000) | 296n, evm]]];
for (const [l, f, a] of tests) { try { await c.simulateContract({ address: A, abi: IMPL.abi, functionName: f, args: a, account: me }); console.log(l, 'OK'); } catch (e) { console.log(l, 'FAIL', (e.shortMessage || e.message).slice(0, 160)); } }
