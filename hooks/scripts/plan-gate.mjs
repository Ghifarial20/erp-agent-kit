#!/usr/bin/env node
// Plan gate: in an ERP project, nothing may be changed until the user approves a plan for the current prompt.
//
//   UserPromptSubmit                    -> every new prompt resets to "planning", except an approval of a
//                                          pending plan ("setuju", "lanjut", ...) or "tanpa plan"; injects the workflow
//   PostToolUse Write|Edit (docs/plans) -> a plan was written: "plan_pending"
//   PreToolUse  Write|Edit|MultiEdit|NotebookEdit -> blocked unless "approved" (plan files are always allowed)
//   PreToolUse  Bash                    -> mutating commands blocked unless "approved"
//
// Active only in ERP projects (.claude/erp-structure.json, or CLAUDE.md mentioning erp-agent-kit),
// or everywhere with ERP_PLAN_GATE=1. Disable with ERP_PLAN_GATE=0.
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";

let input;
try {
  input = JSON.parse(readFileSync(0, "utf8"));
} catch {
  process.exit(0);
}
if (process.env.ERP_PLAN_GATE === "0") process.exit(0);

const cwd = resolve(input.cwd ?? process.cwd());
function findErpRoot(start) {
  // A multi-repo workspace (.claude/erp-workspace.json in an ancestor) always wins, so plans/PRD stay in one place
  // even when the shell has cd'ed into one of the repos.
  for (let d = start; ; d = dirname(d)) {
    if (existsSync(join(d, ".claude", "erp-workspace.json"))) return d;
    if (dirname(d) === d) break;
  }
  let dir = start;
  while (true) {
    if (existsSync(join(dir, ".claude", "erp-structure.json"))) return dir;
    const md = join(dir, "CLAUDE.md");
    if (existsSync(md) && /erp-agent-kit/.test(readFileSync(md, "utf8"))) return dir;
    const up = dirname(dir);
    if (up === dir) return null;
    dir = up;
  }
}
const root = findErpRoot(cwd) ?? (process.env.ERP_PLAN_GATE === "1" ? cwd : null);
if (!root) process.exit(0);

const dir = join(tmpdir(), "erp-agent-kit-plan");
const session = String(input.session_id ?? "nosession").replace(/[^\w.-]/g, "_");
const stateFile = join(dir, `${session}.json`);
// No state yet = this session never saw a prompt inside the ERP project (e.g. /erp-scaffold-repo just created it):
// don't gate mid-task; the gate starts with the next prompt.
const load = () => { try { return JSON.parse(readFileSync(stateFile, "utf8")); } catch { return { state: "approved", untracked: true }; } };
const save = (s) => { mkdirSync(dir, { recursive: true }); writeFileSync(stateFile, JSON.stringify(s)); };

const isPlanPath = (p) => {
  if (!p) return false;
  const rel = relative(root, resolve(cwd, p)).split("\\").join("/");
  return /^docs\/plans\/[^/]+\.md$/.test(rel);
};

const STATUS_RE = /(\*\*Status\*\*:\s*)([^<\n]+)/;
function planStatus(rel) {
  try { return (STATUS_RE.exec(readFileSync(join(root, rel), "utf8"))?.[2] ?? "").trim().toLowerCase(); } catch { return ""; }
}
function setPlanStatus(rel, value) {
  try {
    const f = join(root, rel);
    let s = readFileSync(f, "utf8");
    if (!STATUS_RE.test(s)) return;
    s = s.replace(STATUS_RE, `$1${value} `);
    if (value === "disetujui") {
      const line = `- ${new Date().toISOString().slice(0, 10)}: disetujui pengguna (dicatat oleh hook)`;
      s = /## Riwayat revisi/.test(s) ? s.replace(/(## Riwayat revisi\n)/, `$1${line}\n`) : `${s}\n## Riwayat revisi\n${line}\n`;
    }
    writeFileSync(f, s);
  } catch {}
}

// PRD (docs/prd/**) is maintained by skill erp-prd: imported from the user's own document or merged after an approved plan.
const isPrdPath = (p) => {
  if (!p) return false;
  const rel = relative(root, resolve(cwd, p)).split("\\").join("/");
  return /^docs\/prd\//.test(rel);
};

