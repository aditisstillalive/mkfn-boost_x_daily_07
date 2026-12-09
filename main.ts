// Entry program for the make.fun bounty boost-x-daily-20261209-2000 (Node 22, standard library only).
// It reads POSTS.json from the repository, checks that it names 1 to 4 distinct X status addresses, and writes it
// unchanged to the output directory. The posts on X are the entry; nothing this program writes is scored.
//
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// An X post's address: x.com or twitter.com, /<handle>/status/<id>; the id is digits only.
const STATUS_URL = /^https:\/\/(?:www\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})\/status\/(\d+)/;

function fail(msg: string): never {
  console.error(`POSTS.json: ${msg}`);
  process.exit(1);
}

let text: string;
try {
  text = readFileSync(join(BOT_DIR, 'POSTS.json'), 'utf8');
} catch (err) {
  fail(`could not be read from ${BOT_DIR}: ${(err as Error).message}`);
}

let doc: unknown;
try {
  doc = JSON.parse(text);
} catch (err) {
  fail(`is not valid JSON: ${(err as Error).message}`);
}

const posts = (doc as { posts?: unknown } | null)?.posts;
if (!Array.isArray(posts)) fail('must be {"posts": [...]}');
if (posts.length < 1 || posts.length > 4) fail(`names ${posts.length} posts, but 1 to 4 are allowed`);

const ids = new Set<string>();
posts.forEach((item, i) => {
  if (typeof item !== 'string') fail(`item ${i + 1} is not a string`);
  const m = STATUS_URL.exec(item);
  if (!m) fail(`item ${i + 1} is not an x.com status address: ${item}`);
  if (ids.has(m[2])) fail(`item ${i + 1} repeats post ${m[2]}`);
  ids.add(m[2]);
});

mkdirSync(OUTPUT_DIR, { recursive: true });
writeFileSync(join(OUTPUT_DIR, 'POSTS.json'), text);
console.log(`POSTS.json: ${ids.size} post(s) checked and copied`);
