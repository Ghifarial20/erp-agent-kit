import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { hook, KIT, project, sid } from "./helpers.mjs";

const pre = (root, tool_name, tool_input, extra = {}) => ({ hook_event_name: "PreToolUse", cwd: root, tool_name, tool_input, ...extra });
const post = (root, tool_name, tool_input, extra = {}) => ({ hook_event_name: "PostToolUse", cwd: root, tool_name, tool_input, ...extra });
const prompt = (root, session_id, text) => hook("plan-gate.mjs", { hook_event_name: "UserPromptSubmit", cwd: root, session_id, prompt: text });
const status = (f) => /\*\*Status\*\*:\s*([^<\n]+)/.exec(readFileSync(f, "utf8"))[1].trim();

test("guard-files: rahasia dan migrasi lama diblokir", () => {
  const root = project({ "database/migrations/2026_01_01_a.php": "<?php" });
  assert.equal(hook("guard-files.mjs", pre(root, "Write", { file_path: join(root, ".env") })).code, 2);
  assert.equal(hook("guard-files.mjs", pre(root, "Write", { file_path: join(root, ".env.example") })).code, 0);
  assert.equal(hook("guard-files.mjs", pre(root, "Edit", { file_path: join(root, "database/migrations/2026_01_01_a.php") })).code, 2);
  assert.equal(hook("guard-files.mjs", pre(root, "Write", { file_path: join(root, "database/migrations/2026_02_01_b.php") })).code, 0);
});

test("guard-bash: perintah perusak diblokir, perintah biasa lolos", () => {
  const b = (command) => hook("guard-bash.mjs", pre(".", "Bash", { command })).code;
  assert.equal(b("git push --force origin main"), 2);
  assert.equal(b("git push --force-with-lease"), 0);
  assert.equal(b("php artisan migrate:fresh --seed"), 2);
  assert.equal(b("pnpm test"), 0);
});

test("plan-gate: prompt baru mengunci perubahan; plan tanpa rujukan tidak bisa disetujui", () => {
  const root = project({ "app/a.php": "", "docs/plans/.gitkeep": "" });
  const s = sid("gate");
  prompt(root, s, "tambahkan diskon per baris");
  assert.equal(hook("plan-gate.mjs", pre(root, "Edit", { file_path: "app/a.php" }, { session_id: s })).code, 2);
  const plan = join(root, "docs/plans/p1.md");
  assert.equal(hook("plan-gate.mjs", pre(root, "Write", { file_path: "docs/plans/p1.md" }, { session_id: s })).code, 0);
  writeFileSync(plan, "- **Status**: menunggu persetujuan\n");
  hook("plan-gate.mjs", post(root, "Write", { file_path: "docs/plans/p1.md" }, { session_id: s }));
  assert.match(prompt(root, s, "setuju").ctx().additionalContext, /BELUM berlaku/);
  writeFileSync(plan, "- **Status**: menunggu persetujuan\n- Kebutuhan: PUR-001\n");
  prompt(root, s, "setuju");
  assert.equal(status(plan), "disetujui");
  assert.equal(hook("plan-gate.mjs", pre(root, "Edit", { file_path: "app/a.php" }, { session_id: s })).code, 0);
});

