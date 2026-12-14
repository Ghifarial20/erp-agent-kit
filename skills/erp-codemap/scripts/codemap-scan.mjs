#!/usr/bin/env node
// Lists tracked source files grouped by folder (up to --depth segments), with line counts,
// without printing file contents. Raw material for docs/CODEMAP.md.
// Usage: node codemap-scan.mjs [repoRoot] [--depth 4] [--max-files 15]
import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? Number(args[i + 1]) : d; };
const root = resolve(args.find((a, i) => !a.startsWith("--") && !args[i - 1]?.startsWith("--")) ?? process.cwd());
const depth = opt("--depth", 4);
const maxFiles = opt("--max-files", 15);

function scan(dir, label) {
  let files;
  try {
    files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], { cwd: dir, encoding: "utf8", maxBuffer: 64 << 20 })
      .split("\n").filter(Boolean);
  } catch {
    console.error(`${label}: bukan repo git, dilewati.`);
    return;
  }
  const skip = /(^|\/)(node_modules|vendor|dist|build|target|bin|obj|\.next|\.nuxt|coverage|public|static|assets|storage|\.github|\.claude)\/|\.(lock|lockb|sum|snap|map|min\.js|png|jpe?g|svg|ico|woff2?|ttf|pdf)$|(^|\/)(package-lock\.json|pnpm-lock\.yaml|yarn\.lock|composer\.lock)$/i;
  const src = files.filter((f) => !skip.test(f));
  const groups = new Map();
  for (const f of src) {
    const parts = f.split("/");
    const key = parts.length > 1 ? parts.slice(0, Math.min(depth, parts.length - 1)).join("/") : ".";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(f);
  }
  const lines = (f) => { try { const p = join(dir, f); return statSync(p).size > 2e6 ? "besar" : readFileSync(p, "utf8").split("\n").length; } catch { return "?"; } };
  console.log(`# Bahan CODEMAP — ${label} (${src.length} file sumber, dikelompokkan per ${depth} tingkat folder)\n`);
  for (const [k, fs] of [...groups.entries()].sort()) {
    console.log(`${k}/  (${fs.length} file)`);
    for (const f of fs.slice(0, maxFiles)) console.log(`  ${f.slice(k === "." ? 0 : k.length + 1)}  [${lines(f)}]`);
    if (fs.length > maxFiles) console.log(`  … +${fs.length - maxFiles} file lain`);
  }
  console.log("");
}

// Multi-repo workspace: scan every repo listed in .claude/erp-workspace.json (each gets its own docs/CODEMAP.md).
let ws = null;
try { ws = JSON.parse(readFileSync(join(root, ".claude", "erp-workspace.json"), "utf8")); } catch {}
if (ws?.repos?.length) {
  for (const r of ws.repos) scan(join(root, r.path), `${r.path} (${r.role ?? "repo"})`);
} else {
  scan(root, root);
}
