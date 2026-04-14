# 01 — Local Cardano chain

You need somewhere to submit transactions. This POC supports two options; the
default is a pure in-memory emulator because it needs zero setup and executes
Plutus V3 with the same semantics as a real node.

## Option A — Lucid Evolution Emulator  (default)

The `Emulator` class from `@lucid-evolution/provider` is an in-process UTxO
ledger that implements the same `Provider` interface as Blockfrost/Kupmios. It
evaluates Plutus scripts via CML (Cardano Multiplatform Library), so contract
behavior matches mainnet.

**Tradeoffs**
- ✅ Zero dependencies, no Docker, no networking.
- ✅ Instant block production; deterministic across runs.
- ✅ Every demo gets a fresh chain — no cross-demo state leakage.
- ❌ Not a real node. Doesn't exercise socket-level behaviors, mempool
     back-pressure, or chain-follower indexers.

How it's wired in this repo (`app/src/utils/emulator.ts`):

```ts
const accounts: EmulatorAccount[] = wallets.map(w => ({
  seedPhrase: w.seedPhrase,
  address: walletFromSeed(w.seedPhrase, { network: "Custom" }).address,
  assets: { lovelace: 1_000_000_000n },   // fund each wallet at genesis
  privateKey: walletFromSeed(w.seedPhrase, { network: "Custom" }).paymentKey,
}));

const emulator = new Emulator(accounts);
const lucid = await Lucid(emulator, "Custom");
```

Each demo script calls `makeEmulator()`, submits, then calls
`emulator.awaitBlock(1)` to advance the chain by one block so balances update.

## Option B — Yaci DevKit  (real devnet)

[Yaci DevKit](https://github.com/bloxbean/yaci-devkit) bundles a `cardano-node`
in Conway era, plus Kupo (UTxO indexer), Ogmios (node WebSocket bridge), and a
store/API. It's a real Cardano network running locally.

**Tradeoffs**
- ✅ Genuine node behavior; useful to sanity-check network-level concerns.
- ❌ Heavier — requires Docker and ~2 GB of disk for the image.
- ❌ Startup takes ~15 s; block production on a realistic cadence.

Running it:

```bash
docker pull bloxbean/yaci-cli:latest

# yaci-cli is a Spring Shell; use their release bundle (scripts + compose)
# for an automated start. See: https://github.com/bloxbean/yaci-devkit#quick-start
#
# After start, services expose:
#   node N2C socket : /tmp/yaci-devkit/node.socket
#   Ogmios          : http://localhost:1337
#   Kupo            : http://localhost:1442
#   Yaci store API  : http://localhost:8080
#   Admin API       : http://localhost:10000    (topup ADA, etc.)
```

Swapping the provider in this repo amounts to replacing the `Emulator` with
`Kupmios` in `app/src/utils/emulator.ts`:

```ts
import { Kupmios } from "@lucid-evolution/lucid";
const provider = new Kupmios("http://localhost:1442", "http://localhost:1337");
const lucid = await Lucid(provider, "Custom");
```

…and using the Yaci admin API (or pre-funded genesis accounts) to seed your
test wallets instead of constructing `EmulatorAccount`s.

This POC stays on Option A to keep the focus on Cardano concepts, not container
orchestration. Switch to Option B once the concepts are clear.

Next: [`02-aiken-contracts.md`](02-aiken-contracts.md) — the on-chain code.
