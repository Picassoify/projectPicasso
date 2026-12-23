#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CDN = (process.env.PICASSO_DESIGN_CDN || "https://picasso-design.nic-58f.workers.dev").replace(/\/$/, "");

const LAYERS = {
  design: {
    folder: "picassoDesign",
    repo: "https://github.com/Picassoify/picassoDesign.git",
    note: "Large library. Search the CDN first. Clone for files over 25 MiB.",
  },
  taste: {
    folder: "picassoTaste",
    repo: "https://github.com/Picassoify/picassoTaste.git",
    note: "Interface rules and the local design resolver.",
  },
  curation: {
    folder: "picassoCuration",
    repo: "https://github.com/Picassoify/picassoCuration.git",
    note: "Favicons, Open Graph cards, marks, cutouts, promo sizes. Needs Python and Playwright.",
  },
  video: {
    folder: "picassoVideo",
    repo: "https://github.com/Picassoify/picassoVideo.git",
    note: "Match cuts, cutouts, launch films. Needs Python, FFmpeg, Node, and GitHub access.",
  },
};

function print(data) {
  process.stdout.write(`${typeof data === "string" ? data : JSON.stringify(data, null, 2)}\n`);
}

function fail(message, code = 1) {
  console.error(JSON.stringify({ ok: false, error: message }, null, 2));
  process.exit(code);
}

function skillDirs() {
  const dir = path.join(root, "skills");
  return fs.readdirSync(dir, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
}

function copySkills(dest) {
  const src = path.join(root, "skills");
  fs.mkdirSync(dest, { recursive: true });
  const copied = [];
  for (const name of skillDirs()) {
    const target = path.join(dest, name);
    fs.cpSync(path.join(src, name), target, { recursive: true, force: true });
    copied.push(target);
  }
  return copied;
}

function parse(argv) {
  const out = { _: [], into: null, kind: null, limit: 6 };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--into") out.into = argv[++i];
    else if (arg === "--kind") out.kind = argv[++i];
    else if (arg === "--limit") out.limit = Number(argv[++i]);
    else if (arg.startsWith("--")) fail(`Unknown flag ${arg}`);
    else out._.push(arg);
  }
  if (!Number.isInteger(out.limit) || out.limit < 1 || out.limit > 40) fail("--limit must be an integer from 1 to 40");
  return out;
}

function which(command) {
  const probe = process.platform === "win32" ? "where" : "which";
  const result = spawnSync(probe, [command], { encoding: "utf8" });
  return result.status === 0;
}

function layerHome() {
  return path.resolve(process.cwd()) === root ? path.dirname(root) : process.cwd();
}

async function doctor() {
  const issues = [];
  const notes = [];
  const major = Number(process.versions.node.split(".")[0]);
  if (major < 18) issues.push(`Node ${process.versions.node} is below 18`);
  for (const name of ["picasso", "picasso-design", "picasso-taste", "picasso-curation", "picasso-video"]) {
    const file = path.join(root, "skills", name, "SKILL.md");
    if (!fs.existsSync(file)) issues.push(`missing skills/${name}/SKILL.md`);
  }
  const tasteSkill = path.join(root, "skills", "picasso-taste", "SKILL.md");
  const tasteProduction = path.join(root, "skills", "picasso-taste", "references", "interface-production.md");
  const tasteUnslop = path.join(root, "skills", "picasso-taste", "references", "unslop.md");
  if (!fs.existsSync(tasteProduction)) issues.push("missing skills/picasso-taste/references/interface-production.md");
  if (!fs.existsSync(tasteUnslop)) issues.push("missing skills/picasso-taste/references/unslop.md");
  if (fs.existsSync(tasteSkill) && !fs.readFileSync(tasteSkill, "utf8").includes("interface-production.md")) {
    issues.push("picasso-taste skill does not point at interface-production.md");
  }
  if (fs.existsSync(tasteSkill) && !fs.readFileSync(tasteSkill, "utf8").includes("unslop.md")) {
    issues.push("picasso-taste skill does not point at unslop.md");
  }
  const skill = path.join(root, "picasso.md");
  const installed = path.join(root, "skills", "picasso", "SKILL.md");
  if (!fs.existsSync(skill) || !fs.existsSync(installed)) issues.push("picasso.md and skills/picasso/SKILL.md must both exist");
  else if (fs.readFileSync(skill, "utf8") !== fs.readFileSync(installed, "utf8")) {
    issues.push("picasso.md and skills/picasso/SKILL.md differ");
  }
  let health = null;
  try {
    const response = await fetch(`${CDN}/health`);
    health = await response.json();
    if (!response.ok || !health.ok) issues.push("design CDN health failed");
  } catch (error) {
    issues.push(`design CDN unreachable: ${error.message || error}`);
  }
  if (!which("git")) notes.push("git is missing, so clone will fail");
  if (!which("py") && !which("python3") && !which("python")) notes.push("Python is missing. Curation and video need it.");
  if (!which("ffmpeg")) notes.push("ffmpeg is missing. Video export needs it.");
  const found = {};
  for (const [key, layer] of Object.entries(LAYERS)) {
    const local = path.resolve(layerHome(), layer.folder);
    found[key] = fs.existsSync(local);
  }
  return { ok: issues.length === 0, cdn: CDN, health, layers: found, notes, issues };
}

