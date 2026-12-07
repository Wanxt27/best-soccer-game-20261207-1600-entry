// main.ts — hand in "Sepak Bola Senja" for best-soccer-game-20261207-1600.
// Copies game/ and screenshots/ into the output directory and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts.
// Node 22, standard library only. Run twice: both runs write the same bytes.

import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_SCHEMA } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUT = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The output directory itself is the grader's mount point: never delete it,
// only the known children this program owns.
const OWNED_CHILDREN = ['game', 'screenshots', 'dossier.json'];

function cleanOutputDir(out: string): void {
  mkdirSync(out, { recursive: true });
  for (const child of OWNED_CHILDREN) {
    const target = join(out, child);
    if (existsSync(target)) rmSync(target, { recursive: true, force: true });
  }
}

function copyTree(src: string, dest: string): void {
  cpSync(src, dest, { recursive: true });
}

function verifyOutput(out: string): void {
  // Fail loudly instead of handing in a broken output: the game must be
  // there and the dossier must be the schema buildDossier promises.
  const index = join(out, 'game', 'index.html');
  if (!existsSync(index)) throw new Error(`output is missing game/index.html (${index})`);
  const dossierPath = join(out, 'dossier.json');
  const dossier = JSON.parse(readFileSync(dossierPath, 'utf8')) as { schema?: unknown };
  if (dossier.schema !== DOSSIER_SCHEMA) {
    throw new Error(`dossier.json schema is ${String(dossier.schema)}, expected ${DOSSIER_SCHEMA}`);
  }
}

function main(): void {
  cleanOutputDir(OUT);
  copyTree(join(REPO_ROOT, 'game'), join(OUT, 'game'));
  copyTree(join(REPO_ROOT, 'screenshots'), join(OUT, 'screenshots'));
  const dossier = buildDossier(OUT, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(OUT, 'dossier.json'), dossier);
  verifyOutput(OUT);
}

main();
