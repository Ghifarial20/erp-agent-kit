#!/usr/bin/env node
// PostToolUse (all tools): records how big each tool result was, per agent, in <repo>/.claude/erp-usage.jsonl.
// Used by skill erp-token-report to find where tokens go. Only active in ERP projects. ERP_USAGE_LOG=0 disables.
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

if (process.env.ERP_USAGE_LOG === "0") process.exit(0);
let input;
try {
  input = JSON.parse(readFileSync(0, "utf8"));
} catch {
  process.exit(0);
}

const cwd = resolve(input.cwd ?? process.cwd());
let root = null;
// Multi-repo workspace wins (see plan-gate.mjs).
for (let w = cwd; ; w = dirname(w)) {
  if (existsSync(join(w, ".claude", "erp-workspace.json"))) { root = w; break; }
  if (dirname(w) === w) break;
}
for (let dir = cwd; !root; dir = dirname(dir)) {
  if (existsSync(join(dir, ".claude", "erp-structure.json"))) { root = dir; break; }
  const md = join(dir, "CLAUDE.md");
  if (existsSync(md) && /erp-agent-kit/.test(readFileSync(md, "utf8"))) { root = dir; break; }
  if (dirname(dir) === dir) break;
}
if (!root) process.exit(0);

const ti = input.tool_input ?? {};
let target = ti.file_path ?? ti.notebook_path ?? ti.pattern ?? ti.command ?? ti.url ?? ti.subagent_type ?? "";
if (ti.file_path) target = relative(root, resolve(cwd, ti.file_path));
const resp = input.tool_response;
const chars = typeof resp === "string" ? resp.length : JSON.stringify(resp ?? "").length;

const entry = {
  ts: new Date().toISOString(),
  session: input.session_id,
  agent: input.agent_type ?? "main",
  tool: input.tool_name,
  target: String(target).slice(0, 160),
  chars,
};
try {
  appendFileSync(join(root, ".claude", "erp-usage.jsonl"), `${JSON.stringify(entry)}\n`);
} catch {}
process.exit(0);
