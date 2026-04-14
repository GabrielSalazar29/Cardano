# 02 — Aiken contracts

Two validators live in `contracts/validators/`, both compiled to **Plutus V3**
UPLC and emitted into a single `plutus.json` blueprint. The off-chain code reads
this blueprint at runtime.

## Creating the project

The Aiken project was scaffolded with:

```bash
cd contracts
aiken new gabriel/cardano-poc
# (then flattened: we moved the generated files up one directory so that
#  contracts/ IS the Aiken project, rather than contracts/cardano-poc/)
```

`aiken.toml` declares the Plutus version, stdlib dependency, and compiler:

```toml
name = "gabriel/cardano-poc"
version = "0.0.0"
compiler = "v1.1.21"
plutus = "v3"

[[dependencies]]
name = "aiken-lang/stdlib"
version = "v3.0.0"
source = "github"
```

## Validator 1 — `hello_world.ak`  (spending)

Locks a UTxO that can only be spent by the datum's declared `owner`, and only
if the spending transaction carries the exact bytes `"Hello, World!"` as the
redeemer's `msg` field.

```aiken
use aiken/collection/list
use aiken/crypto.{VerificationKeyHash}
use cardano/transaction.{OutputReference, Transaction}

pub type Datum {
  owner: VerificationKeyHash,
}

pub type Redeemer {
  msg: ByteArray,
}

validator hello_world {
  spend(
    datum: Option<Datum>,
    redeemer: Redeemer,
    _own_ref: OutputReference,
    self: Transaction,
  ) {
    expect Some(Datum { owner }) = datum
    let must_say_hello = redeemer.msg == "Hello, World!"
    let must_be_signed = list.has(self.extra_signatories, owner)
    must_say_hello && must_be_signed
  }
}
```

Two guards: signature check against `Transaction.extra_signatories` (populated
off-chain via `.addSigner()`), and a constant-bytes match.

## Validator 2 — `simple_mint.ak`  (minting, parameterized)

A minting policy that authorizes mint/burn only if the owner signs. The owner's
`VerificationKeyHash` is a **script parameter** — baked in at off-chain build
time using `applyParamsToScript`, producing a distinct policy ID per owner.

```aiken
use aiken/collection/list
use aiken/crypto.{VerificationKeyHash}
use cardano/assets.{PolicyId}
use cardano/transaction.{Transaction}

validator simple_mint(owner: VerificationKeyHash) {
  mint(_redeemer: Data, _policy_id: PolicyId, self: Transaction) {
    list.has(self.extra_signatories, owner)
  }
}
```

Parameterization is the idiomatic Cardano pattern for "the same logic, many
instances" — each owner gets their own policy ID without writing one validator
per person.

## Building the blueprint

```bash
cd contracts
aiken check          # type-check + run tests (none defined here)
aiken build          # compile + emit plutus.json
```

`plutus.json` follows [CIP-57](https://cips.cardano.org/cip/CIP-0057). Each
validator entry includes:

- `title` — e.g. `hello_world.hello_world.spend`, used to look up entries off-chain.
- `compiledCode` — double-CBOR-encoded UPLC bytes.
- `hash` — script hash (used to derive the validator address).
- `parameters` — present only on parameterized validators like `simple_mint`.

The off-chain helper `app/src/utils/blueprint.ts` finds validators by title,
applies `applyDoubleCborEncoding` (and `applyParamsToScript` where needed), and
returns a `Script` object Lucid can consume.

Next: [`03-mint-transfer.md`](03-mint-transfer.md) — demos 01 and 02.
