# Profil: Node.js / TypeScript (NestJS, Express, Fastify, Hono)

| Aspek | Nilai |
|---|---|
| Install / dev | `pnpm install` / `pnpm dev` (ikuti lockfile: pnpm, npm, yarn, atau bun) |
| Lint / typecheck | `pnpm lint` (ESLint/Biome) / `pnpm typecheck` (`tsc --noEmit`) |
| Test | Vitest atau Jest; integrasi API dengan Supertest + Postgres nyata (Testcontainers atau service CI) |
| ORM | Prisma, Drizzle, TypeORM, MikroORM, atau Kysely |
| Migrasi | Prisma: `prisma migrate dev --name x` (`prisma/migrations/`); Drizzle: `drizzle-kit generate` (`drizzle/`); TypeORM: `migration:generate` |
| Transaksi | Prisma `$transaction(async tx => ...)`; Drizzle `db.transaction()`; TypeORM `dataSource.transaction()` |
| Row lock | Prisma: `$queryRaw` dengan `FOR UPDATE`; Drizzle/Kysely: `.for('update')` |
| Decimal | `Prisma.Decimal` / `decimal.js` / `big.js`; jangan `number` untuk uang |
| Validasi | NestJS `class-validator` atau Zod (`nestjs-zod`); Express/Hono: Zod |
| RBAC | NestJS Guards + decorator `@RequirePermission('po.approve')`; Express: middleware; CASL untuk aturan kompleks |
| Audit log | Interceptor/middleware + tulis dalam transaksi yang sama |
| Antrian | BullMQ (Redis) |
| Audit dependency | `pnpm audit --prod` |
| Docker | `node:22-alpine` multi-stage, jalankan sebagai user non-root |
| Hemat output | `vitest run --reporter=dot` / `vitest related <file>` (hanya test terdampak), `jest --silent --onlyChanged`; `tsc --noEmit --pretty false`; `eslint --quiet`; `turbo run test --filter=...[HEAD^1] --output-logs=errors-only` |

Struktur modul NestJS: `src/modules/<modul>/{<modul>.controller.ts, <modul>.service.ts, <modul>.repository.ts, dto/, events/, *.spec.ts}`.
