import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import {
  generateSeedPhrase,
  walletFromSeed,
  getAddressDetails,
  paymentCredentialOf,
  type Network,
} from "@lucid-evolution/lucid";

const WALLETS_PATH = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../wallets.json",
);

const NETWORK: Network = "Custom";

export type Wallet = {
  name: string;
  seedPhrase: string;
  address: string;
  paymentKeyHash: string;
};

type WalletsFile = { network: Network; wallets: Wallet[] };

function deriveWallet(name: string, seedPhrase: string): Wallet {
  const { address } = walletFromSeed(seedPhrase, { network: NETWORK });
  const cred = paymentCredentialOf(address);
  return { name, seedPhrase, address, paymentKeyHash: cred.hash };
}

export function createWallets(names: string[]): Wallet[] {
  const wallets = names.map((n) => deriveWallet(n, generateSeedPhrase()));
  const payload: WalletsFile = { network: NETWORK, wallets };
  writeFileSync(WALLETS_PATH, JSON.stringify(payload, null, 2));
  return wallets;
}

export function loadWallets(): Wallet[] {
  if (!existsSync(WALLETS_PATH)) {
    throw new Error(
      `wallets.json not found at ${WALLETS_PATH}. Run \`npm run wallets:init\` first.`,
    );
  }
  const parsed: WalletsFile = JSON.parse(readFileSync(WALLETS_PATH, "utf8"));
  return parsed.wallets;
}

export function walletByName(name: string): Wallet {
  const w = loadWallets().find((x) => x.name === name);
  if (!w) throw new Error(`Wallet '${name}' not found in wallets.json`);
  return w;
}

export function shortAddr(address: string): string {
  return `${address.slice(0, 12)}…${address.slice(-8)}`;
}

export { getAddressDetails };
