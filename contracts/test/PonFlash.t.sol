// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {PonFlash, Leg, PoolKey, SwapParams, IPoolManager, IPonsFactory} from "../src/PonFlash.sol";

interface IERC20 {
    function deposit() external payable;
    function approve(address, uint256) external returns (bool);
    function transfer(address, uint256) external returns (bool);
    function balanceOf(address) external view returns (uint256);
}

interface IRouter {
    struct P {
        address tokenIn;
        address tokenOut;
        uint24 fee;
        address recipient;
        uint256 amountIn;
        uint256 amountOutMinimum;
        uint160 sqrtPriceLimitX96;
    }

    function exactInputSingle(P calldata) external payable returns (uint256);
}

/// Buys a coin with ETH in one v4 pool, to open a gap.
contract Whale {
    IPoolManager immutable PM;

    constructor(IPoolManager pm) {
        PM = pm;
    }

    function buy(PoolKey calldata key) external payable {
        PM.unlock(abi.encode(key, msg.value));
    }

    function unlockCallback(bytes calldata data) external returns (bytes memory) {
        (PoolKey memory key, uint256 amount) = abi.decode(data, (PoolKey, uint256));
        int256 d = PM.swap(key, SwapParams(true, -int256(amount), 4295128740), "");
        PM.sync(address(0));
        PM.settle{value: uint256(-(d >> 128))}();
        PM.take(key.currency1, address(this), uint256(int256(int128(d))));
        return "";
    }
}

/// Takes its payment and lies about what it paid out.
contract LyingPool {
    function swap(address, bool down, int256 amount, uint160, bytes calldata) external returns (int256, int256) {
        PonFlash(payable(msg.sender)).uniswapV3SwapCallback(down ? amount : int256(-1), down ? int256(-1) : amount, "");
        return down ? (amount, -amount * 2) : (-amount * 2, amount);
    }
}

/// Calls back into PonFlash instead of trading.
contract ReentrantPool {
    function swap(address, bool, int256, uint160, bytes calldata) external returns (int256, int256) {
        PonFlash(payable(msg.sender)).flash(new Leg[](2), address(0), 1, 0, address(this), block.timestamp);
        return (0, 0);
    }
}

