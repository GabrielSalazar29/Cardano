# 03 — Transferring ADA and minting native tokens

Two demos that walk the basic Cardano eUTxO operations end-to-end. Both run on
the Emulator and take ~1 second.

Before you run them, initialize the three dev wallets used throughout the POC:

```bash
cd app
npm run wallets:init
```

This writes `app/wallets.json` with mnemonics + addresses for `alice`, `bob`,
`charlie`. The file is gitignored; regenerate whenever you want fresh keys.

## Demo 1 — ADA transfer  (`src/01-transfer.ts`)

```bash
npm run demo:transfer
```

Shortest possible Lucid flow. Alice sends 50 ADA to Bob:

```ts
const tx = await lucid
  .newTx()
  .pay.ToAddress(bob.address, { lovelace: 50_000_000n })
  .complete();

const signed = await tx.sign.withWallet().complete();
const txHash = await signed.submit();
```

What Lucid does under the hood:
1. **Coin selection** picks Alice's UTxOs to cover 50 ADA + fees.
2. **Builder** produces one output to Bob and one change output back to Alice.
3. **Fee estimation** runs a dummy-sign pass to size fees.
4. **Signing** produces a `vkey` witness using Alice's payment key.
5. **Submit** hands the signed CBOR to the provider (the Emulator in this case).

Expected output:

```
Alice addr_test1qq…cqzq5tad  →  Bob addr_test1qz…eqcv6g56
Sending 50 ADA
tx submitted: e9abe97233a42ed4dbe8c5e1579da7e28d8794402970c57a19b39ea70a569d80
Bob balance: 1050 ADA
```

Bob started with 1 000 ADA at genesis; he now has 1 050.

## Demo 2 — mint a native token  (`src/02-mint.ts`)

```bash
npm run demo:mint
```

This is where the Aiken contract comes in. Three things happen:

**1. Apply the parameter — off-chain.**

The `simple_mint` validator takes one parameter: Alice's payment key hash.
`applyParamsToScript` bakes it into the UPLC before we ever touch the chain:

```ts
// utils/blueprint.ts
const applied = applyParamsToScript(v.compiledCode, [ownerKeyHash]);
return { type: "PlutusV3", script: applyDoubleCborEncoding(applied) };
```

The resulting script's hash becomes the **policy ID**. Different owners → different
policy IDs, all from the same source contract.

**2. Build the mint tx.**

```ts
const policy = simpleMintPolicy(alice.paymentKeyHash);
const policyId = mintingPolicyToId(policy);
const unit = toUnit(policyId, fromText("MYTOKEN"));   // Unit = policyId || hex(name)

const tx = await lucid
  .newTx()
  .mintAssets({ [unit]: 1000n }, Data.void())
  .attach.MintingPolicy(policy)
  .addSigner(alice.address)
  .complete();
```

Key details:
- `mintAssets` *requires* a `Unit` (policyId + hex asset name), not just a name.
- `Data.void()` is the unit redeemer (`Constr 0 []`). Aiken's `_redeemer: Data`
  ignores it; we pass void by convention.
- `addSigner(alice.address)` adds Alice's key hash to `extra_signatories`. Without
  this, the Aiken `list.has(self.extra_signatories, owner)` check fails.
- `attach.MintingPolicy(policy)` ships the script bytes along with the tx.

**3. Sign + submit.**

Same pattern as Demo 1. Expected output:

```
policyId: 0cb005f8b2f26019e744667948f0d3016929fb6a08d40f12cf0aac77
Minting 1000 × MYTOKEN to addr_test1qq…cqzq5tad
tx submitted: 75b4fd4...
Alice now holds 1000 × MYTOKEN
```

Burning works symmetrically: use a negative quantity (`{ [unit]: -500n }`) and
the same policy/script. The Aiken code doesn't need a redeemer discriminator
because it trusts the signature check to cover both cases.

Next: [`04-validator.md`](04-validator.md) — the spending validator demo.
