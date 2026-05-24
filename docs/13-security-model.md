# 13 — Security model

How MCCP stays safe with a single team operating it, and how it progressively decentralizes.

## The honest framing

MCCP starts with a single relayer operated by the MolePin team. Anyone evaluating the protocol should know this up front. We are not pretending to be more decentralized than we are.

The bet is: a small, well-operated system with full transparency is safer in practice than a large decentralized system whose operators have economic incentives that diverge from ours. The history of cross-chain protocol exploits (Wormhole $325M, Nomad $190M, Ronin $625M, Multichain $130M) supports this view — most catastrophic losses came from large protocols where assumptions about decentralization didn't match the reality of key management.

## Threat model

What we are defending against, in priority order:

1. **Relayer key compromise.** Attacker steals the private key controlling our relayer's signing authority.
2. **Smart contract bug.** Vulnerability in MCCP contracts allows unauthorized minting or unlocking.
3. **Replay attack.** Same cross-chain message executed twice.
4. **Reorg attack.** Source-chain reorg invalidates a message after we already delivered on destination.
5. **Operator malice.** We (the operators) decide to steal user funds.
6. **Operator unavailability.** We (the operators) disappear, leaving messages permanently stuck.

We address each below.

## 1. Relayer key compromise

### Phase 1 (initial launch)

- Relayer key stored in a hardware security module (HSM) — AWS KMS or YubiHSM.
- Key never leaves the HSM. Relayer service calls the HSM for each signature.
- Separate keys per chain (BSC, Polygon, Tron) so compromise of one doesn't unlock others.
- Hot wallet for relayer holds only gas reserves (~$1,000 per chain), not user funds.

### Phase 2 (after first 3 months in production)

- Migrate to 2-of-3 multisig. Three keys held by:
  - MolePin team primary (us)
  - MolePin team backup (different person, different device)
  - Trusted external partner (e.g., an audit firm with multisig capability)
- All deliveries require 2-of-3 signatures.
- Adds ~10-20 seconds of latency per message but dramatically reduces single-key risk.

### Phase 3+

- Expand to 3-of-5 with additional independent signers.
- Begin transition to LayerZero-style DVN model with multiple independent validator nodes.

## 2. Smart contract bug

### Pre-launch

- All contracts go through a formal audit by a recognized firm (Certik, Sherlock, or similar) before Phase 1 mainnet launch.
- All contracts use OpenZeppelin's audited base contracts where possible (`Ownable`, `Pausable`, `ReentrancyGuard`, ERC20 implementations).
- No upgradability in Phase 1 contracts. If we find a bug, we deploy a v2 and migrate, with explicit user opt-in. Upgradeable contracts add a different and worse threat (proxy admin compromise).

### Post-launch

- Bug bounty program from day 1 — start at $50k max for critical, increase as TVL grows.
- Per-pathway rate limits in contracts: maximum value transferable per hour, per day. Caps the blast radius of any exploit.
- Emergency pause: any 1-of-N multisig signer can trigger a contract-wide pause. Resume requires the full multisig threshold.

## 3. Replay attack

Each message has a unique `messageId` computed as:

```solidity
bytes32 messageId = keccak256(abi.encodePacked(
    srcChainId, dstChainId, sender, recipient, amount, nonce, srcTxHash
));
```

The destination contract tracks processed message IDs:

```solidity
mapping(bytes32 => bool) public processedMessages;

function deliver(MCCPMessage calldata message) external onlyRelayer {
    require(!processedMessages[message.messageId], "already processed");
    processedMessages[message.messageId] = true;
    // ... mint or unlock
}
```

This is the same defense LayerZero uses. Battle-tested.

## 4. Reorg attack

Source-chain reorgs can invalidate a transaction we've already observed and delivered on the destination. The defense is **confirmation depth before processing**.

```
Chain      | Reorg risk             | Confirmation wait
-----------|------------------------|--------------------
BSC        | Moderate (3-second blocks) | 12 blocks (~36s)
Polygon    | Moderate, occasional   | 32 blocks (~64s)
Tron       | Low (DPoS, 19 SR set)  | 19 blocks (~57s)
```

We wait for these depths before considering a message "verified" and proceeding to deliver. This sets the floor on cross-chain latency but is non-negotiable.

