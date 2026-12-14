# Profil: C# / .NET (ASP.NET Core)

| Aspek | Nilai |
|---|---|
| Build / dev | `dotnet restore` / `dotnet watch --project src/Erp.Api` |
| Lint / analysis | `dotnet format --verify-no-changes`; Roslyn analyzers dengan `TreatWarningsAsErrors` |
| Test | xUnit + FluentAssertions; `WebApplicationFactory` + Testcontainers (Postgres) |
| ORM | Entity Framework Core (Npgsql) atau Dapper |
| Migrasi | `dotnet ef migrations add <Nama>` → folder `Migrations/`; deploy via migration bundle (`dotnet ef migrations bundle`) |
| Transaksi | `await using var tx = await db.Database.BeginTransactionAsync();` atau satu `SaveChangesAsync` per unit kerja |
| Row lock | `FromSqlRaw("... FOR UPDATE")`; optimistic: `[ConcurrencyCheck]`/`xmin` |
| Decimal | `decimal` + `HasPrecision(18,2)` |
| Validasi | FluentValidation atau DataAnnotations |
| RBAC | Policy-based authorization (`[Authorize(Policy = "po.approve")]`) |
| Audit log | `SaveChangesInterceptor` EF Core |
| Multi-tenant | Global query filter EF Core pada `TenantId` |
| Antrian | Hangfire atau MassTransit |
| Audit dependency | `dotnet list package --vulnerable --include-transitive` |
| Docker | `mcr.microsoft.com/dotnet/aspnet:9.0` (chiseled untuk produksi), non-root |
| Hemat output | `dotnet test --filter FullyQualifiedName~<Modul> -v q --nologo`; `dotnet build -v q --nologo -clp:ErrorsOnly` |

Struktur: modular monolith `src/Modules/<Modul>/{Api, Application, Domain, Infrastructure}` atau Clean Architecture per solusi.
