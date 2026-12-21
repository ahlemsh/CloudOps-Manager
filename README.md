# CloudOps Manager

**Centralized infrastructure management for modern ops teams.**

![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)
![Status: Completed](https://img.shields.io/badge/Status-Completed-green.svg)
![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)
![NestJS](https://img.shields.io/badge/NestJS-10-red?logo=nestjs)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-blue?logo=postgresql)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker)
![Tests](https://img.shields.io/badge/Tests-81%20unit%20%2B%2011%20E2E-success?logo=jest)

---

## Overview

Operations teams managing multi-server infrastructure often rely on a fragmented set of tools — separate dashboards for server inventory, deployment tracking, metric collection, and incident response. Context switching between these tools slows incident detection and makes it difficult to maintain a coherent picture of the infrastructure's health.

CloudOps Manager is a unified web platform that brings projects, servers, deployed applications, monitoring metrics, and operational alerts into a single interface. It is role-aware (Admin, DevOps, Viewer), containerized for easy deployment on any VPS or cloud VM, and built entirely on a modern TypeScript stack.

---

## Key Features

- 🔐 **Authentication & RBAC** — JWT-based auth with Admin / DevOps / Viewer roles and server-side permission enforcement
- 📁 **Project Management** — Organize servers and applications by project and environment (Development / Staging / Production)
- 🖥 **Server Inventory** — Track VPS/VM specs (CPU, RAM, storage, IP), provider, region, and lifecycle status
- 📊 **Monitoring** — Simulated CPU / RAM / disk / network metrics with history charts and server availability tracking
- 🚀 **Application Tracking** — Deployment status, version management, and server association per application
- 🔔 **Alerting** — Configurable metric thresholds with severity levels (INFO / WARNING / CRITICAL) and incident history
- 🏠 **Dashboard** — Real-time global overview with counters, status summaries, and metric charts (30s auto-refresh)
- 🐳 **Containerized Deployment** — Full Docker Compose setup for development and production on any VPS or cloud instance

---

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Frontend | Next.js 14 (App Router), TypeScript | Responsive web UI with server-side rendering |
| Backend | NestJS 10, TypeScript, REST | Modular API with Swagger/OpenAPI documentation |
| Database | PostgreSQL 16 | Primary relational data store |
| ORM | Prisma | Type-safe database client and schema migrations |
| Security | JWT, NestJS Guards, bcrypt | Authentication, RBAC, input validation |
| Infrastructure | Docker, Docker Compose, Nginx | Containerized deployment, SSL termination |
| Testing | Jest, Supertest | Unit and integration tests |

---

## Architecture Overview

```mermaid
flowchart TD
    Internet((Internet\nHTTPS)) --> NGINX[Nginx Reverse Proxy\n:80 / :443]

    subgraph DockerNetwork["Docker Bridge Network — cloudops_net"]
        NGINX --> FRONTEND[Next.js Frontend\n:3000]
        NGINX --> BACKEND[NestJS API\n:3001]
        BACKEND --> DB[(PostgreSQL\n:5432\nVolume: postgres_data)]
        BACKEND --> SCHEDULER[Monitoring Scheduler\nCron every 30s]
    end

    FRONTEND -- REST API calls --> BACKEND
```

> Full C4 diagrams and architecture details are in [docs/03-architecture](./docs/03-architecture/).

---

## Repository Structure

```
CloudOps Manager/
├── apps/
│   ├── backend/          ← NestJS API (Phase 2+)
│   └── frontend/         ← Next.js application (Phase 4+)
├── infra/
│   └── docker/           ← Dockerfiles & Compose (Phase 7)
├── docs/
│   ├── 01-requirements/  ← Vision, functional/non-functional requirements, user stories
│   ├── 02-uml/           ← Use case, class, sequence, activity, state diagrams
│   ├── 03-architecture/  ← C4 diagrams, deployment, security, coding standards
│   ├── 04-data-model/    ← ER diagram, data dictionary
│   ├── adr/              ← Architecture Decision Records (ADR-001 to ADR-006)
│   └── api/              ← REST endpoint catalog
├── .github/
│   ├── ISSUE_TEMPLATE/   ← Bug report and feature request templates
│   └── PULL_REQUEST_TEMPLATE.md
├── .editorconfig
├── .env.example
├── .gitattributes
├── .gitignore
├── CHANGELOG.md
├── CODE_OF_CONDUCT.md
├── CONTRIBUTING.md
└── LICENSE
```

---

## Roles & Permissions

| Action | Admin | DevOps | Viewer |
|--------|-------|--------|--------|
| Manage users | ✅ | ❌ | ❌ |
| Create / delete projects | ✅ | ✅ | ❌ |
| Register / delete servers | ✅ | ✅ | ❌ |
| Deploy applications | ✅ | ✅ | ❌ |
| Configure alert rules | ✅ | ✅ | ❌ |
| Acknowledge alerts | ✅ | ✅ | ❌ |
| View dashboard & metrics | ✅ | ✅ | ✅ (read-only) |
| View servers & apps | ✅ | ✅ | ✅ (read-only) |

Full permissions matrix: [docs/01-requirements/roles-permissions-matrix.md](./docs/01-requirements/roles-permissions-matrix.md)

---

## Project Roadmap

| Phase | Week | Deliverables | Status |
|-------|------|-------------|--------|
| **Phase 1** | 1 | Requirements, UML diagrams, architecture docs, ADRs, repository setup | ✅ Done |
| **Phase 2** | 2 | NestJS project init, Prisma schema, DB entities, migrations | ✅ Done |
| **Phase 3** | 3 | Auth module (JWT + RBAC), Users module, Swagger setup | ✅ Done |
| **Phase 4** | 4 | Next.js project init, login UI, dashboard shell, API integration | ✅ Done |
| **Phase 5** | 5 | Servers, Applications, Projects modules (backend + frontend) | ✅ Done |
| **Phase 6** | 6 | Monitoring scheduler, metrics API, alerts module, dashboard charts | ✅ Done |
| **Phase 7** | 7 | Dockerfiles, Docker Compose, Nginx, environment configs, deployment | ✅ Done |
| **Phase 8** | 8 | Tests, CI pipeline, performance review, final documentation | ✅ Done |

---

## Getting Started

> ⚙️ **Setup instructions will be available from Phase 2 (backend scaffolding) and Phase 7 (Docker deployment).**

**Prerequisites** (for reference):

- [Node.js 20+](https://nodejs.org/)
- [Docker](https://www.docker.com/) and Docker Compose v2
- [PostgreSQL 16](https://www.postgresql.org/) (or use the provided Docker Compose service)

---

## Contributing

All contributions follow the branching strategy and commit conventions described in [CONTRIBUTING.md](./CONTRIBUTING.md).
Notable changes per release are tracked in [CHANGELOG.md](./CHANGELOG.md).

---




---

## 🐳 Docker Installation

### Prerequisites
- Docker 20.10+ and Docker Compose 2.0+
- 2GB RAM minimum
- 10GB disk space

### Quick Start with Docker Compose

1. **Clone the repository**
   ```bash
   git clone https://github.com/ahlemsh/CloudOps-Manager.git
   cd CloudOps-Manager
   ```

2. **Configure environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

3. **Start all services**
   ```bash
   docker-compose up -d
   ```

4. **Wait for services to be ready** (30-60 seconds)
   ```bash
   docker-compose ps
   ```

5. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:3001/api/v1
   - API Documentation: http://localhost:3001/api/docs

### Default Credentials
After first startup, use the seed data:
- **Admin**: `admin@cloudops.local` / `admin123`
- **DevOps**: `devops@cloudops.local` / `devops123`
- **Viewer**: `viewer@cloudops.local` / `viewer123`

### Docker Commands

```bash
# Stop all services
docker-compose down

# Stop and remove volumes (⚠️ deletes database)
docker-compose down -v

# View logs
docker-compose logs -f

# Rebuild after code changes
docker-compose up -d --build

# Run database migrations
docker-compose exec backend npx prisma migrate deploy

# Seed database
docker-compose exec backend npx prisma db seed
```

---

## 🚀 CI/CD Pipeline

This project uses **GitHub Actions** for continuous integration and deployment.

### Pipeline Stages

1. **🧪 Backend Unit Tests (81 tests)** - Run all Jest unit tests with PostgreSQL test database
2. **🔗 Backend E2E Integration Tests (11 tests)** - Full API integration testing with database seeding
3. **⚛️ Frontend Build & Validation** - Build Next.js application and verify no errors
4. **🔍 Code Quality & Linting** - ESLint checks for code quality
5. **🏗️ Build & Push Docker Images** - Build production-ready Docker images for deployment

### GitHub Actions Workflow

The pipeline runs automatically on:
- Push to `main` or `develop` branches
- Pull requests to `main` or `develop`

View the workflow: `.github/workflows/ci.yml`

### Status Badge
Add this to your repository:
```markdown
![CI/CD](https://github.com/ahlemsh/CloudOps-Manager/workflows/CI%2FCD%20Pipeline/badge.svg)
```

---

## 🧪 Running Tests

### Backend Tests
```bash
cd apps/backend
npm test                 # Run all tests
npm run test:watch       # Run tests in watch mode
npm run test:coverage    # Generate coverage report
npm run test:e2e         # Run E2E integration tests
```

**Current Status**: ✅ **81 unit tests passing** | ✅ **11 E2E integration tests passing**

### Frontend Tests (optional)
```bash
cd apps/frontend
npm test
```

---

## 📦 Project Structure

```
CloudOps-Manager/
├── apps/
│   ├── backend/              # NestJS API
│   │   ├── src/
│   │   │   ├── modules/      # Feature modules
│   │   │   ├── common/       # Shared code (guards, filters, etc.)
│   │   │   └── prisma/       # Prisma service
│   │   ├── prisma/
│   │   │   ├── schema.prisma # Database schema
│   │   │   ├── migrations/   # Database migrations
│   │   │   └── seed.ts       # Seed data
│   │   ├── Dockerfile
│   │   └── package.json
│   │
│   └── frontend/             # Next.js App
│       ├── app/              # App Router pages
│       ├── components/       # React components
│       ├── lib/              # Utilities
│       ├── Dockerfile
│       └── package.json
│
├── .github/
│   └── workflows/
│       └── ci.yml            # GitHub Actions pipeline
│
├── docker-compose.yml        # Multi-container setup
├── .env.example              # Environment variables template
└── README.md
```

---

## 🔧 Development Setup (without Docker)

### Backend
```bash
cd apps/backend
npm install
npx prisma generate
npx prisma migrate dev
npx prisma db seed
npm run start:dev
```

### Frontend
```bash
cd apps/frontend
npm install
npm run dev
```

---

## 📊 Database Schema

The project uses **8 main entities**:

- **User** - System users with roles
- **Project** - Infrastructure projects
- **ProjectMember** - Project team assignments
- **Environment** - Dev/Staging/Production environments
- **Server** - Virtual machines and VPS instances
- **Application** - Deployed applications
- **Metric** - Server monitoring data (CPU, RAM, etc.)
- **Alert** - Triggered alerts based on rules
- **AlertRule** - Configurable alert thresholds

View full schema: `apps/backend/prisma/schema.prisma`

---

## 🌟 Bonus Features Implemented

- ✅ **AWS CloudWatch Integration** - Real metrics collection from AWS
- ✅ **GitHub Actions CI/CD** - Automated testing and Docker builds with 5 descriptive stages
- ✅ **81 Unit Tests** - Comprehensive test coverage for all modules
- ✅ **11 E2E Integration Tests** - Full API integration testing (Auth → Projects → Servers → Applications flow)
- ✅ **Docker Multi-Stage Builds** - Optimized production images
- ✅ **Health Check Endpoint** - Monitoring endpoint for container orchestration
- ✅ **Swagger/OpenAPI** - Interactive API documentation

---

## 📝 License

MIT License - see LICENSE file for details

---

## 👥 Team

**Projet académique** - 8 semaines
- Architecture & Backend: Équipe CloudOps
- Frontend & UI/UX: Équipe CloudOps
- DevOps & Infrastructure: Équipe CloudOps

---

## 🎓 Academic Project

This project was developed as part of an academic program focusing on:
- Full-stack TypeScript development
- Modern DevOps practices
- Cloud infrastructure management
- Containerization and CI/CD

**Évaluation**: /20 points
- Analyse & Architecture: 2 pts
- Backend NestJS: 4 pts
- Frontend Next.js: 3 pts
- Authentification: 2 pts
- Fonctionnalités métier: 3 pts
- Docker & Déploiement: 3 pts
- Tests: 1 pt
- Documentation: 2 pts
- **Bonus CI/CD**: +2 pts

---

## 🚧 Future Enhancements

Potential improvements for future versions:
- [ ] Real-time WebSocket notifications for alerts
- [ ] Multi-cloud provider support (Azure, GCP)
- [ ] Terraform integration for Infrastructure as Code
- [ ] Mobile app (React Native)
- [ ] Advanced analytics dashboard with custom queries
- [ ] Kubernetes deployment support
- [ ] LDAP/Active Directory integration
- [ ] Multi-tenancy support

---

**Made with ❤️ using TypeScript, Next.js, and NestJS**