// Change requests (docs/changes/CR-*.md) are planning documents too; the user's reply decides them (recorded here).
const isChangePath = (p) => {
  if (!p) return false;
  const rel = relative(root, resolve(cwd, p)).split("\\").join("/");
  return /^docs\/changes\/[^/]+\.md$/.test(rel);
};
const readDoc = (rel) => { try { return readFileSync(join(root, rel), "utf8"); } catch { return ""; } };
// References a plan carries: PRD requirement IDs (PUR-001), change requests (CR-0001), or "non-fungsional".
function planRefs(rel) {
  const text = readDoc(rel).replace(/\{\{[^}]*\}\}/g, "").replace(/<!--[\s\S]*?-->/g, "");
  const crs = [...new Set(text.match(/\bCR-\d{4}\b/g) ?? [])];
  const prd = [...new Set(text.match(/\b(?!CR-)[A-Z]{2,5}-\d{3}\b/g) ?? [])];
  const nonFunctional = /\*\*Klasifikasi\*\*:\s*non-fungsional/i.test(text);
  return { crs, prd, nonFunctional };
}
const crFile = (id) => {
  try { const f = readdirSync(join(root, "docs", "changes")).find((n) => n.startsWith(`${id}-`) || n === `${id}.md`); return f ? `docs/changes/${f}` : null; } catch { return null; }
};
function decideCr(id, value) {
  const rel = crFile(id);
  if (!rel) return;
  try {
    let s = readDoc(rel);
    if (!STATUS_RE.test(s)) return;
    s = s.replace(STATUS_RE, `$1${value} `);
    const line = `- ${new Date().toISOString().slice(0, 10)}: ${value} oleh pengguna (pemilik produk) — dicatat oleh hook`;
    s = /## Keputusan\n/.test(s) ? s.replace(/(## Keputusan\n)/, `$1${line}\n`) : `${s}\n## Keputusan\n${line}\n`;
    writeFileSync(join(root, rel), s);
  } catch {}
}
function logSkip(prompt) {
  try {
    const dir = join(root, "docs", "changes");
    mkdirSync(dir, { recursive: true });
    const f = join(dir, "tanpa-plan.md");
    const head = existsSync(f) ? "" : "# Perubahan tanpa plan\n\nDicatat otomatis. Perubahan perilaku di sini wajib punya CR (lihat skill erp-change).\n\n";
    const ts = new Date().toISOString().slice(0, 16).replace("T", " ");
    const hot = /\bhotfix\b/i.test(prompt) ? " [HOTFIX — CR wajib menyusul]" : "";
    appendFileSync(f, `${head}- ${ts}${hot}: ${prompt.replace(/\s+/g, " ").slice(0, 160)}\n`);
  } catch {}
}

const event = input.hook_event_name;
let st = load();
// Team mode: a split-pane teammate is its own session and has no gate state yet. It may only change files
// while the team manifest is active and its plan has been approved by the user (status recorded by this hook).
if (st.untracked) {
  try {
    const team = JSON.parse(readFileSync(join(root, ".claude", "erp-team.json"), "utf8"));
    if (team.status === "aktif") {
      st = planStatus(team.plan) === "disetujui"
        ? { state: "approved", plan: team.plan, team: true }
        : { state: "planning", plan: team.plan, team: true };
    }
  } catch {}
}

