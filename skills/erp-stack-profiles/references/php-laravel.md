# Profil: PHP / Laravel

| Aspek | Nilai |
|---|---|
| Install / dev | `composer install` / `php artisan serve` (atau Sail/Herd) + `npm run dev` untuk aset |
| Lint / static analysis | Laravel Pint (`./vendor/bin/pint --test`) / Larastan (`./vendor/bin/phpstan analyse`) |
| Test | Pest atau PHPUnit (`php artisan test`); database test dengan trait `RefreshDatabase` pada Postgres/MySQL nyata |
| E2E | Laravel Dusk atau Playwright |
| ORM | Eloquent |
| Migrasi | `php artisan make:migration` → `database/migrations/`; jalankan `php artisan migrate` |
| Transaksi | `DB::transaction(function () { ... })` |
| Row lock | `->lockForUpdate()` |
| Decimal | Kolom `decimal(18,2)`; cast `'decimal:2'`; hitung dengan `brick/math` (`BigDecimal`), bukan float |
| Validasi | Form Request (`php artisan make:request`) |
| RBAC | Policies + Gates; `spatie/laravel-permission` untuk permission granular |
| Audit log | Observer model atau `owen-it/laravel-auditing` / `spatie/laravel-activitylog` |
| Multi-tenant | Global scope `tenant_id` atau `stancl/tenancy` |
| Antrian | Laravel Queue (Redis) + Horizon |
| Audit dependency | `composer audit` |
| Docker | `php:8.x-fpm-alpine` + nginx, atau FrankenPHP/Octane |
| Hemat output | `php artisan test --compact --filter=<Kelas atau Modul>` atau `./vendor/bin/pest --compact tests/Feature/<Modul>`; `pint --test -q`; `phpstan analyse --no-progress --error-format=raw` |

Struktur modul: `app/Domain/<Modul>/{Models, Actions, Policies, Events}` + `app/Http/Controllers/<Modul>`, atau `nwidart/laravel-modules` untuk modul terpisah. Hindari mass assignment: definisikan `$fillable` eksplisit.
