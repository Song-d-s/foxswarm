/**
 * Build script for FoxSwarm (MCP App single-file offline bundle).
 * Packs all 12 awake sprites + 11 dedicated sleeping sprites (23 crisp WebP keyframes)
 * with zero base64 .webm videos to stay well under the SEP-1865 10 MiB resource limit
 * (< 4 MiB hard ceiling). Sidecar HTTP serves full animated .webp and .webm loops live.
 */

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, '..');

function resolveBunExe() {
  if (process.env.BUN_EXE && existsSync(process.env.BUN_EXE)) {
    return process.env.BUN_EXE;
  }
  const bunBin = process.platform === 'win32' ? 'bun.exe' : 'bun';
  try {
    execFileSync('bun', ['--version'], { windowsHide: true, stdio: 'ignore' });
    return 'bun';
  } catch {
    // Fallback to well-known user installation directories
  }
  const home = homedir();
  const appData = process.env.APPDATA || join(home, 'AppData', 'Roaming');
  const candidates = [
    join(appData, 'npm', 'node_modules', 'bun', 'bin', bunBin),
    join(home, '.bun', 'bin', bunBin),
  ];
  for (const cand of candidates) {
    if (existsSync(cand)) return cand;
  }
  return 'bun';
}

const bunExe = resolveBunExe();

const entryPath = join(__dirname, 'bridge_entry.mjs');
const bundleOut = join(__dirname, 'bridge.bundle.tmp.js');
const shellPath = join(__dirname, 'shell.html');
const stylesPath = join(__dirname, 'styles.css');
const graphPath = join(__dirname, 'graph.js');
const appPath = join(__dirname, 'app.js');
const mascotsDir = join(rootDir, 'assets', 'mascots');
const outHtmlPath = join(__dirname, 'foxswarm.html');

execFileSync(
  bunExe,
  ['build', entryPath, '--outfile', bundleOut, '--bundle', '--minify', '--target=browser'],
  { cwd: rootDir, windowsHide: true, stdio: 'inherit' }
);

const safeScript = (code) => code.replace(/<\/script>/gi, '<\\/script>').replace(/[\u2013\u2014]/g, '-');
const bridgeCode = safeScript(readFileSync(bundleOut, 'utf8'));
try {
  unlinkSync(bundleOut);
} catch {
  // ignore
}

const cssCode = readFileSync(stylesPath, 'utf8').replace(/<\/style>/gi, '<\\/style>');
const graphCode = safeScript(readFileSync(graphPath, 'utf8'));
const appCode = safeScript(readFileSync(appPath, 'utf8'));

const keys = [
  'directeur',
  'studios',
  'ancrage',
  'codeur',
  'designer',
  'visuel_ab',
  'fusionneur',
  'juge_tech',
  'juge_mondial',
  'juge_design',
  'avocat_diable',
  'repos',
];

const MAX_BUNDLE_BYTES = 4 * 1024 * 1024;

/**
 * Extract lossless Frame 0 from an animated RIFF/WEBP buffer while preserving
 * exact canvas dimensions, sub-frame offset, ICC profile, and alpha channel.
 * Keeps on-disk animated assets untouched for Sidecar HTTP while shrinking
 * the offline MCP App HTML bundle well below the 4 MiB hard ceiling.
 * Static (non-animated) WebP buffers are returned untouched.
 */
