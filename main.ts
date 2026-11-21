// main.ts — hands The Halcyon Heist in to make.fun.
// Copies game/ and screenshots/ into $MAKEFUN_OUTPUT_DIR (or /output)
// and writes dossier.json with buildDossier from vendor/makefun-game.ts.
// Standard library only, no network, deterministic, writes only to the
// output directory. Never deletes the output directory.
import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

async function main(): Promise<void> {
  mkdirSync(join(outDir, "game"), { recursive: true });
  mkdirSync(join(outDir, "screenshots"), { recursive: true });
  cpSync(join(repoRoot, "game"), join(outDir, "game"), { recursive: true });
  cpSync(join(repoRoot, "screenshots"), join(outDir, "screenshots"), { recursive: true });
  const dossier = await buildDossier(outDir, { text_max_bytes: 163840 });
  writeFileSync(join(outDir, "dossier.json"), dossier);
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
