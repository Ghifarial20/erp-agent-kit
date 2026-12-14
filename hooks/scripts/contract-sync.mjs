#!/usr/bin/env node
// PostToolUse Write|Edit|MultiEdit: in a multi-repo workspace, when the backend's API contract changes,
// remind Claude to regenerate the frontend client before frontend work continues.
// Reads .claude/erp-workspace.json: repos[].contract (path of the contract inside that repo) and
// repos[].generateClient (command run inside the consuming repo).
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

let input;
try {
  input = JSON.parse(readFileSync(0, "utf8"));
} catch {
  process.exit(0);
}
const p = input.tool_input?.file_path;
if (!p) process.exit(0);
const abs = resolve(input.cwd ?? process.cwd(), p);

let root = null;
for (let d = dirname(abs); ; d = dirname(d)) {
  if (existsSync(join(d, ".claude", "erp-workspace.json"))) { root = d; break; }
  if (dirname(d) === d) break;
}
if (!root) process.exit(0);

let ws;
try {
  ws = JSON.parse(readFileSync(join(root, ".claude", "erp-workspace.json"), "utf8"));
} catch {
  process.exit(0);
}
const rel = relative(root, abs).split("\\").join("/");
const producer = (ws.repos ?? []).find((r) => r.contract && rel === `${r.path.replace(/\/$/, "")}/${r.contract}`);
if (!producer) process.exit(0);

const consumers = (ws.repos ?? []).filter((r) => r.generateClient);
const steps = consumers.map((c) => `\`${c.generateClient}\` di ${c.path}/`).join(", ") || "generate ulang klien API di repo frontend";
console.log(
  JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "PostToolUse",
      additionalContext:
        `[erp-agent-kit] Kontrak API ${rel} berubah. Sebelum pekerjaan frontend berlanjut: jalankan ${steps}, ` +
        `lalu jalankan typecheck frontend. Jangan menyesuaikan tipe klien dengan tangan. ` +
        `Catat di plan bahwa ${producer.path} harus dirilis sebelum repo yang memakainya jika perubahan ini tidak kompatibel.`,
    },
  })
);