if (event === "UserPromptSubmit") {
  const prompt = String(input.prompt ?? "").trim();
  const skip = /\b(tanpa\s+plan|skip\s+plan|no\s+plan|langsung\s+(saja|aja|kerjakan|eksekusi|ubah))\b/i.test(prompt);
  const approvalWord = /^(ya|iya|y|ok|oke|okay|sip|setuju|disetujui|approve|approved|lanjut|lanjutkan|gas|jalankan|eksekusi|kerjakan|go|lgtm|mantap)\b/i.test(prompt);
  const hasChange = /\b(tapi|tetapi|namun|kecuali|ubah|ganti|tambah|tambahkan|hapus|kurangi|revisi|but|except|change)\b/i.test(prompt);
  const approval = approvalWord && !hasChange && prompt.length <= 80;

  // "/erp-resume docs/plans/x.md" (or "lanjutkan plan docs/plans/x.md") resumes a plan the user approved earlier.
  const resumeMatch = /(\/erp-resume|lanjutkan\s+plan|resume)\b[^\n]*?(docs\/plans\/[^\s"'`]+\.md)/i.exec(prompt);
  const decision = /^(tunda|ditunda|tolak|ditolak)\b/i.exec(prompt)?.[1].toLowerCase();
  let next;
  let note = "";
  if (resumeMatch && planStatus(resumeMatch[2]) === "disetujui") next = { state: "approved", plan: resumeMatch[2] };
  else if (skip) { next = { state: "approved", plan: null, skipped: true }; logSkip(prompt); }
  else if (decision && (st.state === "plan_pending" || st.state === "cr_pending")) {
    // "tunda" / "tolak": the user's decision on the pending change request (and its plan).
    const value = decision.startsWith("tun") || decision.startsWith("ditun") ? "ditunda" : "ditolak";
    const crs = st.plan ? planRefs(st.plan).crs : [];
    for (const id of new Set([...crs, ...(st.cr ? [st.cr] : [])])) decideCr(id, value);
    if (st.plan) setPlanStatus(st.plan, "dibatalkan");
    next = { state: "planning", plan: null };
    note = ` Keputusan pengguna: CR ${value}${st.plan ? ", plan dibatalkan" : ""}. Jangan mengerjakannya; ${value === "ditunda" ? "CR masuk backlog (lihat /erp-change)." : "catat alasannya di CR bila pengguna menyebutkannya."}`;
  } else if (approval && st.state === "cr_pending") {
    decideCr(st.cr, "disetujui");
    next = { state: "planning", plan: null };
    note = ` CR ${st.cr} DISETUJUI pengguna. Perbarui PRD dulu (erp-prd update --cr ${st.cr}), lalu tulis plan yang merujuk ${st.cr} dan minta persetujuan.`;
  } else if (approval && st.state === "plan_pending") {
    const refs = planRefs(st.plan);
    const blockedCr = refs.crs.find((id) => ["ditolak", "ditunda"].includes(planStatus(crFile(id) ?? "")));
    if (!refs.crs.length && !refs.prd.length && !refs.nonFunctional) {
      next = { ...st };
      note = ` Persetujuan BELUM berlaku: plan ${st.plan} tidak merujuk ID kebutuhan PRD (mis. PUR-001), CR (mis. CR-0001), atau berklasifikasi non-fungsional. Lengkapi bagian Rujukan (gunakan skill erp-change jika ini di luar dokumen), lalu minta persetujuan lagi.`;
    } else if (blockedCr) {
      next = { ...st };
      note = ` Persetujuan BELUM berlaku: plan merujuk ${blockedCr} yang berstatus ${planStatus(crFile(blockedCr))}. Tanyakan ke pengguna apakah CR itu mau dibuka kembali.`;
    } else {
      next = { ...st, state: "approved" };
      // The hook (not Claude) records the user's approval in the plan and in every change request it carries.
      setPlanStatus(st.plan, "disetujui");
      for (const id of refs.crs) if (!["disetujui", "selesai"].includes(planStatus(crFile(id) ?? ""))) decideCr(id, "disetujui");
      if (refs.crs.length) note = ` CR ${refs.crs.join(", ")} ikut disetujui. Perbarui PRD untuk CR tersebut SEBELUM mengubah kode (hook memeriksanya).`;
    }
  } else if (approval && st.state === "approved" && !st.untracked) next = { ...st, state: "approved" };
  else next = { state: "planning", plan: st.untracked ? null : st.plan ?? null };
  save(next);

  const status = {
    approved: next.skipped
      ? "Pengguna meminta tanpa plan untuk prompt ini (dicatat di docs/changes/tanpa-plan.md). Hanya untuk perubahan TANPA perubahan perilaku (typo, teks, refactor murni). " +
        "Jika ternyata mengubah perilaku fitur, berhenti dan buat CR singkat dengan skill erp-change. Untuk hotfix darurat, kerjakan lalu tulis CR-nya di sesi ini. Jangan berasumsi."
      : `Plan DISETUJUI (${next.plan ?? "lihat docs/plans/"}). Kerjakan persis sesuai plan; jika harus menyimpang, berhenti dan minta persetujuan ulang.`,
    planning:
      "Prompt baru: perubahan file TERKUNCI sampai pengguna menyetujui plan. " +
      "Jika ini pertanyaan informasi, jawab saja tanpa mengubah apa pun. " +
      "Jika ini permintaan perubahan (pernyataan atau pertanyaan), klasifikasikan dulu terhadap PRD/BRD/desain " +
      "(tercakup / klarifikasi / bug / di luar dokumen → skill erp-change untuk CR), gunakan skill grill-me untuk memahami maksud pengguna, " +
      "lalu skill erp-plan untuk menulis plan di docs/plans/ dan meminta persetujuan. Jangan berasumsi. " +
      "Di proyek ini jangan memakai skill brainstorming/writing-plans dari Superpowers (sudah digantikan grill-me & erp-plan).",
  }[next.state];
  console.log(
    JSON.stringify({
      hookSpecificOutput: { hookEventName: "UserPromptSubmit", additionalContext: `[erp-agent-kit] ${status}${note}` },
    })
  );
  process.exit(0);
}

if (event === "PostToolUse" && ["Write", "Edit", "MultiEdit"].includes(input.tool_name)) {
  const p = input.tool_input?.file_path;
  if (isPlanPath(p) && st.state !== "approved") {
    const rel = relative(root, resolve(cwd, p));
    save({ state: "plan_pending", plan: rel });
    // Only the user's reply can approve: a plan written as "disetujui" by Claude is reset.
    if (planStatus(rel) === "disetujui") setPlanStatus(rel, "menunggu persetujuan");
  }
  if (isChangePath(p) && /\/CR-\d{4}/.test(p)) {
    const rel = relative(root, resolve(cwd, p)).split("\\").join("/");
    const id = /CR-\d{4}/.exec(rel)[0];
    // Only the user's reply decides a CR: a CR written as decided by Claude goes back to pending.
    if (["disetujui", "ditolak", "ditunda"].includes(planStatus(rel)) && st.state !== "approved") {
      try { writeFileSync(join(root, rel), readDoc(rel).replace(STATUS_RE, "$1menunggu keputusan ")); } catch {}
    }
    if (st.state !== "approved" && st.state !== "plan_pending") save({ state: "cr_pending", cr: id, plan: null });
    else if (st.state === "plan_pending") save({ ...st, cr: id });
  }
  process.exit(0);
}

// G: an approved plan that carries change requests may only touch code after the PRD records those CRs.
if (event === "PreToolUse" && st.state === "approved" && st.plan && ["Write", "Edit", "MultiEdit", "NotebookEdit"].includes(input.tool_name)) {
  const p = input.tool_input?.file_path ?? input.tool_input?.notebook_path;
  const docLike = isPlanPath(p) || isPrdPath(p) || isChangePath(p) || /\/\.claude\//.test(resolve(cwd, p ?? "").split("\\").join("/"));
  const prdIndex = readDoc("docs/prd/README.md");
  if (p && !docLike && prdIndex) {
    const prdText = prdIndex + (() => { try { return readdirSync(join(root, "docs", "prd")).filter((f) => f.endsWith(".md")).map((f) => readDoc(`docs/prd/${f}`)).join("\n"); } catch { return ""; } })();
    const missing = planRefs(st.plan).crs.filter((id) => !prdText.includes(id));
    if (missing.length) {
      console.error(`[erp-agent-kit] Diblokir: dokumen dulu, kode kemudian. PRD belum mencatat ${missing.join(", ")}. Jalankan erp-prd update --cr ${missing[0]} (tambah/ubah kebutuhan, naikkan versi, catat di Riwayat), lalu lanjutkan.`);
      process.exit(2);
    }
  }
}

if (event !== "PreToolUse" || st.state === "approved") process.exit(0);

const deny = (what) => {
  console.error(
    `[erp-agent-kit] Diblokir: ${what} sebelum pengguna menyetujui plan untuk prompt ini. ` +
      `Alur wajib: pahami prompt (skill grill-me jika ada yang belum jelas) → tulis plan di docs/plans/ (skill erp-plan) → ` +
      `minta pengguna membalas "setuju". Jangan berasumsi dan jangan mencoba jalan lain untuk mengubah file. ` +
      `(Yang boleh ditulis sebelum persetujuan: docs/plans/, docs/prd/, docs/changes/, dan memori agent.)` +
      (st.state === "plan_pending" ? ` Plan ${st.plan} sudah ditulis dan sedang menunggu persetujuan pengguna.` : "")
  );
  process.exit(2);
};

if (["Write", "Edit", "MultiEdit", "NotebookEdit"].includes(input.tool_name)) {
  const p = input.tool_input?.file_path ?? input.tool_input?.notebook_path;
  if (isPlanPath(p) || isPrdPath(p) || isChangePath(p)) process.exit(0); // plans, PRD & CRs are planning documents, writable before approval
  if (/\/\.claude\/agent-memory(-local)?\//.test(resolve(cwd, p).split("\\").join("/"))) process.exit(0); // agent memory (guarded by memory-guard)
  deny(`mengubah ${p ?? "file"}`);
}

if (input.tool_name === "Bash") {
  const cmd = String(input.tool_input?.command ?? "");
  const mutating = [
    /\bgit\s+(commit|push|merge|rebase|reset|cherry-pick|revert|am|apply|stash|tag|mv|rm|switch\s+-c|checkout\s+(-b|--\s|\S+\s+--))/,
    /\b(npm|pnpm|yarn|bun)\s+(add|install|i|remove|rm|uninstall|update|up|upgrade|dlx|create)\b/,
    /\bnpx\s+(create-|@nestjs\/cli|nuxi|sv\s+create|prisma\s+(migrate|db\s+push)|drizzle-kit\s+(generate|push|migrate))/,
    /\bcomposer\s+(require|install|update|remove|create-project)\b/,
    /\b(pip|pip3)\s+install\b|\buv\s+(add|remove|sync|pip\s+install)\b|\bpoetry\s+(add|remove|install)\b/,
    /\bgo\s+(get|mod\s+tidy)\b|\bdotnet\s+(add|new|remove|ef\s+(migrations|database))\b|\bcargo\s+(add|remove)\b/,
    /\bartisan\s+(make:|migrate|db:seed|vendor:publish|install:)/,
    /\bmanage\.py\s+(migrate|makemigrations|startapp|loaddata)\b|\balembic\s+(upgrade|downgrade|revision)\b/,
    /\bprisma\s+(migrate|db\s+push)\b|\bdrizzle-kit\s+(generate|push|migrate)\b|\bflyway\s+migrate\b|\bgoose\b[^\n]*\bup\b/,
    /\b(mkdir|touch|rm|rmdir|mv|cp|ln|chmod|chown|truncate|patch)\s/,
    /\bsed\s+(-[a-zA-Z]*i|--in-place)|\bperl\s+-[a-zA-Z]*i|\btee\s/,
    /(^|[^0-9&>])>{1,2}\s*(?!&|\/dev\/null)[^\s|&;]/, // shell redirection into a file
  ];
  // Saving the user's original PRD document: a single mkdir/cp/pandoc whose target is docs/prd/ (no command chaining).
  const prdCopy = /^\s*(mkdir\s+-p\s+["']?\S*docs\/prd\/?\S*|cp\s+(-\w+\s+)*(["'][^"']+["']|\S+)\s+["']?\S*docs\/prd\/\S*|pandoc\s[^;&|<>]*-o\s+["']?\S*docs\/prd\/\S*)\s*$/;
  if (prdCopy.test(cmd) && !/[;&|`$]|>/.test(cmd.replace(/["'][^"']*["']/g, "")) && !/(^|[\s\/"'])\.env\b|\.(pem|key|p12|pfx)\b/i.test(cmd)) process.exit(0);
  if (mutating.some((re) => re.test(cmd))) deny(`menjalankan perintah yang mengubah repo (\`${cmd.slice(0, 80)}\`)`);
}
process.exit(0);
