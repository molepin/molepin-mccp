// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

/*
 * MCCPAdapter (Phase 1 reference implementation)
 * ----------------------------------------------
 * MolePin Cross-Chain Protocol — HOME-CHAIN adapter (BSC).
 *
 * Differs from LayerZero's OFTAdapter in three ways:
 *
 *   1. NO external endpoint dependency. Events are emitted directly; the
 *      MCCP Relayer service watches them off-chain. This is what makes the
 *      protocol "self-operated".
 *
 *   2. Variable fee model is enforced ON-CHAIN. We don't trust an external
 *      quoter — fee tiers are stored in the contract and calculated on
 *      every send().
 *
 *   3. Per-route nonce + replay protection. The relayer signs (chainId,
 *      nonce, recipient, amount) tuples; the destination chain's MCCPToken
 *      verifies the signature and rejects duplicates.
 *
 * This is the Phase-1 single-signer reference. Phase 2 migrates `relayer`
 * to a Gnosis Safe (2-of-3 → 3-of-5). Phase 3+ generalizes to a DVN-style
 * validator set. See docs/13-security-model.md and docs/14-roadmap.md.
 *
 * NOT YET DEPLOYED. This is a design reference for the protocol described
 * in docs/10-mccp-architecture.md.
 */

import { IERC20 } from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import { SafeERC20 } from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import { Ownable } from "@openzeppelin/contracts/access/Ownable.sol";
import { Pausable } from "@openzeppelin/contracts/utils/Pausable.sol";
import { ReentrancyGuard } from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract MCCPAdapter is Ownable, Pausable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    // ----- Token & fee config -----

    IERC20 public immutable token;       // MolePin BEP-20 on BSC
    address public feeRecipient;          // treasury
    address public relayer;               // off-chain relayer signer (Phase 1)

    struct FeeTier {
        uint256 maxAmount;   // ceiling for this tier (in MOL, 18 decimals)
        uint256 rateBps;     // basis points (e.g. 50 = 0.50%)
    }

    FeeTier[] public feeTiers;            // sorted by maxAmount ascending
    uint256 public baseFeeUSDx100;        // base fee in 1/100 USD (30 = $0.30)
    uint256 public capFeeUSDx100;         // max fee in 1/100 USD (5000 = $50)

    mapping(uint32 => uint256) public destBaseFeeUSDx100; // per-dest override

    // ----- Outbound state -----

    uint64 public outboundNonce;
    mapping(uint64 => bytes32) public outboundDigest;  // nonce -> digest

    // ----- Inbound replay protection -----

    mapping(uint32 => mapping(uint64 => bool)) public processed;
    // srcChainId -> srcNonce -> processed

    // ----- Events -----

    event SendInitiated(
        uint64 indexed nonce,
        uint32 indexed dstChainId,
        address indexed sender,
        bytes32 recipient,
        uint256 amount,
        uint256 feeAmount,
        bytes32 digest
    );

    event ReceiveCompleted(
        uint32 indexed srcChainId,
        uint64 indexed srcNonce,
        address indexed recipient,
        uint256 amount
    );

    event FeeTiersUpdated(uint256 count);
    event RelayerUpdated(address indexed newRelayer);

    // ----- Constructor -----

    constructor(
        address _token,
        address _relayer,
        address _feeRecipient,
        address _owner
    ) Ownable(_owner) {
        require(_token != address(0), "MCCP: token=0");
        require(_relayer != address(0), "MCCP: relayer=0");
        token = IERC20(_token);
        relayer = _relayer;
        feeRecipient = _feeRecipient;
        baseFeeUSDx100 = 30;     // $0.30
        capFeeUSDx100  = 5000;   // $50

        // Default tiers from docs/11-fee-policy.md
        feeTiers.push(FeeTier({ maxAmount: 100  ether, rateBps: 50 })); // $0–100: 0.50%
        feeTiers.push(FeeTier({ maxAmount: 1000 ether, rateBps: 30 })); // –$1k:   0.30%
        feeTiers.push(FeeTier({ maxAmount: 10_000 ether, rateBps: 15 })); // –$10k: 0.15%
        feeTiers.push(FeeTier({ maxAmount: 100_000 ether, rateBps: 5 })); // –$100k: 0.05%
        feeTiers.push(FeeTier({ maxAmount: type(uint256).max, rateBps: 5 })); // 100k+
    }

    // ----- Outbound: lock -----

    /**
     * @notice Lock MOL on BSC for cross-chain transfer.
     * @param dstChainId  MCCP destination chain ID (e.g. 56 BSC, 137 Polygon).
     * @param recipient   Recipient address on dest, encoded as bytes32.
     * @param amount      Amount of MOL to send (18 decimals).
     * @return nonce      Outbound nonce; relayer uses this to sign delivery.
     */
    function send(
        uint32 dstChainId,
        bytes32 recipient,
        uint256 amount
    ) external whenNotPaused nonReentrant returns (uint64 nonce) {
        require(amount > 0, "MCCP: amount=0");
        require(recipient != bytes32(0), "MCCP: recipient=0");

        // 1. Compute fee
        uint256 feeAmount = quoteFee(amount);
        require(feeAmount < amount, "MCCP: fee>=amount");

        // 2. Pull tokens
        token.safeTransferFrom(msg.sender, address(this), amount);

        // 3. Send fee to treasury
        if (feeAmount > 0 && feeRecipient != address(0)) {
            token.safeTransfer(feeRecipient, feeAmount);
        }

        // 4. Assign nonce + digest
        nonce = ++outboundNonce;
        uint256 netAmount = amount - feeAmount;
        bytes32 digest = keccak256(abi.encode(
            block.chainid,
            dstChainId,
            nonce,
            msg.sender,
            recipient,
            netAmount
        ));
        outboundDigest[nonce] = digest;

        emit SendInitiated(
            nonce,
            dstChainId,
            msg.sender,
            recipient,
            netAmount,
            feeAmount,
            digest
        );
    }

    // ----- Inbound: unlock -----

    /**
     * @notice Unlock MOL on BSC when receiving a cross-chain transfer.
     *         Called by anyone, but only with a valid relayer signature.
     * @param srcChainId  Source MCCP chain ID
     * @param srcNonce    Source-chain outbound nonce
     * @param recipient   Recipient on BSC
     * @param amount      Net amount to release
     * @param signature   Relayer's ECDSA signature over (srcChainId, srcNonce,
     *                    recipient, amount, this.chainid)
     */
    function receiveTransfer(
        uint32 srcChainId,
        uint64 srcNonce,
        address recipient,
        uint256 amount,
        bytes calldata signature
    ) external whenNotPaused nonReentrant {
        require(!processed[srcChainId][srcNonce], "MCCP: replay");
        bytes32 digest = keccak256(abi.encode(
            srcChainId,
            srcNonce,
            recipient,
            amount,
            block.chainid
        ));
        bytes32 ethSigned = _ethSigned(digest);
        require(_recover(ethSigned, signature) == relayer, "MCCP: bad sig");

        processed[srcChainId][srcNonce] = true;
        token.safeTransfer(recipient, amount);

        emit ReceiveCompleted(srcChainId, srcNonce, recipient, amount);
    }

    // ----- Fee logic -----

    function quoteFee(uint256 amount) public view returns (uint256 fee) {
        // Pick tier
        uint256 rateBps;
        uint256 len = feeTiers.length;
        for (uint256 i; i < len; ++i) {
            if (amount <= feeTiers[i].maxAmount) {
                rateBps = feeTiers[i].rateBps;
                break;
            }
        }
        uint256 percentageFee = (amount * rateBps) / 10_000;

        // Base fee floor in MOL — using a placeholder $1 = 1 MOL.
        // In production, replace with on-chain price oracle (Chainlink).
        uint256 base = baseFeeUSDx100 * 1 ether / 100;
        uint256 cap  = capFeeUSDx100  * 1 ether / 100;

        fee = percentageFee;
        if (fee < base) fee = base;
        if (fee > cap)  fee = cap;
    }

    // ----- Admin -----

    function setRelayer(address newRelayer) external onlyOwner {
        require(newRelayer != address(0), "MCCP: relayer=0");
        relayer = newRelayer;
        emit RelayerUpdated(newRelayer);
    }

    function setFeeRecipient(address newRecipient) external onlyOwner {
        feeRecipient = newRecipient;
    }

    function setFeeTiers(FeeTier[] calldata tiers) external onlyOwner {
        delete feeTiers;
        for (uint256 i; i < tiers.length; ++i) {
            feeTiers.push(tiers[i]);
        }
        emit FeeTiersUpdated(tiers.length);
    }

    function setBaseAndCap(uint256 _baseFeeUSDx100, uint256 _capFeeUSDx100) external onlyOwner {
        baseFeeUSDx100 = _baseFeeUSDx100;
        capFeeUSDx100 = _capFeeUSDx100;
    }

    function setDestBaseFee(uint32 dstChainId, uint256 base) external onlyOwner {
        destBaseFeeUSDx100[dstChainId] = base;
    }

    function pause() external onlyOwner { _pause(); }
    function unpause() external onlyOwner { _unpause(); }

    /**
     * @notice EMERGENCY rescue. Only intended for funds stuck due to misrouting
     *         (e.g. tokens sent directly to the adapter without calling send()).
     *         Does NOT bypass locked-and-minted accounting; never call unless
     *         you've verified the funds are not backing remote-chain supply.
     */
    function rescueToken(address to, uint256 amount) external onlyOwner whenPaused {
        token.safeTransfer(to, amount);
    }

    // ----- Internal sig helpers -----

    function _ethSigned(bytes32 digest) internal pure returns (bytes32) {
        return keccak256(abi.encodePacked("\x19Ethereum Signed Message:\n32", digest));
    }

    function _recover(bytes32 ethSigned, bytes calldata sig) internal pure returns (address) {
        require(sig.length == 65, "MCCP: sig len");
        bytes32 r; bytes32 s; uint8 v;
        assembly {
            r := calldataload(sig.offset)
            s := calldataload(add(sig.offset, 32))
            v := byte(0, calldataload(add(sig.offset, 64)))
        }
        if (v < 27) v += 27;
        return ecrecover(ethSigned, v, r, s);
    }
}
