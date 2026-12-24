/*
 * Ponflash shared configuration (js/config.js).
 *
 * A plain ES module with no DOM access at import time, so browser pages, the Node API routes
 * (api/*.js) and the tools import the same file. Addresses are EIP-55 checksummed.
 *
 * Two regions are generated and never edited by hand:
 *   GENERATED:POOLS    by tools/scan-pools.mjs: every Robinhood stock token with two or more live
 *                      Uniswap v3 pools (the arbitrage universe). A snapshot; pages read live state.
 *   GENERATED:DEPLOY   the flash engine (contracts/src/PonFlash.sol)
 */

export const CHAIN = Object.freeze({
  id: 4663,
  hex: '0x1237',
  name: 'Robinhood Chain',
  rpc: 'https://rpc.mainnet.chain.robinhood.com', // public node, no CORS: browsers use rpcProxy
  rpcProxy: '/api/rpc',
  explorer: 'https://robinhoodchain.blockscout.com',
  nativeCurrency: Object.freeze({ name: 'Ether', symbol: 'ETH', decimals: 18 }),
  maxBatch: 5, // the node refuses bigger JSON-RPC batches
  logsChunk: 10_000_000, // eth_getLogs block span per request
});

export const BRAND = Object.freeze({
  name: 'Ponflash',
  tagline: 'The first flash arbitrage with Pons API.',
});

// $PONFLASH, launched on Pons. The plate in the header, the buy link and Copy CA all read from here.
export const TOKEN = Object.freeze({ symbol: 'PONFLASH', ca: '0x865E1a3609B7F7E59075123Ac7fABD3b46412A1f', buyUrl: 'https://ponsfamily.com/launchpad/0x865e1a3609b7f7e59075123ac7fabd3b46412a1f' });

// The official Pons Launch API (docs.ponsfamily.com/launch-api). Browsers go through /api/pons.
export const PONS = Object.freeze({
  factory: '0x134216dE473810945cD63d6c874e7a5c42E64ced', // approvedPairTokens(token) decides what PonFlash may trade
  factoryV2: '0x7eD598BcEf8bd9Edd8C97A195C6d13f40801EC7e', // earlier launches, still trading
  token: '0x39dBED3a2bd333467115dE45665cC57F813C4571', // $PONS
  api: 'https://launchapi.ponsfamily.com/v1',
  docs: 'https://docs.ponsfamily.com/launch-api/overview',
  site: 'https://ponsfamily.com',
});

export const UNI = Object.freeze({
  factory: '0x1f7d7550B1b028f7571E69A784071F0205FD2EfA',
  swapRouter02: '0xCaf681a66D020601342297493863E78C959E5cb2',
  weth: '0x0Bd7D308f8E1639FAb988df18A8011f41EAcAD73',
  quoter: null, // no working Quoter on this chain: the engine quotes itself (see ENGINE)
  wethUsdgPool: '0x52e65B17fB6E5BA00Ed806f37Afcd2DaA50271Ca', // WETH/USDG 0.01%, the ETH price in dollars
  wethUsdgFee: 100,
  fees: Object.freeze([100, 500, 3000, 10000]),
});

// Uniswap v4: one PoolManager holds every pool. poolKeys() turns a pool id into the key a swap needs.
export const V4 = Object.freeze({
  manager: '0x8366a39CC670B4001A1121B8F6A443A643e40951',
  positions: '0x58daec3116aae6D93017bAAea7749052E8a04fA7',
  stateView: '0xF3334192D15450CdD385c8B70e03f9A6bD9E673b',
  quoter: '0xe202BB8dd524eE9C5E679e5B5809f7A373a982Ef',
  router: '0x8876789976dEcBfCbBbe364623C63652db8C0904',
  permit2: '0x000000000022D473030F116dDEE9F6B43aC78BA3',
});

export const USDG = Object.freeze({ address: '0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168', symbol: 'USDG', decimals: 6 });
export const WETH = Object.freeze({ address: UNI.weth, symbol: 'WETH', decimals: 18 });

export const MULTICALL3 = '0xcA11bde05977b3631167028862bE2a173976CA11';

// Every Robinhood stock token is the same 283-byte beacon proxy, so one runtime code hash tells a real
// stock token from a memecoin wearing its ticker. Match chain data by ADDRESS or code hash, never by symbol.
export const RH_TOKEN_CODEHASH = '0x6c1fdd40002dcb440c7fff6a84171404d279ccb057803b65826f7546acd65630';

