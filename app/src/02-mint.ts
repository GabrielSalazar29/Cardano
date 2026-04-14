import {
  fromText,
  mintingPolicyToId,
  toUnit,
  Data,
} from "@lucid-evolution/lucid";
import { makeEmulator } from "./utils/emulator.ts";
import { simpleMintPolicy } from "./utils/blueprint.ts";
import { shortAddr } from "./utils/wallets.ts";

/**
 * Demo 2 — mint a native token whose policy is an Aiken Plutus V3 script.
 *
 * What this teaches:
 *  - Parameterized validators: we bake Alice's keyHash into simple_mint.ak at
 *    off-chain time via applyParamsToScript, producing a concrete policy/ID.
 *  - attach.MintingPolicy + mintAssets + addSigner coordination.
 *  - A native-token Unit is concat(policyId, hex(assetName)).
 */

const { lucid, emulator, wallets } = await makeEmulator();
const alice = wallets.find((w) => w.name === "alice")!;

lucid.selectWallet.fromSeed(alice.seedPhrase);

const policy = simpleMintPolicy(alice.paymentKeyHash);
const policyId = mintingPolicyToId(policy);
const assetName = "MYTOKEN";
const unit = toUnit(policyId, fromText(assetName));

const QUANTITY = 1000n;

console.log(`Policy parameterized by Alice's keyHash: ${alice.paymentKeyHash}`);
console.log(`policyId: ${policyId}`);
console.log(`Minting ${QUANTITY} × ${assetName} to ${shortAddr(alice.address)}\n`);

// Data.void() = unit redeemer; Aiken's simple_mint ignores it (`_redeemer: Data`).
const tx = await lucid
  .newTx()
  .mintAssets({ [unit]: QUANTITY }, Data.void())
  .attach.MintingPolicy(policy)
  .addSigner(alice.address)
  .complete();

const signed = await tx.sign.withWallet().complete();
const txHash = await signed.submit();
console.log(`tx submitted: ${txHash}`);

emulator.awaitBlock(1);

const aliceUtxos = await lucid.utxosAt(alice.address);
const held = aliceUtxos.reduce((s, u) => s + (u.assets[unit] ?? 0n), 0n);
console.log(`Alice now holds ${held} × ${assetName}`);
