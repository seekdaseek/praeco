import { createPublicClient, http, parseAbi } from 'viem'; import { sepolia } from 'viem/chains'; import { readFileSync } from 'node:fs';
const c = createPublicClient({ chain: sepolia, transport: http('https://ethereum-sepolia-rpc.publicnode.com') });
const dir = process.argv[2];
for (const pre of ['sepolia-', 'sepolia-official-v1-20260525-r2-']) {
  const a = (n) => JSON.parse(readFileSync(`${dir}/${pre}${n}.json`, 'utf8'));
  const reg = a('ETHRegistrar'); const code = await c.getCode({ address: reg.address });
  console.log(pre, 'registrar', reg.address, 'code bytes', code ? (code.length - 2) / 2 : 0);
  if (!code || code === '0x') continue;
  const fns = reg.abi.filter((x) => x.type === 'function').map((x) => `${x.name}(${x.inputs.map((i) => i.type).join(',')})`);
  console.log(' fns:', fns.join(' | ').slice(0, 1400));
}
const usdc = '0x16f95d91dba7da3aca778ec053df0ff6c6a8aa8e'; console.log('docs test USDC code', ((await c.getCode({ address: usdc }))?.length ?? 2) - 2);
