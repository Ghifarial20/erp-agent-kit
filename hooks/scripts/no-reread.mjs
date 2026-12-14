#!/usr/bin/env node
// Prevents development subagents from reading the same file twice (saves tokens).
//
//   PreToolUse  Read                 -> block if this agent already read the same range of an unchanged file
//   PostToolUse Read                 -> remember the range read + file mtime/size
//   PostToolUse Write|Edit|MultiEdit -> the agent already knows what it wrote: refresh mtime so a read-back is blocked
//   UserPromptSubmit                 -> user asked to "baca ulang"/"re-read": forget everything for this session
//   PreCompact / SessionStart(compact|clear) -> context was dropped: forget everything for this session
//
// State is per session + per subagent (agent_id), so two different agents may each read a file once.
// A re-read is allowed when the file changed on disk (formatter, codegen, another agent) or the range is new.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

const DEFAULT_AGENTS = ["database-architect", "backend-engineer", "frontend-engineer", "code-reviewer"];
const AGENTS = (process.env.ERP_NO_REREAD_AGENTS ?? DEFAULT_AGENTS.join(","))
  .split(",").map((s) => s.trim()).filter(Boolean);
const DEFAULT_LINES = 2000; // Read without limit returns at most this many lines
const REREAD_ASK = /\b(baca\s*(ulang|lagi|kembali)|re-?read|read\s+again)\b/i;

let input;
try {
  input = JSON.parse(readFileSync(0, "utf8"));
} catch {
  process.exit(0);
}

const dir = join(tmpdir(), "erp-agent-kit-reads");
const session = String(input.session_id ?? "nosession").replace(/[^\w.-]/g, "_");
const event = input.hook_event_name;

function clearSession() {
  if (!existsSync(dir)) return;
  for (const f of readdirSync(dir)) if (f.startsWith(`${session}__`)) rmSync(join(dir, f), { force: true });
}

if (event === "UserPromptSubmit") {
  if (REREAD_ASK.test(String(input.prompt ?? ""))) clearSession();
  process.exit(0);
}
if (event === "PreCompact" || event === "SessionStart") {
  if (event === "PreCompact" || ["compact", "clear"].includes(input.source)) clearSession();
  process.exit(0);
}

// Expensive, low-value reads (lockfiles, build output, vendored code, generated code, huge files without a range)
// are blocked for every agent and the main session inside an ERP project. ERP_BLOCK_NOISY_READS=0 disables.
const NOISY = /(^|\/)(node_modules|vendor|dist|build|out|target|bin|obj|\.next|\.nuxt|\.venv|__pycache__|coverage|storage\/framework)\/|(^|\/)(pnpm-lock\.yaml|package-lock\.json|yarn\.lock|bun\.lockb?|composer\.lock|poetry\.lock|uv\.lock|Pipfile\.lock|go\.sum|Cargo\.lock|Gemfile\.lock|packages\.lock\.json)$|\.(min\.(js|css)|map|snap)$|\/(generated|__generated__|sqlc)\/|ModelSnapshot\.cs$|\.Designer\.cs$/i;
const MAX_LINES = Number(process.env.ERP_MAX_READ_LINES) || 800;
function inErpProject(start) {
  for (let d = start; ; d = dirname(d)) {
    if (existsSync(join(d, ".claude", "erp-structure.json")) || existsSync(join(d, ".claude", "erp-workspace.json"))) return true;
    const md = join(d, "CLAUDE.md");
    if (existsSync(md) && /erp-agent-kit/.test(readFileSync(md, "utf8"))) return true;
    if (dirname(d) === d) return false;
  }
}
if (event === "PreToolUse" && input.tool_name === "Read" && process.env.ERP_BLOCK_NOISY_READS !== "0") {
  const fp0 = input.tool_input?.file_path;
  const abs0 = fp0 ? resolve(input.cwd ?? process.cwd(), fp0) : null;
  if (abs0 && inErpProject(dirname(abs0))) {
    const norm = abs0.split("\\").join("/");
    if (NOISY.test(norm)) {
      console.error(`[erp-agent-kit] Diblokir (hemat token): ${fp0} adalah lockfile/hasil build/kode vendor/hasil generate. Isinya jarang berguna dan sangat panjang. Jika butuh satu nilai (mis. versi paket), cari dengan Grep.`);
      process.exit(2);
    }
    const hasRange = input.tool_input?.offset != null || input.tool_input?.limit != null || input.tool_input?.pages;
    if (!hasRange) {
      try {
        const st = statSync(abs0);
        if (st.isFile() && st.size > 16_000) { // small files are cheap even if long; skip counting them
          const n = readFileSync(abs0, "utf8").split("\n").length;
          if (n > MAX_LINES) {
            console.error(`[erp-agent-kit] Diblokir (hemat token): ${fp0} berisi ${n} baris. Temukan bagian yang relevan dulu dengan Grep (-n), lalu Read dengan offset/limit (maks ~${MAX_LINES} baris).`);
            process.exit(2);
          }
        }
      } catch {}
    }
  }
}

