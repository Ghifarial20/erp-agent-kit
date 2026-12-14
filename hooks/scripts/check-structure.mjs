#!/usr/bin/env node
// Enforces the ERP folder structure defined in <repo>/.claude/erp-structure.json.
//   Hook mode (PreToolUse on Write): blocks creating a NEW file outside the allowed layout.
//   Audit mode: `node check-structure.mjs --audit [repoRoot]` checks every git-tracked file.
// Inactive when the repo has no .claude/erp-structure.json.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { execFileSync } from "node:child_process";

const CONFIG = join(".claude", "erp-structure.json");

function globToRegex(glob) {
  let re = "";
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === "*" && glob[i + 1] === "*") {
      if (glob[i + 2] === "/") { re += "(?:.*/)?"; i += 2; } else { re += ".*"; i += 1; }
    } else if (c === "*") re += "[^/]*";
    else if (c === "?") re += "[^/]";
    else re += c.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${re}$`);
}

function loadConfig(root) {
  const cfg = JSON.parse(readFileSync(join(root, CONFIG), "utf8"));
  return {
    allowed: (cfg.allowed ?? []).map((g) => ({ g, re: globToRegex(g) })),
    forbidden: (cfg.forbidden ?? []).map((f) => ({ ...f, re: globToRegex(f.pattern) })),
    ignore: (cfg.ignore ?? []).map((g) => globToRegex(g)),
    generated: (cfg.generated ?? []).map((g) => ({ g, re: globToRegex(g) })),
  };
}

// Returns null when the path is fine, otherwise a reason string.
// manual=true for files an agent writes by hand (hook); false for the audit of existing files.
function check(cfg, rel, manual = false) {
  if (cfg.ignore.some((re) => re.test(rel))) return null;
  const gen = cfg.generated.find((x) => x.re.test(rel));
  if (gen) return manual ? `"${gen.g}" berisi kode hasil generate — jalankan generatornya, jangan tulis manual` : null;
  const bad = cfg.forbidden.find((f) => f.re.test(rel));
  if (bad) return bad.reason ?? `cocok dengan pola terlarang ${bad.pattern}`;
  if (cfg.allowed.length && !cfg.allowed.some((a) => a.re.test(rel)))
    return "tidak cocok dengan pola mana pun di 'allowed'";
  return null;
}

function findRoot(startDir) {
  let dir = startDir;
  while (true) {
    if (existsSync(join(dir, CONFIG))) return dir;
    const up = dirname(dir);
    if (up === dir) return null;
    dir = up;
  }
}

const toPosix = (p) => p.split(sep).join("/");

if (process.argv.includes("--audit")) {
  const argRoot = process.argv.find((a, i) => i > 1 && a !== "--audit");
  const root = findRoot(resolve(argRoot ?? process.cwd()));
  if (!root) {
    console.log(`Tidak ada ${CONFIG}. Jalankan /erp-file-structure init terlebih dahulu.`);
    process.exit(0);
  }
  const cfg = loadConfig(root);
  let files;
  try {
    files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], {
      cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024,
    }).split("\n").filter(Boolean);
  } catch {
    console.error("Audit butuh repo git (git ls-files gagal).");
    process.exit(2);
  }
  const issues = files.map((f) => [f, check(cfg, f)]).filter(([, r]) => r);
  if (!issues.length) {
    console.log(`OK: ${files.length} file sesuai struktur.`);
    process.exit(0);
  }
  console.log(`${issues.length} dari ${files.length} file tidak sesuai struktur:`);
  for (const [f, r] of issues) console.log(`- ${f}: ${r}`);
  process.exit(1);
}

// Hook mode
let input;
try {
  input = JSON.parse(readFileSync(0, "utf8"));
} catch {
  process.exit(0);
}
if (input?.tool_name !== "Write") process.exit(0);
const filePath = input?.tool_input?.file_path;
if (!filePath || existsSync(filePath)) process.exit(0); // only new files

const abs = resolve(input.cwd ?? process.cwd(), filePath);
const root = findRoot(dirname(abs));
if (!root) process.exit(0);

let cfg;
try {
  cfg = loadConfig(root);
} catch (e) {
  console.error(`[erp-agent-kit] ${CONFIG} tidak valid: ${e.message}`);
  process.exit(0); // don't block work because of a broken config
}

const rel = toPosix(relative(root, abs));
if (rel.startsWith("..")) process.exit(0);
const reason = check(cfg, rel, true);
if (!reason) process.exit(0);

console.error(
  `[erp-agent-kit] Diblokir: file baru "${rel}" tidak sesuai struktur repo (${reason}).\n` +
    `Baca docs/STRUCTURE.md dan letakkan file mengikuti pola modul yang ada. ` +
    `Jika lokasi baru ini memang diperlukan, jelaskan ke pengguna dan, setelah disetujui, perbarui ` +
    `docs/STRUCTURE.md dan .claude/erp-structure.json.`
);
process.exit(2);
