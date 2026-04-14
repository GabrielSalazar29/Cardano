# 00 — Environment setup

Everything the POC needs on your machine. These are the exact steps that were
executed while building this repository on Ubuntu/Linux.

## Prerequisites

| Tool | Version used here | Purpose |
|---|---|---|
| Node.js | 24.13.1 | runs the TypeScript off-chain code via tsx |
| npm | 11.8.0 | package manager |
| Docker | 29.2.1 | optional — only for the Yaci DevKit path (real devnet) |
| Git | 2.52.0 | version control |
| Aiken | v1.1.21 | Plutus V3 compiler |

Node, npm, Docker and Git are distro-standard installs — skipped here.

## Installing Aiken

Aiken is not in distro repositories. We used the **GitHub Releases binary** — the
most auditable path (single download + checksum, no curl-piped scripts).

```bash
# 1. find latest release
curl -s https://api.github.com/repos/aiken-lang/aiken/releases/latest \
  | grep -E '"tag_name"|"name".*linux'

# 2. download binary + checksum (adjust version if newer)
mkdir -p /tmp/aiken-install && cd /tmp/aiken-install
curl -sSfL -o aiken.tar.gz \
  https://github.com/aiken-lang/aiken/releases/download/v1.1.21/aiken-x86_64-unknown-linux-musl.tar.gz
curl -sSfL -o aiken.tar.gz.sha256 \
  https://github.com/aiken-lang/aiken/releases/download/v1.1.21/aiken-x86_64-unknown-linux-musl.tar.gz.sha256

# 3. verify
sha256sum -c <(awk '{print $1"  aiken.tar.gz"}' aiken.tar.gz.sha256)

# 4. install to ~/.local/bin (expected to be on PATH)
tar -xzf aiken.tar.gz
install -m 755 aiken-x86_64-unknown-linux-musl/aiken ~/.local/bin/aiken
aiken --version   # -> aiken v1.1.21+...
```

Alternative installers (not used here):
- `curl -sSfL https://install.aiken-lang.org | bash` — official `aikup` installer, but pipes a remote script into bash.
- `npm i -g @aiken-lang/aiken` — exists but less common.

## Repository layout

The monorepo mixes two toolchains side-by-side:

```
Cardano/
├── contracts/     # Aiken (on-chain)   — cargo-esque project, ~/.local/bin/aiken
└── app/           # TypeScript (off-chain) — node + npm
```

Nothing is shared between them at the source level; the contract side emits
`contracts/plutus.json` and the off-chain side reads it.

## One gotcha we hit

`libsodium-wrappers-sumo@0.7.16` (transitive dependency of Lucid Evolution) ships
a broken ESM entry that references a file absent from its tarball. We added a
small `postinstall` hook at `app/scripts/patch-libsodium.mjs` that copies the
missing file from the sibling `libsodium-sumo` package. This runs automatically
on every `npm install`; you should not have to think about it.

Next: [`01-local-chain.md`](01-local-chain.md) — spinning up a local Cardano chain.
