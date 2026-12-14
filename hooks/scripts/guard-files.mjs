#!/usr/bin/env node
// Blocks edits to secret files and to migration files that already exist.
// Exit code 2 = block the tool call; stderr is shown to Claude.
import { existsSync, readFileSync } from "node:fs";
import { basename } from "node:path";

let input;
try {
  input = JSON.parse(readFileSync(0, "utf8"));
} catch {
  process.exit(0); // never break the session on malformed input
}

const filePath = input?.tool_input?.file_path ?? "";
if (!filePath) process.exit(0);

const name = basename(filePath);
const norm = filePath.replaceAll("\\", "/");

const isEnvFile = /^\.env(\..+)?$/.test(name) && !/\.(example|sample|template)$/.test(name);
const isKeyFile = /\.(pem|key|p12|pfx)$/i.test(name);

if (isEnvFile || isKeyFile) {
  console.error(
    `[erp-agent-kit] Diblokir: ${name} berisi rahasia. Ubah .env.example, lalu minta pengguna mengisi nilai asli sendiri.`
  );
  process.exit(2);
}

// Migration folders across stacks: Prisma/Laravel/Django/goose/EF Core (Migrations),
// Flyway (db/migration), Rails (db/migrate), Alembic (alembic/versions), Drizzle (drizzle/NNNN_*.sql).
const isMigration =
  (/\/(migrations?|db\/migrate|alembic\/versions)\//i.test(norm) || /\/drizzle\/\d+_[^/]*\.sql$/.test(norm)) &&
  !/\/(node_modules|vendor|\.venv|site-packages)\//.test(norm);
if (isMigration && existsSync(filePath)) {
  console.error(
    `[erp-agent-kit] Diblokir: ${norm} adalah migrasi yang sudah ada. Jangan edit migrasi lama — buat migrasi baru. ` +
      `Jika migrasi ini benar-benar belum pernah dijalankan di mana pun, minta pengguna mengizinkan secara eksplisit.`
  );
  process.exit(2);
}

process.exit(0);
