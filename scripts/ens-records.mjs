// Sets the agent records on praeco.eth: ENSIP-26 (agent-context, agent-endpoint), ENSIP-25 (agent-registration), ENSIP-31 (payment-preference), ENSIP-9/11 addr for Hedera.
import { createPublicClient, createWalletClient, http, encodeFunctionData, namehash, toHex, stringToHex } from 'viem'; import { privateKeyToAccount } from 'viem/accounts'; import { sepolia } from 'viem/chains';
import { readFileSync } from 'node:fs'; import { loadEnv } from '../src/env.mjs';
const e = loadEnv(); const D = JSON.parse(readFileSync(new URL('../ens/deployment-sepolia.json', import.meta.url))).contracts; const st = JSON.parse(readFileSync(new URL('../ens/state.json', import.meta.url)));
const topics = JSON.parse(readFileSync(new URL('../topics.json', import.meta.url))); const card = JSON.parse(readFileSync(new URL('../public/agent-card.json', import.meta.url)));
const IMPL = JSON.parse(readFileSync(new URL('../ens/PermissionedResolverImpl.json', import.meta.url)));
const R = { address: st.resolverProxy, abi: IMPL.abi }, node = namehash(st.name); // ENSv2: the name's own PermissionedResolver (see scripts/ens-resolver.mjs)
const t = http('https://ethereum-sepolia-rpc.publicnode.com'); const acct = privateKeyToAccount(e.ENS_AGENT_PRIVATE_KEY);
const pub = createPublicClient({ chain: sepolia, transport: t }), w = createWalletClient({ account: acct, chain: sepolia, transport: t });
const hex = (n) => n.toString(16).padStart(n.toString(16).length + (n.toString(16).length % 2), '0');
// ERC-7930 v1: version(2) chainType(2, 0000 = eip155) chainRefLen(1) chainRef addrLen(1) addr
const i7930 = (chainId, addr) => '0x0001' + '0000' + hex(hex(chainId).length / 2).padStart(2, '0') + hex(chainId) + (addr ? '14' + addr.slice(2).toLowerCase() : '00');
const registry = i7930(11155111, st.erc8004Registry); const hbar = i7930(e.HEDERA_NETWORK === 'mainnet' ? 295 : 296, null);
const context = JSON.stringify({ role: 'primary-source facts seller', sells: card.hedera && ['kaub-rhine-level', 'nyc-central-park-temp', 'us-unemployment-rate', 'brazil-ipca-monthly'], x402: 'https://praeco.ochinimus.app/catalog', pay: 'HBAR on Hedera ' + e.HEDERA_NETWORK + ' via Blocky402', hedera: { account: e.HEDERA_ACCOUNT_ID, topics: Object.fromEntries(['facts', 'ledger', 'decisions'].map((k) => [k, topics[k].topicId])) }, erc8004: { registry: 'eip155:11155111:' + st.erc8004Registry, agentId: st.agentId } });
const texts = { description: 'praeco: sealed primary-source facts, sold per call in HBAR over x402', url: 'https://praeco.ochinimus.app', 'agent-context': context, 'agent-endpoint[web]': 'https://praeco.ochinimus.app/', [`agent-registration[${registry}][${st.agentId}]`]: '1' };
const calls = Object.entries(texts).map(([k, v]) => encodeFunctionData({ abi: R.abi, functionName: 'setText', args: [node, k, v] }));
calls.push(encodeFunctionData({ abi: R.abi, functionName: 'setData', args: [node, 'payment-preference', hbar] }));
calls.push(encodeFunctionData({ abi: R.abi, functionName: 'setAddr', args: [node, 60n, acct.address] }));
const hederaCoin = BigInt(0x80000000) | BigInt(e.HEDERA_NETWORK === 'mainnet' ? 295 : 296);
const evm = (await (await fetch('https://testnet.mirrornode.hedera.com/api/v1/accounts/' + e.HEDERA_ACCOUNT_ID)).json()).evm_address;
calls.push(encodeFunctionData({ abi: R.abi, functionName: 'setAddr', args: [node, hederaCoin, evm] }));
// The deployed resolver's multicall reverted as a batch (measured), while each setter works alone, so records go one by one.
const txs = []; for (const data of calls) { const h = await w.sendTransaction({ to: R.address, data, gas: 2500000n }); const r = await pub.waitForTransactionReceipt({ hash: h }); if (r.status !== 'success') throw new Error('record tx reverted ' + h); txs.push(h); }
console.log('records txs', txs.length, txs.at(-1)); console.log('payment-preference', hbar, 'registry key', registry);
