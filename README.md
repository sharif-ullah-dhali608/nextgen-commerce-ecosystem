# NextGen Commerce Ecosystem (ECE)

Multi-tenant Enterprise Commerce, POS, Inventory & ERP SaaS Modular Monolith built with **Django 5.1 (DRF)**, **PostgreSQL 16 (Row-Level Security)**, **Redis 7**, and **Next.js 15 (TypeScript + Tailwind CSS)**.

## Documentation

- [Enterprise SRS](docs/02-enterprise-srs/srs.md)
- [ADR-001: Modular Monolith](docs/03-system-architecture/adr-001-modular-monolith.md)
- [Implementation Status & Roadmap](docs/07-development-roadmap/implementation-status.md)

## Quick Start

```bash
# 1. Start PostgreSQL, Redis, pgAdmin
docker compose -f docker-compose.local.yml up -d

# 2. Backend (Django 5.1)
cd services/backend
cp .env.example .env
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py test --settings=config.settings.test
python manage.py runserver 0.0.0.0:8000

# 3. Tenant Admin Frontend (port 3000)
cd frontend/nextjs/tenant-admin
cp .env.example .env.local
npm install && npm run dev

# 4. Platform Admin Frontend (port 3001)
cd frontend/nextjs/platform-admin
cp .env.example .env.local
npm install && npm run dev
```
