// ENSv2: each account uses its own PermissionedResolver proxy. Deploy one via the VerifiableFactory, then point praeco.eth at it.
import { createPublicClient, createWalletClient, http, encodeFunctionData, parseEventLogs, toHex } from 'viem'; import { privateKeyToAccount } from 'viem/accounts'; import { sepolia } from 'viem/chains';
import { readFileSync, writeFileSync } from 'node:fs'; import { loadEnv } from '../src/env.mjs';
const J = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url))); const D = J('../ens/deployment-sepolia.json').contracts; const IMPL = J('../ens/PermissionedResolverImpl.json'), FAC = J('../ens/VerifiableFactory.json');
const SF = new URL('../ens/state.json', import.meta.url); const st = J('../ens/state.json');
const acct = privateKeyToAccount(loadEnv().ENS_AGENT_PRIVATE_KEY); const t = http('https://ethereum-sepolia-rpc.publicnode.com');
const pub = createPublicClient({ chain: sepolia, transport: t }), w = createWalletClient({ account: acct, chain: sepolia, transport: t });
const M = BigInt('0x' + '1'.repeat(32)); const ALL = M | (M << 128n); // every role nibble + its admin counterpart
if (!st.resolverProxy && st.resolverDeployTx) { // recover from a receipt
  const r = await pub.getTransactionReceipt({ hash: st.resolverDeployTx }); const ev = parseEventLogs({ abi: FAC.abi, logs: r.logs, eventName: 'ProxyDeployed' })[0]; st.resolverProxy = Object.values(ev.args).find((v) => typeof v === 'string' && /^0x[0-9a-fA-F]{40}$/.test(v) && v.toLowerCase() !== acct.address.toLowerCase() && v.toLowerCase() !== IMPL.address.toLowerCase()); writeFileSync(SF, JSON.stringify(st, null, 1)); console.log('recovered', st.resolverProxy, ev.args);
}
if (!st.resolverProxy) {
  const data = encodeFunctionData({ abi: IMPL.abi, functionName: 'initialize', args: [acct.address, ALL] });
  const h = await w.writeContract({ address: FAC.address, abi: FAC.abi, functionName: 'deployProxy', args: [IMPL.address, BigInt(Date.now()), data] });
  const r = await pub.waitForTransactionReceipt({ hash: h }); if (r.status !== 'success') throw new Error('deploy failed');
  const ev = parseEventLogs({ abi: FAC.abi, logs: r.logs, eventName: 'ProxyDeployed' })[0]; st.resolverProxy = Object.values(ev.args).find((v) => typeof v === 'string' && /^0x[0-9a-fA-F]{40}$/.test(v) && v.toLowerCase() !== acct.address.toLowerCase() && v.toLowerCase() !== IMPL.address.toLowerCase()); st.resolverDeployTx = h; writeFileSync(SF, JSON.stringify(st, null, 1));
  console.log('resolver proxy', st.resolverProxy, h);
}
if (!st.setResolverTx) {
  const tokenId = await pub.readContract({ address: D.ETHRegistry.address, abi: D.ETHRegistry.abi, functionName: 'findTokenId', args: ['praeco'] });
  const h = await w.writeContract({ address: D.ETHRegistry.address, abi: D.ETHRegistry.abi, functionName: 'setResolver', args: [tokenId, st.resolverProxy] });
  const r = await pub.waitForTransactionReceipt({ hash: h }); if (r.status !== 'success') throw new Error('setResolver failed'); st.setResolverTx = h; writeFileSync(SF, JSON.stringify(st, null, 1));
}
console.log('resolver now', await pub.readContract({ address: D.ETHRegistry.address, abi: D.ETHRegistry.abi, functionName: 'getResolver', args: ['praeco'] }));
