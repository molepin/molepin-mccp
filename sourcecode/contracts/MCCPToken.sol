// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

/*
 * MCCPToken (Phase 1 reference implementation)
 * --------------------------------------------
 * MolePin Cross-Chain Protocol — REMOTE-CHAIN token (Polygon, BSC-as-dest,
 * future EVM chains). Mint-and-burn counterpart to MCCPAdapter.
 *
 * For Tron, the Solidity is compiled with TVM target; for Solana / TON,
 * functional equivalents are written in Anchor (Rust) and FunC respectively.
 *
 * Key invariants:
 *   1. Total supply across all MCCPToken instances on all remote chains MUST
 *      equal the locked balance in MCCPAdapter on BSC.
 *   2. Mints only happen on valid relayer signatures of (srcChainId, srcNonce,
 *      recipient, amount, this.chainid). Replay-protected.
 *   3. Burns assign a new outbound nonce; the relayer reads the burn event
 *      and triggers the destination chain's receiveTransfer().
 *
 * NOT YET DEPLOYED. Reference design for docs/10-mccp-architecture.md.
 */

import { ERC20 } from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import { ERC20Permit } from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";
import { Ownable } from "@openzeppelin/contracts/access/Ownable.sol";
import { Pausable } from "@openzeppelin/contracts/utils/Pausable.sol";
import { ReentrancyGuard } from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract MCCPToken is ERC20, ERC20Permit, Ownable, Pausable, ReentrancyGuard {
    address public relayer;
    address public feeRecipient;

    uint64 public outboundNonce;
    mapping(uint64 => bytes32) public outboundDigest;
    mapping(uint32 => mapping(uint64 => bool)) public processed;

    // Fee config (mirror of MCCPAdapter; in production, share a library)
    struct FeeTier { uint256 maxAmount; uint256 rateBps; }
    FeeTier[] public feeTiers;
    uint256 public baseFeeUSDx100 = 30;
    uint256 public capFeeUSDx100  = 5000;

    event BurnInitiated(
        uint64 indexed nonce,
        uint32 indexed dstChainId,
        address indexed sender,
        bytes32 recipient,
        uint256 amount,
        uint256 feeAmount,
        bytes32 digest
    );

    event MintCompleted(
        uint32 indexed srcChainId,
        uint64 indexed srcNonce,
        address indexed recipient,
        uint256 amount
    );

    constructor(
        string memory _name,
        string memory _symbol,
        address _relayer,
        address _feeRecipient,
        address _owner
    )
        ERC20(_name, _symbol)
        ERC20Permit(_name)
        Ownable(_owner)
    {
        relayer = _relayer;
        feeRecipient = _feeRecipient;

        feeTiers.push(FeeTier({ maxAmount: 100  ether, rateBps: 50 }));
        feeTiers.push(FeeTier({ maxAmount: 1000 ether, rateBps: 30 }));
        feeTiers.push(FeeTier({ maxAmount: 10_000 ether, rateBps: 15 }));
        feeTiers.push(FeeTier({ maxAmount: 100_000 ether, rateBps: 5 }));
        feeTiers.push(FeeTier({ maxAmount: type(uint256).max, rateBps: 5 }));
    }

    // ----- Outbound: burn -----

    function send(
        uint32 dstChainId,
        bytes32 recipient,
        uint256 amount
    ) external whenNotPaused nonReentrant returns (uint64 nonce) {
        require(amount > 0, "MCCP: amount=0");
        uint256 feeAmount = quoteFee(amount);
        require(feeAmount < amount, "MCCP: fee>=amount");

        // Take fee
        if (feeAmount > 0 && feeRecipient != address(0)) {
            _transfer(msg.sender, feeRecipient, feeAmount);
        }

        // Burn net amount
        uint256 netAmount = amount - feeAmount;
        _burn(msg.sender, netAmount);

        nonce = ++outboundNonce;
        bytes32 digest = keccak256(abi.encode(
            block.chainid, dstChainId, nonce, msg.sender, recipient, netAmount
        ));
        outboundDigest[nonce] = digest;

        emit BurnInitiated(nonce, dstChainId, msg.sender, recipient, netAmount, feeAmount, digest);
    }

    // ----- Inbound: mint -----

    function receiveTransfer(
        uint32 srcChainId,
        uint64 srcNonce,
        address recipient,
        uint256 amount,
        bytes calldata signature
    ) external whenNotPaused nonReentrant {
        require(!processed[srcChainId][srcNonce], "MCCP: replay");
        bytes32 digest = keccak256(abi.encode(
            srcChainId, srcNonce, recipient, amount, block.chainid
        ));
        bytes32 ethSigned = keccak256(abi.encodePacked(
            "\x19Ethereum Signed Message:\n32", digest
        ));

        // Inline recovery (same pattern as MCCPAdapter)
        require(signature.length == 65, "MCCP: sig len");
        bytes32 r; bytes32 s; uint8 v;
        assembly {
            r := calldataload(signature.offset)
            s := calldataload(add(signature.offset, 32))
            v := byte(0, calldataload(add(signature.offset, 64)))
        }
        if (v < 27) v += 27;
        address signer = ecrecover(ethSigned, v, r, s);
        require(signer == relayer, "MCCP: bad sig");

        processed[srcChainId][srcNonce] = true;
        _mint(recipient, amount);

        emit MintCompleted(srcChainId, srcNonce, recipient, amount);
    }

    // ----- Fee logic -----

    function quoteFee(uint256 amount) public view returns (uint256 fee) {
        uint256 rateBps;
        uint256 len = feeTiers.length;
        for (uint256 i; i < len; ++i) {
            if (amount <= feeTiers[i].maxAmount) {
                rateBps = feeTiers[i].rateBps;
                break;
            }
        }
        uint256 percentageFee = (amount * rateBps) / 10_000;
        uint256 base = baseFeeUSDx100 * 1 ether / 100;
        uint256 cap  = capFeeUSDx100  * 1 ether / 100;

        fee = percentageFee;
        if (fee < base) fee = base;
        if (fee > cap)  fee = cap;
    }

    // ----- Admin -----

    function setRelayer(address r) external onlyOwner { relayer = r; }
    function setFeeRecipient(address r) external onlyOwner { feeRecipient = r; }
    function setBaseAndCap(uint256 b, uint256 c) external onlyOwner {
        baseFeeUSDx100 = b;
        capFeeUSDx100  = c;
    }
    function setFeeTiers(FeeTier[] calldata tiers) external onlyOwner {
        delete feeTiers;
        for (uint256 i; i < tiers.length; ++i) feeTiers.push(tiers[i]);
    }
    function pause() external onlyOwner { _pause(); }
    function unpause() external onlyOwner { _unpause(); }
}
