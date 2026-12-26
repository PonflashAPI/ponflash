<p align="center"><img src="brand/logo.png" width="120" alt="Ponflash"></p>

<h1 align="center">Ponflash</h1>

<p align="center"><b>The first flash arbitrage with Pons API.</b><br>
<a href="https://ponflash.com">ponflash.com</a> · <a href="https://ponflash.com/docs">Docs</a> · <a href="https://x.com/PonflashAPI">X</a> · <a href="https://robinhoodchain.blockscout.com/address/0x27254B08d9A778d3dc299EB79a05b86e43154999">Contract</a></p>

![Ponflash](og.jpg)

Ponflash finds the same Pons coin or Pons-approved asset at two prices on Robinhood Chain. It borrows the size, trades both pools and repays the loan in one transaction. You bring gas. If the cycle does not pay, the transaction reverts and no tokens move.

## $PONFLASH

CA: `0x865E1a3609B7F7E59075123Ac7fABD3b46412A1f` on Robinhood Chain. [Buy on Pons](https://ponsfamily.com/launchpad/0x865e1a3609b7f7e59075123ac7fabd3b46412a1f).

## What is in the app

| Page | What it does |
| --- | --- |
| [Flash board](https://ponflash.com/app) | 40 approved assets across 107 pools. Shows each gap, the exact result from the contract, and runs the cycle from your wallet. |
| [Terminal](https://ponflash.com/terminal) | New and busy Pons coins with charts, live trades, a buy and sell box, and flash loops between a coin's pools. |
| [Agent](https://ponflash.com/agent) | Watches the board and coin loops by your rules, explains each decision, asks your wallet to sign. |
| [Dashboard](https://ponflash.com/dashboard) | Contract state, landed cycles, best gaps, busy coins and Pons API status. |
| [Docs](https://ponflash.com/docs) | How a cycle works, how to call the contract from a bot, fees and risks. |

## How a cycle works

```
borrow   ETH or USDG from the Uniswap v4 PoolManager
buy      the coin in the cheaper pool
sell     it in the dearer pool
convert  through WETH/USDG when the pools are priced differently
repay    the loan
share    10% of the profit to the treasury, 90% to the caller
```

The contract reverts with `Unprofitable` when the cycle ends with no more than it started with, and with `MinProfit` when the caller would receive less than the minimum they set. A reverted cycle costs gas only.

## What Pons decides

PonFlash trades a token only when at least one of these is true at that moment, checked on chain in every cycle:

- the Pons factory approves it as a pair asset (the list the Pons API serves at `/v1/quote-assets`)
- the current or v2 Pons factory launched it
- it is PONS, ETH, WETH or USDG

The owner of PonFlash cannot add a token.

## Engine contract

This contract runs the flash cycles. It is not the $PONFLASH token.

| | |
| --- | --- |
| Network | Robinhood Chain, chain id 4663 |
| Engine address | [`0x27254B08d9A778d3dc299EB79a05b86e43154999`](https://robinhoodchain.blockscout.com/address/0x27254B08d9A778d3dc299EB79a05b86e43154999) |
| Source | [`contracts/src/PonFlash.sol`](contracts/src/PonFlash.sol), Solidity 0.8.28 |
| Fee | 10% of profit, capped at 20% in the code |

No upgrade path, no balance held between transactions, no token approvals from callers. The owner can change the fee up to the cap, change the treasury, pause new cycles, hand over ownership, and return tokens sent to the contract by mistake.

```solidity
struct Leg { address pool; address tokenIn; address tokenOut; uint24 fee; int24 tickSpacing; address hooks; }

function flash(Leg[] route, address start, uint256 amountIn, uint256 minProfit, address to, uint256 deadline)
function quote(Leg[] route, address start, uint256 amountIn) returns (uint256 amountOut)   // use eth_call
function quoteMany(Leg[][] routes, address[] starts, uint256[] amounts) returns (uint256[] amountOut, bool[] ok)
function isPons(address token) returns (bool)
```

A leg with `pool` set to zero is a Uniswap v4 pool named by its key. Any other value is a v3-style pool.

## Run it

Needs Node 22 or newer.

```bash
npm install
npm run dev        # http://127.0.0.1:6077
npm test           # no wallet needed
```

No keys are required. Set `RH_RPC_URL` to use your own Robinhood Chain RPC.

### Contract tests

They run against real pools on a fork, so they need [Foundry](https://getfoundry.sh) and an RPC. `FORK_BLOCK` is a recent block number.

```bash
cd contracts
git clone --depth 1 https://github.com/foundry-rs/forge-std lib/forge-std
FORK_URL=https://rpc.mainnet.chain.robinhood.com FORK_BLOCK=<block> forge test
```

### Browser tests

They click through the real pages in headless Chrome and land signed transactions on a local fork, never on mainnet.

```bash
node tools/rpc-local.mjs                                                    # terminal 1
anvil --fork-url http://127.0.0.1:8670 --port 8673 --chain-id 4663 --auto-impersonate   # terminal 2
npm run dev                                                                 # terminal 3
node tools/e2e-app.mjs board       # also: terminal, agent, dashboard
node tools/e2e-coins.mjs trade     # also: flash
```

## Layout

```
*.html, css/, js/   the site: plain HTML, CSS and ES modules, no framework
js/config.js        addresses, assets and pools
js/chain.js         reads every pool and builds the board
js/engine.js        quotes and flashes through PonFlash
js/loops.js         flash loops for Pons coins
js/swap.js          the buy and sell box
src/hero3d.js       the 3D mascot (npm run build:3d bundles it into js/)
api/                serverless functions
contracts/          PonFlash, its tests and the deploy script
tools/              dev server, pool scanner and tests
```

| Endpoint | Returns |
| --- | --- |
| `GET /api/board` | every pool, the Pons-listed markets and exact quotes for the widest gaps, in one cached answer |
| `GET /api/pons?r=status`, `?r=assets` | Pons API status and approved assets |
| `GET /api/market?r=coins` | new and busy Pons coins |
| `POST /api/rpc` | read-only JSON-RPC to Robinhood Chain. Write methods are refused: transactions go out from your own wallet. |

## Pons in numbers

Read from the Pons factory events on Robinhood Chain, December 2026. Volume is from DefiLlama.

| | |
| --- | --- |
| ![769 coins launched on 24 December, the most of any day from 1 to 24 December](img/pons/days.png) | ![564 of 1,078 coins launched in the first 29 hours came through the Pons API](img/pons/api.png) |
| ![Coins launched against each stock, NVIDIA first with 147](img/pons/pairs.png) | ![Coins launched against food stocks, Coca-Cola first with 7](img/pons/food.png) |

![$3.05B traded through Pons since August](img/pons/volume.png)

The banners are drawn in 3D by `node tools/promo/stats.mjs <work dir> <out dir>`. The numbers are fixed in the code as of 25 December 2026.

## Where the numbers come from

Quotes, loop results, charts and trades are read from Robinhood Chain. New coins come from the Pons factories' launch events. Approved assets and service status come from the Pons API. Volume, market cap, liquidity totals and pictures come from DexScreener, and GeckoTerminal helps find busy coins.

## Risks

- Gaps are short-lived. Someone else can take one between your quote and your transaction, and then yours reverts.
- PonFlash has automated tests on real pools but no outside audit.
- Pons coins are volatile and most lose their value.

Ponflash is an independent project built on the public Pons API. Pons and Robinhood do not run it. Nothing here is financial advice.
