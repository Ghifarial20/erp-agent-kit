#!/usr/bin/env node
// Blocks destructive shell commands that can lose ERP data or history.
import { readFileSync } from "node:fs";

let input;
try {
  input = JSON.parse(readFileSync(0, "utf8"));
} catch {
  process.exit(0);
}

const cmd = String(input?.tool_input?.command ?? "");

const rules = [
  [/git\s+push\b[^\n]*(--force\b|\s-f\b)(?!-with-lease)/, "force push ke remote"],
  [/git\s+reset\s+--hard/, "git reset --hard (membuang perubahan)"],
  [/\bDROP\s+(DATABASE|SCHEMA|TABLE)\b/i, "DROP DATABASE/SCHEMA/TABLE"],
  [/\bTRUNCATE\b/i, "TRUNCATE tabel"],
  [/prisma\s+migrate\s+reset|drizzle-kit\s+drop/, "reset database (Prisma/Drizzle)"],
  [/artisan\s+(migrate:(fresh|reset|refresh)|db:wipe)/, "reset database (Laravel)"],
  [/manage\.py\s+(flush|reset_db)|alembic\s+downgrade\s+base/, "reset database (Django/Alembic)"],
  [/\bgoose\b[^\n]*\breset\b|\bmigrate\b[^\n]*\sdrop\b/, "reset database (goose/golang-migrate)"],
  [/\bflyway\b[^\n]*\bclean\b|liquibase[^\n]*\bdropAll\b/, "reset database (Flyway/Liquibase)"],
  [/dotnet\s+ef\s+database\s+drop/, "drop database (EF Core)"],
  [/\b(rails|rake)\s+db:(drop|reset|schema:load)/, "reset database (Rails)"],
  [/docker\s+(compose\s+down|volume\s+rm)[^\n]*(-v\b|--volumes\b|volume\s+rm)/, "menghapus volume Docker (data DB)"],
  [/rm\s+-rf?\s+(\/|~|\.\s*$|\*)/, "rm -rf pada path berbahaya"],
];

for (const [re, label] of rules) {
  if (re.test(cmd)) {
    console.error(
      `[erp-agent-kit] Diblokir: perintah ini melakukan ${label}. Jelaskan alasannya ke pengguna dan minta mereka menjalankannya sendiri jika memang perlu.`
    );
    process.exit(2);
  }
}

process.exit(0);
