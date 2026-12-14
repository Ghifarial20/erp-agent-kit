# Pohon Struktur per Stack

Contoh memakai modul `purchasing`; modul lain mengikuti bentuk yang sama. Di setiap repo tambahkan juga `docs/` (adr, specs, design, runbooks), `.github/workflows/`, `docker-compose.yml`, `.env.example`, `CLAUDE.md`.

## Node / TypeScript — NestJS (`apps/api` di monorepo, atau root di repo backend)
```
src/
├── main.ts
├── app.module.ts
├── core/{auth,rbac,tenant,audit-log,numbering,posting}/
├── common/{filters,interceptors,pipes,decorators}/
└── modules/purchasing/
    ├── purchasing.module.ts
    ├── purchase-orders/
    │   ├── purchase-orders.controller.ts
    │   ├── purchase-orders.service.ts
    │   ├── purchase-orders.repository.ts
    │   ├── dto/create-purchase-order.dto.ts
    │   ├── events/purchase-order-approved.event.ts
    │   └── purchase-orders.service.spec.ts
    └── goods-receipts/ …
test/                      # e2e/integrasi API (*.e2e-spec.ts)
prisma/ atau drizzle/      # skema & migrasi (atau packages/db di monorepo)
```

## PHP — Laravel
```
app/
├── Domain/Purchasing/
│   ├── Models/PurchaseOrder.php
│   ├── Actions/ApprovePurchaseOrder.php
│   ├── Policies/PurchaseOrderPolicy.php
│   ├── Events/PurchaseOrderApproved.php
│   └── Enums/PurchaseOrderStatus.php
├── Domain/Core/{Tenancy,Audit,Numbering,Posting}/
├── Http/Controllers/Purchasing/PurchaseOrderController.php
├── Http/Requests/Purchasing/StorePurchaseOrderRequest.php
└── Http/Resources/Purchasing/PurchaseOrderResource.php
database/{migrations,seeders,factories}/
routes/{api.php,web.php}   # atau routes/purchasing.php di-include
resources/js/Pages/Purchasing/   # jika Inertia
tests/{Unit,Feature}/Purchasing/
```

## Python — Django
```
config/{settings/,urls.py,wsgi.py,asgi.py}
apps/
├── core/                  # tenancy, rbac, audit, numbering, posting
└── purchasing/
    ├── models.py          # atau models/ untuk banyak model
    ├── services.py        # aturan bisnis
    ├── selectors.py       # query baca
    ├── api/{serializers.py,views.py,urls.py}
    ├── migrations/
    ├── admin.py
    └── tests/{test_services.py,test_api.py}
templates/purchasing/      # jika server-rendered
```

## Python — FastAPI
```
app/
├── main.py
├── core/{config.py,security.py,db.py,tenancy.py,audit.py}
└── modules/purchasing/{router.py,schemas.py,service.py,repository.py,models.py}
alembic/versions/
tests/purchasing/
```

## Go
```
cmd/api/main.go
internal/
├── core/{auth,rbac,tenant,audit,numbering,posting}/
├── platform/{db,http,config}/
└── purchasing/{handler.go,service.go,repository.go,queries.sql,models.go,service_test.go}
db/migrations/
db/sqlc/                   # kode hasil generate sqlc
```

## Java / Kotlin — Spring Boot
```
src/main/java/com/Ghifarial20/erp/
├── ErpApplication.java
├── core/{auth,rbac,tenant,audit,numbering,posting}/
└── purchasing/
    ├── api/{PurchaseOrderController.java,dto/}
    ├── application/PurchaseOrderService.java
    ├── domain/{PurchaseOrder.java,PurchaseOrderStatus.java,events/}
    └── infrastructure/PurchaseOrderRepository.java
src/main/resources/db/migration/   # Flyway
src/test/java/com/Ghifarial20/erp/purchasing/
```

## C# — .NET
```
src/
├── Erp.Api/               # Program.cs, endpoint registration
├── Erp.Core/              # tenancy, auth, audit, numbering, posting
└── Modules/Purchasing/
    ├── Api/PurchaseOrderEndpoints.cs
    ├── Application/{Commands,Queries,Validators}/
    ├── Domain/{PurchaseOrder.cs,Events/}
    └── Infrastructure/{PurchasingDbContext.cs,Configurations/,Migrations/}
tests/Erp.Modules.Purchasing.Tests/
```

## Frontend — Next.js / React
```
app/(auth)/login/page.tsx
app/(erp)/purchasing/purchase-orders/{page.tsx,[id]/page.tsx,new/page.tsx}
features/purchasing/{components/,hooks/,api/,schemas/,__tests__/}
components/ui/             # design system (shadcn)
lib/{api-client.ts,format.ts,auth.ts}
e2e/purchasing/*.spec.ts
```

## Frontend — Vue / Nuxt
```
pages/purchasing/purchase-orders/{index.vue,[id].vue,new.vue}
features/purchasing/{components/,composables/,api/,schemas/,__tests__/}
components/ui/
e2e/purchasing/
```

## Frontend — Angular
```
src/app/
├── core/{auth,http,layout}/
├── shared/ui/
└── features/purchasing/{purchase-orders/{list,detail,form}/,purchasing.routes.ts,data-access/}
e2e/purchasing/
```

## Repo terpisah
- Repo backend: pohon backend di atas di root + `contracts/openapi.yaml` (sumber kontrak).
- Repo frontend: pohon frontend di root + `src/api/generated/` (klien hasil generate, jangan diedit tangan).
