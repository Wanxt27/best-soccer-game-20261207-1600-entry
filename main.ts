// main.ts — hand in "Sepak Bola Senja" for best-soccer-game-20261207-1600.
// Copies game/ and screenshots/ into the output directory and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts.
// Node 22, standard library only. Run twice: both runs write the same bytes.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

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
}

main();
