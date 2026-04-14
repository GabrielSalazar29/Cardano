# 04 — Locking and unlocking at a validator

```bash
npm run demo:lock-unlock
```

This demo (`src/03-lock-unlock.ts`) exercises the full eUTxO smart-contract loop:
pay to a script address with a datum, then consume the script UTxO with a
redeemer that satisfies the validator.

## The validator refresher

`contracts/validators/hello_world.ak` (see [`02-aiken-contracts.md`](02-aiken-contracts.md))
requires the spending transaction to:

1. Provide a redeemer with `msg == "Hello, World!"`.
2. Include the key hash in the datum's `owner` field among `extra_signatories`.

## Step 1 — derive the script address

The validator has **no parameters**, so a single concrete address exists:

```ts
const validator = helloWorldValidator();               // { type: "PlutusV3", script: <cbor> }
const scriptAddress = validatorToAddress("Custom", validator);
```

`validatorToAddress` computes the script hash, wraps it in a payment credential,
and bech32-encodes for the given network.

## Step 2 — lock

Paying to a script address requires an **inline datum** (CIP-32). The datum's
shape must match Aiken's `Datum { owner: VerificationKeyHash }` — a Plutus
`Constr 0` with one field, the owner's key hash as bytes:

```ts
const datum = Data.to(new Constr(0, [alice.paymentKeyHash]));

const lockTx = await lucid
  .newTx()
  .pay.ToContract(
    scriptAddress,
    { kind: "inline", value: datum },
    { lovelace: 10_000_000n },
  )
  .complete();
```

The datum is attached to the output; nothing on-chain executes yet.

## Step 3 — unlock

Spending the script UTxO is where the validator runs. Everything the contract
checks must be satisfied:

```ts
const scriptUtxos = await lucid.utxosAt(scriptAddress);      // grab UTxOs to spend
const redeemer = Data.to(new Constr(0, [fromText("Hello, World!")]));

const unlockTx = await lucid
  .newTx()
  .collectFrom(scriptUtxos, redeemer)                         // spend with redeemer
  .attach.SpendingValidator(validator)                        // ship script bytes
  .addSigner(alice.address)                                   // ⇒ extra_signatories
  .complete();
```

What each call contributes:

| Call | Purpose on-chain |
|---|---|
| `collectFrom(utxos, redeemer)` | Adds `scriptUtxos` as inputs; attaches the redeemer bound to their purpose. |
| `attach.SpendingValidator(script)` | Includes the script witness so the ledger can run it. |
| `addSigner(alice.address)` | Produces a `vkey` witness for Alice and lists her hash in `extra_signatories` — the check the validator reads. |

During `.complete()`, Lucid runs Plutus evaluation locally to calculate execution
units (mem + steps), folding them back into the fee. If the validator would fail,
`.complete()` throws before you ever hit submit.

Expected output:

```
script address: addr_test1wq…usefvj5t
locking 10 ADA with datum.owner = Alice's keyHash
lock tx:   b4eade88...
found 1 UTxO(s) at script address
unlock tx: b820e1e1...
remaining script UTxOs: 0
Alice balance: 999.641994 ADA
```

Alice started with 1 000 ADA, locked 10, unlocked 10, and the ~0.36 ADA spread
is transaction fees (two txs, second tx with script execution).

## Common failure modes (try breaking the demo!)

- Replace the redeemer `msg` with anything else → `.complete()` throws
  `ScriptExecutionFailure` because the validator returns `False`.
- Remove `addSigner(alice.address)` → same failure — `extra_signatories` no
  longer contains Alice's key hash.
- Swap the datum's owner to Bob's key hash but keep Alice signing → fails; only
  Bob could unlock. This is the heart of the eUTxO model: **datums are part of
  the UTxO, redeemers are the argument at spending time, and the validator is
  pure logic over both plus the transaction context.**

## Where to go from here

- Add a deadline (use `self.validity_range` in Aiken + `validFrom/validTo` in
  Lucid) to turn this into a timed vesting contract.
- Parameterize `hello_world` by `beneficiary: VerificationKeyHash` to make every
  lock exclusive to a recipient without storing it in the datum.
- Swap the Emulator for Yaci DevKit (`docs/01-local-chain.md`) and observe the
  same demos against a real node.
