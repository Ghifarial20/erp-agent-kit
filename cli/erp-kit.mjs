#!/usr/bin/env node
// erp-kit — install, update, check and remove erp-agent-kit without the plugin system.
//
//   npx github:Ghifarial20/erp-agent-kit install <folder>      copy the kit into <folder>/.claude (commit it for the team)
//   npx github:Ghifarial20/erp-agent-kit install --user        copy the kit into ~/.claude (all projects, this computer only)
//   npx github:Ghifarial20/erp-agent-kit update <folder>       same as install, then show what changed
//   npx github:Ghifarial20/erp-agent-kit doctor <folder>       check prerequisites and the install
//   npx github:Ghifarial20/erp-agent-kit uninstall <folder>    remove the kit (memory, PRD, plans and CRs are kept)
//   npx github:Ghifarial20/erp-agent-kit template <folder> [--single]   create a ready-to-use ERP workspace (or single repo)
//   npx github:Ghifarial20/erp-agent-kit version
//
// The kit's own files are tracked in <folder>/.claude/erp-kit.json, so update/uninstall touch nothing else.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const KIT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const VERSION = JSON.parse(readFileSync(join(KIT, "package.json"), "utf8")).version;
const MANIFEST = "erp-kit.json";
const GUIDES = ["CATATAN.md", "MULAI.md"];

const readJson = (f, fallback = null) => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return fallback; } };
const writeJson = (f, v) => { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, `${JSON.stringify(v, null, 2)}\n`); };
const die = (msg) => { console.error(`erp-kit: ${msg}`); process.exit(1); };