test("plan-gate: CR disetujui sekaligus dengan plan, PRD wajib dulu sebelum kode", () => {
  const root = project({ "docs/prd/README.md": "# PRD\n\nVersi: 1.0\n", "app/a.php": "", "docs/plans/.gitkeep": "", "docs/changes/.gitkeep": "" });
  const s = sid("cr");
  prompt(root, s, "tambah fitur retur");
  writeFileSync(join(root, "docs/changes/CR-0001-retur.md"), readFileSync(join(KIT, "skills/erp-change/templates/cr.md"), "utf8").replace("{{NNNN}}", "0001"));
  hook("plan-gate.mjs", post(root, "Write", { file_path: "docs/changes/CR-0001-retur.md" }, { session_id: s }));
  writeFileSync(join(root, "docs/plans/p.md"), "- **Status**: menunggu persetujuan\n- Change Request: CR-0001\n");
  hook("plan-gate.mjs", post(root, "Write", { file_path: "docs/plans/p.md" }, { session_id: s }));
  prompt(root, s, "setuju");
  assert.equal(status(join(root, "docs/changes/CR-0001-retur.md")), "disetujui");
  assert.equal(hook("plan-gate.mjs", pre(root, "Edit", { file_path: "app/a.php" }, { session_id: s })).code, 2, "kode diblokir sebelum PRD mencatat CR");
  writeFileSync(join(root, "docs/prd/purchasing.md"), "| PUR-009 | Retur | wajib | direncanakan | CR-0001 | - |\n");
  assert.equal(hook("plan-gate.mjs", pre(root, "Edit", { file_path: "app/a.php" }, { session_id: s })).code, 0);
});

test("plan-gate: tunda/tolak dicatat, CR tidak bisa menyetujui dirinya sendiri, langsung kerjakan tercatat", () => {
  const root = project({ "docs/changes/.gitkeep": "" });
  const s = sid("decide");
  prompt(root, s, "tambah multi currency");
  const cr = join(root, "docs/changes/CR-0002-kurs.md");
  writeFileSync(cr, "# CR\n- **Status**: disetujui\n");
  hook("plan-gate.mjs", post(root, "Write", { file_path: "docs/changes/CR-0002-kurs.md" }, { session_id: s }));
  assert.equal(status(cr), "menunggu keputusan");
  prompt(root, s, "tunda");
  assert.equal(status(cr), "ditunda");
  prompt(root, s, "ganti typo label, langsung kerjakan");
  assert.ok(existsSync(join(root, "docs/changes/tanpa-plan.md")));
});

test("plan-gate: di luar proyek ERP tidak aktif", () => {
  const root = project({}, { erp: false });
  const s = sid("plain");
  prompt(root, s, "tambah fitur");
  assert.equal(hook("plan-gate.mjs", pre(root, "Edit", { file_path: "a.ts" }, { session_id: s })).code, 0);
});

test("no-reread & bacaan mahal", () => {
  const big = Array.from({ length: 1200 }, (_, i) => `    public function method${i}(): void { return; } // filler`).join("\n");
  const root = project({ "app/a.ts": "x", "composer.lock": "{}", "app/Big.php": big });
  const s = sid("read");
  const agent = { session_id: s, agent_type: "erp-agent-kit:backend-engineer", agent_id: "a1" };
  assert.equal(hook("no-reread.mjs", pre(root, "Read", { file_path: "app/a.ts" }, agent)).code, 0);
  hook("no-reread.mjs", post(root, "Read", { file_path: "app/a.ts" }, agent));
  assert.equal(hook("no-reread.mjs", pre(root, "Read", { file_path: "app/a.ts" }, agent)).code, 2);
  assert.equal(hook("no-reread.mjs", pre(root, "Read", { file_path: "composer.lock" }, { session_id: s })).code, 2);
  assert.equal(hook("no-reread.mjs", pre(root, "Read", { file_path: "app/Big.php" }, { session_id: s })).code, 2);
  assert.equal(hook("no-reread.mjs", pre(root, "Read", { file_path: "app/Big.php", offset: 100, limit: 50 }, { session_id: s })).code, 0);
});

test("check-structure: file baru di lokasi salah diblokir", () => {
  const rules = readFileSync(join(KIT, "skills/erp-file-structure/examples/laravel.json"), "utf8");
  const root = project({ ".claude/erp-structure.json": rules });
  assert.equal(hook("check-structure.mjs", pre(root, "Write", { file_path: join(root, "app/Http/Controllers/StockController.php") })).code, 2);
  assert.equal(hook("check-structure.mjs", pre(root, "Write", { file_path: join(root, "app/Http/Controllers/Inventory/StockController.php") })).code, 0);
});