/// Runs against live pools, live Pons coins and the live Pons factories: FORK_URL must serve Robinhood Chain.
contract PonFlashTest is Test {
    address constant PM = 0x8366a39CC670B4001A1121B8F6A443A643e40951;
    address constant FACTORY = 0x134216dE473810945cD63d6c874e7a5c42E64ced;
    address constant FACTORY_V2 = 0x7eD598BcEf8bd9Edd8C97A195C6d13f40801EC7e;
    address constant PONS = 0x39dBED3a2bd333467115dE45665cC57F813C4571;
    address constant USDG = 0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168;
    IERC20 constant WETH = IERC20(0x0Bd7D308f8E1639FAb988df18A8011f41EAcAD73);
    address constant NVDA = 0xd0601CE157Db5bdC3162BbaC2a2C8aF5320D9EEC;
    IRouter constant ROUTER = IRouter(0xCaf681a66D020601342297493863E78C959E5cb2);
    address constant NVDA_W5 = 0x62AB521f71431f78ac374CdbadC6cda3c8916b6C;
    address constant NVDA_W30 = 0xC0Be1cb0f674D9737C72B2A63fC542361185b807;
    address constant NVDA_U5 = 0xd4EB21209C4D6093f80B5b84f5C45cc093EA14a3;
    address constant WETH_USDG = 0x52e65B17fB6E5BA00Ed806f37Afcd2DaA50271Ca;
    // Pons coins: TIDE (v2 factory, two ETH pools) and MIRAI (current factory, one ETH and one USDG pool)
    address constant TIDE = 0x5dd89189769deB28E1e24fB8623e28856B6B5300;
    address constant MIRAI = 0xaFe7689888198383ede618603B4a828eE7283E89;
    address constant HOOK_V2 = 0xE5e702641Ea86F4ae6cC3cDaeD2B886f976Be044;
    address constant HOOK_V3 = 0xB496109611aAFb4F4B3792fff19F7bc80e5D65Cc;
    address constant ETH = address(0);

    PonFlash pf;
    address owner = makeAddr("owner");
    address caller = makeAddr("caller");

    receive() external payable {}

    function setUp() public {
        vm.createSelectFork(vm.envString("FORK_URL"), vm.envUint("FORK_BLOCK"));
        pf = new PonFlash(PM, FACTORY, FACTORY_V2, PONS, USDG, address(WETH), owner, 1000);
        vm.deal(address(this), 200 ether);
    }

    // ---- routes

    function v3(address pool, address a, address b) internal pure returns (Leg memory) {
        return Leg(pool, a, b, 0, 0, address(0));
    }

    function v4(address a, address b, uint24 fee, int24 ts, address hooks) internal pure returns (Leg memory) {
        return Leg(address(0), a, b, fee, ts, hooks);
    }

    function nvda() internal pure returns (Leg[] memory r) {
        r = new Leg[](2);
        r[0] = v3(NVDA_W5, address(WETH), NVDA);
        r[1] = v3(NVDA_W30, NVDA, address(WETH));
    }

    /// buy at the Pons pool, sell in the second one
    function tide() internal pure returns (Leg[] memory r) {
        r = new Leg[](2);
        r[0] = v4(ETH, TIDE, 0, 200, HOOK_V2);
        r[1] = v4(TIDE, ETH, 10000, 200, address(0));
    }

    /// v4 from USDG, the Pons pool into ETH, then a v3 pool back: ETH becomes WETH on the way
    function mirai() internal pure returns (Leg[] memory r) {
        r = new Leg[](3);
        r[0] = v4(USDG, MIRAI, 80000, 800, address(0));
        r[1] = v4(MIRAI, ETH, 0, 200, HOOK_V3);
        r[2] = v3(WETH_USDG, address(WETH), USDG);
    }

    function gapNvda() internal {
        WETH.deposit{value: 40 ether}();
        WETH.approve(address(ROUTER), type(uint256).max);
        ROUTER.exactInputSingle(IRouter.P(address(WETH), NVDA, 3000, address(this), 30 ether, 0, 0));
    }

    function gapTide() internal {
        new Whale(IPoolManager(PM)).buy{value: 0.3 ether}(PoolKey(ETH, TIDE, 10000, 200, address(0)));
    }

    function gapMirai() internal {
        new Whale(IPoolManager(PM)).buy{value: 5 ether}(PoolKey(ETH, MIRAI, 0, 200, HOOK_V3));
    }

    function clean() internal view {
        address[5] memory t = [address(WETH), NVDA, USDG, TIDE, MIRAI];
        for (uint256 i; i < 5; ++i) assertEq(IERC20(t[i]).balanceOf(address(pf)), 0);
        assertEq(address(pf).balance, 0);
    }

    // ---- cycles

    function test_pons_coin_cycle_pays_caller_and_treasury() public {
        gapTide();
        uint256 out = pf.quote(tide(), ETH, 0.01 ether);
        assertGt(out, 0.01 ether);
        vm.prank(caller);
        (uint256 profit, uint256 fee) = pf.flash(tide(), ETH, 0.01 ether, 0, caller, block.timestamp);
        assertEq(profit, out - 0.01 ether, "quote is exact");
        assertEq(fee, profit / 10);
        assertEq(caller.balance, profit - fee);
        assertEq(owner.balance, fee);
        assertEq(pf.cycles(), 1);
        assertEq(pf.profitOf(ETH), profit);
        clean();
    }

    function test_mixed_v4_v3_cycle_from_usdg() public {
        gapMirai();
        uint256 out = pf.quote(mirai(), USDG, 5e6);
        assertGt(out, 5e6);
        (uint256 profit, uint256 fee) = pf.flash(mirai(), USDG, 5e6, 0, caller, block.timestamp);
        assertEq(profit, out - 5e6);
        assertEq(IERC20(USDG).balanceOf(caller), profit - fee);
        assertEq(IERC20(USDG).balanceOf(owner), fee);
        clean();
    }

    function test_approved_asset_cycle_through_v3_pays_eth() public {
        gapNvda();
        uint256 out = pf.quote(nvda(), ETH, 2 ether);
        assertGt(out, 2 ether);
        (uint256 profit, uint256 fee) = pf.flash(nvda(), ETH, 2 ether, 0, caller, block.timestamp);
        assertEq(profit, out - 2 ether);
        assertEq(caller.balance, profit - fee);
        clean();
    }

    function test_weth_leg_first_from_usdg() public {
        Leg[] memory r = new Leg[](3);
        r[0] = v3(WETH_USDG, USDG, address(WETH));
        r[1] = v4(ETH, MIRAI, 0, 200, HOOK_V3);
        r[2] = v4(MIRAI, USDG, 80000, 800, address(0));
        assertGt(pf.quote(r, USDG, 2e6), 0);
        clean();
    }

    function test_no_gap_reverts_and_moves_nothing() public {
        vm.expectPartialRevert(PonFlash.Unprofitable.selector);
        pf.flash(nvda(), ETH, 1 ether, 0, caller, block.timestamp);
        assertEq(pf.cycles(), 0);
        clean();
    }

    function test_minProfit_and_deadline_and_recipient() public {
        gapNvda();
        vm.expectPartialRevert(PonFlash.MinProfit.selector);
        pf.flash(nvda(), ETH, 2 ether, 1 ether, caller, block.timestamp);
        vm.expectRevert(PonFlash.Expired.selector);
        pf.flash(nvda(), ETH, 2 ether, 0, caller, block.timestamp - 1);
        vm.expectRevert(PonFlash.BadRecipient.selector);
        pf.flash(nvda(), ETH, 2 ether, 0, address(pf), block.timestamp);
    }

    // ---- which tokens

    function test_only_pons_tokens() public {
        assertTrue(pf.isPons(PONS) && pf.isPons(NVDA) && pf.isPons(TIDE) && pf.isPons(MIRAI));
        assertFalse(pf.isPons(caller) || pf.isPons(ETH) || pf.isPons(address(WETH)));
        Leg[] memory r = nvda();
        r[0].tokenOut = r[1].tokenIn = address(pf);
        vm.expectRevert(abi.encodeWithSelector(PonFlash.NotPons.selector, address(pf)));
        pf.check(r, ETH);
        // Pons withdraws NVDA: PonFlash stops at once
        gapNvda();
        vm.mockCall(FACTORY, abi.encodeCall(IPonsFactory.approvedPairTokens, (NVDA)), abi.encode(false));
        vm.expectRevert(abi.encodeWithSelector(PonFlash.NotPons.selector, NVDA));
        pf.flash(nvda(), ETH, 2 ether, 0, caller, block.timestamp);
    }

    function test_bad_routes() public {
        Leg[] memory r = nvda();
        vm.expectRevert(PonFlash.BadStart.selector);
        pf.check(r, NVDA);
        vm.expectRevert(abi.encodeWithSelector(PonFlash.NotOnPath.selector, 0));
        pf.check(r, USDG);
        r[1].tokenOut = USDG;
        vm.expectRevert(PonFlash.OpenLoop.selector);
        pf.check(r, ETH);
        r[1].tokenIn = TIDE;
        vm.expectRevert(abi.encodeWithSelector(PonFlash.NotOnPath.selector, 1));
        pf.check(r, ETH);
        vm.expectRevert(PonFlash.BadLegCount.selector);
        pf.check(new Leg[](1), ETH);
        vm.expectRevert(PonFlash.BadLegCount.selector);
        pf.check(new Leg[](5), ETH);
        vm.expectRevert(PonFlash.BadAmount.selector);
        pf.quote(nvda(), ETH, 0);
        vm.expectRevert(PonFlash.BadAmount.selector);
        pf.quote(nvda(), ETH, type(uint256).max);
    }

    // ---- attacks

    function test_strangers_cannot_reach_the_callbacks() public {
        vm.expectRevert(PonFlash.UnexpectedCallback.selector);
        pf.uniswapV3SwapCallback(1 ether, -1, "");
        vm.prank(PM);
        vm.expectRevert(PonFlash.UnexpectedCallback.selector);
        pf.unlockCallback("");
        vm.expectRevert(PonFlash.UnexpectedCallback.selector);
        pf.unlockCallback("");
        vm.expectRevert(PonFlash.UnexpectedCallback.selector);
        pf.simulate(nvda(), ETH, 1 ether);
        (bool ok,) = address(pf).call{value: 1}("");
        assertFalse(ok);
    }

    function test_fake_pools_only_make_the_cycle_revert() public {
        address[2] memory fakes = [address(new LyingPool()), address(new ReentrantPool())];
        for (uint256 i; i < 2; ++i) {
            Leg[] memory r = nvda();
            r[0].pool = fakes[i];
            vm.expectRevert();
            pf.flash(r, ETH, 1 ether, 0, caller, block.timestamp);
            r = nvda();
            r[1].pool = fakes[i];
            vm.expectRevert();
            pf.flash(r, ETH, 1 ether, 0, caller, block.timestamp);
        }
        clean();
    }

    // ---- batches, owner, fuzz

    function test_quoteMany_survives_a_bad_entry() public {
        Leg[][] memory r = new Leg[][](3);
        (r[0], r[1], r[2]) = (nvda(), nvda(), tide());
        r[1][1].pool = caller;
        address[] memory s = new address[](3);
        uint256[] memory a = new uint256[](3);
        (a[0], a[1], a[2]) = (1 ether, 1 ether, 0.001 ether);
        (uint256[] memory out, bool[] memory ok) = pf.quoteMany(r, s, a);
        assertTrue(ok[0] && !ok[1] && ok[2]);
        assertEq(out[2], pf.quote(r[2], s[2], a[2]));
        clean();
    }

    function test_quotes_and_cycles_mix_in_one_transaction() public {
        gapNvda();
        gapTide();
        pf.quote(nvda(), ETH, 1 ether);
        pf.flash(nvda(), ETH, 1 ether, 0, caller, block.timestamp);
        pf.flash(tide(), ETH, 0.01 ether, 0, caller, block.timestamp);
        assertEq(pf.cycles(), 2);
        clean();
    }

    function test_owner_controls() public {
        vm.expectRevert(PonFlash.NotOwner.selector);
        pf.setFee(1);
        vm.expectRevert(PonFlash.NotOwner.selector);
        pf.sweep(address(WETH), caller, 1);
        vm.startPrank(owner);
        vm.expectRevert(PonFlash.FeeTooHigh.selector);
        pf.setFee(2001);
        pf.setFee(0);
        pf.setPaused(true);
        pf.proposeOwner(caller);
        vm.stopPrank();
        assertEq(pf.owner(), owner);
        gapNvda();
        vm.expectRevert(PonFlash.IsPaused.selector);
        pf.flash(nvda(), ETH, 2 ether, 0, caller, block.timestamp);
        pf.quote(nvda(), ETH, 2 ether);
        vm.expectRevert(PonFlash.NotPendingOwner.selector);
        pf.acceptOwner();
        vm.startPrank(caller);
        pf.acceptOwner();
        pf.setPaused(false);
        vm.stopPrank();
        pf.flash(nvda(), ETH, 2 ether, 0, caller, block.timestamp);
        assertEq(owner.balance, 0);
    }

    function test_sweep_returns_stray_tokens() public {
        WETH.deposit{value: 1 ether}();
        WETH.transfer(address(pf), 1 ether);
        vm.prank(owner);
        pf.sweep(address(WETH), owner, 1 ether);
        assertEq(WETH.balanceOf(owner), 1 ether);
    }

    function testFuzz_quote_matches_cycle(uint96 raw) public {
        uint256 amount = bound(raw, 1e12, 40 ether);
        gapNvda();
        uint256 out = pf.quote(nvda(), ETH, amount);
        if (out > amount) {
            (uint256 profit,) = pf.flash(nvda(), ETH, amount, 0, caller, block.timestamp);
            assertEq(profit, out - amount);
        } else {
            vm.expectRevert(abi.encodeWithSelector(PonFlash.Unprofitable.selector, amount, out));
            pf.flash(nvda(), ETH, amount, 0, caller, block.timestamp);
        }
        clean();
    }
}
