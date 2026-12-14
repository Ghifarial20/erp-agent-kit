#!/usr/bin/env node
// Summarises <repo>/.claude/erp-usage.jsonl: where tool results spent context, by agent / tool / target.
// Usage: node token-report.mjs [repoRoot] [--days N] [--session ID]
// Tokens are estimated as characters / 4 (rough; good enough to rank waste).
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const root = resolve(args.find((a, i) => !a.startsWith("--") && !args[i - 1]?.startsWith("--")) ?? process.cwd());
const log = join(root, ".claude", "erp-usage.jsonl");
if (!existsSync(log)) {
  console.log("Belum ada data penggunaan (.claude/erp-usage.jsonl). Data terkumpul otomatis saat agent bekerja di proyek ini.");
  process.exit(0);
}
const days = Number(opt("--days")) || 7;
const session = opt("--session");
const since = Date.now() - days * 86_400_000;

const rows = readFileSync(log, "utf8").split("\n").filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } })
  .filter((r) => r && Date.parse(r.ts) >= since && (!session || r.session === session));
if (!rows.length) { console.log(`Tidak ada data dalam ${days} hari terakhir.`); process.exit(0); }

const tok = (c) => Math.round(c / 4);
const fmt = (n) => n.toLocaleString("id-ID");
const group = (key) => {
  const m = new Map();
  for (const r of rows) { const k = key(r); const g = m.get(k) ?? { calls: 0, chars: 0 }; g.calls++; g.chars += r.chars; m.set(k, g); }
  return [...m.entries()].sort((a, b) => b[1].chars - a[1].chars);
};
const total = rows.reduce((s, r) => s + r.chars, 0);
const table = (title, entries, n = 10) => {
  console.log(`\n## ${title}`);
  console.log("| | Panggilan | ~Token | % |\n|---|---|---|---|");
  for (const [k, g] of entries.slice(0, n)) console.log(`| ${k} | ${g.calls} | ${fmt(tok(g.chars))} | ${((g.chars / total) * 100).toFixed(1)} |`);
};

console.log(`# Laporan penggunaan token (${days} hari terakhir${session ? `, sesi ${session}` : ""})`);
console.log(`Total hasil tool: ~${fmt(tok(total))} token dari ${fmt(rows.length)} panggilan.`);
table("Per agent", group((r) => r.agent));
table("Per tool", group((r) => r.tool));
table("Target terbesar (file/perintah)", group((r) => `${r.tool}: ${r.target}`), 15);

// Same file read more than once by the same agent in the same session = possible waste.
const rereads = group((r) => (r.tool === "Read" ? `${r.agent} → ${r.target}` : null)).filter(([k, g]) => k !== null && g.calls > 1);
if (rereads.length) table("File yang dibaca lebih dari sekali (agent → file)", rereads, 10);

const md = join(root, "CLAUDE.md");
if (existsSync(md)) {
  const n = readFileSync(md, "utf8").split("\n").length;
  console.log(`\nCLAUDE.md: ${n} baris${n > 100 ? " — melebihi target 100 baris; file ini dimuat di setiap sesi, pindahkan detail ke docs/." : " (OK)."}`);
}
