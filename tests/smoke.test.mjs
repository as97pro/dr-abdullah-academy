// Smoke tests for Dr. Abdullah Academy.
// Run from the repository root:  node --test tests/smoke.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const html = readFileSync(join(root, "index.html"), "utf8");

test("page shell is Arabic RTL", () => {
  assert.match(html, /<html lang="ar" dir="rtl">/);
  assert.match(html, /<title>[^<]*أكاديمية د\. عبدالله[^<]*<\/title>/);
});

test("every local asset referenced by index.html exists", () => {
  const refs = new Set();
  for (const m of html.matchAll(/(?:src|href)="([^"#]+)"/g)) {
    const u = m[1].trim();
    if (/^(https?:)?\/\//.test(u) || /^(data:|mailto:|tel:|javascript:)/.test(u)) continue;
    refs.add(u.split(/[?#]/)[0]);
  }
  assert.ok(refs.size > 40, `expected many local refs, got ${refs.size}`);
  const missing = [...refs].filter((r) => !existsSync(join(root, r)));
  assert.deepEqual(missing, [], "missing local assets: " + missing.join(", "));
});

test("no duplicate script includes", () => {
  const srcs = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
  const dupes = srcs.filter((s, i) => srcs.indexOf(s) !== i);
  assert.deepEqual(dupes, [], "duplicate scripts: " + dupes.join(", "));
});

test("head has description, theme color, social metadata and favicon", () => {
  assert.match(html, /<meta name="description" content="[^"]+">/);
  assert.match(html, /<meta name="theme-color" content="#[0-9a-fA-F]{6}">/);
  assert.match(html, /<meta property="og:image" content="https:\/\/as97pro\.github\.io\/dr-abdullah-academy\/screenshot\.jpg">/);
  assert.match(html, /<link rel="icon" href="data:image\/svg\+xml,/);
});

test("no hardcoded API keys in shipped files", () => {
  const files = ["index.html", "daa-config.js", "academy-ui.css"];
  for (const f of files) {
    const text = readFileSync(join(root, f), "utf8");
    assert.ok(!/AIza[0-9A-Za-z_-]{30,}/.test(text), `no Google API key in ${f}`);
    assert.ok(!/gh[pousr]_[A-Za-z0-9]{30,}/.test(text), `no GitHub token in ${f}`);
    assert.ok(!/sk-[A-Za-z0-9]{32,}/.test(text), `no OpenAI-style key in ${f}`);
  }
});

test("README references existing screenshot", () => {
  const readme = readFileSync(join(root, "README.md"), "utf8");
  assert.ok(readme.includes("screenshot.jpg"), "README references screenshot.jpg");
  assert.ok(existsSync(join(root, "screenshot.jpg")), "screenshot.jpg exists");
});
