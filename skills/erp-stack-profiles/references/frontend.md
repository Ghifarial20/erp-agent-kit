# Profil Frontend

## SPA / meta-framework
| Aspek | React / Next.js | Vue / Nuxt | Angular | Svelte / SvelteKit |
|---|---|---|---|---|
| Komponen UI | shadcn/ui, Mantine, MUI | PrimeVue, Vuetify, Nuxt UI | Angular Material, PrimeNG | shadcn-svelte, Skeleton |
| Data server | TanStack Query | TanStack Query (Vue) / `useFetch` | HttpClient + signals/RxJS | `load` functions / TanStack Query |
| Tabel besar | TanStack Table, AG Grid | TanStack Table, PrimeVue DataTable, AG Grid | AG Grid, PrimeNG Table | TanStack Table |
| Form + validasi | React Hook Form + Zod | VeeValidate + Zod | Reactive Forms | Superforms + Zod |
| Test komponen | Vitest + Testing Library | Vitest + Vue Test Utils | Jest/Vitest + Angular Testing Library | Vitest + Testing Library |
| Lint / typecheck | ESLint + `tsc` | ESLint + `vue-tsc` | `ng lint` + `tsc` | ESLint + `svelte-check` |

## Server-rendered
| Stack | Catatan |
|---|---|
| Laravel Blade + Livewire / Inertia (React/Vue) | Inertia: berbagi validasi lewat Form Request; Livewire: logika di komponen PHP |
| Django templates + HTMX (+ Alpine.js) | Form Django sebagai validasi; partial template untuk baris tabel |
| ASP.NET Razor Pages / Blazor | Validasi DataAnnotations di server & klien |

## Berlaku di semua stack
- Hemat output: test komponen hanya untuk file terdampak (`vitest related <file>`, `ng test --include <path>`), reporter ringkas (`--reporter=dot`), Playwright `--reporter=line` dan hanya spec modul terkait (`e2e/<modul>`).
- E2E: Playwright (bahasa apa pun backend-nya).
- Format angka/tanggal `id-ID` lewat helper terpusat (`Intl.NumberFormat('id-ID')` atau padanannya di server).
- Token: cookie httpOnly, bukan `localStorage`. Untuk SPA lintas domain, pastikan CSRF & CORS dikonfigurasi.
- Komponen ERP inti yang perlu ada di design system apa pun: DataTable server-side, LineItemsGrid (input baris dengan keyboard), MoneyInput, StatusBadge, ConfirmDialog.
