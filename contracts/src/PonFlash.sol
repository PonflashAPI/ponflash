// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/// @dev Both Pons launch factories answer these. `getLaunchedToken` returns a struct whose first word is the token.
interface IPonsFactory {
    function approvedPairTokens(address token) external view returns (bool);
    function getLaunchedToken(address token) external view;
}

struct PoolKey {
    address currency0;
    address currency1;
    uint24 fee;
    int24 tickSpacing;
    address hooks;
}

struct SwapParams {
    bool zeroForOne;
    int256 amountSpecified;
    uint160 sqrtPriceLimitX96;
}

interface IPoolManager {
    function unlock(bytes calldata data) external returns (bytes memory);
    function swap(PoolKey memory key, SwapParams memory params, bytes calldata hookData) external returns (int256);
    function take(address currency, address to, uint256 amount) external;
    function sync(address currency) external;
    function settle() external payable returns (uint256);
}

interface IV3Pool {
    function swap(address recipient, bool zeroForOne, int256 amount, uint160 limit, bytes calldata data)
        external
        returns (int256 amount0, int256 amount1);
}

interface IWETH {
    function deposit() external payable;
    function withdraw(uint256 amount) external;
}

/// @notice One swap of a loop. A zero `pool` means a Uniswap v4 pool, named by its key. Anything else is a v3 pool.
struct Leg {
    address pool;
    address tokenIn; // address(0) is ETH
    address tokenOut;
    uint24 fee; // the last three name a v4 pool and are ignored for v3
    int24 tickSpacing;
    address hooks;
}

/**
 * @title PonFlash
 * @notice Flash arbitrage for Pons coins and the assets Pons has approved, on Robinhood Chain.
 *
 * `flash` takes a loop of 2 to 4 swaps that starts and ends in ETH or USDG. The size is borrowed from the Uniswap v4
 * PoolManager, which lends for the length of a transaction at no charge. PonFlash trades it around the loop, through
 * v4 and v3 pools in any mix, repays it and shares what is left: `feeBps` to the treasury, the rest to the caller.
 * If nothing is left the whole transaction reverts, so the caller needs no capital and risks only gas.
 *
 * Rules it enforces
 *  - Every token on the loop must be ETH, WETH, USDG, PONS, an asset the Pons factory approves at that moment, or a
 *    coin launched by Pons. The owner cannot change this list.
 *  - Each pool is paid exactly the size of its own swap, once, and only while it is being traded with.
 *  - The profit is measured in ETH or USDG after the loan is repaid, so a pool that lies can only make a cycle revert.
 *
 * It keeps no balance between transactions, grants no allowances and has no upgrade path.
 */
