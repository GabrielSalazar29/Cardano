# Cardano POC — Aiken + Lucid Evolution

Hands-on proof-of-concept to learn Cardano end-to-end: local chain, Plutus V3 smart
contracts in Aiken, off-chain TypeScript with Lucid Evolution, native token minting,
and validator interaction.

## What's in here

```
contracts/                 Aiken project (Plutus V3)
├── validators/
│   ├── hello_world.ak     spending validator (owner-signed + magic message)
│   └── simple_mint.ak     minting policy parameterized by owner's keyHash
└── plutus.json            blueprint emitted by `aiken build`

app/                       TypeScript off-chain
├── src/
│   ├── utils/             shared helpers (blueprint, wallets, emulator)
│   ├── wallets-init.ts    generate 3 reusable dev wallets
│   ├── 01-transfer.ts     demo: ADA transfer between wallets
│   ├── 02-mint.ts         demo: mint native token via Aiken policy
│   └── 03-lock-unlock.ts  demo: lock at validator, then unlock
└── wallets.json           gitignored, regenerated on demand

docs/                      step-by-step walkthrough
├── 00-setup.md            environment (Node, Aiken, Docker)
├── 01-local-chain.md      Emulator vs Yaci DevKit (real devnet)
├── 02-aiken-contracts.md  writing and building Plutus V3 validators
├── 03-mint-transfer.md    demos 01 + 02 explained
└── 04-validator.md        demo 03 explained
```

## Quick start

```bash
# 1. environment  (once per machine)
#    see docs/00-setup.md for details

# 2. compile contracts
cd contracts && aiken check && aiken build

# 3. install off-chain deps
cd ../app && npm install

# 4. generate dev wallets (deterministic across runs)
npm run wallets:init

# 5. run the demos in order
npm run demo:transfer
npm run demo:mint
npm run demo:lock-unlock
```

Each demo spins up a fresh in-memory chain (the Lucid Evolution `Emulator`),
runs its scenario, and exits. No external processes required.

## Stack choices and why

| Layer | Choice | Rationale |
|---|---|---|
| Smart contracts | [Aiken](https://aiken-lang.org) v1.1.21 | Modern, ergonomic DSL compiling to UPLC; de-facto standard |
| Off-chain SDK | [Lucid Evolution](https://anastasia-labs.github.io/lucid-evolution) v0.4.29 | Mature, many community examples, aligns with Aiken tutorials |
| Local chain | Emulator (default) / Yaci DevKit (opt-in) | Emulator = zero setup; Yaci = real devnet, see `docs/01-local-chain.md` |
| Language (off-chain) | TypeScript (Node 24, tsx) | Richest Cardano ecosystem today |

Read the docs in order for the guided tour.
