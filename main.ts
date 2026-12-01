// AURORA ANGLER — the entry program (Node 22+, standard library only).
// It hands the game in: copies game/ and screenshots/ from beside this file
// to /output (or $MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with buildDossier from the vendored make.fun library.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty: the dossier text cap, at most 4
// screenshots of at most 256 KiB each, at most 993 files / 48 MiB of game
// files, and no game path over 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// A quick pre-check of my own, so a bad screenshot fails here with a plain
// message instead of inside buildDossier: 3 to 4 images, each a whole PNG or
// JPEG under the byte cap.
const shotsDir = join(here, 'screenshots');
const shotNames = existsSync(shotsDir)
  ? readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort()
  : [];
const problems: string[] = [];
if (shotNames.length < 3 || shotNames.length > 4) {
  problems.push(`screenshots/: ${shotNames.length} images (need 3 or 4)`);
}
const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
for (const name of shotNames) {
  const path = join(shotsDir, name);
  const bytes = statSync(path).size;
  if (bytes > 262144) problems.push(`screenshots/${name} is ${bytes} bytes (max 262144)`);
  const head = readFileSync(path).subarray(0, 8);
  const isPng = head.equals(pngMagic);
  const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  if (!isPng && !isJpeg) problems.push(`screenshots/${name} is neither a PNG nor a JPEG`);
}
if (problems.length > 0) {
  console.error(`main.ts: no dossier.json written:\n  ${problems.join('\n  ')}`);
  process.exitCode = 1;
} else {
  try {
    const dossier = buildDossier(out, caps);
    writeFileSync(join(out, 'dossier.json'), dossier);
    console.log(`dossier.json written: ${dossier.length} bytes`);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: no dossier.json written: ${err.message}`);
      process.exitCode = 1;
    } else {
      throw err;
    }
  }
}
