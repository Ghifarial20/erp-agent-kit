import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const KIT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const SCRIPTS = join(KIT, "hooks", "scripts");
let n = 0;
export const sid = (name) => `t-${name}-${process.pid}-${Date.now()}-${n++}`;

/** Run a hook script with a JSON event on stdin. */
export function hook(script, input, env = {}) {
  const r = spawnSync(process.execPath, [join(SCRIPTS, script)], {
    input: JSON.stringify(input), encoding: "utf8", env: { ...process.env, ...env }, timeout: 30_000,
  });
  return {
    code: r.status, stdout: r.stdout ?? "", stderr: r.stderr ?? "",
    ctx() { try { return JSON.parse(this.stdout).hookSpecificOutput ?? {}; } catch { return {}; } },
  };
}

/** Run the erp-kit CLI. */
export function cli(args, env = {}) {
  const r = spawnSync(process.execPath, [join(KIT, "cli", "erp-kit.mjs"), ...args], { encoding: "utf8", env: { ...process.env, ...env }, timeout: 60_000 });
  return { code: r.status, out: `${r.stdout ?? ""}${r.stderr ?? ""}` };
}

/** Make a temp project. files: { "path": "content" }. erp: add .claude/erp-structure.json marker. */
export function project(files = {}, { erp = true, git = false } = {}) {
  const root = mkdtempSync(join(tmpdir(), "erpkit-"));
  if (erp) files = { ".claude/erp-structure.json": "{}", ...files };
  for (const [p, c] of Object.entries(files)) {
    const f = join(root, p);
    mkdirSync(dirname(f), { recursive: true });
    writeFileSync(f, c);
  }
  if (git) {
    spawnSync("git", ["init", "-q"], { cwd: root });
    spawnSync("git", ["-c", "user.email=t@t", "-c", "user.name=t", "add", "-A"], { cwd: root });
    spawnSync("git", ["-c", "user.email=t@t", "-c", "user.name=t", "commit", "-qm", "init", "--allow-empty"], { cwd: root });
  }
  return root;
}
