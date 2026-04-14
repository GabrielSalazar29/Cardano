import {
  Constr,
  Data,
  fromText,
  validatorToAddress,
} from "@lucid-evolution/lucid";
import { makeEmulator } from "./utils/emulator.ts";
import { helloWorldValidator } from "./utils/blueprint.ts";
import { shortAddr } from "./utils/wallets.ts";

/**
 * Demo 3 — lock ADA at a Plutus V3 spending validator, then unlock it.
 *
 * The hello_world.ak validator enforces:
 *   - datum.owner == extra_signatory
 *   - redeemer.msg == "Hello, World!"
 *
 * What this teaches:
 *  - Paying to a script address with an inline datum (eUTxO model).
 *  - Spending a script UTxO: collectFrom + redeemer + attach.SpendingValidator
 *    + addSigner — the script sees the signer in `self.extra_signatories`.
 *  - Plutus Data encoding: Constr with field order matching the Aiken type.
 */

const { lucid, emulator, wallets } = await makeEmulator();
const alice = wallets.find((w) => w.name === "alice")!;

lucid.selectWallet.fromSeed(alice.seedPhrase);

const validator = helloWorldValidator();
const scriptAddress = validatorToAddress("Custom", validator);

const LOCK_AMOUNT = 10_000_000n;
const datum = Data.to(new Constr(0, [alice.paymentKeyHash]));

console.log(`script address: ${shortAddr(scriptAddress)}`);
console.log(`locking ${Number(LOCK_AMOUNT) / 1_000_000} ADA with datum.owner = Alice's keyHash\n`);

// -- LOCK
const lockTx = await lucid
  .newTx()
  .pay.ToContract(
    scriptAddress,
    { kind: "inline", value: datum },
    { lovelace: LOCK_AMOUNT },
  )
  .complete();

const lockSigned = await lockTx.sign.withWallet().complete();
const lockHash = await lockSigned.submit();
console.log(`lock tx:   ${lockHash}`);
emulator.awaitBlock(1);

// -- UNLOCK
const scriptUtxos = await lucid.utxosAt(scriptAddress);
console.log(`found ${scriptUtxos.length} UTxO(s) at script address\n`);

const redeemer = Data.to(new Constr(0, [fromText("Hello, World!")]));

const unlockTx = await lucid
  .newTx()
  .collectFrom(scriptUtxos, redeemer)
  .attach.SpendingValidator(validator)
  .addSigner(alice.address)
  .complete();

const unlockSigned = await unlockTx.sign.withWallet().complete();
const unlockHash = await unlockSigned.submit();
console.log(`unlock tx: ${unlockHash}`);
emulator.awaitBlock(1);

const remaining = await lucid.utxosAt(scriptAddress);
console.log(`remaining script UTxOs: ${remaining.length}`);

const aliceBalance = (await lucid.utxosAt(alice.address)).reduce(
  (s, u) => s + (u.assets.lovelace ?? 0n),
  0n,
);
console.log(`Alice balance: ${Number(aliceBalance) / 1_000_000} ADA`);
