// Plain buys and sells of a Pons coin in its Uniswap v4 pool, through Uniswap's own Universal Router. No DOM here.
import { V4 } from './config.js';
import { rpc, ethCall, encodeAbi, encodeCall, decodeResult, fragment } from './rpc.js';
import { sendCall, WalletError } from './wallet.js';
import { revertData } from './engine.js';

export const ETH = '0x0000000000000000000000000000000000000000';
const KEY = '(address c0,address c1,uint24 fee,int24 ts,address hooks)';
const ABI = [
  `function quoteExactInputSingle((${KEY} key,bool down,uint128 amount,bytes hookData) p) returns (uint256 out,uint256 gas)`,
  'function execute(bytes commands,bytes[] inputs,uint256 deadline) payable',
  'function approve(address spender,uint256 amount) returns (bool)',
  'function balanceOf(address owner) view returns (uint256)',
  'function decimals() view returns (uint8)',
];
const P2 = [
  'function approve(address token,address spender,uint160 amount,uint48 expiration)',
  'function allowance(address owner,address token,address spender) view returns (uint160 amount,uint48 expiration,uint48 nonce)',
];
const ERC = ['function allowance(address owner,address spender) view returns (uint256)'];
const f = (n) => fragment(ABI, n);
const call = async (to, frag, args) => decodeResult(frag, await ethCall({ to, data: encodeCall(frag, args) }));

const keyOf = (pool, coin) => {
  const [a, b] = pool.quote.toLowerCase() < coin.toLowerCase() ? [pool.quote, coin] : [coin, pool.quote];
  return [a, b, pool.fee, pool.ts, pool.hooks];
};

export const balance = async (token, owner) => (token === ETH ? BigInt(await rpc('eth_getBalance', [owner, 'latest'])) : await call(token, f('balanceOf'), [owner]));
export const decimalsOf = async (token) => (token === ETH ? 18 : Number(await call(token, f('decimals'), [])));

/** Exact output of a swap right now, every fee included. */
export async function quote({ pool, coin, buy, amount }) {
  const key = keyOf(pool, coin);
  const tokenIn = buy ? pool.quote : coin;
  try {
    const [out] = await call(V4.quoter, f('quoteExactInputSingle'), [[key, tokenIn.toLowerCase() === key[0].toLowerCase(), amount, '0x']]);
    return out;
  } catch (e) {
    if (revertData(e) || /revert/i.test(e.message)) throw new Error('This pool cannot fill that size right now. Try a smaller amount.');
    throw new Error('The network did not answer. Try again in a moment.');
  }
}

/** One Universal Router call: swap the exact input, pay it, take the output or revert under minOut. */
export function swapData({ pool, coin, buy, amount, minOut, deadline }) {
  const key = keyOf(pool, coin);
  const [tokenIn, tokenOut] = buy ? [pool.quote, coin] : [coin, pool.quote];
  const params = [
    encodeAbi([`(${KEY.replace(/ \w+(?=[,)])/g, '')},bool,uint128,uint128,bytes)`], [[key, tokenIn.toLowerCase() === key[0].toLowerCase(), amount, minOut, '0x']]),
    encodeAbi(['address', 'uint256'], [tokenIn, amount]),
    encodeAbi(['address', 'uint256'], [tokenOut, minOut]),
  ];
  const input = encodeAbi(['bytes', 'bytes[]'], ['0x060c0f', params]); // SWAP_EXACT_IN_SINGLE, SETTLE_ALL, TAKE_ALL
  return { to: V4.router, data: encodeCall(f('execute'), ['0x10', [input], BigInt(deadline)]), value: tokenIn === ETH ? amount : 0n };
}

/** Everything the wallet has to sign, in order. Approvals cover this amount only and expire within the hour. */
export async function swap({ pool, coin, buy, amount, minOut, account, say = () => {} }) {
  const tokenIn = buy ? pool.quote : coin;
  if ((await balance(tokenIn, account)) < amount) throw new WalletError(`Your wallet does not hold that much ${buy ? pool.symbol : 'of this coin'}.`, 'revert');
  const step = async (text, tx) => {
    say(`${text} Confirm in your wallet.`);
    const t = await sendCall(tx);
    say('Sent. Waiting for the chain.');
    const r = await t.wait();
    if (r.status !== 'success') throw new WalletError('The transaction reverted on chain. Only gas was spent.', 'revert');
    return { ...r, hash: t.hash };
  };
  const now = () => Math.floor(Date.now() / 1000);
  if (tokenIn !== ETH) {
    const ok = await call(tokenIn, fragment(ERC, 'allowance'), [account, V4.permit2]);
    if (ok < amount) await step('First, allow this amount.', { to: tokenIn, data: encodeCall(f('approve'), [V4.permit2, amount]) });
    const [cap, until] = await call(V4.permit2, fragment(P2, 'allowance'), [account, tokenIn, V4.router]);
    if (cap < amount || Number(until) < now() + 120) await step('Then let the Uniswap router use it.', { to: V4.permit2, data: encodeCall(fragment(P2, 'approve'), [tokenIn, V4.router, amount, BigInt(now() + 3000)]) });
  }
  return step(buy ? 'Buying.' : 'Selling.', swapData({ pool, coin, buy, amount, minOut, deadline: now() + 180 }));
}
