#!/usr/bin/env node
// Guards per-agent memory (.claude/agent-memory/<agent>/ and .claude/agent-memory-local/<agent>/).
//
//   PreToolUse Write|Edit|MultiEdit|NotebookEdit
//     - a kit agent may write only its OWN memory folder, never another agent's
//     - read-only agents (code-reviewer, security-auditor) get Write/Edit only because memory is on:
//       they may write nothing outside their own memory folder
//     - memory content that looks like a secret is refused
//     - a MEMORY.md written in full (Write) longer than the limit is refused
//   PostToolUse Edit|MultiEdit|Write on a MEMORY.md -> if it grew past the limit, tell the agent to condense it
// The main session (no agent_type) may edit any memory, e.g. when the user asks to correct one.
//   ERP_MEMORY_MAX_LINES (default 50)
import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";

let input;
try {
  input = JSON.parse(readFileSync(0, "utf8"));
} catch {
  process.exit(0);
}
const p = input.tool_input?.file_path ?? input.tool_input?.notebook_path;
if (!p) process.exit(0);

const KIT_AGENTS = ["database-architect", "backend-engineer", "frontend-engineer", "code-reviewer", "security-auditor", "qa-engineer", "devops-engineer"];
const READ_ONLY = ["code-reviewer", "security-auditor"];
const MAX = Number(process.env.ERP_MEMORY_MAX_LINES) || 50;
const SECRET = /(-----BEGIN [A-Z ]*PRIVATE KEY-----|\bAKIA[0-9A-Z]{16}\b|\bgh[pousr]_[A-Za-z0-9]{30,}\b|\bsk-[A-Za-z0-9_-]{20,}\b|\bxox[abpr]-[A-Za-z0-9-]{10,}|\b(password|passwd|pwd|secret|api[_-]?key|access[_-]?token|token)\s*[:=]\s*["']?[^\s"']{6,})/i;

const cwd = resolve(input.cwd ?? process.cwd());
const abs = resolve(cwd, p);
const norm = abs.split("\\").join("/");
const m = /\/\.claude\/agent-memory(?:-local)?\/([^/]+)\//.exec(norm);
const memDir = m ? m[1] : null; // folder name of the memory the file belongs to

const type = String(input.agent_type ?? "");
const own = type.replace(/^.*:/, "");
const isKitAgent = KIT_AGENTS.includes(own);
const ownsDir = (dir) => dir === own || dir === type || dir.endsWith(`:${own}`) || dir.endsWith(`-${own}`) || dir.endsWith(`_${own}`);
const isMemoryIndex = memDir && basename(abs) === "MEMORY.md";
const event = input.hook_event_name;

const block = (msg) => { console.error(`[erp-agent-kit] ${msg}`); process.exit(2); };

if (event === "PreToolUse") {
  if (isKitAgent) {
    if (memDir && !ownsDir(memDir)) block(`Memori "${memDir}" milik agent lain dan hanya boleh dibaca. Tulis pelajaran Anda di folder memori Anda sendiri (${own}).`);
    if (!memDir && READ_ONLY.includes(own))
      block(`${own} adalah agent hanya-baca: akses tulis hanya untuk folder memorinya. Laporkan temuan ke pemanggil; jangan mengubah ${relative(cwd, abs) || abs}.`);
  }
  if (memDir) {
    const t = input.tool_input ?? {};
    const text = [t.content, t.new_string, ...(Array.isArray(t.edits) ? t.edits.map((e) => e.new_string) : [])].filter(Boolean).join("\n");
    if (SECRET.test(text)) block("Isi memori terlihat seperti rahasia (password/token/kunci). Memori ikut ter-commit: simpan pelajarannya tanpa nilai rahasia.");
    if (isMemoryIndex && typeof t.content === "string") {
      const n = t.content.split("\n").filter((l) => l.trim()).length;
      if (n > MAX) block(`MEMORY.md akan berisi ${n} baris (batas ${MAX}). Ringkas dulu: gabungkan pelajaran yang mirip, hapus yang usang, rujuk PRD/plan alih-alih menyalin.`);
    }
  }
  process.exit(0);
}

if (event === "PostToolUse" && isMemoryIndex && existsSync(abs)) {
  const n = readFileSync(abs, "utf8").split("\n").filter((l) => l.trim()).length;
  if (n > MAX)
    console.log(JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PostToolUse",
        additionalContext: `[erp-agent-kit] ${relative(cwd, abs)} sekarang ${n} baris (batas ${MAX}). Sebelum selesai, ringkas memori ini: gabungkan yang mirip dan hapus yang sudah tidak berlaku.`,
      },
    }));
}
process.exit(0);