contract PonFlash {
    uint256 public constant MAX_LEGS = 4;
    uint16 public constant MAX_FEE_BPS = 2000;
    uint256 private constant QUOTE_GAS = 10_000_000; // the most one entry of quoteMany may burn
    uint160 private constant LOWEST = 4295128740; // one above the lowest price a pool accepts
    uint160 private constant HIGHEST = 1461446703485210103287273052203988822378723970341; // one below the highest
    address private constant ETH = address(0);

    IPoolManager public immutable poolManager;
    IPonsFactory public immutable ponsFactory; // current launches and the approved asset list
    IPonsFactory public immutable ponsFactoryV2; // earlier launches, still trading
    address public immutable pons;
    address public immutable usdg;
    address public immutable weth;

    address public owner;
    address public pendingOwner;
    address public treasury;
    uint16 public feeBps;
    bool public paused;

    /// @notice How many cycles have landed, and the profit they made before the fee, per start token (0 is ETH).
    uint256 public cycles;
    mapping(address token => uint256 amount) public profitOf;

    bool private transient _busy;
    bool private transient _unlocking; // set while the PoolManager is expected to call back
    address private transient _pool; // the v3 pool whose callback is due
    address private transient _debt; // the token that pool is owed
    uint256 private transient _owed; // and how much

    /// @param token the first Pons coin or asset on the loop
    event Flash(
        address indexed caller,
        address indexed to,
        address indexed token,
        address start,
        uint256 amountIn,
        uint256 profit,
        uint256 fee,
        uint256 legs
    );
    event FeeSet(uint16 feeBps);
    event TreasurySet(address indexed treasury);
    event PausedSet(bool paused);
    event Swept(address indexed token, address indexed to, uint256 amount);
    event OwnerProposed(address indexed owner, address indexed next);
    event OwnerChanged(address indexed previous, address indexed owner);

    error BadLegCount();
    error BadStart();
    error NotOnPath(uint256 leg);
    error NotPons(address token);
    error OpenLoop();
    error BadAmount();
    error BadRecipient();
    error Expired();
    error IsPaused();
    error Busy();
    error UnexpectedCallback();
    error PartialFill(uint256 leg);
    error Unprofitable(uint256 amountIn, uint256 amountOut);
    error MinProfit(uint256 received, uint256 minProfit);
    error Quoted(uint256 amountIn, uint256 amountOut);
    error LengthMismatch();
    error TransferFailed(address token);
    error NotOwner();
    error NotPendingOwner();
    error FeeTooHigh();
    error ZeroAddress();

    modifier guarded() {
        if (_busy) revert Busy();
        _busy = true;
        _;
        _busy = false;
    }

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor(
        address poolManager_,
        address ponsFactory_,
        address ponsFactoryV2_,
        address pons_,
        address usdg_,
        address weth_,
        address owner_,
        uint16 feeBps_
    ) {
        if (
            poolManager_ == address(0) || ponsFactory_ == address(0) || ponsFactoryV2_ == address(0)
                || pons_ == address(0) || usdg_ == address(0) || weth_ == address(0) || owner_ == address(0)
        ) revert ZeroAddress();
        if (feeBps_ > MAX_FEE_BPS) revert FeeTooHigh();
        poolManager = IPoolManager(poolManager_);
        ponsFactory = IPonsFactory(ponsFactory_);
        ponsFactoryV2 = IPonsFactory(ponsFactoryV2_);
        pons = pons_;
        usdg = usdg_;
        weth = weth_;
        owner = owner_;
        treasury = owner_;
        feeBps = feeBps_;
        emit OwnerChanged(address(0), owner_);
        emit TreasurySet(owner_);
        emit FeeSet(feeBps_);
    }

    /// @dev ETH only ever arrives from WETH or the PoolManager, in the middle of a cycle.
    receive() external payable {
        if (msg.sender != weth && msg.sender != address(poolManager)) revert UnexpectedCallback();
    }

    // ------------------------------------------------------------------------------------------------- the cycle

    /// @notice Run one flash cycle. Reverts unless `to` receives at least `minProfit` and something was made.
    /// @param route     2 to 4 swaps, each starting in the token the one before ended in (ETH and WETH count as one)
    /// @param start     address(0) for ETH, or USDG: what is borrowed, repaid and paid out
    /// @param amountIn  the size, in `start` units
    /// @param minProfit the least `to` may receive, after the fee, in `start` units
    /// @param to        who receives the profit
    /// @param deadline  unix time after which this reverts
    function flash(
        Leg[] calldata route,
        address start,
        uint256 amountIn,
        uint256 minProfit,
        address to,
        uint256 deadline
    ) external guarded returns (uint256 profit, uint256 fee) {
        if (paused) revert IsPaused();
        if (block.timestamp > deadline) revert Expired();
        if (to == address(0) || to == address(this)) revert BadRecipient();
        address token = check(route, start);

        uint256 out = _run(route, start, amountIn, false);
        if (out <= amountIn) revert Unprofitable(amountIn, out);
        profit = out - amountIn;
        fee = profit * feeBps / 10_000;
        uint256 share = profit - fee;
        if (share < minProfit) revert MinProfit(share, minProfit);

        ++cycles;
        profitOf[start] += profit;
        if (fee != 0) _send(start, treasury, fee);
        _send(start, to, share);
        emit Flash(msg.sender, to, token, start, amountIn, profit, fee, route.length);
    }

    /// @notice What a cycle would return right now, whether or not it pays. Call it with eth_call: it runs the real
    ///         swaps and rolls them back.
    function quote(Leg[] calldata route, address start, uint256 amountIn)
        external
        guarded
        returns (uint256 amountOut)
    {
        check(route, start);
        try this.simulate(route, start, amountIn) {
            revert UnexpectedCallback();
        } catch (bytes memory reason) {
            if (reason.length != 68 || bytes4(reason) != Quoted.selector) {
                assembly ("memory-safe") {
                    revert(add(reason, 32), mload(reason))
                }
            }
            assembly ("memory-safe") {
                amountOut := mload(add(reason, 68))
            }
        }
    }

    /// @notice Many quotes in one eth_call. An entry that cannot be quoted comes back with ok = false.
    function quoteMany(Leg[][] calldata routes, address[] calldata starts, uint256[] calldata amounts)
        external
        returns (uint256[] memory amountOut, bool[] memory ok)
    {
        uint256 n = routes.length;
        if (starts.length != n || amounts.length != n) revert LengthMismatch();
        amountOut = new uint256[](n);
        ok = new bool[](n);
        for (uint256 i; i < n; ++i) {
            try this.quote{gas: QUOTE_GAS}(routes[i], starts[i], amounts[i]) returns (uint256 out) {
                (amountOut[i], ok[i]) = (out, true);
            } catch {}
        }
    }

    /// @dev Half of `quote`. Only PonFlash itself can call it, and it never returns normally.
    function simulate(Leg[] calldata route, address start, uint256 amountIn) external {
        if (msg.sender != address(this)) revert UnexpectedCallback();
        _run(route, start, amountIn, true);
    }

    /// @notice Reverts with the reason when PonFlash would refuse the route, else names its first Pons token.
    function check(Leg[] calldata route, address start) public view returns (address token) {
        uint256 n = route.length;
        if (n < 2 || n > MAX_LEGS) revert BadLegCount();
        if (start != ETH && start != usdg) revert BadStart();
        address at = start;
        for (uint256 i; i < n; ++i) {
            if (!_same(at, route[i].tokenIn) || route[i].tokenIn == route[i].tokenOut) revert NotOnPath(i);
            at = route[i].tokenOut;
            if (at == ETH || at == weth || at == usdg) continue;
            if (!isPons(at)) revert NotPons(at);
            if (token == address(0)) token = at;
        }
        if (!_same(at, start)) revert OpenLoop();
    }

    /// @notice True for PONS, the assets Pons approves right now, and every coin launched by its current or v2 factory.
    function isPons(address token) public view returns (bool) {
        return token == pons || ponsFactory.approvedPairTokens(token) || _launched(ponsFactory, token)
            || _launched(ponsFactoryV2, token);
    }

    // -------------------------------------------------------------------------------------------------- internals

    function _run(Leg[] calldata route, address start, uint256 amountIn, bool quoting) private returns (uint256 out) {
        if (amountIn == 0 || amountIn > uint256(uint128(type(int128).max))) revert BadAmount();
        _unlocking = true;
        out = abi.decode(poolManager.unlock(abi.encode(route, start, amountIn, quoting)), (uint256));
    }

    /// @dev The PoolManager calls this inside `unlock`. Until it returns, whatever PonFlash takes is on loan.
    function unlockCallback(bytes calldata data) external returns (bytes memory) {
        if (msg.sender != address(poolManager) || !_unlocking) revert UnexpectedCallback();
        _unlocking = false;
        (Leg[] memory route, address start, uint256 amountIn, bool quoting) =
            abi.decode(data, (Leg[], address, uint256, bool));

        // `amount` of `at` is what the loop is carrying: in this contract when `held`, else as PoolManager credit
        address at = start;
        uint256 amount = amountIn;
        bool held;
        for (uint256 i; i < route.length; ++i) {
            Leg memory leg = route[i];
            if (at != leg.tokenIn) {
                if (!held) poolManager.take(at, address(this), amount);
                held = true;
                _convert(at, amount);
                at = leg.tokenIn;
            }
            if (leg.pool == address(0)) {
                if (held) _settle(at, amount);
                held = false;
                amount = _swapV4(leg, amount, i);
            } else {
                if (!held) poolManager.take(at, address(this), amount);
                held = true;
                amount = _swapV3(leg, amount, i);
            }
            at = leg.tokenOut;
        }
        if (quoting) revert Quoted(amountIn, amount);
        if (amount <= amountIn) revert Unprofitable(amountIn, amount);

        if (at != start) {
            if (!held) poolManager.take(at, address(this), amount);
            held = true;
            _convert(at, amount);
        }
        // repay the loan and keep the difference here for `flash` to share out
        if (held) _settle(start, amountIn);
        else poolManager.take(start, address(this), amount - amountIn);
        return abi.encode(amount);
    }

    function _swapV4(Leg memory leg, uint256 amount, uint256 i) private returns (uint256) {
        bool down = leg.tokenIn < leg.tokenOut;
        (address a, address b) = down ? (leg.tokenIn, leg.tokenOut) : (leg.tokenOut, leg.tokenIn);
        int256 delta = poolManager.swap(
            PoolKey(a, b, leg.fee, leg.tickSpacing, leg.hooks),
            SwapParams(down, -int256(amount), down ? LOWEST : HIGHEST),
            ""
        );
        int256 d0 = delta >> 128;
        int256 d1 = int128(delta);
        (int256 paid, int256 got) = down ? (d0, d1) : (d1, d0);
        if (paid != -int256(amount) || got <= 0) revert PartialFill(i);
        return uint256(got);
    }

    function _swapV3(Leg memory leg, uint256 amount, uint256 i) private returns (uint256) {
        bool down = leg.tokenIn < leg.tokenOut;
        (_pool, _debt, _owed) = (leg.pool, leg.tokenIn, amount);
        (int256 a, int256 b) =
            IV3Pool(leg.pool).swap(address(this), down, int256(amount), down ? LOWEST : HIGHEST, "");
        if (_pool != address(0)) revert UnexpectedCallback(); // the pool never asked to be paid
        (int256 paid, int256 got) = down ? (a, b) : (b, a);
        if (paid != int256(amount) || got >= 0) revert PartialFill(i);
        return uint256(-got);
    }

    function uniswapV3SwapCallback(int256 amount0, int256 amount1, bytes calldata) external {
        _payPool(amount0, amount1);
    }

    function pancakeV3SwapCallback(int256 amount0, int256 amount1, bytes calldata) external {
        _payPool(amount0, amount1);
    }

    function _payPool(int256 amount0, int256 amount1) private {
        if (msg.sender != _pool) revert UnexpectedCallback();
        _pool = address(0);
        int256 due = amount0 > 0 ? amount0 : amount1;
        if (due <= 0 || uint256(due) > _owed) revert UnexpectedCallback();
        _send(_debt, msg.sender, uint256(due));
    }

    /// @dev Hand tokens held here to the PoolManager, as credit or as repayment.
    function _settle(address token, uint256 amount) private {
        poolManager.sync(token);
        if (token == ETH) {
            poolManager.settle{value: amount}();
        } else {
            _send(token, address(poolManager), amount);
            if (poolManager.settle() != amount) revert TransferFailed(token);
        }
    }

    /// @dev ETH into WETH or back.
    function _convert(address from, uint256 amount) private {
        if (from == ETH) IWETH(weth).deposit{value: amount}();
        else IWETH(weth).withdraw(amount);
    }

    function _same(address a, address b) private view returns (bool) {
        return a == b || (a == ETH && b == weth) || (a == weth && b == ETH);
    }

    function _launched(IPonsFactory factory, address token) private view returns (bool yes) {
        (bool ok, bytes memory ret) = address(factory).staticcall(abi.encodeCall(IPonsFactory.getLaunchedToken, (token)));
        return ok && ret.length >= 32 && uint256(bytes32(ret)) == uint160(token) && token != address(0);
    }

    /// @dev Sends ETH, or an ERC-20 that returns true or nothing.
    function _send(address token, address to, uint256 amount) private {
        if (token == ETH) {
            (bool sent,) = to.call{value: amount}("");
            if (!sent) revert TransferFailed(token);
            return;
        }
        (bool ok, bytes memory ret) = token.call(abi.encodeWithSelector(0xa9059cbb, to, amount));
        if (!ok || (ret.length == 0 ? token.code.length == 0 : ret.length < 32 || uint256(bytes32(ret)) != 1)) {
            revert TransferFailed(token);
        }
    }

    // ------------------------------------------------------------------------------------------------------ owner

    function setFee(uint16 newFeeBps) external onlyOwner {
        if (newFeeBps > MAX_FEE_BPS) revert FeeTooHigh();
        feeBps = newFeeBps;
        emit FeeSet(newFeeBps);
    }

    function setTreasury(address newTreasury) external onlyOwner {
        if (newTreasury == address(0) || newTreasury == address(this)) revert ZeroAddress();
        treasury = newTreasury;
        emit TreasurySet(newTreasury);
    }

    /// @notice Stops `flash`. Quotes keep working.
    function setPaused(bool value) external onlyOwner {
        paused = value;
        emit PausedSet(value);
    }

    /// @notice Send out tokens that reached this contract by mistake. It never holds a cycle's funds between calls.
    function sweep(address token, address to, uint256 amount) external onlyOwner guarded {
        if (to == address(0)) revert ZeroAddress();
        _send(token, to, amount);
        emit Swept(token, to, amount);
    }

    function proposeOwner(address next) external onlyOwner {
        pendingOwner = next;
        emit OwnerProposed(owner, next);
    }

    function acceptOwner() external {
        if (msg.sender != pendingOwner) revert NotPendingOwner();
        emit OwnerChanged(owner, msg.sender);
        owner = msg.sender;
        pendingOwner = address(0);
    }
}
