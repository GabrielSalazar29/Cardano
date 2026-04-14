import {
  Emulator,
  Lucid,
  walletFromSeed,
  type Assets,
  type EmulatorAccount,
  type LucidEvolution,
} from "@lucid-evolution/lucid";
import { loadWallets, type Wallet } from "./wallets.ts";

const DEFAULT_FUND: Assets = { lovelace: 1_000_000_000n };

/**
 * Builds an in-memory Cardano chain (Emulator) pre-funded with every wallet in wallets.json.
 * Returns a Lucid instance bound to this chain — each script run starts a fresh chain.
 */
export async function makeEmulator(
  fund: Assets = DEFAULT_FUND,
): Promise<{ lucid: LucidEvolution; emulator: Emulator; wallets: Wallet[] }> {
  const wallets = loadWallets();

  const accounts: EmulatorAccount[] = wallets.map((w) => {
    const { address, paymentKey } = walletFromSeed(w.seedPhrase, {
      network: "Custom",
    });
    return {
      seedPhrase: w.seedPhrase,
      address,
      assets: fund,
      privateKey: paymentKey,
    };
  });

  const emulator = new Emulator(accounts);
  const lucid = await Lucid(emulator, "Custom");

  return { lucid, emulator, wallets };
}

/** Convenience: select a named wallet on the given Lucid instance for signing. */
export function selectWallet(lucid: LucidEvolution, wallet: Wallet): void {
  lucid.selectWallet.fromSeed(wallet.seedPhrase);
}