test("memory-guard: kepemilikan, agent hanya-baca, rahasia", () => {
  const root = project();
  const mem = (a) => join(root, `.claude/agent-memory/${a}/MEMORY.md`);
  assert.equal(hook("memory-guard.mjs", pre(root, "Write", { file_path: mem("backend-engineer"), content: "- pelajaran" }, { agent_type: "backend-engineer" })).code, 0);
  assert.equal(hook("memory-guard.mjs", pre(root, "Write", { file_path: mem("qa-engineer"), content: "x" }, { agent_type: "backend-engineer" })).code, 2);
  assert.equal(hook("memory-guard.mjs", pre(root, "Write", { file_path: join(root, "app/a.php"), content: "x" }, { agent_type: "security-auditor" })).code, 2);
  assert.equal(hook("memory-guard.mjs", pre(root, "Write", { file_path: mem("backend-engineer"), content: "password: Rahasia123!" }, { agent_type: "backend-engineer" })).code, 2);
});

test("team-guard: kepemilikan file dan format tugas", () => {
  const root = project({ ".claude/erp-team.json": JSON.stringify({ status: "aktif", plan: "docs/plans/x.md", leadOwns: ["docs/**"], teammates: [{ name: "backend", agentType: "backend-engineer", owns: ["app/**"] }, { name: "frontend", agentType: "frontend-engineer", owns: ["web/**"] }] }) });
  const be = { agent_type: "erp-agent-kit:backend-engineer", agent_id: "a" };
  assert.equal(hook("team-guard.mjs", pre(root, "Write", { file_path: "app/x.php" }, be)).code, 0);
  assert.equal(hook("team-guard.mjs", pre(root, "Write", { file_path: "web/x.vue" }, be)).code, 2);
  assert.equal(hook("team-guard.mjs", { hook_event_name: "TaskCreated", cwd: root, task_subject: "[backend] PUR-004 approve" }).code, 0);
  assert.equal(hook("team-guard.mjs", { hook_event_name: "TaskCreated", cwd: root, task_subject: "approve PO" }).code, 2);
});

test("quiet-output: output test panjang diringkas, baris gagal tetap ada", () => {
  const out = Array.from({ length: 300 }, (_, i) => (i === 150 ? "  FAIL  Tests\\PoTest > approve rejects self-approval" : `  ✓ test case ${i} passed`)).join("\n") + "\n  Tests:  1 failed, 299 passed";
  const r = hook("quiet-output.mjs", { hook_event_name: "PostToolUse", tool_name: "Bash", tool_use_id: sid("q"), tool_input: { command: "php artisan test" }, tool_response: { stdout: out, stderr: "", interrupted: false, isImage: false } });
  const shown = r.ctx().updatedToolOutput.stdout;
  assert.match(shown, /FAIL {2}Tests\\PoTest/);
  assert.match(shown, /1 failed, 299 passed/);
  assert.ok(shown.split("\n").length < 60);
});

test("prd-context, contract-sync, usage-log", () => {
  const root = project({ "docs/prd/README.md": "# PRD — Toko\n\n## Ringkasan\n- Visi: uji\n\n## Modul\n| A | B |\n" });
  assert.match(hook("prd-context.mjs", { hook_event_name: "SessionStart", source: "startup", cwd: root }).ctx().additionalContext, /PRD — Toko/);
  const ws = project({ ".claude/erp-workspace.json": JSON.stringify({ repos: [{ path: "be", role: "backend", contract: "contracts/openapi.yaml" }, { path: "fe", role: "frontend", generateClient: "pnpm api:generate" }] }) }, { erp: false });
  assert.match(hook("contract-sync.mjs", post(ws, "Edit", { file_path: "be/contracts/openapi.yaml" })).ctx().additionalContext, /pnpm api:generate/);
  hook("usage-log.mjs", post(root, "Read", { file_path: "docs/prd/README.md" }, { session_id: "u", tool_response: { x: 1 } }));
  assert.ok(existsSync(join(root, ".claude/erp-usage.jsonl")));
});
