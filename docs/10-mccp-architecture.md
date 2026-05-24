# 10 — MCCP architecture

MolePin Cross-Chain Protocol. A small, self-operated, LayerZero-inspired protocol with the chain coverage MolePin actually needs.

## Design principle

> **MCCP is what LayerZero would look like if we built it for our own token, with our own operational priorities, on our own timeline.**

That's the whole frame. Borrow the proven design patterns (Endpoint / Adapter / messaging primitive / block explorer). Drop the parts that don't fit a single-project context (a decentralized DVN marketplace, a tokenized validator economy, a 100-chain ambition). Add the parts that make small-project economics work (variable fee policy, owner-controlled chain expansion, single-team operational accountability).

## The IC (Interchange) metaphor

A useful way to think about MCCP, and a strong marketing frame:

> "Each blockchain is a highway. MCCP is the interchange. Traffic flows freely between highways through the IC, with predictable on-ramps and off-ramps."

```
   Highway 1 (BSC)        Highway 2 (Polygon)
        │                       │
        │                       │
        └───────IC ─────────────┘
              ╱│╲
             ╱ │ ╲
            ╱  │  ╲
   Local road  │   Coast road
     (Tron)    │     (TON)
                │
            Highway 3
            (Solana, future)
```

Users don't think about which protocol implements the interchange. They just see: "I have MOL on BSC, I want MOL on Tron. I go through the IC."

## Core components

```
┌─────────────────────────────────────────────────────────────┐
│                      Users / dApps                          │
└─────────────────────────────────────────────────────────────┘
            │              │              │
   BSC      │   Polygon    │    Tron      │   (future: SOL, TON)
            ↓              ↓              ↓
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│ MCCP Adapter │  │ MCCP Token   │  │ MCCP Token   │
│ (lock/unlock)│  │ (mint/burn)  │  │ (mint/burn)  │
│              │  │              │  │              │
│ Inner: MOL   │  │ Mints MOL    │  │ Mints MOL    │
└──────┬───────┘  └──────┬───────┘  └──────┬───────┘
       │                  │                  │
       │ events           │ events           │ events
       ↓                  ↓                  ↓
┌─────────────────────────────────────────────────────────────┐
│                     MCCP Relayer                             │
│                                                              │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐                     │
│  │BSC Listen│ │Pol Listen│ │Tron Listn│  ←   per-chain      │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘      indexers       │
│       │            │            │                            │
│       └────────────┴────────────┘                           │
│                    ↓                                         │
│              ┌──────────┐                                    │
│              │  Queue   │   (Redis / RabbitMQ)              │
│              └────┬─────┘                                    │
│                   ↓                                          │
│              ┌──────────┐                                    │
│              │ Validator│   (multisig, confirmation rules)  │
│              └────┬─────┘                                    │
│                   ↓                                          │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐                     │
│  │BSC Send  │ │Pol Send  │ │Tron Send │  ← per-chain        │
│  └──────────┘ └──────────┘ └──────────┘     senders         │
│                                                              │
│  + Postgres (message state)                                  │
│  + Prometheus + Grafana (metrics, alerting)                  │
└─────────────────────────────────────────────────────────────┘
                            │
                            ↓ writes
┌─────────────────────────────────────────────────────────────┐
│                MCCP Scan (scan.molepin.com)                  │
│                                                              │
│  Public web UI:                                              │
│    - All cross-chain messages                                │
│    - Search by messageId / sender / recipient                │
│    - Status: PENDING, VERIFIED, DELIVERED, FAILED            │
│    - Per-chain tx hash links                                 │
│    - Real-time updates via WebSocket                         │
│    - Fee policy displayed openly                             │
│                                                              │
│  Public API:                                                 │
│    - GET /api/message/:id                                    │
│    - GET /api/messages/recent                                │
│    - GET /api/stats/{daily,weekly,total}                     │
│    - WS /ws/messages (subscribe to live feed)                │
└─────────────────────────────────────────────────────────────┘
```

## The message lifecycle

Every cross-chain transfer in MCCP follows this lifecycle:

```
1. User calls send() on source-chain MCCP contract.
   → Contract locks (Adapter) or burns (OFT) the tokens.
   → Contract emits MCCPMessageSent event with messageId.
   → Status: PENDING

2. Relayer indexer picks up the event.
   → Pushes message into queue.
   → Persists to Postgres.

3. Relayer waits for N source-chain confirmations.
   → BSC: 12 blocks (~36 seconds)
   → Polygon: 32 blocks (~64 seconds)
   → Tron: 19 blocks (~57 seconds)
   → Status: VERIFIED once confirmation threshold passes.

4. Multisig validation (Phase 2+).
   → Other relayer signers attest to the message.
   → Threshold met: proceed.
   → Status: ATTESTED

5. Destination-chain sender executes deliver().
   → Contract mints (OFT) or unlocks (Adapter) tokens.
   → Contract emits MCCPMessageDelivered event.
   → Status: DELIVERED

6. Scan picks up the deliver event and updates UI in real-time.
```

