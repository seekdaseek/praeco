// SaucerSwap V2 (testnet): quote via QuoterV2 through the public mirror node, swap HBAR -> USDC via SwapRouter multicall(exactInput, refundETH).
import { Interface } from 'ethers';
import { AccountId, Client, PrivateKey, ContractExecuteTransaction, ContractId, TokenAssociateTransaction, Hbar, HbarUnit, TokenId } from '@hashgraph/sdk';
export const SAUCER = { router: '0.0.1414040', quoter: '0.0.1390002', whbar: '0.0.15058', usdc: '0.0.5449', fee: 3000, usdcDecimals: 6,
  docs: 'https://docs.saucerswap.finance/developers/contracts.md#hedera-testnet' };
const MIRROR = 'https://testnet.mirrornode.hedera.com';
const solidity = (id) => '0x' + AccountId.fromString(id).toSolidityAddress();
const abi = new Interface([
  'function exactInput((bytes path,address recipient,uint256 deadline,uint256 amountIn,uint256 amountOutMinimum)) payable returns (uint256)',
  'function refundETH() payable', 'function multicall(bytes[] data) payable returns (bytes[])',
  'function quoteExactInput(bytes path,uint256 amountIn) returns (uint256 amountOut,uint160[] sqrtPriceX96AfterList,uint32[] initializedTicksCrossedList,uint256 gasEstimate)']);
export const pathHbarToUsdc = () => '0x' + solidity(SAUCER.whbar).slice(2) + SAUCER.fee.toString(16).padStart(6, '0') + solidity(SAUCER.usdc).slice(2);
// Returns USDC smallest units for `tinybar` HBAR in. Read-only.
export async function quote(tinybar) {
  const data = abi.encodeFunctionData('quoteExactInput', [pathHbarToUsdc(), BigInt(tinybar)]);
  const r = await fetch(`${MIRROR}/api/v1/contracts/call`, { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ block: 'latest', data, to: solidity(SAUCER.quoter), gas: 1500000, estimate: false }) });
  const j = await r.json(); if (!r.ok || !j.result) throw new Error('quote failed: ' + JSON.stringify(j).slice(0, 200));
  return abi.decodeFunctionResult('quoteExactInput', j.result)[0];
}
export async function isAssociated(accountId, tokenId = SAUCER.usdc) {
  const r = await fetch(`${MIRROR}/api/v1/accounts/${accountId}/tokens?token.id=${tokenId}`); const j = await r.json(); return (j.tokens || []).length > 0;
}
// The router rejects the long-zero form for ECDSA accounts (INVALID_ALIAS_KEY, measured), so the recipient is the account's EVM alias.
export async function evmAddress(accountId) { const j = await (await fetch(`${MIRROR}/api/v1/accounts/${accountId}`)).json(); return j.evm_address; }
export async function balanceHbar(accountId) { const j = await (await fetch(`${MIRROR}/api/v1/accounts/${accountId}`)).json(); return Number(j.balance.balance) / 1e8; }
export async function swapHbarForUsdc(client, accountId, tinybar, minOut, ttlSec = 120) {
  if (!(await isAssociated(accountId))) { const a = await new TokenAssociateTransaction().setAccountId(accountId).setTokenIds([TokenId.fromString(SAUCER.usdc)]).execute(client); await a.getReceipt(client); }
  const params = { path: pathHbarToUsdc(), recipient: await evmAddress(accountId), deadline: Math.floor(Date.now() / 1000) + ttlSec, amountIn: BigInt(tinybar), amountOutMinimum: BigInt(minOut) };
  const multi = abi.encodeFunctionData('multicall', [[abi.encodeFunctionData('exactInput', [params]), abi.encodeFunctionData('refundETH')]]);
  const tx = await new ContractExecuteTransaction().setContractId(ContractId.fromString(SAUCER.router)).setPayableAmount(Hbar.from(BigInt(tinybar).toString(), HbarUnit.Tinybar))
    .setGas(900000).setFunctionParameters(Buffer.from(multi.slice(2), 'hex')).execute(client);
  const rec = await tx.getRecord(client);
  return { tx: tx.transactionId.toString(), status: rec.receipt.status.toString(), gasUsed: Number(rec.contractFunctionResult?.gasUsed ?? 0) };
}