export const STOCK_REGISTRY = Object.freeze({
  factory: '0x4783C67b63dE2B358Ac5951a7D41F47A38F3C046',
  deployedEvent: 'Deployed(bytes32,address,string,string)',
  deployedTopic: '0xd9b0c6a1c0de228715ad0fa09f3259686ee84f8cc675e03ef7e47a9cdafa76d6',
});

/*
 * Protocol parameters from the build spec (SPEC.md section 4), for copy and for quotes before a page has
 * read the engine. The deployed engine is the authority for the fee: read feeBps().
 */
export const PROTOCOL = Object.freeze({
  feeBps: 1000, // 10% of the PROFIT of a cycle goes to the treasury; the caller keeps 90%
  maxFeeBps: 2000, // the engine cannot be set above 20%
  maxHops: 4,
  slippageBps: 30, // the app's default minProfit guard: profit may shrink by this share of the quote
  refreshMs: 6000, // scanner refresh
  sizeGridUsd: Object.freeze([25, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000]), // sizes the app quotes
});

/*
 * The engine, live on Robinhood Chain at the address below: every quote and every cycle goes to it. If
 * `address` is ever cleared the app falls back to an eth_call state override (the compiled runtime in
 * js/engine-code.js placed at `previewAddress`) and the Execute button reads "Engine deploys soon". Never shown on a page (SPEC.md: no contract addresses).
 */
// GENERATED:DEPLOY:BEGIN
export const ENGINE = Object.freeze({ address: '0x27254B08d9A778d3dc299EB79a05b86e43154999', block: 145338591, previewAddress: '0x00000000000000000000000000000000f1a54000' });
// GENERATED:DEPLOY:END

