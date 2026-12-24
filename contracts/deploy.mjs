#!/usr/bin/env node
// Puts PonFlash on Robinhood Chain. Run it yourself: node contracts/deploy.mjs
// Your private key is typed into Foundry's own hidden prompt once and stored encrypted in ~/.foundry/keystores.
// This script never reads it. Nothing is sent until you type: deploy
// Rehearsal: REHEARSE=http://127.0.0.1:8673 (an anvil fork) sends from the same address without a key.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { V4, USDG, WETH, PONS, CHAIN } from '../js/config.js';

const DEPLOYER = '0x4b01E6d83B4537A545815005dEcB9bE43e5A79a0'; // also owner and treasury
const FEE_BPS = 1000;
const ACCOUNT = 'ponflash';
const REHEARSE = process.env.REHEARSE || null;
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const CONFIG = `${ROOT}js/config.js`;
const die = (m) => { console.error(`\nStopped: ${m}`); process.exitCode = 1; throw new Error('stop'); };
const sh = (cmd, args, opt = {}) => { const r = spawnSync(cmd, args, { cwd: `${ROOT}contracts`, encoding: 'utf8', ...opt }); if (r.status !== 0) die(`${cmd} ${args[0]} failed. ${(r.stderr || '').trim().slice(-400)}`); return (r.stdout || '').trim(); };

let relay = null;
try {
  let url = REHEARSE;
  if (!url) {
    const port = 8671;
    relay = spawn(process.execPath, [`${ROOT}tools/rpc-local.mjs`], { env: { ...process.env, PORT: port, RPC_QUIET: '1' }, stdio: 'ignore' });
    url = `http://127.0.0.1:${port}`;
    for (let i = 0; i < 40; i++) { if (spawnSync('cast', ['chain-id', '--rpc-url', url]).status === 0) break; await new Promise((r) => setTimeout(r, 300)); }
  }
  const cast = (sub, ...a) => sh('cast', [sub, '--rpc-url', url, ...a]);
  if (Number(cast('chain-id')) !== CHAIN.id) die('this is not Robinhood Chain.');
  if (!REHEARSE && /export const ENGINE = Object\.freeze\(\{ address: '0x/.test(readFileSync(CONFIG, 'utf8'))) die('a PonFlash address is already recorded in js/config.js.');

  console.log('Building the contract.');
  sh('forge', ['build', 'src/PonFlash.sol']);
  const code = JSON.parse(readFileSync(`${ROOT}contracts/out/PonFlash.sol/PonFlash.json`, 'utf8')).bytecode.object;
  const args = [V4.manager, PONS.factory, PONS.factoryV2, PONS.token, USDG.address, WETH.address, DEPLOYER, String(FEE_BPS)];
  const encoded = sh('cast', ['abi-encode', 'c(address,address,address,address,address,address,address,uint16)', ...args]);
  const init = code + encoded.slice(2);
  const nonce = cast('nonce', DEPLOYER), balance = BigInt(cast('balance', DEPLOYER));
  const gas = BigInt(cast('estimate', '--from', DEPLOYER, '--create', init)), price = BigInt(cast('gas-price'));
  const cost = gas * price;
  if (balance < cost * 2n) die('the wallet does not hold enough ETH for gas.');
  const eth = (w) => (Number(w) / 1e18).toFixed(6);
  console.log(`
  Contract   PonFlash
  Network    ${REHEARSE ? 'REHEARSAL FORK' : 'Robinhood Chain (4663)'}
  Deployer   ${DEPLOYER}, transaction number ${nonce}
  Owner      ${DEPLOYER}
  Treasury   ${DEPLOYER}, receives ${FEE_BPS / 100}% of each profit
  Pons       ${PONS.factory} says which assets and coins may trade
  Balance    ${eth(balance)} ETH
  Gas cost   about ${eth(cost)} ETH
`);
  if (!REHEARSE && !existsSync(`${homedir()}/.foundry/keystores/${ACCOUNT}`)) {
    console.log('First, give Foundry the private key and choose a password. Both stay hidden as you type.');
    if (spawnSync('cast', ['wallet', 'import', ACCOUNT, '--interactive'], { stdio: 'inherit' }).status !== 0) die('the key was not imported.');
  }
  if (!REHEARSE) {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    const said = await rl.question('Type deploy to send it, anything else to stop: ');
    rl.close();
    if (said.trim() !== 'deploy') die('nothing was sent.');
    console.log('Enter the password you chose.');
  }
  const signer = REHEARSE ? ['--unlocked'] : ['--account', ACCOUNT];
  const out = sh('cast', ['send', '--rpc-url', url, '--from', DEPLOYER, ...signer, '--gas-limit', String((gas * 13n) / 10n), '--json', '--create', init], { stdio: ['inherit', 'pipe', 'inherit'] });
  const receipt = JSON.parse(out.slice(out.indexOf('{')));
  if (BigInt(receipt.status) !== 1n) die(`the deploy transaction reverted: ${receipt.transactionHash}`);
  const address = sh('cast', ['to-check-sum-address', receipt.contractAddress]), block = Number(BigInt(receipt.blockNumber));
  console.log(`\nDeployed ${address} in block ${block}\n${CHAIN.explorer}/tx/${receipt.transactionHash}`);

  const same = (a, b) => a.toLowerCase() === b.toLowerCase();
  for (const [f, want] of [['owner()(address)', DEPLOYER], ['treasury()(address)', DEPLOYER], ['ponsFactory()(address)', PONS.factory], ['ponsFactoryV2()(address)', PONS.factoryV2], ['poolManager()(address)', V4.manager], ['pons()(address)', PONS.token], ['usdg()(address)', USDG.address], ['weth()(address)', WETH.address], ['feeBps()(uint16)', String(FEE_BPS)]]) {
    if (!same(cast('call', address, f), want)) die(`${f} does not read back as ${want}`);
  }
  console.log('Read back: owner, treasury, fee and factories are right.');
  const record = { chainId: CHAIN.id, contract: 'PonFlash', address, block, tx: receipt.transactionHash, deployer: DEPLOYER, owner: DEPLOYER, treasury: DEPLOYER, feeBps: FEE_BPS, constructorArgs: encoded };
  if (REHEARSE) { console.log(JSON.stringify({ rehearsal: record })); } else {
    writeFileSync(`${ROOT}contracts/deployment.json`, `${JSON.stringify(record, null, 2)}\n`);
    writeFileSync(CONFIG, readFileSync(CONFIG, 'utf8').replace(/address: null, block: null/, `address: '${address}', block: ${block}`));
    console.log('Saved to js/config.js and contracts/deployment.json. Publishing the source on Sourcify.');
    const v = spawnSync('forge', ['verify-contract', address, 'src/PonFlash.sol:PonFlash', '--chain', String(CHAIN.id), '--verifier', 'sourcify', '--constructor-args', encoded, '--watch'], { cwd: `${ROOT}contracts`, stdio: 'inherit' });
    console.log(v.status === 0 ? 'Source verified.' : 'The contract is live, but the source check did not finish. It can be repeated.');
    console.log('\nDone. Tell Claude: sudah deploy');
  }
} catch (e) { if (e.message !== 'stop') { console.error(e.message); process.exitCode = 1; } } finally { relay?.kill(); }
