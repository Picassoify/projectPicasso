import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cli = path.join(root, "bin", "picasso.mjs");

function run(args) {
  return spawnSync(process.execPath, [cli, ...args], { cwd: root, encoding: "utf8" });
}

test("help names setup", () => {
  const result = run([]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /picassoify setup/);
  assert.match(result.stdout, /clone only the layer/);
});

test("install copies the router skill unchanged", () => {
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), "picasso-skills-"));
  const result = run(["install", "--into", dest]);
  assert.equal(result.status, 0, result.stderr);
  const installed = fs.readFileSync(path.join(dest, "picasso", "SKILL.md"), "utf8");
  assert.equal(installed, fs.readFileSync(path.join(root, "picasso.md"), "utf8"));
  for (const name of ["picasso-design", "picasso-taste", "picasso-curation", "picasso-video"]) {
    assert.equal(fs.existsSync(path.join(dest, name, "SKILL.md")), true, name);
  }
  const taste = fs.readFileSync(path.join(dest, "picasso-taste", "SKILL.md"), "utf8");
  assert.match(taste, /interface-production\.md/);
  assert.equal(fs.existsSync(path.join(dest, "picasso-taste", "references", "interface-production.md")), true);
});

test("package prose has no em or en dashes", () => {
  const files = ["README.md", "picasso.md", "bin/picasso.mjs", "package.json"];
  for (const file of files) {
    const text = fs.readFileSync(path.join(root, file), "utf8");
    assert.equal(/[\u2013\u2014]/.test(text), false, file);
  }
});
