import { copyFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Workaround for a packaging bug in libsodium-wrappers-sumo@0.7.16:
 * its ESM entry imports ./libsodium-sumo.mjs but the file is shipped
 * only in the sibling libsodium-sumo package. Copy it into place.
 *
 * Safe no-op if the file already exists or source is missing (CI cache etc.).
 */
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const src = resolve(
  root,
  "node_modules/libsodium-sumo/dist/modules-sumo-esm/libsodium-sumo.mjs",
);
const dst = resolve(
  root,
  "node_modules/libsodium-wrappers-sumo/dist/modules-sumo-esm/libsodium-sumo.mjs",
);

if (existsSync(dst)) process.exit(0);
if (!existsSync(src)) {
  console.warn(`[patch-libsodium] source missing, skipping: ${src}`);
  process.exit(0);
}

copyFileSync(src, dst);
console.log("[patch-libsodium] copied libsodium-sumo.mjs into libsodium-wrappers-sumo");
