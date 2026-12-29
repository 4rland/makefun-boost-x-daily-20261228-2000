// Entry program for make.fun boost-x-daily-20261228-2000.
// The entry is the four X posts listed in POSTS.json at the repository root.
// This program reads that file, verifies its shape (a list of 1 to 4 X post
// addresses, no post named twice), then writes the very same bytes to
// POSTS.json in the output directory. Exit 0 means the file is ready.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const POST_ADDRESS =
  /^https:\/\/(?:x|twitter)\.com\/(?:www\.|mobile\.)?[A-Za-z0-9_]{1,15}\/status\/(\d{1,25})\/?$/;

function die(reason: string): never {
  console.error(`POSTS.json rejected: ${reason}`);
  process.exit(1);
}

function loadPosts(file: string): { raw: Buffer; ids: string[] } {
  let raw: Buffer;
  try {
    raw = readFileSync(file);
  } catch (err) {
    die(`cannot read ${file}: ${(err as Error).message}`);
  }
  let doc: unknown;
  try {
    doc = JSON.parse(raw.toString('utf8'));
  } catch (err) {
    die(`not valid JSON: ${(err as Error).message}`);
  }
  if (doc === null || typeof doc !== 'object' || Array.isArray(doc)) {
    die('the top level must be an object carrying a posts array');
  }
  const posts = (doc as { posts?: unknown }).posts;
  if (!Array.isArray(posts)) die('posts must be an array of X post addresses');
  if (posts.length < 1 || posts.length > 4) {
    die(`posts must hold 1 to 4 entries, got ${posts.length}`);
  }
  const ids: string[] = [];
  for (const entry of posts) {
    if (typeof entry !== 'string') die('every post address must be a string');
    const match = POST_ADDRESS.exec(entry.trim());
    if (!match) die(`not an X post address: ${entry}`);
    if (ids.includes(match[1])) die(`post ${match[1]} appears twice`);
    ids.push(match[1]);
  }
  return { raw, ids };
}

function main(): void {
  const { raw, ids } = loadPosts(join(BOT_DIR, 'POSTS.json'));
  mkdirSync(OUTPUT_DIR, { recursive: true });
  const outFile = join(OUTPUT_DIR, 'POSTS.json');
  try {
    writeFileSync(outFile, raw);
  } catch (err) {
    die(`cannot write ${outFile}: ${(err as Error).message}`);
  }
  for (const id of ids) console.log(`post ${id}`);
  console.log(`POSTS.json: ${ids.length} post(s) -> ${outFile} (${raw.length} bytes)`);
}

main();