Total typical latency: 1–3 minutes depending on chain pair.

## Message structure

```solidity
struct MCCPMessage {
    bytes32 messageId;     // keccak256 of canonical fields
    uint32  srcChainId;    // MCCP chain ID (not native)
    uint32  dstChainId;    // MCCP chain ID
    address sender;        // EVM address, padded for non-EVM
    bytes32 recipient;     // bytes32 to support non-EVM addresses
    uint256 amount;        // shared decimals (6 by default)
    uint64  nonce;         // per-source-chain sequence number
    uint64  timestamp;     // source-chain block timestamp
    bytes   payload;       // optional caller-defined data
}
```

The `bytes32 recipient` is the key design decision — it must accommodate EVM (20 bytes), Tron (21 bytes), Solana (32 bytes), and TON addresses (32 bytes via hash). Padding rules are documented in the MCCP spec.

## MCCP chain IDs

Independent of native chain IDs and independent of LayerZero EIDs, to avoid coupling:

```
1   BSC
2   Polygon
3   Tron
4   Solana    (future)
5   TON       (future)
6   Ethereum  (future)
7   Arbitrum  (future)
8   Base      (future)
9   Optimism  (future)
10  Avalanche (future)
```

Chain ID assignment is owner-controlled. New chains go through governance review (Phase 4) but are admin-added in Phase 1.

## Source-chain interface

```solidity
interface IMCCPSender {
    event MCCPMessageSent(
        bytes32 indexed messageId,
        uint32  indexed srcChainId,
        uint32  indexed dstChainId,
        address sender,
        bytes32 recipient,
        uint256 amount,
        uint64  nonce,
        uint256 fee
    );

    /// @notice Lock tokens on source chain and emit a cross-chain message.
    /// @param dstChainId  MCCP destination chain ID.
    /// @param recipient   Destination-chain recipient (bytes32 form).
    /// @param amount      Token amount to send.
    /// @param payload     Optional caller data.
    /// @return messageId  Unique ID for tracking.
    function send(
        uint32  dstChainId,
        bytes32 recipient,
        uint256 amount,
        bytes calldata payload
    ) external payable returns (bytes32 messageId);

    /// @notice Quote the native-token fee to send a given amount.
    function quote(
        uint32  dstChainId,
        uint256 amount
    ) external view returns (uint256 nativeFee);
}
```

## Destination-chain interface

```solidity
interface IMCCPReceiver {
    event MCCPMessageDelivered(
        bytes32 indexed messageId,
        uint32  indexed srcChainId,
        address recipient,
        uint256 amount
    );

    /// @notice Deliver a message attested by the relayer set.
    ///         Only callable by authorized relayer(s) (Phase 1) or
    ///         multisig-attested message (Phase 2+).
    function deliver(MCCPMessage calldata message) external;
}
```

## What about LayerZero-style DVNs?

In Phase 1, MCCP has a single relayer (us). This is operationally simpler and lets us ship in weeks rather than quarters. The block explorer provides the transparency layer that DVNs would otherwise provide.

In Phase 2, we add a small multisig — 2-of-3 with relayer roles held by us plus two carefully chosen partners. This is analogous to a small DVN set.

In Phase 3+, we expand toward more validators and eventually open the validator role, mirroring the LayerZero DVN pattern at smaller scale.

Progressive decentralization is explicit and roadmapped in [`13-security-model.md`](13-security-model.md).

## What we will NOT build

To stay focused:

- **No MCCP token.** We are not creating a governance/utility token for the protocol itself. MOL is the token; MCCP is infrastructure. (Revisit in Phase 4 if community-validator economics demand it.)
- **No general-purpose message passing in Phase 1.** Only token transfers. Arbitrary message passing can come later if a clear use case emerges.
- **No support for chains we don't actually use.** We will not list 100 chains to look impressive. We will add chains as MolePin needs them.

## Tradeoffs vs LayerZero

| Aspect | LayerZero V2 | MCCP Phase 1 |
|--------|--------------|--------------|
| Chains supported | 100+ | 3 at launch, expanding deliberately |
| Validator set | Configurable, multi-DVN | Single relayer (us) |
| Token integration | Permissionless, OFT standard | We deploy each chain's contract |
| Fee model | Fixed messaging fee | Hybrid (base + percentage + cap) |
| Explorer | LayerZeroScan | scan.molepin.com (open) |
| Operational priority | Determined by DVN economics | Determined by us |
| Time to fix a stuck message | Open ticket, wait | Restart our relayer |
| Security model | DVN consensus | Our relayer + multisig (Phase 2) |
| Decentralization | High (in theory) | Low initially, increasing over time |

We are explicitly trading decentralization for operational reliability and chain coverage that matches our needs. Users get the deal stated openly.

---

**Previous:** [`09-why-no-single-protocol-fits.md`](09-why-no-single-protocol-fits.md)  
**Next:** [`11-fee-policy.md`](11-fee-policy.md)
