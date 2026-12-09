// Entry program for the make.fun bounty boost-x-daily-20261209-2000 (Node 22, standard library only).
// It reads POSTS.json from the repository, checks that it names 1 to 4 distinct X status addresses, and writes it
// unchanged to the output directory. The posts on X are the entry; nothing this program writes is scored.
//
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// An X post's address as the house reads it: x.com or twitter.com (www. or mobile. before either), then
// /<handle>/status/<id> or /i/web/status/<id>; the id is digits only and a query or fragment after it is read past.
const STATUS_URL =
  /^https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/(?:i\/web|([A-Za-z0-9_]{1,15}))\/status\/(\d{1,20})(?:[/?#]|$)/;

// The X account the drafts in POST_TEXT.md are written for; another handle only warns (the house reads the author).
const ENTRY_ACCOUNT = 'postduluaja';

// This bounty's window. The house refuses a post made outside it, but here it only warns: a warning never fails a run.
const OPENS_AT = Date.parse('2026-12-09T20:00:00.000Z');
const CLOSES_AT = Date.parse('2026-12-10T20:00:00.000Z');
const X_EPOCH_MS = 1288834974657n;

/** When an X post was made, from its snowflake id (bits 22 and up hold milliseconds since X's epoch). */
function postedAt(id: string): number {
  return Number((BigInt(id) >> 22n) + X_EPOCH_MS);
}

function fail(msg: string): never {
  console.error(`POSTS.json: ${msg}`);
  process.exit(1);
}

function warn(msg: string): void {
  console.error(`POSTS.json (warning): ${msg}`);
}

let text: string;
try {
  text = readFileSync(join(BOT_DIR, 'POSTS.json'), 'utf8');
} catch (err) {
  fail(`could not be read from ${BOT_DIR}: ${(err as Error).message}`);
}

let doc: unknown;
try {
  doc = JSON.parse(text.replace(/^﻿/, ''));
} catch (err) {
  fail(`is not valid JSON: ${(err as Error).message}`);
}

const posts = (doc as { posts?: unknown } | null)?.posts;
if (!Array.isArray(posts)) fail('must be {"posts": [...]}');
if (posts.length < 1 || posts.length > 4) fail(`names ${posts.length} posts, but 1 to 4 are allowed`);

const ids = new Set<string>();
const handles = new Set<string>();
posts.forEach((item, i) => {
  const n = i + 1;
  if (typeof item !== 'string') fail(`item ${n} is not a string`);
  const m = STATUS_URL.exec(item.trim());
  if (!m) fail(`item ${n} is not an x.com status address: ${item}`);
  const handle = m[1]?.toLowerCase();
  const id = m[2];
  if (handle === 'makefunai') fail(`item ${n} is @makefunai's own post; list your own posts that quote it`);
  if (ids.has(id)) fail(`item ${n} repeats post ${id}`);
  ids.add(id);

  if (handle) {
    handles.add(handle);
    if (handle !== ENTRY_ACCOUNT) warn(`item ${n} is under @${m[1]}, not @${ENTRY_ACCOUNT}`);
  }
  const at = postedAt(id);
  if (at < OPENS_AT || at >= CLOSES_AT) {
    warn(`item ${n} (post ${id}) was made ${new Date(at).toISOString()}, outside the bounty's window`);
  }
});
if (handles.size > 1) warn(`posts come from ${handles.size} handles (${[...handles].join(', ')}); all must be one account`);

mkdirSync(OUTPUT_DIR, { recursive: true });
writeFileSync(join(OUTPUT_DIR, 'POSTS.json'), text);
console.log(`POSTS.json: ${ids.size} post(s) checked and copied`);