// Tool events: only enforce inside the listed development subagents.
const agentType = String(input.agent_type ?? "");
const enforced = agentType && AGENTS.some((a) => agentType === a || agentType.endsWith(`:${a}`));
if (!enforced) process.exit(0);

const filePath = input.tool_input?.file_path;
if (!filePath) process.exit(0);
const abs = resolve(input.cwd ?? process.cwd(), filePath);
const agent = String(input.agent_id ?? agentType).replace(/[^\w.-]/g, "_");
const stateFile = join(dir, `${session}__${agent}.json`);

const load = () => { try { return JSON.parse(readFileSync(stateFile, "utf8")); } catch { return {}; } };
const save = (s) => {
  mkdirSync(dir, { recursive: true });
  writeFileSync(stateFile, JSON.stringify(s));
  // Housekeeping: drop state older than a day.
  const cutoff = Date.now() - 86_400_000;
  for (const f of readdirSync(dir)) {
    try { if (statSync(join(dir, f)).mtimeMs < cutoff) rmSync(join(dir, f), { force: true }); } catch {}
  }
};
const fingerprint = () => { try { const s = statSync(abs); return `${s.mtimeMs}:${s.size}`; } catch { return null; } };
const range = () => {
  const start = Math.max(1, Number(input.tool_input?.offset) || 1);
  const limit = Number(input.tool_input?.limit) || DEFAULT_LINES;
  const pages = input.tool_input?.pages ? String(input.tool_input.pages) : null; // PDFs
  return { start, end: start + limit - 1, pages };
};

const state = load();
const entry = state[abs];

if (event === "PreToolUse" && input.tool_name === "Read") {
  const fp = fingerprint();
  if (!entry || !fp || entry.fp !== fp) process.exit(0); // never read, missing, or changed on disk
  const r = range();
  const covered = entry.ranges.some((p) =>
    r.pages || p.pages ? p.pages === r.pages : p.start <= r.start && p.end >= r.end);
  if (!covered) process.exit(0);
  console.error(
    `[erp-agent-kit] Baca ulang diblokir: ${filePath} sudah Anda baca (atau tulis) di tugas ini dan belum berubah sejak itu. ` +
      `Gunakan isi yang sudah ada di konteks Anda. Jika hanya butuh beberapa baris yang sudah tidak terlihat, ambil dengan Grep (-n, -C) — jauh lebih hemat. ` +
      `Jangan memakai cat/head/sed lewat Bash untuk menghindari aturan ini. File boleh dibaca lagi jika berubah di disk atau pengguna meminta "baca ulang".`
  );
  process.exit(2);
}

if (event === "PostToolUse") {
  const fp = fingerprint();
  if (!fp) process.exit(0);
  if (input.tool_name === "Read") {
    const r = range();
    const ranges = entry && entry.fp === fp ? entry.ranges : [];
    ranges.push(r);
    state[abs] = { fp, ranges };
    save(state);
  } else if (input.tool_name === "Write") {
    // The agent wrote the whole file itself, so it already knows every line.
    state[abs] = { fp, ranges: [{ start: 1, end: Number.MAX_SAFE_INTEGER, pages: null }] };
    save(state);
  } else if (entry) {
    // Edit/MultiEdit: the agent knows its own change; keep the ranges it had read, refresh the fingerprint.
    state[abs] = { fp, ranges: entry.ranges };
    save(state);
  }
}
process.exit(0);
