#!/usr/bin/env node
// PostToolUse Bash: shortens long output of test / lint / typecheck / build / install commands before Claude sees it.
// The command has already run (exit code unchanged). The full output is saved to a log file whose path is shown,
// so Claude can Grep it if the summary is not enough. Any output above HARD_CAP lines is shortened regardless of command.
//   ERP_QUIET_OUTPUT=0     disable
//   ERP_QUIET_MAX_LINES    threshold for test/lint/build commands (default 60)
//   ERP_QUIET_HARD_CAP     threshold for any command (default 400)
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

if (process.env.ERP_QUIET_OUTPUT === "0") process.exit(0);
let input;
try {
  input = JSON.parse(readFileSync(0, "utf8"));
} catch {
  process.exit(0);
}
if (input.tool_name !== "Bash") process.exit(0);
const res = input.tool_response;
if (!res || typeof res !== "object" || typeof res.stdout !== "string") process.exit(0);

const cmd = String(input.tool_input?.command ?? "");
const MAX = Number(process.env.ERP_QUIET_MAX_LINES) || 60;
const HARD = Number(process.env.ERP_QUIET_HARD_CAP) || 400;
const noisyCmd =
  /\b(test|tests|spec|vitest|jest|mocha|pytest|phpunit|pest|artisan\s+test|go\s+test|gotestsum|mvnw?|gradlew?|dotnet\s+(test|build)|cargo\s+(test|build)|playwright|cypress|lint|eslint|biome|pint|phpstan|larastan|ruff|mypy|pyright|golangci-lint|tsc|typecheck|vue-tsc|svelte-check|ng\s+(build|lint|test)|build|turbo|nx|install|composer|pip|uv\s+sync)\b/i.test(cmd);

const all = `${res.stdout}${res.stderr ? `\n${res.stderr}` : ""}`;
const lines = all.split("\n");
const limit = noisyCmd ? MAX : HARD;
if (lines.length <= limit) process.exit(0);

// Priority 1: failure/error lines with 2 lines of context (max 80 lines).
// Priority 2: summary lines ("Tests: 1 failed, 299 passed"). Priority 3: the last lines.
const critical = /(fail|failed|failure|error|exception|panic|traceback|assert|expected|received|✗|✕|×|ERR!|warning:)/i;
const summary = /^\s*(tests?|test suites?|suites?|test files|total|summary|coverage)\s*[:|]|^=+ .*\b(passed|failed|error)\b.* =+$|\b\d+ (passed|failed|failing)\b.*\b\d+ (passed|failed|failing|skipped|pending)\b|^(OK|FAILED) \(|BUILD (SUCCESS|FAILURE)/i;
const keep = new Set();
let criticalKept = 0;
for (let i = 0; i < lines.length && criticalKept < 80; i++) {
  if (!critical.test(lines[i])) continue;
  for (let j = Math.max(0, i - 2); j <= Math.min(lines.length - 1, i + 2); j++) if (!keep.has(j)) { keep.add(j); criticalKept++; }
}
let summaryKept = 0;
lines.forEach((l, i) => { if (summaryKept < 10 && summary.test(l)) { keep.add(i); summaryKept++; } });
const tailN = 12;
for (let i = Math.max(0, lines.length - tailN); i < lines.length; i++) keep.add(i);

const picked = [];
let last = -1;
for (const i of [...keep].sort((a, b) => a - b)) {
  if (picked.length >= 130) { picked.push("… (ringkasan dipotong)"); break; }
  if (i !== last + 1) picked.push(`… (${i - last - 1} baris dilewati)`);
  picked.push(lines[i]);
  last = i;
}

const dir = join(tmpdir(), "erp-agent-kit-logs");
mkdirSync(dir, { recursive: true });
const logFile = join(dir, `${Date.now()}-${String(input.tool_use_id ?? "bash").replace(/[^\w.-]/g, "_")}.log`);
writeFileSync(logFile, all);

const header =
  `[erp-agent-kit] Output ${lines.length} baris diringkas menjadi baris penting + ${tailN} baris terakhir. ` +
  `Output lengkap: ${logFile} — gunakan Grep pada file itu bila butuh detail, jangan jalankan ulang perintahnya.`;
console.log(
  JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "PostToolUse",
      updatedToolOutput: {
        stdout: `${header}\n${picked.join("\n")}`,
        stderr: "",
        interrupted: Boolean(res.interrupted),
        isImage: Boolean(res.isImage),
      },
    },
  })
);
process.exit(0);
