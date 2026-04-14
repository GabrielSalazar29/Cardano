import { makeEmulator } from "./utils/emulator.ts";
import { shortAddr } from "./utils/wallets.ts";

/**
 * Demo 1 — simple ADA transfer between two wallets.
 *
 * What this teaches:
 *  - Emulator-based local chain (no Docker)
 *  - Basic transaction lifecycle: build → complete → sign → submit
 *  - How Lucid derives UTxOs from a selected wallet and produces change
 */

const { lucid, emulator, wallets } = await makeEmulator();
const alice = wallets.find((w) => w.name === "alice")!;
const bob = wallets.find((w) => w.name === "bob")!;

const AMOUNT = 50_000_000n; // 50 ADA

console.log(`Alice ${shortAddr(alice.address)}  →  Bob ${shortAddr(bob.address)}`);
console.log(`Sending ${Number(AMOUNT) / 1_000_000} ADA\n`);

lucid.selectWallet.fromSeed(alice.seedPhrase);

const tx = await lucid
  .newTx()
  .pay.ToAddress(bob.address, { lovelace: AMOUNT })
  .complete();

const signed = await tx.sign.withWallet().complete();
const txHash = await signed.submit();
console.log(`tx submitted: ${txHash}`);

// In the Emulator we force a block so balances reflect immediately.
emulator.awaitBlock(1);

const bobUtxos = await lucid.utxosAt(bob.address);
const bobBalance = bobUtxos.reduce((s, u) => s + (u.assets.lovelace ?? 0n), 0n);
console.log(`Bob balance: ${Number(bobBalance) / 1_000_000} ADA`);
