/** PROJECT.md's "Current status" names the release in VERSION (the dated "Last evaluated" line stays a record). */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(ROOT, p), "utf8");

test("PROJECT.md current status names the released version in VERSION", () => {
  const version = read("VERSION").trim();
  const m = read("PROJECT.md").match(/\*\*Current status:\*\* `COMPLETE` — (\d+\.\d+\.\d+) released/);
  assert.ok(m, "the Current status line no longer matches its expected shape");
  assert.equal(m[1], version);
});
