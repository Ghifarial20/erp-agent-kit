#!/usr/bin/env node
// Team mode guard. Active only while <repo>/.claude/erp-team.json exists with "status": "aktif".
//
//   PreToolUse Write|Edit|MultiEdit|NotebookEdit
//     - writer identified (agent_type matches a teammate's agentType): may write only its own "owns" globs
//     - writer not identified but inside an agent (agent_id present): may write only files owned by some teammate
//     - lead (no agent_id, no agent_type): may write "leadOwns" and teammates' files
//       (lead should not implement — that is a skill rule, not enforced here)
//   TaskCreated   -> subject must start with "[<teammate name>] "
//   TaskCompleted -> an implementation task can't be completed if the teammate's owned files have no changes in git
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

let input;
try {
  input = JSON.parse(readFileSync(0, "utf8"));
} catch {
  process.exit(0);
}
const cwd = resolve(input.cwd ?? process.cwd());

let root = null;
for (let d = cwd; ; d = dirname(d)) {
  if (existsSync(join(d, ".claude", "erp-team.json"))) { root = d; break; }
  if (dirname(d) === d) break;
}
if (!root) process.exit(0);

let team;
try {
  team = JSON.parse(readFileSync(join(root, ".claude", "erp-team.json"), "utf8"));
} catch (e) {
  console.error(`[erp-agent-kit] .claude/erp-team.json tidak valid (${e.message}); penjaga mode tim tidak aktif.`);
  process.exit(0);
}
if (team.status !== "aktif") process.exit(0);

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
const matches = (globs, rel) => (globs ?? []).some((g) => globToRegex(g).test(rel));
const mates = team.teammates ?? [];
const stripPrefix = (t) => String(t ?? "").replace(/^.*:/, "");
const event = input.hook_event_name;

if (event === "PreToolUse") {
  const p = input.tool_input?.file_path ?? input.tool_input?.notebook_path;
  if (!p) process.exit(0);
  const rel = relative(root, resolve(cwd, p)).split("\\").join("/");
  if (rel.startsWith("..")) process.exit(0);
  if (/(^|\/)\.claude\/agent-memory(-local)?\//.test(rel)) process.exit(0); // agent memory: guarded by memory-guard

  const type = stripPrefix(input.agent_type);
  const me = type ? mates.find((m) => m.agentType === type) : null;
  const inAgent = Boolean(input.agent_id || input.agent_type);
  const ownerOf = mates.find((m) => matches(m.owns, rel));

  if (me) {
    if (matches(me.owns, rel)) process.exit(0);
    console.error(
      `[erp-agent-kit] Mode tim: "${rel}" bukan milik teammate "${me.name}"` +
        (ownerOf ? ` (milik "${ownerOf.name}" — kirim pesan ke teammate itu)` : matches(team.leadOwns, rel) ? " (milik lead — minta lead mengubahnya)" : " (tidak ada di plan — minta lead merevisi plan)") +
        `. File milik Anda: ${(me.owns ?? []).join(", ") || "tidak ada (peran hanya membaca)"}.`
    );
    process.exit(2);
  }
  if (inAgent) {
    if (ownerOf) process.exit(0);
    console.error(`[erp-agent-kit] Mode tim: "${rel}" tidak dimiliki teammate mana pun di .claude/erp-team.json. Hanya file dalam plan yang boleh diubah; minta lead merevisi plan bila perlu.`);
    process.exit(2);
  }
  // Lead session.
  if (matches(team.leadOwns, rel) || ownerOf) process.exit(0);
  console.error(`[erp-agent-kit] Mode tim: "${rel}" tidak ada di manifest tim (leadOwns maupun owns teammate). Revisi plan dan manifest dengan persetujuan pengguna, atau set status manifest ke "selesai" bila tim sudah berakhir.`);
  process.exit(2);
}

if (event === "TaskCreated") {
  const subject = String(input.task_subject ?? "");
  const m = /^\[([^\]]+)\]\s+\S/.exec(subject);
  if (m && mates.some((t) => t.name === m[1])) process.exit(0);
  console.error(
    `[erp-agent-kit] Mode tim: subjek tugas harus diawali nama teammate, mis. "[backend] PUR-004 endpoint approve PO". ` +
      `Nama yang tersedia: ${mates.map((t) => t.name).join(", ")}.`
  );
  process.exit(2);
}

if (event === "TaskCompleted") {
  const m = /^\[([^\]]+)\]/.exec(String(input.task_subject ?? ""));
  const mate = m ? mates.find((t) => t.name === m[1]) : null;
  if (!mate || !(mate.owns ?? []).length) process.exit(0); // read-only roles (reviewer, security) or unknown
  // Collect changed files from every git repo involved: the root itself and, in a multi-repo workspace,
  // each nested repo (paths are prefixed with the repo folder so they match manifest globs like "erp-backend/app/**").
  const repos = [];
  if (existsSync(join(root, ".git"))) repos.push("");
  try {
    const ws = JSON.parse(readFileSync(join(root, ".claude", "erp-workspace.json"), "utf8"));
    for (const r of ws.repos ?? []) if (r.path && existsSync(join(root, r.path, ".git"))) repos.push(r.path.replace(/\/$/, ""));
  } catch {
    for (const d of readdirSync(root, { withFileTypes: true }))
      if (d.isDirectory() && !d.name.startsWith(".") && existsSync(join(root, d.name, ".git"))) repos.push(d.name);
  }
  if (!repos.length) process.exit(0); // nothing to check against: don't block
  const baseFor = (repo) => (typeof team.baseRef === "object" && team.baseRef ? team.baseRef[repo || "."] : team.baseRef);
  let changed = [];
  for (const repo of repos) {
    const dir = repo ? join(root, repo) : root;
    const prefix = repo ? `${repo}/` : "";
    try {
      const st = execFileSync("git", ["status", "--porcelain", "--untracked-files=all"], { cwd: dir, encoding: "utf8" })
        .split("\n").filter(Boolean).map((l) => l.slice(3).replace(/^.* -> /, "").replace(/^"|"$/g, ""));
      changed.push(...st.map((f) => prefix + f));
      const base = baseFor(repo);
      if (base && !/^</.test(base)) {
        const committed = execFileSync("git", ["diff", "--name-only", base, "HEAD"], { cwd: dir, encoding: "utf8" }).split("\n").filter(Boolean);
        changed.push(...committed.map((f) => prefix + f));
      }
    } catch {}
  }
  if (changed.some((f) => matches(mate.owns, f))) process.exit(0);
  console.error(
    `[erp-agent-kit] Mode tim: tugas "${input.task_subject}" belum bisa ditandai selesai — tidak ada perubahan pada file milik "${mate.name}". ` +
      `Kerjakan dulu, atau jika tugas ini memang tidak butuh perubahan file, jelaskan ke lead dan minta lead menutupnya.`
  );
  process.exit(2);
}
process.exit(0);