// GENERATED:POOLS:BEGIN
export const POOLS_NOTE = Object.freeze({ scannedAt: '2026-12-24', ethUsd: 1526.14, minSideUsd: 200 });
export const UNIVERSE = Object.freeze([
  Object.freeze({ symbol: 'NVDA', label: 'NVIDIA', name: 'NVIDIA • Robinhood Token', address: '0xd0601CE157Db5bdC3162BbaC2a2C8aF5320D9EEC', decimals: 18, priceUsd: 140.81, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'WETH', fee: 500, address: '0x62AB521f71431f78ac374CdbadC6cda3c8916b6C', stockIsToken0: false }),
      Object.freeze({ quote: 'WETH', fee: 3000, address: '0xC0Be1cb0f674D9737C72B2A63fC542361185b807', stockIsToken0: false }),
      Object.freeze({ quote: 'USDG', fee: 500, address: '0xd4EB21209C4D6093f80B5b84f5C45cc093EA14a3', stockIsToken0: false }),
      Object.freeze({ quote: 'USDG', fee: 3000, address: '0xB944cec30Bd4175855215D767ADC81F39e5f7E2B', stockIsToken0: false }),
      Object.freeze({ quote: 'USDG', fee: 10000, address: '0xc277560DF3689A401bA7deDd7626168b234Ceb5e', stockIsToken0: false }),
    ]) }),
  Object.freeze({ symbol: 'SPCX', label: 'SpaceX', name: 'Space Exploration Technologies Corp. Class A Common Stock • Robi', address: '0x4a0E65A3EcceC6dBe60AE065F2e7bb85Fae35eEa', decimals: 18, priceUsd: 155.576, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'USDG', fee: 500, address: '0xc61284332117c3FB23A2A56cceFFD07F7aF60029', stockIsToken0: true }),
      Object.freeze({ quote: 'USDG', fee: 3000, address: '0xEb07d9587eFD1778dFb9c385Ec43EF6d5F9fE401', stockIsToken0: true }),
      Object.freeze({ quote: 'WETH', fee: 500, address: '0xC3c9F0171490Ef0F4536fe493F3b0EbB5ee0CB5e', stockIsToken0: false }),
    ]) }),
  Object.freeze({ symbol: 'USO', label: 'United States Oil Fund', name: 'United States Oil Fund • Robinhood Token', address: '0xa30FA36Db767ad9eD3f7a60fC79526fB4d56D344', decimals: 18, priceUsd: 137.388, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'USDG', fee: 3000, address: '0x02175608F1b5E6b5ed221cCFdC7Be197D111D915', stockIsToken0: false }),
      Object.freeze({ quote: 'USDG', fee: 10000, address: '0x6ED11C7DfD8e2ca5620eed29a7B9b53AE90dD0D2', stockIsToken0: false }),
    ]) }),
  Object.freeze({ symbol: 'CRCL', label: 'Circle', name: 'Circle Internet Group • Robinhood Token', address: '0xdF0992E440dD0be65BD8439b609d6D4366bf1CB5', decimals: 18, priceUsd: 46.7691, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'USDG', fee: 3000, address: '0x654E4143e82a5824445Ade0824351C2A9ACD95a8', stockIsToken0: false }),
      Object.freeze({ quote: 'WETH', fee: 10000, address: '0x754DdD4bF8E8635B4301a7f4Af2Ea7A82AB6cEA7', stockIsToken0: false }),
    ]) }),
  Object.freeze({ symbol: 'COIN', label: 'Coinbase', name: 'Coinbase • Robinhood Token', address: '0x6330D8C3178a418788dF01a47479c0ce7CCF450b', decimals: 18, priceUsd: 98.434, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'WETH', fee: 3000, address: '0x6707aeAc7D0e519B083219d27BB427364363183A', stockIsToken0: false }),
      Object.freeze({ quote: 'USDG', fee: 500, address: '0x3a6eC0aa6C702323414d449B5F60f4B742A82dED', stockIsToken0: false }),
    ]) }),
  Object.freeze({ symbol: 'QQQ', label: 'Invesco QQQ', name: 'Invesco QQQ • Robinhood Token', address: '0xD5f3879160bc7c32ebb4dC785F8a4F505888de68', decimals: 18, priceUsd: 678.989, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'USDG', fee: 500, address: '0xD60A5d14dB690B7Afad71F76B108071D7175597d', stockIsToken0: false }),
      Object.freeze({ quote: 'WETH', fee: 3000, address: '0xA40D00a55d43bA2d188039DCF88bD68f4F133E78', stockIsToken0: false }),
      Object.freeze({ quote: 'USDG', fee: 3000, address: '0xEbD78dcfc8a6b3A696f1E191aD1ff321f9579f79', stockIsToken0: false }),
      Object.freeze({ quote: 'USDG', fee: 10000, address: '0x171D5761E63799B49C4F11ebE33dE2Addf13e51b', stockIsToken0: false }),
    ]) }),
  Object.freeze({ symbol: 'GLD', label: 'SPDR Gold Trust', name: 'SPDR Gold Trust • Robinhood Token', address: '0xC9a981FEE1F9DEc688bb123ccDeCc63D0deBFC4e', decimals: 18, priceUsd: 331.227, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'USDG', fee: 3000, address: '0x7A6A053eCCf1446A2633E05aA6D40D09381997ec', stockIsToken0: false }),
      Object.freeze({ quote: 'WETH', fee: 500, address: '0x26250bA84465454bc731F710E46F1f32b167d66B', stockIsToken0: false }),
      Object.freeze({ quote: 'WETH', fee: 10000, address: '0x98996e833EA35EC17c3645Ca7b6Dd40d188564C4', stockIsToken0: false }),
      Object.freeze({ quote: 'USDG', fee: 500, address: '0xBA2f1ed4cEB2169D538d1e614D847E83C5A55913', stockIsToken0: false }),
      Object.freeze({ quote: 'WETH', fee: 3000, address: '0x3F82cBa4969c75F7b2F0dce9af3AC8a44C107099', stockIsToken0: false }),
      Object.freeze({ quote: 'USDG', fee: 10000, address: '0x32cb909aCF78354E08aa45639Ff5CD33767E730a', stockIsToken0: false }),
    ]) }),
  Object.freeze({ symbol: 'TSLA', label: 'Tesla', name: 'Tesla • Robinhood Token', address: '0x322F0929c4625eD5bAd873c95208D54E1c003b2d', decimals: 18, priceUsd: 393.845, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'USDG', fee: 3000, address: '0xf4ACdAEEB7022862A763C9B1B885e11191c889E3', stockIsToken0: true }),
      Object.freeze({ quote: 'USDG', fee: 10000, address: '0xB349FB08C2712f3A70Bad40a4d006b68d67e888b', stockIsToken0: true }),
      Object.freeze({ quote: 'WETH', fee: 3000, address: '0xA953CA88ff430e9487c60cA34d757414f4efdA07', stockIsToken0: false }),
      Object.freeze({ quote: 'USDG', fee: 500, address: '0xc4f0172D6ac8DD294Dd1137D047d5E1893760236', stockIsToken0: true }),
    ]) }),
  Object.freeze({ symbol: 'META', label: 'Meta', name: 'Meta Platforms • Robinhood Token', address: '0xc0D6457C16Cc70d6790Dd43521C899C87ce02f35', decimals: 18, priceUsd: 730.547, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'USDG', fee: 500, address: '0xBFEB2e8aDC8AD18878cB4c625e24030B9671E44D', stockIsToken0: false }),
      Object.freeze({ quote: 'WETH', fee: 3000, address: '0xa4BdB396a69617eb7F70E2cc1EF526f7340b1B0d', stockIsToken0: false }),
      Object.freeze({ quote: 'USDG', fee: 3000, address: '0x107a7Cb40d8665360ba10E59471Af06150A50922', stockIsToken0: false }),
    ]) }),
  Object.freeze({ symbol: 'MSTR', label: 'Strategy', name: 'Strategy Inc. • Robinhood Token', address: '0xec262a75e413fAfD0dF80480274532C79D42da09', decimals: 18, priceUsd: 61.6615, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'WETH', fee: 10000, address: '0x70504a6FafdbfB75fE971FAA4dD716e79aC5624c', stockIsToken0: false }),
      Object.freeze({ quote: 'USDG', fee: 10000, address: '0x17578C0e0D15da44f31677263114F71aE76653EA', stockIsToken0: false }),
    ]) }),
  Object.freeze({ symbol: 'SPY', label: 'SPDR S&P 500 ETF', name: 'SPDR S&P 500 ETF Trust • Robinhood Token', address: '0x117cc2133c37B721F49dE2A7a74833232B3B4C0C', decimals: 18, priceUsd: 738.199, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'WETH', fee: 500, address: '0xDDCBBa3666f578E3F09516f21Ff85BFee859AB5e', stockIsToken0: false }),
      Object.freeze({ quote: 'USDG', fee: 500, address: '0xa7Bb1AC63BBaB0C44316E6c8C455213441689167', stockIsToken0: true }),
      Object.freeze({ quote: 'USDG', fee: 3000, address: '0xA43b424Bc609495AED4BCD88d654934b510B0aD9', stockIsToken0: true }),
    ]) }),
  Object.freeze({ symbol: 'GOOGL', label: 'Alphabet', name: 'Alphabet Class A • Robinhood Token', address: '0x2e0847E8910a9732eB3fb1bb4b70a580ADAD4FE3', decimals: 18, priceUsd: 289.846, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'USDG', fee: 500, address: '0x34D0dC122CF9A8Eb296fC5e0D3A233625D7d19b7', stockIsToken0: true }),
      Object.freeze({ quote: 'WETH', fee: 10000, address: '0x8c2B4303fA0B99d07A5D3E9411497A277e65b673', stockIsToken0: false }),
      Object.freeze({ quote: 'USDG', fee: 3000, address: '0x553e9a453425CD9B90919F317061FbC3794CC57a', stockIsToken0: true }),
    ]) }),
  Object.freeze({ symbol: 'RDDT', label: 'Reddit', name: 'Reddit • Robinhood Token', address: '0x05b37Fb53A299a1b874A619e1c4C404D52C36F4C', decimals: 18, priceUsd: 115.182, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'USDG', fee: 10000, address: '0xa8744E76aED23B05F0126335E7BD38f7935D19fe', stockIsToken0: true }),
      Object.freeze({ quote: 'WETH', fee: 10000, address: '0xA541143F20D7b0643123064aBF25F423E375b531', stockIsToken0: true }),
      Object.freeze({ quote: 'WETH', fee: 3000, address: '0x714187EeD11d8fc9500ff6798734c8BB63a8A19b', stockIsToken0: true }),
    ]) }),
  Object.freeze({ symbol: 'DELL', label: 'Dell', name: 'Dell • Robinhood Token', address: '0x941AE714EC6D8130c7B75d67160Ca08f1e7d11Dd', decimals: 18, priceUsd: 359.667, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'USDG', fee: 10000, address: '0xc30c89cB7815A1488b7998D15eEC73961707Fc5a', stockIsToken0: false }),
      Object.freeze({ quote: 'WETH', fee: 3000, address: '0x61346CD249a6453fBa2ADa35f210376ac0B4957c', stockIsToken0: false }),
    ]) }),
  Object.freeze({ symbol: 'AAPL', label: 'Apple', name: 'Apple • Robinhood Token', address: '0xaF3D76f1834A1d425780943C99Ea8A608f8a93f9', decimals: 18, priceUsd: 343.195, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'WETH', fee: 500, address: '0x8bb3514e2204E1cDF3Ac149EFEe7Ff04D91B719f', stockIsToken0: false }),
      Object.freeze({ quote: 'USDG', fee: 500, address: '0xAae0d815EE56e4092a5E5C2911E676Fea50B2d6D', stockIsToken0: false }),
      Object.freeze({ quote: 'USDG', fee: 3000, address: '0x783C9bbB765047CFdD2b84b92b2Ca9F11D34b7Ed', stockIsToken0: false }),
      Object.freeze({ quote: 'USDG', fee: 10000, address: '0x3714aa8105DE1f384481B425788Af413748C1837', stockIsToken0: false }),
    ]) }),
  Object.freeze({ symbol: 'GME', label: 'GameStop', name: 'GameStop • Robinhood Token', address: '0x1b0E319c6A659F002271B69dB8A7df2F911c153E', decimals: 18, priceUsd: 21.2573, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'USDG', fee: 10000, address: '0xE9713f453aDB9245B19559790c96F470a18F2fDF', stockIsToken0: true }),
      Object.freeze({ quote: 'USDG', fee: 3000, address: '0x0A0675689C2Ad2a3aDe86539BCbD27B6c0764e9d', stockIsToken0: true }),
      Object.freeze({ quote: 'USDG', fee: 500, address: '0xE2b46c905E12Ab8E2f864e4821a4325884C1B126', stockIsToken0: true }),
      Object.freeze({ quote: 'WETH', fee: 500, address: '0xc6BCC95043DC48C204bB2D57fb264a10Efe0a607', stockIsToken0: false }),
    ]) }),
  Object.freeze({ symbol: 'BMNR', label: 'BitMine Immersion Technologies', name: 'BitMine Immersion Technologies • Robinhood Token', address: '0x9a7842EDed60b0FE1e03eEc342C82A397c821eD0', decimals: 18, priceUsd: 13.2123, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'WETH', fee: 10000, address: '0x5d79094DC442F44f2B7D08AB48e5E067B853Ed5e', stockIsToken0: false }),
      Object.freeze({ quote: 'WETH', fee: 3000, address: '0xC8AC4e3D0BCDce5FEf96da8BB46e4f52d5c84120', stockIsToken0: false }),
    ]) }),
  Object.freeze({ symbol: 'HIMS', label: 'Hims & Hers', name: 'Hims & Hers Health • Robinhood Token', address: '0xCceE82fE024c36fA15E1005edE3E9e4787e23D09', decimals: 18, priceUsd: 13.3868, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'WETH', fee: 10000, address: '0xd10E6245961D697d975963682ECe9979E9917fBC', stockIsToken0: false }),
      Object.freeze({ quote: 'USDG', fee: 3000, address: '0xC8C90d3a1c1a24967E773ac2aD0d456BA3E31F64', stockIsToken0: false }),
    ]) }),
  Object.freeze({ symbol: 'AMD', label: 'AMD', name: 'AMD • Robinhood Token', address: '0x86923f96303D656E4aa86D9d42D1e57ad2023fdC', decimals: 18, priceUsd: 486.114, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'USDG', fee: 3000, address: '0x48D284A2A4d3DC1b3Da08231Fe44317e7e7Aa51f', stockIsToken0: false }),
      Object.freeze({ quote: 'WETH', fee: 3000, address: '0x5ca1B5e6Cb510b3bf53E7cd8f7d9B5a71b4a4dc0', stockIsToken0: false }),
      Object.freeze({ quote: 'USDG', fee: 10000, address: '0xD6aF1dcB75cdAE4F2efc403A58eF023A51edC686', stockIsToken0: false }),
    ]) }),
  Object.freeze({ symbol: 'BE', label: 'Bloom Energy', name: 'Bloom Energy • Robinhood Token', address: '0x822CC93fFD030293E9842c30BBD678F530701867', decimals: 18, priceUsd: 216.51, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'USDG', fee: 3000, address: '0x1baD145C8F06444E0dF81c28257cd20231Bd1f16', stockIsToken0: false }),
      Object.freeze({ quote: 'WETH', fee: 3000, address: '0xe3ECA0Fa4A9Bd2C90852c94FE4A756dA11300489', stockIsToken0: false }),
    ]) }),
  Object.freeze({ symbol: 'SLV', label: 'iShares Silver Trust', name: 'iShares Silver Trust • Robinhood Token', address: '0x411eFb0E7f985935DAec3D4C3ebaEa0d0AD7D89f', decimals: 18, priceUsd: 37.8489, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'USDG', fee: 3000, address: '0x8cB787e6c315D464775289BaD00FDD67d53Ecb3D', stockIsToken0: true }),
      Object.freeze({ quote: 'WETH', fee: 3000, address: '0xCa2734C70E3C348eDcDA36A6478c9275A0Ff0c90', stockIsToken0: false }),
      Object.freeze({ quote: 'USDG', fee: 10000, address: '0x0Fa7BC480885DCf58Ad2ef63eC7289cF2481D51c', stockIsToken0: true }),
    ]) }),
  Object.freeze({ symbol: 'MRNA', label: 'Moderna', name: 'Moderna • Robinhood Token', address: '0x43B07D15cE533bEc5476d70C22a78a1B2B662155', decimals: 18, priceUsd: 250.893, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'USDG', fee: 3000, address: '0xB40196272A6d2EB5edF6d93bc4DC39856AD95E0E', stockIsToken0: true }),
      Object.freeze({ quote: 'USDG', fee: 10000, address: '0xA34d0667334074DF2d5BfD259e79E6B9cf1fA8Bf', stockIsToken0: true }),
    ]) }),
  Object.freeze({ symbol: 'SGOV', label: 'iShares 0-3 Month Treasury', name: 'iShares 0-3 Month Treasury Bond • Robinhood Token', address: '0x92FD66527192E3e61d4DDd13322Aa222DE86F9B5', decimals: 18, priceUsd: 101.589, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'USDG', fee: 3000, address: '0xfAb520051f96F4D2a32c22B6a3dD7fFfdf231bFe', stockIsToken0: false }),
      Object.freeze({ quote: 'USDG', fee: 500, address: '0x6Ba50150B17Ffd0972915Aaf04fFd5E8f4Fa49b4', stockIsToken0: false }),
    ]) }),
  Object.freeze({ symbol: 'NFLX', label: 'Netflix', name: 'Netflix • Robinhood Token', address: '0xE0444EF8BF4eD74f74FD73686e2ddF4C1c5591E8', decimals: 18, priceUsd: 64.6739, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'USDG', fee: 3000, address: '0x59895C0302F41aEaa129D2fa2442CEc01E7eF45E', stockIsToken0: false }),
      Object.freeze({ quote: 'USDG', fee: 10000, address: '0xeA75eA625d83aE276b9ae8B0A3dC205916EE65cF', stockIsToken0: false }),
    ]) }),
  Object.freeze({ symbol: 'INTC', label: 'Intel', name: 'Intel • Robinhood Token', address: '0xc72b96e0E48ecd4DC75E1e45396e26300BC39681', decimals: 18, priceUsd: 57.8043, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'USDG', fee: 3000, address: '0x2e5a92f5013a64661A49312111be2e8aBd33F56a', stockIsToken0: false }),
      Object.freeze({ quote: 'WETH', fee: 3000, address: '0x1b375A9c30Ac43391AEFaE1bcf3a988D92458725', stockIsToken0: false }),
    ]) }),
  Object.freeze({ symbol: 'TTWO', label: 'Take-Two Interactive Software', name: 'Take-Two Interactive Software • Robinhood Token', address: '0x5e81213613b6B86EaB4c6c50d718d34359459786', decimals: 18, priceUsd: 211.276, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'USDG', fee: 3000, address: '0xD9Ab4b7fAe6DC2f7020134Ec744A8F53Ef3E5E24', stockIsToken0: true }),
      Object.freeze({ quote: 'WETH', fee: 3000, address: '0xe69fE23b708362eF5817048F16E4171E0831341c', stockIsToken0: false }),
    ]) }),
  Object.freeze({ symbol: 'DJT', label: 'Trump Media', name: 'Trump Media & Technology Group • Robinhood Token', address: '0x1D11f0496982706C5e14A514D4E79F2e6BdE4516', decimals: 18, priceUsd: 2.1335, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'USDG', fee: 10000, address: '0x31a89afd92F9397465649AD03226c52292fc1ae5', stockIsToken0: true }),
      Object.freeze({ quote: 'WETH', fee: 3000, address: '0x81b4Caac5d313ea0c831C4D16f8c23937602dCF1', stockIsToken0: false }),
    ]) }),
  Object.freeze({ symbol: 'TSM', label: 'Taiwan Semiconductor', name: 'Taiwan Semiconductor Manufacturing • Robinhood Token', address: '0x58FfE4a942d3885bAa22D7520691F611EF09e7AA', decimals: 18, priceUsd: 350.581, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'USDG', fee: 10000, address: '0x07e8Ea83D4C1340774c8965125e26e12bf943bf1', stockIsToken0: true }),
      Object.freeze({ quote: 'WETH', fee: 3000, address: '0x91280dB3392EA92C08d8134b5760Fb4798B69547', stockIsToken0: false }),
    ]) }),
  Object.freeze({ symbol: 'AMC', label: 'AMC Entertainment', name: 'AMC Entertainment • Robinhood Token', address: '0x05a3d1Cd21d0C88145E82600E62e7E496e0F222B', decimals: 18, priceUsd: 3.74024, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'USDG', fee: 3000, address: '0xaA34feA710a1A737840329051D81D3B0B7C564d5', stockIsToken0: true }),
      Object.freeze({ quote: 'WETH', fee: 10000, address: '0xcF38764Ae8c92222Af4358A701871A6235Cfc7b7', stockIsToken0: true }),
    ]) }),
  Object.freeze({ symbol: 'LLY', label: 'Eli Lilly', name: 'Eli Lilly • Robinhood Token', address: '0x8005d266423c7ea827372c9c864491e5786600ea', decimals: 18, priceUsd: 1327.75, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'USDG', fee: 10000, address: '0xF4274130137eeE20bAD928B593d992716516CEB9', stockIsToken0: false }),
      Object.freeze({ quote: 'WETH', fee: 3000, address: '0x666bA98aB094793e276215448F2485FD8e3c3CE5', stockIsToken0: false }),
      Object.freeze({ quote: 'USDG', fee: 500, address: '0xF212D02146a897F5F686E9d629F6A73da534324a', stockIsToken0: false }),
      Object.freeze({ quote: 'USDG', fee: 3000, address: '0xD2038788ebe1e0BFd7C0A6112f09778F3aeAecA6', stockIsToken0: false }),
    ]) }),
  Object.freeze({ symbol: 'IBM', label: 'IBM', name: 'IBM • Robinhood Token', address: '0x980dcf6766FA79f5Cf0c4AAdb3ab477ff15a9619', decimals: 18, priceUsd: 281.038, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'USDG', fee: 3000, address: '0x8cD848ce18b829C5c769AFf27164078bB52e0E97', stockIsToken0: false }),
      Object.freeze({ quote: 'USDG', fee: 10000, address: '0xA0A79bC62fC822f3bcDF0EBbc586031781c53a5B', stockIsToken0: false }),
    ]) }),
  Object.freeze({ symbol: 'NU', label: 'Nu Holdings', name: 'Nu • Robinhood Token', address: '0x408c14038a04f7bD235329E26d2bf569ee20e250', decimals: 18, priceUsd: 13.1396, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'USDG', fee: 10000, address: '0xb6d047637151f6De1d02028acdd187Aa9cb7AFE3', stockIsToken0: true }),
      Object.freeze({ quote: 'USDG', fee: 3000, address: '0x0E3FaEd512E7909758EB924E6919e0057Bd6b45E', stockIsToken0: true }),
    ]) }),
  Object.freeze({ symbol: 'RBLX', label: 'Roblox', name: 'Roblox • Robinhood Token', address: '0xF0C4BF4C582cb3836e98394b1d4e7B7281101bE8', decimals: 18, priceUsd: 76.8021, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'USDG', fee: 3000, address: '0x1BDB8e3A79Cb1a7F228808739311E23098D33d43', stockIsToken0: false }),
      Object.freeze({ quote: 'USDG', fee: 10000, address: '0x2ef5945cd5664876b6481FdacFaA2942995a4DA8', stockIsToken0: false }),
      Object.freeze({ quote: 'WETH', fee: 3000, address: '0x6d25417718A8D6c529130a8ccC4BfBf0a18219D3', stockIsToken0: false }),
    ]) }),
  Object.freeze({ symbol: 'QUBT', label: 'Quantum Computing Inc.', name: 'Quantum Computing • Robinhood Token', address: '0x59818904ab4cE163b3cE4FfB64f2D6Ca02c434B4', decimals: 18, priceUsd: 5.52418, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'USDG', fee: 3000, address: '0x227Bbce9A81B3694b01754298a983Be3F9E44A93', stockIsToken0: true }),
      Object.freeze({ quote: 'USDG', fee: 10000, address: '0x2E2a857C08aD6C09f1d1EC4FDB4Cc7cd06cF17f4', stockIsToken0: true }),
      Object.freeze({ quote: 'WETH', fee: 10000, address: '0xb0b255ecf93eE03E69B6780CB85da769c0C5E0Ea', stockIsToken0: false }),
    ]) }),
  Object.freeze({ symbol: 'JNJ', label: 'Johnson & Johnson', name: 'Johnson & Johnson • Robinhood Token', address: '0x03DfbBE0AC4E7bCDaFd08eD41A400326B77D8c80', decimals: 18, priceUsd: 257.089, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'USDG', fee: 10000, address: '0x8d39388EF11Bb78843130Bd74AB0e5d89fA76b30', stockIsToken0: true }),
      Object.freeze({ quote: 'USDG', fee: 3000, address: '0x7F0aCE18D1dCEd47063CF26e649bc8AB14D09e67', stockIsToken0: true }),
    ]) }),
  Object.freeze({ symbol: 'BA', label: 'Boeing', name: 'Boeing • Robinhood Token', address: '0x4D21483a44Bf67a86b77E3dA301411880797D452', decimals: 18, priceUsd: 161.319, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'USDG', fee: 3000, address: '0xc6517047b189c72D3bAa9eF37D1d28F27a63638a', stockIsToken0: true }),
      Object.freeze({ quote: 'USDG', fee: 10000, address: '0xbf3904cAd0E63a4796CF806C21f2C1528B8eBE06', stockIsToken0: true }),
    ]) }),
  Object.freeze({ symbol: 'NET', label: 'Cloudflare', name: 'Cloudflare, Inc. Class A common stock • Robinhood Token', address: '0x116F00968269B7bfbaD4109cE591d6E74c0601d4', decimals: 18, priceUsd: 393.997, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'USDG', fee: 3000, address: '0xA9Caebb1b2fB2b954F192572b309aEf1cAf6a330', stockIsToken0: true }),
      Object.freeze({ quote: 'USDG', fee: 10000, address: '0x06Abd56348164c673058dd5750812b059c054CA5', stockIsToken0: true }),
    ]) }),
  Object.freeze({ symbol: 'BABA', label: 'Alibaba', name: 'Alibaba • Robinhood Token', address: '0xad25Ac6C84D497db898fa1E8387bf6Af3532a1c4', decimals: 18, priceUsd: 85.2894, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'USDG', fee: 3000, address: '0xa57ab582b310dd6f9e934EA1EEEa152741545E6A', stockIsToken0: false }),
      Object.freeze({ quote: 'USDG', fee: 10000, address: '0x9EDa4BCb3EBfEdE532f3cAE3864fC0CEFff782Aa', stockIsToken0: false }),
    ]) }),
  Object.freeze({ symbol: 'UPS', label: 'UPS', name: 'UPS • Robinhood Token', address: '0xf23250dac154D05Bb671CB0d0eBEf3c635c79CE2', decimals: 18, priceUsd: 114.934, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'USDG', fee: 3000, address: '0x5c67a84Ec5494ffE24E217B28dEbb96341014c86', stockIsToken0: false }),
      Object.freeze({ quote: 'USDG', fee: 10000, address: '0x3Ab74C45DceCC6A62898204Dd42143a816B44CB1', stockIsToken0: false }),
    ]) }),
  Object.freeze({ symbol: 'MRVL', label: 'Marvell Technology', name: 'Marvell Technology • Robinhood Token', address: '0x62fd0668e10D8B72339BE2DCF7643001688ff13B', decimals: 18, priceUsd: 164.511, logo: true,
    pools: Object.freeze([
      Object.freeze({ quote: 'WETH', fee: 3000, address: '0x5201ea77c950aBB8d3706A20bF3b83d872E4A98b', stockIsToken0: false }),
      Object.freeze({ quote: 'USDG', fee: 3000, address: '0xb5E892F0fC6dAAdDA5b927266FE7907e623e4843', stockIsToken0: false }),
      Object.freeze({ quote: 'USDG', fee: 10000, address: '0x06cc0b96Be1fa1d754CE2e1228F5d8c616F795b0', stockIsToken0: false }),
    ]) }),
]);
// GENERATED:POOLS:END

export const SOCIAL = Object.freeze({ x: 'https://x.com/PonflashAPI', github: 'https://github.com/PonflashAPI/ponflash' });
