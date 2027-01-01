/**
 * Documented counts equal measured counts (issue 29). README.md, PROJECT.md, INSTRUCTIONS.md and
 * docs/architecture.md state counts of the repository's own contents; before this guard nothing
 * failed when one drifted (FE-02 had to correct them by hand).
 *
 * Each documented statement is matched by a pattern anchored on its surrounding words, and every
 * match is compared with the live measurement. A pattern that matches nothing fails, so a reworded
 * sentence cannot silently escape the guard. Released CHANGELOG sections, artifacts/release,
 * artifacts/adoption and artifacts/replay are history and are deliberately not read.
 *
 * The test count is measured by counting `test(`/`it(` calls at the start of a line across
 * test/*.test.mjs. That equals the runner's total only while no test is generated in a loop; the
 * guard asserts the documented figure against it and says so when it cannot.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DETECTORS } from "../scripts/detectors.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(ROOT, p), "utf8");

export function measure(root = ROOT) {
  const r = (p) => readFileSync(path.join(root, p), "utf8");
  const ruleFiles = readdirSync(path.join(root, "rules")).filter((f) => f.endsWith(".json"));
  const rules = ruleFiles.flatMap((f) => JSON.parse(r(`rules/${f}`)).rules);
  const suites = readdirSync(path.join(root, "test")).filter((f) => f.endsWith(".test.mjs"));
  const tests = suites.reduce((n, f) => n + (r(`test/${f}`).match(/^\s*(?:test|it)(?:\.\w+)?\(/gm) ?? []).length, 0);
  return {
    rules: rules.length,
    ruleFiles: ruleFiles.length,
    categories: new Set(rules.map((x) => x.category)).size,
    standards: readdirSync(path.join(root, "standards")).filter((f) => /^\d\d-.*\.md$/.test(f)).length,
    detectors: DETECTORS.length,
    suites: suites.length,
    tests,
  };
}

// [file, pattern with one capture group, measured key]
export const STATEMENTS = [
  ["README.md", /npm test\s+# (\d+) tests/g, "tests"],
  ["README.md", /(\d+) detectors and one recomputation engine/g, "detectors"],
  ["docs/architecture.md", /Of the (\d+) rules,/g, "rules"],
  ["docs/architecture.md", /— (\d+) tests, no framework/g, "tests"],
  ["docs/architecture.md", /the catalog is (\d+) rules rather than/g, "rules"],
  ["docs/architecture.md", /— (\d+) detectors, one per/g, "detectors"],
  ["docs/architecture.md", /rules\/\*\.json<br\/>(\d+) rules, \d+ categories/g, "rules"],
  ["docs/architecture.md", /rules\/\*\.json<br\/>\d+ rules, (\d+) categories/g, "categories"],
  ["docs/architecture.md", /rules\/\s+(\d+) files, \d+ rules/g, "ruleFiles"],
  ["docs/architecture.md", /rules\/\s+\d+ files, (\d+) rules/g, "rules"],
  ["docs/architecture.md", /test\/\s+(\d+) suites, \d+ tests/g, "suites"],
  ["docs/architecture.md", /test\/\s+\d+ suites, (\d+) tests/g, "tests"],
  ["INSTRUCTIONS.md", /You get (\d+) standards, \d+ catalogued rules/g, "standards"],
  ["INSTRUCTIONS.md", /You get \d+ standards, (\d+) catalogued rules/g, "rules"],
  ["PROJECT.md", /\*\*What exists:\*\* (\d+) standards, \d+ rules across \d+ categories/g, "standards"],
  ["PROJECT.md", /\*\*What exists:\*\* \d+ standards, (\d+) rules across \d+ categories/g, "rules"],
  ["PROJECT.md", /\*\*What exists:\*\* \d+ standards, \d+ rules across (\d+) categories/g, "categories"],
  ["PROJECT.md", /categories, \d+ commands, (\d+) detectors/g, "detectors"],
  ["PROJECT.md", /violation fixtures, (\d+) tests, zero dependencies/g, "tests"],
];

export function check(readFile, measured) {
  const problems = [];
  for (const [file, pattern, key] of STATEMENTS) {
    const text = readFile(file);
    const hits = [...text.matchAll(pattern)];
    if (!hits.length) problems.push(`${file}: no statement matches ${pattern} (reworded or removed?)`);
    for (const h of hits) if (Number(h[1]) !== measured[key]) problems.push(`${file}: states ${key} ${h[1]}, measured ${measured[key]}`);
  }
  return problems;
}

test("every documented count equals the measured count", () => {
  assert.deepEqual(check(read, measure()), []);
});

test("a drifted documented count is reported (the guard can fail)", () => {
  const m = measure();
  const mutated = (file) => read(file).replace(/npm test(\s+)# \d+ tests/, "npm test$1# 286 tests");
  const problems = check(mutated, m);
  assert.ok(problems.some((p) => p.includes("states tests 286")), problems.join("\n"));
});

test("a reworded statement is reported rather than skipped", () => {
  const problems = check((f) => read(f).replace(/detectors and one recomputation engine/, "detectors"), measure());
  assert.ok(problems.some((p) => p.includes("no statement matches")));
});
