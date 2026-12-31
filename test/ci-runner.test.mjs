/**
 * How scripts/ci.mjs starts a stage command (issue 28). Node 20.12+ refuses to spawn a .cmd file
 * without a shell (EINVAL), so on Windows an npm stage must be started as `node npm-cli.js ...`.
 * The decision is a pure function so it can be tested on any platform.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { commandFor } from "../scripts/ci.mjs";

const NODE = "C:\\Program Files\\nodejs\\node.exe";
const CLI = path.join(path.dirname(NODE), "node_modules", "npm", "bin", "npm-cli.js");

test("on Windows an npm stage runs node on npm-cli.js and never a .cmd file", () => {
  const c = commandFor("npm run math", { platform: "win32", execPath: NODE, exists: (p) => p === CLI });
  assert.equal(c.exe, NODE);
  assert.deepEqual(c.args, [CLI, "run", "math"]);
});

test("on Windows a missing npm-cli.js is a reported failure, not a shell fallback", () => {
  assert.throws(() => commandFor("npm test", { platform: "win32", execPath: NODE, exists: () => false }), /npm-cli\.js/);
});

test("on other platforms npm is started as npm", () => {
  const c = commandFor("npm run links", { platform: "linux", execPath: "/usr/bin/node", exists: () => false });
  assert.equal(c.exe, "npm");
  assert.deepEqual(c.args, ["run", "links"]);
});

test("a non-npm command is split unchanged on every platform", () => {
  const c = commandFor("node scripts/x.mjs --a", { platform: "win32", execPath: NODE, exists: () => false });
  assert.equal(c.exe, "node");
  assert.deepEqual(c.args, ["scripts/x.mjs", "--a"]);
});

test("the resolved npm command actually starts on this host", () => {
  const c = commandFor("npm --version");
  const r = spawnSync(c.exe, c.args, { shell: false, encoding: "utf8" });
  assert.equal(r.error, undefined, String(r.error));
  assert.equal(r.status, 0);
});
