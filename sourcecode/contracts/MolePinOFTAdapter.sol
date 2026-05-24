// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

/*
 * MolePinOFTAdapter
 * -----------------
 * LayerZero V2 OFT Adapter used on the HOME chain (BSC) for the pre-existing
 * MolePin (MOL) BEP-20 token. On chains where we deployed the OFT from scratch
 * (Polygon, Tron) we use MolePinOFT instead — see MolePinOFT.sol.
 *
 * Pattern: lock-and-unlock.
 *   - send():    pulls MOL from sender into the adapter (locked)
 *   - receive(): unlocks MOL from the adapter to the recipient
 *
 * The adapter holds 1:1 backing for every minted MOL on remote chains.
 *
 * This file is included in MolePin's verification repo as a public reference
 * for the deployment described in docs/02-deployment-walkthrough.md.
 * Address on BSC mainnet: 0x8560428B750093e570497C9eD18B1D08eC176933
 *
 * Code paths inherited from @layerzerolabs/oft-evm:
 *   OFTAdapter -> OFTCore -> OApp -> OAppCore + OAppSender + OAppReceiver
 */

import { OFTAdapter } from "@layerzerolabs/oft-evm/contracts/OFTAdapter.sol";
import { Ownable } from "@openzeppelin/contracts/access/Ownable.sol";

contract MolePinOFTAdapter is OFTAdapter {
    /**
     * @param _token     Address of the existing MolePin BEP-20 on BSC.
     * @param _lzEndpoint LayerZero V2 endpoint on BSC (0x1a44076050125825900e736c501f859c50fE728c).
     * @param _delegate  Address allowed to call admin functions on OApp config.
     */
    constructor(
        address _token,
        address _lzEndpoint,
        address _delegate
    ) OFTAdapter(_token, _lzEndpoint, _delegate) Ownable(_delegate) {}

    // No additional logic — pure pass-through to OFTAdapter.
    // All peer / DVN / executor configuration is done post-deploy
    // via setPeer() and EndpointV2.setConfig() (see scripts/09-12).
}
