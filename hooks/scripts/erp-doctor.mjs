#!/usr/bin/env node
// erp-kit doctor: checks everything erp-agent-kit needs, in one list with fixes.
//   node erp-doctor.mjs [project-folder]          (standalone, copied into every project)
//   import { doctor } from "./erp-doctor.mjs"      (used by `erp-kit doctor`)
// Exit code 1 when a required check fails.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const run = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { encoding: "utf8", timeout: 20_000, ...opts });
  return { ok: r.status === 0, out: `${r.stdout ?? ""}${r.stderr ?? ""}`.trim(), status: r.status, error: r.error };
};
const readJson = (f) => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };
const firstLine = (s) => String(s ?? "").split("\n")[0].trim();

export function doctor(target, { expectedVersion, kitRoot, quiet = false } = {}) {
  const root = resolve(target ?? process.cwd());
  const results = [];
  const add = (level, label, detail = "", fix = "") => results.push({ level, label, detail, fix });

  // --- Tools on this computer
  const nodeMajor = Number(process.versions.node.split(".")[0]);
  nodeMajor >= 18 ? add("ok", "Node.js", `v${process.versions.node}`) : add("fail", "Node.js", `v${process.versions.node}`, "Pasang Node.js 18 atau lebih baru (disarankan LTS).");
  const git = run("git", ["--version"]);
  git.ok ? add("ok", "Git", firstLine(git.out)) : add("fail", "Git", "tidak ditemukan", "Pasang Git (Windows: Git for Windows).");
  const claude = run(process.platform === "win32" ? "claude.exe" : "claude", ["--version"]);
  claude.ok
    ? add("ok", "Claude Code CLI", firstLine(claude.out))
    : add("warn", "Claude Code CLI", "tidak ditemukan di PATH", "Opsional jika hanya memakai chat panel VS Code. Untuk terminal & mode tim: macOS/Linux `curl -fsSL https://claude.ai/install.sh | bash`, Windows `irm https://claude.ai/install.ps1 | iex`.");
  const gh = run("gh", ["auth", "status"]);
  if (gh.error) add("warn", "GitHub CLI", "tidak ditemukan", "Dibutuhkan untuk repo private: pasang gh lalu `gh auth login` dan `gh auth setup-git`.");
  else gh.ok ? add("ok", "GitHub CLI", "sudah login") : add("warn", "GitHub CLI", "belum login", "Jalankan `gh auth login` lalu `gh auth setup-git`.");
  if (process.platform === "win32") {
    const candidates = [process.env.CLAUDE_CODE_GIT_BASH_PATH, "C:\\Program Files\\Git\\bin\\bash.exe", "C:\\Program Files (x86)\\Git\\bin\\bash.exe"].filter(Boolean);
    const bash = candidates.find((p) => existsSync(p)) ?? (run("where", ["bash"]).ok ? "bash (PATH)" : null);
    bash ? add("ok", "Git Bash (Windows)", bash) : add("fail", "Git Bash (Windows)", "tidak ditemukan", "Hook kit memakai sintaks Bash. Pasang Git for Windows, atau set CLAUDE_CODE_GIT_BASH_PATH di settings.json.");
  }

  // --- How the kit is installed here
  const manifest = readJson(join(root, ".claude", "erp-kit.json"));
  const projectSettings = readJson(join(root, ".claude", "settings.json")) ?? {};
  const userSettings = readJson(join(homedir(), ".claude", "settings.json")) ?? {};
  const pluginOn = [projectSettings, userSettings].some((s) => Object.keys(s.enabledPlugins ?? {}).some((k) => k.startsWith("erp-agent-kit@") && s.enabledPlugins[k]));
  const userManifest = readJson(join(homedir(), ".claude", "erp-kit.json"));
  if (manifest) {
    const outdated = expectedVersion && manifest.version !== expectedVersion;
    add(outdated ? "warn" : "ok", "Kit terpasang (mode project)", `versi ${manifest.version}`, outdated ? `Versi terbaru ${expectedVersion}: jalankan \`erp-kit update ${root}\`.` : "");
  } else if (userManifest) add("ok", "Kit terpasang (mode user)", `versi ${userManifest.version} di ~/.claude`);
  else if (pluginOn) add("ok", "Kit terpasang (mode plugin)", "erp-agent-kit aktif di enabledPlugins");
  else add("fail", "Kit terpasang", "tidak ditemukan di project ini", "Jalankan `npx github:Ghifarial20/erp-agent-kit install .` dari folder project.");
  if (manifest && pluginOn) add("warn", "Pemasangan ganda", "mode project dan plugin aktif bersamaan — hook berjalan dua kali", "Matikan salah satu: hapus erp-agent-kit dari enabledPlugins, atau `erp-kit uninstall` untuk mode project.");

  // --- Files of a project install
  const m = manifest ?? userManifest;
  const base = manifest ? join(root, ".claude") : userManifest ? join(homedir(), ".claude") : null;
  if (m && base) {
    const missingAgents = (m.agents ?? []).filter((a) => !existsSync(join(base, "agents", a)));
    const noMemory = (m.agents ?? []).filter((a) => existsSync(join(base, "agents", a)) && !/^memory:\s*project/m.test(readFileSync(join(base, "agents", a), "utf8")));
    missingAgents.length ? add("fail", "Agent", `hilang: ${missingAgents.join(", ")}`, "Jalankan `erp-kit update` untuk memulihkan.") : add("ok", "Agent", `${m.agents.length} agent`);
    if (noMemory.length) add("warn", "Memori agent", `tanpa memory: project: ${noMemory.join(", ")}`, "Jalankan `erp-kit update`.");
    const missingSkills = (m.skills ?? []).filter((s) => !existsSync(join(base, "skills", s, "SKILL.md")));
    missingSkills.length ? add("fail", "Skill", `hilang: ${missingSkills.join(", ")}`, "Jalankan `erp-kit update`.") : add("ok", "Skill", `${m.skills.length} skill`);
    const broken = (m.scripts ?? []).filter((s) => { const f = join(base, "hooks", "scripts", s); return !existsSync(f) || !run(process.execPath, ["--check", f]).ok; });
    broken.length ? add("fail", "Skrip hook", `hilang/rusak: ${broken.join(", ")}`, "Jalankan `erp-kit update`.") : add("ok", "Skrip hook", `${m.scripts.length} skrip`);
    const settings = manifest ? projectSettings : userSettings;
    const cmds = JSON.stringify(settings.hooks ?? {});
    const unregistered = (m.hookScripts ?? []).filter((s) => !cmds.includes(`/${s}`));
    unregistered.length ? add("fail", "Hook terdaftar", `belum terdaftar: ${unregistered.join(", ")}`, "Jalankan `erp-kit update`.") : add("ok", "Hook terdaftar", `${(m.hookScripts ?? []).length} skrip di settings.json`);
  }

  // --- Behaviour that depends on settings
  const memOff = [projectSettings, readJson(join(root, ".claude", "settings.local.json")) ?? {}, userSettings].some((s) => s.autoMemoryEnabled === false) || process.env.CLAUDE_CODE_DISABLE_AUTO_MEMORY;
  memOff ? add("warn", "Auto memory", "nonaktif — agent berjalan tanpa memori", "Aktifkan lewat /memory di Claude Code atau hapus autoMemoryEnabled: false.") : add("ok", "Auto memory", "aktif");

  const claudeMd = existsSync(join(root, "CLAUDE.md")) ? readFileSync(join(root, "CLAUDE.md"), "utf8") : "";
  const marker = existsSync(join(root, ".claude", "erp-structure.json")) || existsSync(join(root, ".claude", "erp-workspace.json")) || /erp-agent-kit/.test(claudeMd);
  if (!marker) add("warn", "Gerbang plan", "belum aktif (belum ada CLAUDE.md kit / aturan struktur)", "Jalankan /erp-start di Claude Code.");
  else {
    // Smoke test: a new prompt must lock code changes.
    const scripts = base ? join(base, "hooks", "scripts") : kitRoot ? join(kitRoot, "hooks", "scripts") : dirname(fileURLToPath(import.meta.url));
    const gate = join(scripts, "plan-gate.mjs");
    if (existsSync(gate)) {
      const sid = `doctor-${process.pid}-${Date.now()}`;
      const send = (obj) => run(process.execPath, [gate], { input: JSON.stringify({ session_id: sid, cwd: root, ...obj }) });
      send({ hook_event_name: "UserPromptSubmit", prompt: "uji doctor" });
      const r = send({ hook_event_name: "PreToolUse", tool_name: "Write", tool_input: { file_path: join(root, "__erp_doctor_probe__.txt") } });
      r.status === 2 ? add("ok", "Gerbang plan", "aktif (perubahan tanpa plan diblokir)") : add("fail", "Gerbang plan", "tidak memblokir perubahan tanpa plan", "Periksa hook di settings.json dengan `erp-kit update`, lalu buka sesi Claude baru.");
      try { readdirSync(join(tmpdir(), "erp-agent-kit-plan")); } catch {}
    }
  }
  if (claudeMd) {
    const lines = claudeMd.split("\n").length;
    if (/\{\{[^}]+\}\}/.test(claudeMd)) add("warn", "CLAUDE.md", "masih berisi placeholder {{...}}", "Jalankan /erp-start untuk mengisi Stack & Perintah.");
    else add(lines > 100 ? "warn" : "ok", "CLAUDE.md", `${lines} baris`, lines > 100 ? "Pindahkan detail ke docs/ (dimuat di setiap sesi)." : "");
  }
  const gi = existsSync(join(root, ".gitignore")) ? readFileSync(join(root, ".gitignore"), "utf8") : "";
  if (manifest && !gi.includes(".claude/erp-usage.jsonl")) add("warn", ".gitignore", "belum mengabaikan .claude/erp-usage.jsonl", "Tambahkan baris `.claude/erp-usage.jsonl`.");

  const ws = readJson(join(root, ".claude", "erp-workspace.json"));
  if (existsSync(join(root, ".claude", "erp-workspace.json")) && !ws) add("fail", "Workspace", ".claude/erp-workspace.json bukan JSON valid", "Perbaiki file tersebut.");
  if (ws) {
    const missing = (ws.repos ?? []).filter((r) => !existsSync(join(root, r.path, ".git")));
    missing.length
      ? add("warn", "Workspace", `repo belum di-clone: ${missing.map((r) => r.path).join(", ")}`, missing.map((r) => `git clone ${r.remote ?? "<remote>"} ${r.path}`).join(" ; "))
      : add("ok", "Workspace", `${(ws.repos ?? []).length} repo: ${(ws.repos ?? []).map((r) => r.path).join(", ")}`);
  }
  const prd = existsSync(join(root, "docs", "prd", "README.md")) ? readFileSync(join(root, "docs", "prd", "README.md"), "utf8") : "";
  if (!prd) add("info", "PRD", "belum ada", "Simpan dengan /erp-prd import <file>.");
  else add(/Baseline:\s*v\d/.test(prd) ? "ok" : "info", "PRD", /Baseline:\s*v\d/.test(prd) ? "ada, dengan baseline" : "ada, belum ada baseline", /Baseline:\s*v\d/.test(prd) ? "" : "Tandai versi yang disepakati: erp-prd baseline 1.0.");

  if (!quiet) {
    const icon = { ok: "✓", warn: "⚠", fail: "✗", info: "•" };
    console.log(`erp-kit doctor — ${root}\n`);
    for (const r of results) {
      console.log(`${icon[r.level]} ${r.label}${r.detail ? ` — ${r.detail}` : ""}`);
      if (r.fix && r.level !== "ok") console.log(`    → ${r.fix}`);
    }
    const fails = results.filter((r) => r.level === "fail").length;
    const warns = results.filter((r) => r.level === "warn").length;
    console.log(`\n${fails ? `${fails} masalah wajib diperbaiki` : "Tidak ada masalah wajib"}${warns ? `, ${warns} peringatan` : ""}.`);
  }
  return results;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const results = doctor(process.argv[2]);
  process.exit(results.some((r) => r.level === "fail") ? 1 : 0);
}
