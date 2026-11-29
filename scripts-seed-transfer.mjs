#!/usr/bin/env node
// One-time REAL seed transfer: sends a small amount of real Base USDC + ETH gas from an existing
// funded wallet to a freshly-spawned Vineyard instance's own address. Run once, manually, per seed.
import { createWalletClient, createPublicClient, http, parseUnits, erc20Abi } from 'viem';
import { base } from 'viem/chains';
import { privateKeyToAccount } from 'viem/accounts';

const SOURCE_KEY = process.env.SOURCE_KEY;
const TO = process.env.TO_ADDRESS;
const USDC = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';
const USDC_AMOUNT = process.env.USDC_AMOUNT || '0.3';
const ETH_GAS_AMOUNT = process.env.ETH_GAS_AMOUNT || '0.00003';

if (!SOURCE_KEY || !TO) {
  console.error('SOURCE_KEY and TO_ADDRESS env vars required');
  process.exit(1);
}

const account = privateKeyToAccount(SOURCE_KEY);
const wallet = createWalletClient({ account, chain: base, transport: http('https://mainnet.base.org') });
const publicClient = createPublicClient({ chain: base, transport: http('https://mainnet.base.org') });

console.log('From:', account.address, '-> To:', TO);

const ethTx = await wallet.sendTransaction({ to: TO, value: parseUnits(ETH_GAS_AMOUNT, 18) });
console.log('ETH gas tx sent:', ethTx);
await publicClient.waitForTransactionReceipt({ hash: ethTx });
console.log('ETH gas tx confirmed.');

const usdcTx = await wallet.writeContract({
  address: USDC,
  abi: erc20Abi,
  functionName: 'transfer',
  args: [TO, parseUnits(USDC_AMOUNT, 6)],
});
console.log('USDC transfer tx sent:', usdcTx);
const receipt = await publicClient.waitForTransactionReceipt({ hash: usdcTx });
console.log('USDC transfer confirmed. status:', receipt.status, 'block:', receipt.blockNumber.toString());
