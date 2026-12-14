#!/usr/bin/env node
// SessionStart (startup/resume/clear/compact): gives every new session the project's PRD summary,
// so agents plan against the existing PRD instead of starting from nothing.
// Injects only docs/prd/README.md's "Ringkasan" + "Modul" sections (capped), not the module files — those are read on demand.
// Only active in ERP projects. ERP_PRD_CONTEXT=0 disables.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

if (process.env.ERP_PRD_CONTEXT === "0") process.exit(0);
let input;
try {
  input = JSON.parse(readFileSync(0, "utf8"));
} catch {
  process.exit(0);
}

let root = null;
// Multi-repo workspace wins (see plan-gate.mjs).
for (let w = resolve(input.cwd ?? process.cwd()); ; w = dirname(w)) {
  if (existsSync(join(w, ".claude", "erp-workspace.json"))) { root = w; break; }
  if (dirname(w) === w) break;
}
for (let d = resolve(input.cwd ?? process.cwd()); !root; d = dirname(d)) {
  if (existsSync(join(d, ".claude", "erp-structure.json"))) { root = d; break; }
  const md = join(d, "CLAUDE.md");
  if (existsSync(md) && /erp-agent-kit/.test(readFileSync(md, "utf8"))) { root = d; break; }
  if (dirname(d) === d) break;
}
if (!root) process.exit(0);

const out = (text) => {
  console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: text } }));
  process.exit(0);
};

const index = join(root, "docs", "prd", "README.md");
if (!existsSync(index)) {
  out(
    "[erp-agent-kit] Proyek ini belum punya PRD (docs/prd/). Jika pengguna memberikan dokumen kebutuhan, simpan dengan skill erp-prd import; " +
      "jika proyek sudah berjalan, tawarkan erp-prd init. Jangan membuat PRD tanpa diminta."
  );
}

const text = readFileSync(index, "utf8");
const section = (name) => {
  const m = new RegExp(`^## ${name}[^\\n]*\\n([\\s\\S]*?)(?=^## |$(?![\\s\\S]))`, "m").exec(text);
  return m ? m[1].trim() : "";
};
const header = text.split("\n").slice(0, 3).filter(Boolean).join(" · ");
const parts = [section("Ringkasan"), section("Modul"), section("Aturan lintas modul")].filter(Boolean).join("\n\n");
const lines = parts.split("\n");
const MAX = Number(process.env.ERP_PRD_CONTEXT_LINES) || 40;
const body = lines.length > MAX ? `${lines.slice(0, MAX).join("\n")}\n… (selengkapnya di docs/prd/README.md)` : parts;

out(
  `[erp-agent-kit] PRD proyek (sumber kebenaran kebutuhan): ${header}\n${body}\n\n` +
    "Gunakan PRD ini sebagai referensi: sebelum grill-me/erp-plan, baca file modul terkait di docs/prd/<modul>.md (hanya yang relevan) " +
    "dan periksa konflik dengan erp-prd check. Setelah plan selesai, gabungkan ke PRD dengan erp-prd update. Rujuk kebutuhan dengan ID-nya (mis. PUR-001)."
);