For Phase 2+ we add a second layer: the multisig signers each independently verify the source event from their own RPC nodes before attesting, so a malicious or compromised RPC on one signer doesn't propagate.

## 5. Operator malice (us)

This is the hardest threat to defend against because we are the threat. Defenses:

- **Open block explorer.** Every action we take is visible on scan.molepin.com in real time. Stealing $1M would be immediately visible.
- **Multisig.** Once Phase 2 is live, no single MolePin team member can act unilaterally.
- **External signer.** Phase 2's external multisig partner is chosen specifically for the property that they cannot be compromised by us.
- **Insurance fund.** A portion of fee revenue accrues to an insurance fund (held in a multisig with a different signer set) that can compensate users in the event of a verified exploit.
- **Source-available code.** All MCCP code is published to GitHub. Anyone can audit. Anyone can fork.

The hard truth: in Phase 1 there is some residual operator-malice risk, just as there is operator-malice risk in any custodial financial service. The mitigations above bring it to a level comparable to using a small trusted exchange.

## 6. Operator unavailability

What happens to user funds if MolePin disappears?

- Funds locked in the BSC Adapter would remain locked. To unlock, someone would need to call the Adapter's emergency-recover function. In Phase 1, only the multisig can call this. If the entire multisig is unreachable, the funds are stuck.
- This is the same risk profile as any custodial service.

Mitigations:

- **Geographically distributed multisig.** Phase 2's signers are in different jurisdictions.
- **Documented runbook.** A separate playbook (held in escrow with a lawyer) covers what happens if the primary operator is unavailable for 30+ days, including transfer of signing authority to a successor.
- **Dead-man's-switch (Phase 3+).** Smart contracts include a clause: if no messages have been processed in 90 days and no signer has attested in 90 days, ownership transfers to a backup multisig automatically.

## What we explicitly do NOT defend against

To be honest about scope:

- **State-actor attack on signing infrastructure.** If a nation-state seizes our HSMs, we lose. This is true of every centralized financial system.
- **Catastrophic chain failure.** If BSC suffers a fundamental security failure, MCCP cannot recover funds locked there.
- **User error.** If a user sends MOL to a wrong-chain address that doesn't exist, we cannot recover. Standard cross-chain pitfall.

## Comparison with the alternative

To contextualize the security posture honestly:

| Risk | LayerZero (Phase: production) | MCCP (Phase 1) | MCCP (Phase 3) |
|------|-------------------------------|----------------|----------------|
| Single key compromise | Distributed across DVN operators | HSM-backed, single team | 2-of-3 multisig |
| Contract bug | Audited, battle-tested | Audited, untested at scale | Audited, with battle history |
| Replay | Handled | Handled | Handled |
| Reorg | Handled | Handled | Handled, plus multisig confirmation |
| Operator malice | DVNs independently incentivized | Open explorer + insurance fund | Multisig + insurance fund |
| Operator unavailability | Protocol-level redundancy | Dependency on MolePin team | Multisig + dead-man's-switch |

Phase 1 MCCP is materially more centralized than LayerZero. Phase 3 MCCP is closer in profile but smaller in scale.

We do not claim better security than LayerZero. We claim **better operational reliability for our specific use case** combined with security that is good enough for the scale we operate at — and a credible plan to improve security as scale grows.

## Audit and disclosure plan

- **Pre-launch:** Single full audit by Certik or Sherlock.
- **Quarterly:** Internal security review with findings published.
- **Annual:** External re-audit.
- **Bug bounty:** Live from day 1, posted on Immunefi.
- **Incidents:** Full post-mortem within 7 days of any incident, regardless of severity. Published on the GitHub repo.

## What users see

The above is the engineering reality. What we tell users in the UI:

> "MCCP is currently operated by the MolePin team. All transfers are visible on scan.molepin.com. A multisig will be added in Phase 2 (Q3 2026). For full security details, see our [security model](https://github.com/molepin/molepin-mccp/blob/main/docs/13-security-model.md)."

Honest, specific, and points to the documentation. No marketing fog.

---

**Previous:** [`12-block-explorer-design.md`](12-block-explorer-design.md)  
**Next:** [`14-roadmap.md`](14-roadmap.md)
