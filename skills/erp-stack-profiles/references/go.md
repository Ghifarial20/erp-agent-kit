# Profil: Go

| Aspek | Nilai |
|---|---|
| Install / dev | `go mod download` / `go run ./cmd/api` (atau `air` untuk hot reload) |
| Lint | `golangci-lint run`; `go vet ./...` |
| Test | `go test ./... -race`; integrasi dengan `testcontainers-go` (Postgres) |
| Akses data | `sqlc` (SQL → kode bertipe, direkomendasikan), `pgx`, atau GORM/ent |
| Migrasi | `goose` atau `golang-migrate` → `db/migrations/` |
| Transaksi | `pgx`: `tx, _ := pool.Begin(ctx); defer tx.Rollback(ctx); ... tx.Commit(ctx)` — bungkus dalam helper `WithTx` |
| Row lock | `SELECT ... FOR UPDATE` di query sqlc |
| Decimal | `github.com/shopspring/decimal` atau `pgtype.Numeric`; jangan `float64` |
| HTTP | `chi`, `echo`, atau `net/http` + router standar |
| Validasi | `go-playground/validator` |
| RBAC | Middleware permission + `casbin` untuk aturan kompleks |
| Audit log | Tulis di service dalam `tx` yang sama |
| Antrian | `river` (berbasis Postgres) atau `asynq` (Redis) |
| Audit dependency | `govulncheck ./...` |
| Docker | Multi-stage, final `gcr.io/distroless/static` atau `alpine`, non-root |
| Hemat output | `go test ./internal/<modul>/... 2>&1 \| grep -v '^ok'` (hanya paket terdampak; tampilkan yang gagal saja); `golangci-lint run --new-from-rev=HEAD~1` |

Struktur: `internal/<modul>/{handler.go, service.go, repository.go, queries.sql}`; `cmd/api/main.go`. Context (`ctx`) membawa `tenant_id` dan user.