function kitParts() {
  const agents = readdirSync(join(KIT, "agents")).filter((f) => f.endsWith(".md"));
  const skills = readdirSync(join(KIT, "skills"), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
  const scripts = readdirSync(join(KIT, "hooks", "scripts")).filter((f) => f.endsWith(".mjs"));
  const hooksText = readFileSync(join(KIT, "hooks", "hooks.json"), "utf8");
  const hookScripts = [...new Set([...hooksText.matchAll(/hooks\/scripts\/([\w.-]+\.mjs)/g)].map((m) => m[1]))];
  const mcp = readJson(join(KIT, ".mcp.json"), { mcpServers: {} }).mcpServers ?? {};
  return { agents, skills, scripts, hookScripts, hooksText, mcp };
}

function targetFor(args) {
  const user = args.includes("--user");
  const folder = user ? homedir() : args.find((a) => !a.startsWith("--")) ?? ".";
  const root = resolve(folder);
  if (!existsSync(root) || !statSync(root).isDirectory()) die(`folder tidak ditemukan: ${root}`);
  return { user, root, dot: join(root, ".claude") };
}

function install(args, { quietSummary = false } = {}) {
  const { user, root, dot } = targetFor(args);
  const parts = kitParts();
  const previous = readJson(join(dot, MANIFEST));
  const KIT_ROOT = user ? "~/.claude" : ".claude";
  const KIT_HOOKS = user ? join(dot, "hooks", "scripts").split("\\").join("/") : "$CLAUDE_PROJECT_DIR/.claude/hooks/scripts";
  const fill = (s) => s.split("${CLAUDE_PLUGIN_ROOT}").join(KIT_ROOT);
  const copyTree = (src, dst) => {
    mkdirSync(dst, { recursive: true });
    for (const e of readdirSync(src, { withFileTypes: true })) {
      const a = join(src, e.name), b = join(dst, e.name);
      if (e.isDirectory()) copyTree(a, b);
      else if (e.name.endsWith(".md")) writeFileSync(b, fill(readFileSync(a, "utf8")));
      else copyFileSync(a, b);
    }
  };

  // Remove what an older version installed but this version no longer ships.
  if (previous) {
    for (const a of previous.agents ?? []) if (!parts.agents.includes(a)) rmSync(join(dot, "agents", a), { force: true });
    for (const s of previous.skills ?? []) if (!parts.skills.includes(s)) rmSync(join(dot, "skills", s), { recursive: true, force: true });
  }
  mkdirSync(join(dot, "agents"), { recursive: true });
  for (const a of parts.agents) writeFileSync(join(dot, "agents", a), fill(readFileSync(join(KIT, "agents", a), "utf8")));
  for (const s of parts.skills) { rmSync(join(dot, "skills", s), { recursive: true, force: true }); copyTree(join(KIT, "skills", s), join(dot, "skills", s)); }
  rmSync(join(dot, "hooks", "scripts"), { recursive: true, force: true });
  copyTree(join(KIT, "hooks", "scripts"), join(dot, "hooks", "scripts"));

  // settings.json: replace the kit's hooks, keep everything else, drop leftovers of a plugin install.
  const settingsPath = join(dot, "settings.json");
  const settings = existsSync(settingsPath) ? readJson(settingsPath) : {};
  if (settings === null) die(`${settingsPath} bukan JSON valid. Perbaiki dulu, lalu jalankan ulang.`);
  const allScripts = new Set([...parts.scripts, ...(previous?.scripts ?? [])]);
  const isKitHook = (h) => typeof h?.command === "string" && /\.claude\/hooks\/scripts\//.test(h.command) && [...allScripts].some((s) => h.command.includes(`/${s}`));
  const merged = {};
  for (const [event, groups] of Object.entries(settings.hooks ?? {})) {
    const kept = groups.map((g) => ({ ...g, hooks: (g.hooks ?? []).filter((h) => !isKitHook(h)) })).filter((g) => g.hooks.length);
    if (kept.length) merged[event] = kept;
  }
  const kitHooks = JSON.parse(parts.hooksText.split("${CLAUDE_PLUGIN_ROOT}/hooks/scripts").join(KIT_HOOKS)).hooks;
  for (const [event, groups] of Object.entries(kitHooks)) merged[event] = [...(merged[event] ?? []), ...groups];
  settings.hooks = merged;
  if (settings.enabledPlugins) delete settings.enabledPlugins["erp-agent-kit@erp-agent-kit"];
  if (settings.extraKnownMarketplaces) delete settings.extraKnownMarketplaces["erp-agent-kit"];
  writeJson(settingsPath, settings);

  if (!user) {
    const mcpPath = join(root, ".mcp.json");
    const mcp = existsSync(mcpPath) ? readJson(mcpPath) : { mcpServers: {} };
    if (mcp) { mcp.mcpServers = { ...(mcp.mcpServers ?? {}), ...parts.mcp }; writeJson(mcpPath, mcp); }
    else console.warn("Peringatan: .mcp.json tidak valid, server MCP kit tidak ditambahkan.");
    // User guides, kept current by update and removed by uninstall.
    mkdirSync(join(root, "docs", "erp-agent-kit"), { recursive: true });
    for (const f of GUIDES) copyFileSync(join(KIT, f), join(root, "docs", "erp-agent-kit", f));
    const gi = join(root, ".gitignore");
    const cur = existsSync(gi) ? readFileSync(gi, "utf8") : "";
    if (!cur.split(/\r?\n/).includes(".claude/erp-usage.jsonl")) writeFileSync(gi, `${cur}${cur && !cur.endsWith("\n") ? "\n" : ""}.claude/erp-usage.jsonl\n`);
  }

  writeJson(join(dot, MANIFEST), {
    $comment: "Dibuat oleh erp-kit. Dipakai untuk update/doctor/uninstall. Jangan diedit manual.",
    name: "erp-agent-kit", version: VERSION, mode: user ? "user" : "project", installedAt: new Date().toISOString(),
    agents: parts.agents, skills: parts.skills, scripts: parts.scripts, hookScripts: parts.hookScripts,
    mcpServers: user ? [] : Object.keys(parts.mcp),
    guides: user ? [] : GUIDES.map((f) => `docs/erp-agent-kit/${f}`),
  });
  if (!quietSummary) {
    console.log(`erp-agent-kit ${VERSION} ${previous ? `(dari ${previous.version}) ` : ""}terpasang di ${dot}`);
    console.log(`- ${parts.agents.length} agent, ${parts.skills.length} skill, ${parts.scripts.length} skrip hook`);
    console.log(user ? "- Mode user: aktif di semua project di komputer ini." : "- Mode project: commit .claude/, .mcp.json dan .gitignore agar tim mendapat kit yang sama.");
    console.log("- Memori agent, PRD, plan dan CR tidak disentuh.");
    if (!user) console.log("- Catatan pemakaian: docs/erp-agent-kit/CATATAN.md");
    console.log("Buka sesi Claude Code BARU dari folder ini, lalu jalankan /erp-start.");
  }
  return { root, previous };
}

function changelogSince(from) {
  const text = readJson(join(KIT, "package.json")) && existsSync(join(KIT, "CHANGELOG.md")) ? readFileSync(join(KIT, "CHANGELOG.md"), "utf8") : "";
  const cmp = (a, b) => { const x = a.split(".").map(Number), y = b.split(".").map(Number); for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0); return 0; };
  return text.split(/\n(?=## \[)/).filter((sec) => { const v = /^## \[(\d+\.\d+\.\d+)\]/m.exec(sec)?.[1]; return v && (!from || cmp(v, from) > 0); }).join("\n").trim();
}

async function doctorCmd(args) {
  const { root } = targetFor(args.filter((a) => a !== "--user"));
  const mod = await import(pathToFileURL(join(KIT, "hooks", "scripts", "erp-doctor.mjs")).href);
  const results = mod.doctor(root, { expectedVersion: VERSION, kitRoot: KIT });
  process.exit(results.some((r) => r.level === "fail") ? 1 : 0);
}

function uninstall(args) {
  const { user, root, dot } = targetFor(args);
  const m = readJson(join(dot, MANIFEST));
  if (!m) die(`tidak ada ${join(dot, MANIFEST)} — kit tidak dipasang dengan erp-kit di sini.`);
  for (const a of m.agents ?? []) rmSync(join(dot, "agents", a), { force: true });
  for (const s of m.skills ?? []) rmSync(join(dot, "skills", s), { recursive: true, force: true });
  rmSync(join(dot, "hooks", "scripts"), { recursive: true, force: true });
  const settingsPath = join(dot, "settings.json");
  const settings = readJson(settingsPath);
  if (settings?.hooks) {
    const isKitHook = (h) => typeof h?.command === "string" && /\.claude\/hooks\/scripts\//.test(h.command) && (m.scripts ?? []).some((s) => h.command.includes(`/${s}`));
    for (const [event, groups] of Object.entries(settings.hooks)) {
      const kept = groups.map((g) => ({ ...g, hooks: (g.hooks ?? []).filter((h) => !isKitHook(h)) })).filter((g) => g.hooks.length);
      if (kept.length) settings.hooks[event] = kept; else delete settings.hooks[event];
    }
    writeJson(settingsPath, settings);
  }
  if (!user) {
    const mcpPath = join(root, ".mcp.json");
    const mcp = readJson(mcpPath);
    const kitMcp = kitParts().mcp;
    if (mcp?.mcpServers) {
      for (const k of m.mcpServers ?? []) if (JSON.stringify(mcp.mcpServers[k]) === JSON.stringify(kitMcp[k])) delete mcp.mcpServers[k];
      writeJson(mcpPath, mcp);
    }
  }
  for (const g of m.guides ?? []) rmSync(join(root, g), { force: true });
  try { if (!readdirSync(join(root, "docs", "erp-agent-kit")).length) rmSync(join(root, "docs", "erp-agent-kit"), { recursive: true }); } catch {}
  rmSync(join(dot, MANIFEST), { force: true });
  console.log(`erp-agent-kit ${m.version} dilepas dari ${dot}.`);
  console.log("Tetap ada: memori agent (.claude/agent-memory), CLAUDE.md, docs/ (PRD, plan, CR, CODEMAP), aturan struktur.");
}

function template(args) {
  const single = args.includes("--single");
  const folder = args.find((a) => !a.startsWith("--"));
  if (!folder) die("pemakaian: erp-kit template <folder-baru> [--single]");
  const root = resolve(folder);
  if (existsSync(root) && readdirSync(root).filter((f) => f !== ".git").length) die(`folder ${root} tidak kosong.`);
  mkdirSync(root, { recursive: true });
  const tpl = join(KIT, "skills", "erp-scaffold-repo", "templates");
  const today = new Date().toISOString().slice(0, 10);
  if (single) {
    copyFileSync(join(tpl, "CLAUDE.md"), join(root, "CLAUDE.md"));
    writeFileSync(join(root, ".gitignore"), ".env\nnode_modules/\n");
  } else {
    copyFileSync(join(tpl, "workspace", "CLAUDE.md"), join(root, "CLAUDE.md"));
    mkdirSync(join(root, ".claude"), { recursive: true });
    copyFileSync(join(tpl, "workspace", "erp-workspace.json"), join(root, ".claude", "erp-workspace.json"));
    copyFileSync(join(tpl, "workspace", "gitignore"), join(root, ".gitignore"));
  }
  for (const d of ["docs/prd", "docs/plans", "docs/changes", "docs/adr"]) { mkdirSync(join(root, d), { recursive: true }); writeFileSync(join(root, d, ".gitkeep"), ""); }
  for (const f of GUIDES) copyFileSync(join(KIT, f), join(root, f));
  writeFileSync(join(root, "README.md"), `# ${single ? "ERP" : "ERP workspace"}\n\nDibuat dari erp-agent-kit ${VERSION} pada ${today}.\nMulai di sini: buka folder ini di VS Code, jalankan \`claude\` di terminal, lalu ketik \`/erp-start\`. Pemasangan: MULAI.md · Pemakaian sehari-hari: CATATAN.md.\n`);
  install([root], { quietSummary: true });
  console.log(`Template ${single ? "repo tunggal" : "workspace multi-repo"} dibuat di ${root} (erp-agent-kit ${VERSION}).`);
  console.log("Menjadikannya template GitHub:");
  console.log(`  cd ${folder} && git init && git add -A && git commit -m "chore: template ERP (erp-agent-kit ${VERSION})"`);
  console.log("  gh repo create Ghifarial20/erp-workspace-template --private --source=. --push");
  console.log("  gh repo edit Ghifarial20/erp-workspace-template --template");
}

function help() {
  console.log(`erp-kit ${VERSION}
Pemakaian (dari GitHub, tanpa unduh):  npx github:Ghifarial20/erp-agent-kit <perintah>
  install <folder>          pasang kit ke <folder>/.claude (mode project, commit untuk tim)
  install --user            pasang kit ke ~/.claude (semua project di komputer ini)
  update <folder>           perbarui kit dan tampilkan perubahan sejak versi terpasang
  doctor <folder>           periksa prasyarat dan pemasangan
  uninstall <folder>        lepas kit (memori, PRD, plan, CR tetap)
  template <folder> [--single]  buat workspace ERP siap pakai (atau satu repo) berisi kit
  version                   tampilkan versi kit`);
}

const [cmd, ...rest] = process.argv.slice(2);
switch (cmd) {
  case "install": install(rest); break;
  case "update": {
    const { previous } = install(rest);
    const log = changelogSince(previous?.version);
    if (log) console.log(`\nPerubahan sejak ${previous?.version ?? "awal"}:\n\n${log}`);
    break;
  }
  case "doctor": await doctorCmd(rest); break;
  case "uninstall": uninstall(rest); break;
  case "template": template(rest); break;
  case "version": case "--version": case "-v": console.log(VERSION); break;
  default: help(); if (cmd && !["help", "--help", "-h"].includes(cmd)) process.exit(1);
}
