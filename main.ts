// Ashen Crown hand-in program (Node 22, standard library only).
// The entry is this repository's game/ folder: plain static files a desktop
// browser loads offline. This program copies game/ and screenshots/ beside it
// into the grader's /output (MAKEFUN_OUTPUT_DIR stands in locally) and writes
// dossier.json with the kit's vendored buildDossier, which is what the judge
// reads. Run locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally by serving game/ with any static server, e.g. node serve.ts.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

// The scorer's caps: dossier text budget plus the screenshot and game/ limits
// the gate enforces, so a refusal here matches a refusal there.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
  console.log('dossier.json written to', outputDir);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('main.ts: buildDossier refused this entry:', err.message);
  process.exitCode = 1;
}