function localDesignRoot() {
  const homes = [process.cwd(), layerHome(), path.dirname(root)];
  for (const home of homes) {
    const candidate = path.resolve(home, "picassoDesign");
    if (fs.existsSync(path.join(candidate, "scripts", "design.mjs")) && fs.existsSync(path.join(candidate, "catalog", "assets.json"))) {
      return candidate;
    }
  }
  if (process.env.PICASSO_DESIGN) {
    const env = path.resolve(process.env.PICASSO_DESIGN);
    if (fs.existsSync(path.join(env, "scripts", "design.mjs"))) return env;
  }
  return null;
}

async function searchPayload(query, kind, limit) {
  if (!query) fail('usage: picassoify search "food hero" --kind inspiration --limit 6');
  const local = localDesignRoot();
  if (local) {
    const args = [path.join(local, "scripts", "design.mjs"), "search", query, "--limit", String(limit)];
    if (kind) args.push("--kind", kind);
    const result = spawnSync(process.execPath, args, { encoding: "utf8" });
    if (result.status !== 0) fail((result.stderr || result.stdout || "local Design search failed").trim());
    return JSON.parse(result.stdout);
  }
  const url = new URL("/search", CDN);
  url.searchParams.set("q", query);
  url.searchParams.set("limit", String(limit));
  if (kind) url.searchParams.set("kind", kind);
  const response = await fetch(url);
  const payload = await response.json();
  if (!response.ok) fail(payload.error || `search failed (${response.status})`);
  return payload;
}

async function search(query, kind, limit) {
  print(await searchPayload(query, kind, limit));
}

function clone(names) {
  const selected = names.length ? names : [];
  if (!selected.length) fail(`usage: picassoify clone <${Object.keys(LAYERS).join("|")}|all>`);
  const keys = selected.includes("all") ? Object.keys(LAYERS) : selected;
  for (const key of keys) {
    const layer = LAYERS[key];
    if (!layer) fail(`unknown layer ${key}`);
    const dest = path.resolve(layerHome(), layer.folder);
    if (fs.existsSync(dest)) {
      print({ ok: true, layer: key, path: dest, skipped: "already present" });
      continue;
    }
    print({ ok: true, layer: key, cloning: layer.repo, note: layer.note });
    const result = spawnSync("git", ["clone", "--depth", "1", layer.repo, dest], { stdio: "inherit" });
    if (result.status !== 0) fail(`git clone failed for ${key}`, result.status || 1);
  }
}

function help() {
  print(`picassoify

  setup                         copy skills into .cursor/skills and run doctor
  install [--into dir]          copy skills only
  doctor                        check Node, skills, and the design CDN
  search "query" [--kind name]  search Design, local library first
  clone <design|taste|curation|video|all>
  layers                        print which repo does what

Start with:
  git clone https://github.com/Picassoify/projectPicasso.git
  node bin/picasso.mjs setup
npx picassoify setup is the same step once the package is on npm.
Then read picasso.md and clone only the layer the job needs.`);
}

const args = parse(process.argv.slice(2));
const cmd = args._[0] || "help";

if (cmd === "help" || cmd === "--help") help();
else if (cmd === "layers") print(LAYERS);
else if (cmd === "install" || cmd === "setup") {
  const dest = path.resolve(args.into || path.join(process.cwd(), ".cursor", "skills"));
  const copied = copySkills(dest);
  print({ ok: true, into: dest, copied });
  if (cmd === "setup") {
    const report = await doctor();
    print(report);
    if (!report.ok) process.exit(1);
  }
} else if (cmd === "doctor") {
  const report = await doctor();
  print(report);
  if (!report.ok) process.exit(1);
} else if (cmd === "search") {
  await search(args._.slice(1).join(" ").trim(), args.kind, args.limit);
} else if (cmd === "clone") {
  clone(args._.slice(1));
} else fail(`Unknown command ${cmd}`);