function extractFirstWebpFrame(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 16) return buf;
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') {
    return buf;
  }

  let off = 12;
  let vp8xChunk = null;
  let iccpChunk = null;
  let animChunk = null;
  let firstAnmf = null;

  while (off + 8 <= buf.length) {
    const tag = buf.toString('ascii', off, off + 4);
    const len = buf.readUInt32LE(off + 4);
    if (off + 8 + len > buf.length) break;
    const chunkEnd = off + 8 + len + (len % 2);
    let chunk = Buffer.from(buf.subarray(off, Math.min(buf.length, chunkEnd)));
    if (chunk.length % 2 === 1) {
      chunk = Buffer.concat([chunk, Buffer.alloc(1)]);
    }

    if (tag === 'VP8X' && !vp8xChunk) vp8xChunk = chunk;
    else if (tag === 'ICCP' && !iccpChunk) iccpChunk = chunk;
    else if (tag === 'ANIM' && !animChunk) animChunk = chunk;
    else if (tag === 'ANMF' && !firstAnmf) {
      firstAnmf = chunk;
      break;
    }
    off = chunkEnd;
  }

  if (!vp8xChunk || !animChunk || !firstAnmf) return buf;

  // Clear EXIF/XMP flags (and ICCP if absent) because trailing metadata chunks are omitted.
  if (vp8xChunk.length >= 9) {
    vp8xChunk[8] &= ~0x0c;
    if (!iccpChunk) vp8xChunk[8] &= ~0x20;
  }
  // Set single-pass loop count = 1 and frame duration = 0 so the sprite stays static.
  if (animChunk.readUInt32LE(4) === 6 && animChunk.length >= 14) {
    animChunk.writeUInt16LE(1, 12);
  }
  if (firstAnmf.length >= 23) {
    firstAnmf[20] = 0;
    firstAnmf[21] = 0;
    firstAnmf[22] = 0;
  }

  const parts = [vp8xChunk];
  if (iccpChunk) parts.push(iccpChunk);
  parts.push(animChunk, firstAnmf);
  const body = Buffer.concat(parts);
  const header = Buffer.alloc(12);
  header.write('RIFF', 0, 4, 'ascii');
  header.writeUInt32LE(4 + body.length, 4);
  header.write('WEBP', 8, 4, 'ascii');
  return Buffer.concat([header, body]);
}

const mascotMap = {};
for (const k of keys) {
  const p = join(mascotsDir, `px_${k}.webp`);
  if (existsSync(p)) {
    const compact = extractFirstWebpFrame(readFileSync(p));
    mascotMap[k] = `data:image/webp;base64,${compact.toString('base64')}`;
  }
  const ps = join(mascotsDir, `px_${k}_sleep.webp`);
  if (existsSync(ps)) {
    const compactSleep = extractFirstWebpFrame(readFileSync(ps));
    mascotMap[`${k}_sleep`] = `data:image/webp;base64,${compactSleep.toString('base64')}`;
  }
}

const shell = readFileSync(shellPath, 'utf8');
if (!shell.includes('<!-- HEAD_ASSETS -->') || !shell.includes('<!-- BODY_SCRIPTS -->')) {
  throw new Error('Missing asset markers in ui/shell.html');
}

const headAssets = `<style>${cssCode}</style>`;
const bodyScripts = [
  `<script>window.ARENA_MASCOTS=${JSON.stringify(mascotMap)};window.ARENA_MASCOT_VIDEOS={};</script>`,
  `<script>${bridgeCode}</script>`,
  `<script>${graphCode}</script>`,
  `<script>${appCode}</script>`,
].join('\n');

const finalHtml = shell
  .replace('<!-- HEAD_ASSETS -->', () => headAssets)
  .replace('<!-- BODY_SCRIPTS -->', () => bodyScripts);

const finalBytes = Buffer.byteLength(finalHtml, 'utf8');
if (finalBytes >= MAX_BUNDLE_BYTES) {
  throw new Error(
    `FoxSwarm MCP App bundle exceeds 4 MiB ceiling: ${finalBytes} bytes (${(finalBytes / (1024 * 1024)).toFixed(2)} MiB)`
  );
}

writeFileSync(outHtmlPath, finalHtml, 'utf8');
console.log(
  `Built ${outHtmlPath} (${(finalBytes / 1024).toFixed(1)} KB / ${(finalBytes / (1024 * 1024)).toFixed(2)} MiB, ${Object.keys(mascotMap).length} WebP sprites, 0 inline videos)`
);
