import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// The grader runs `node /bot/main.ts` with a working directory that is NOT
// /bot, so a bare relative path would look for POSTS.json in the wrong place
// and exit 1. Resolve it from the repository directory instead: the
// MAKEFUN_BOT_DIR the grader sets (/bot), else the directory this file
// itself lives in (the repository root, wherever the process was started).
const BOT_DIR =
  process.env.MAKEFUN_BOT_DIR ?? dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const POSTS_FILE = join(BOT_DIR, "POSTS.json");
const POST_URL_PATTERN =
  /^https:\/\/x\.com\/[A-Za-z0-9_]+\/status\/[0-9]+$/;

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

if (!existsSync(POSTS_FILE)) {
  fail(`${POSTS_FILE} not found in the repository root`);
}

let parsed: unknown;
try {
  parsed = JSON.parse(readFileSync(POSTS_FILE, "utf8"));
} catch {
  fail(`${POSTS_FILE} is not valid JSON`);
}

if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
  fail(`${POSTS_FILE} must be a JSON object with a "posts" array`);
}

const posts = (parsed as Record<string, unknown>).posts;
if (!Array.isArray(posts)) {
  fail(`${POSTS_FILE} must have a "posts" array`);
}
if (posts.length < 1 || posts.length > 15) {
  fail(`"posts" must hold 1 to 15 items, got ${posts.length}`);
}
for (const post of posts) {
  if (typeof post !== "string" || !POST_URL_PATTERN.test(post)) {
    fail(`invalid post address: ${String(post)}`);
  }
}
if (new Set(posts).size !== posts.length) {
  fail(`"posts" must not contain duplicate post addresses`);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
copyFileSync(POSTS_FILE, join(OUTPUT_DIR, "POSTS.json"));
console.error(`copied ${POSTS_FILE} (${posts.length} posts) to ${OUTPUT_DIR}`);
