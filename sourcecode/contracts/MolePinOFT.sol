// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

/*
 * MolePinOFT
 * ----------
 * LayerZero V2 OFT used on REMOTE chains (Polygon, Tron) where MOL did not
 * previously exist. Pattern: mint-and-burn.
 *
 *   - send():    burns MOL from sender on the source chain
 *   - receive(): mints MOL to the recipient on the destination chain
 *
 * Total supply across remote chains must always equal the amount locked in
 * the BSC MolePinOFTAdapter (1:1 backing invariant).
 *
 * Polygon deployment: 0xa7438bCEbbcc966D76270f7A4b1c17e01064A34f
 * Tron deployment:    TP6V3D5jSxtskHutV4ansYuPUhs1SfACEk
 *                     (hex: 0x8FF9eF1A414ffE866A7F37cF56b431D9Dc18B2bD)
 *
 * For the Tron deployment we use TronBox; see scripts/03-deploy-oft-tron.js
 * for the deployment script, and scripts/06-set-trusted-remote-tron.js for
 * Tron-specific peer wiring.
 */

import { OFT } from "@layerzerolabs/oft-evm/contracts/OFT.sol";
import { Ownable } from "@openzeppelin/contracts/access/Ownable.sol";

contract MolePinOFT is OFT {
    /**
     * @param _name       ERC-20 name ("MolePin")
     * @param _symbol     ERC-20 symbol ("MOL")
     * @param _lzEndpoint LayerZero V2 endpoint on the deployment chain
     * @param _delegate   Address allowed to call admin functions on OApp config
     */
    constructor(
        string memory _name,
        string memory _symbol,
        address _lzEndpoint,
        address _delegate
    ) OFT(_name, _symbol, _lzEndpoint, _delegate) Ownable(_delegate) {}
}
