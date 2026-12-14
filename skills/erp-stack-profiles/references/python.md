# Profil: Python (Django / Django REST Framework, FastAPI)

| Aspek | Django / DRF | FastAPI |
|---|---|---|
| Install / dev | `uv sync` (atau poetry/pip) / `python manage.py runserver` | `uv sync` / `uvicorn app.main:app --reload` |
| Lint / typecheck | `ruff check` + `ruff format --check` / `mypy` (django-stubs) | `ruff` / `mypy` atau `pyright` |
| Test | `pytest` + `pytest-django`, factory_boy | `pytest` + `httpx.AsyncClient`, Postgres nyata |
| ORM | Django ORM | SQLAlchemy 2.x |
| Migrasi | `makemigrations` → `<app>/migrations/`; `migrate` | Alembic: `alembic revision --autogenerate` → `alembic/versions/` |
| Transaksi | `with transaction.atomic():` | `async with session.begin():` |
| Row lock | `.select_for_update()` | `.with_for_update()` |
| Decimal | `DecimalField(max_digits=18, decimal_places=2)` + `decimal.Decimal` | `Numeric(18,2)` + `Decimal`; Pydantic `condecimal` |
| Validasi | DRF Serializers | Pydantic models |
| RBAC | Django permissions/groups + `django-guardian` atau DRF permission classes | Dependency `Depends(require_permission("po.approve"))` |
| Audit log | `django-simple-history` / `django-auditlog` | Event listener SQLAlchemy atau tabel audit eksplisit |
| Antrian | Celery atau Dramatiq (Redis) | Celery/arq |
| Audit dependency | `pip-audit` | `pip-audit` |
| Docker | `python:3.13-slim` + gunicorn/uvicorn, user non-root | sama |
| Hemat output | `pytest -q -x --no-header -p no:warnings apps/<modul>/tests` (hanya modul terdampak); `ruff check --output-format=concise`; `mypy --no-error-summary` | sama, path `tests/<modul>` |

Struktur: satu Django app per modul ERP (`purchasing/`, `inventory/`), logika bisnis di `services.py`, bukan di view atau `save()` model. Jangan pernah memakai `float` untuk uang.
