import { createWallets, shortAddr } from "./utils/wallets.ts";

/**
 * Generates fresh BIP-39 seed phrases for 3 named wallets and writes them to wallets.json.
 * These wallets are reused across all demos so addresses stay stable between runs.
 */
const names = ["alice", "bob", "charlie"];
const wallets = createWallets(names);

console.log("Generated wallets (written to app/wallets.json):\n");
for (const w of wallets) {
  console.log(`  ${w.name.padEnd(8)} ${shortAddr(w.address)}`);
  console.log(`           keyHash: ${w.paymentKeyHash}`);
}
console.log(
  "\nwallets.json is gitignored — these seed phrases are dev-only, never use on mainnet.",
);
