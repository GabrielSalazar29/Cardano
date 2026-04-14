import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import {
  applyDoubleCborEncoding,
  applyParamsToScript,
  type MintingPolicy,
  type SpendingValidator,
} from "@lucid-evolution/lucid";

/**
 * Loads the Aiken blueprint (plutus.json) emitted by `aiken build`.
 * Centralizes parsing and typed lookup by validator title.
 */
const BLUEPRINT_PATH = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../../contracts/plutus.json",
);

type BlueprintValidator = {
  title: string;
  compiledCode: string;
  hash: string;
};

type Blueprint = {
  validators: BlueprintValidator[];
};

const blueprint: Blueprint = JSON.parse(readFileSync(BLUEPRINT_PATH, "utf8"));

function findValidator(title: string): BlueprintValidator {
  const v = blueprint.validators.find((x) => x.title === title);
  if (!v) {
    const known = blueprint.validators.map((x) => x.title).join(", ");
    throw new Error(`Validator '${title}' not found. Available: ${known}`);
  }
  return v;
}

/** The hello_world spending validator (no parameters). */
export function helloWorldValidator(): SpendingValidator {
  const v = findValidator("hello_world.hello_world.spend");
  return {
    type: "PlutusV3",
    script: applyDoubleCborEncoding(v.compiledCode),
  };
}

/**
 * The simple_mint minting policy parameterized by the owner's verification key hash.
 * applyParamsToScript bakes the parameter into the script, yielding a concrete policy.
 */
export function simpleMintPolicy(ownerKeyHash: string): MintingPolicy {
  const v = findValidator("simple_mint.simple_mint.mint");
  const applied = applyParamsToScript(v.compiledCode, [ownerKeyHash]);
  return {
    type: "PlutusV3",
    script: applyDoubleCborEncoding(applied),
  };
}
