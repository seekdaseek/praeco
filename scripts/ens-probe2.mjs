import { createPublicClient, http } from 'viem'; import { sepolia } from 'viem/chains'; import { readFileSync } from 'node:fs';
import { loadEnv } from '../src/env.mjs';
const c = createPublicClient({ chain: sepolia, transport: http('https://ethereum-sepolia-rpc.publicnode.com') });
const dir = process.argv[2]; const me = loadEnv().ENS_AGENT_ADDRESS;
console.log('agent eth balance', Number(await c.getBalance({ address: me })) / 1e18);
const toks = { docsMockUSDC: '0x16f95d91dba7da3aca778ec053df0ff6c6a8aa8e', circleUSDC: '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238', docsDAI: '0x278053acc97888e63ec81c80fec641bf0bf19664' };
for (const pre of ['sepolia-', 'sepolia-official-v1-20260525-r2-']) {
  const reg = JSON.parse(readFileSync(`${dir}/${pre}ETHRegistrar.json`, 'utf8')); const mu = JSON.parse(readFileSync(`${dir}/${pre}MockUSDC.json`, 'utf8')).address;
  console.log('==', pre, 'registrar', reg.address);
  for (const [n, t] of Object.entries({ ...toks, depMockUSDC: mu })) {
    try { const p = await c.readContract({ address: reg.address, abi: reg.abi, functionName: 'getRegisterPrice', args: ['praecoagent', 31536000n, t] }); console.log(' ', n, t, 'price', p.toString()); }
    catch (e) { console.log(' ', n, 'ERR', (e.shortMessage || e.message).slice(0, 90)); }
  }
  for (const f of ['MIN_COMMITMENT_AGE', 'MIN_REGISTER_DURATION']) console.log(' ', f, (await c.readContract({ address: reg.address, abi: reg.abi, functionName: f })).toString());
  console.log('  available praecoagent:', await c.readContract({ address: reg.address, abi: reg.abi, functionName: 'isAvailable', args: ['praecoagent'] }));
}
