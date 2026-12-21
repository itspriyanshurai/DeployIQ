# DeployIQ

**Deployment & Release Management Platform** — a MERN application for organising projects, releases, environments, deployment attempts, readiness checks, incidents and audit history.

> DeployIQ records and simulates deployment workflows. It does not execute real cloud deployments or monitor production infrastructure.

## Features

- Project and release management with version tracking.
- Development, staging and production environments.
- Release readiness checks with a computed score and blocking rules.
- Deployment lifecycle with validated state transitions.
- Deployment history, simulated health checks and rollback records.
- Incident investigation, severity, root-cause and resolution tracking.
- Dashboard analytics, filters, charts and audit log.
- Server-side validation, consistent API errors and MongoDB persistence.
- Responsive dark UI, demo seed data, Docker Compose and automated tests.

## Stack

- **Frontend:** React, Vite, JavaScript, Tailwind CSS, React Router, Axios, Recharts, Lucide React, React Hot Toast.
- **Backend:** Node.js, Express, Mongoose, Zod, Helmet, CORS, express-rate-limit.
- **Database:** MongoDB (local or MongoDB Atlas).
- **Quality:** Vitest, Supertest, ESLint, Postman collection, GitHub Actions.
- **Development:** Docker Compose, Code0 VS Code extension (documented workflow).

## Architecture

```mermaid
flowchart TD
  A[React + Vite UI] -->|Axios / JSON| B[Express REST API]
  B --> C[Routes and Zod validation]
  C --> D[Controllers and Services]
  D --> E[Mongoose Models]
  E --> F[(MongoDB)]
  D --> G[Audit Log]
```

The backend separates routes, controllers, services, models, validation and middleware. Business rules are enforced by the API rather than relying on UI-only checks.

## Requirements

- Node.js 20 or newer (Node 22 LTS recommended).
- npm 10 or newer.
- MongoDB 7+ locally, or a MongoDB Atlas connection string.

## Run locally

1. Clone the repository and enter the project directory.
2. Install dependencies:

   ```bash
   npm install
   npm --prefix server install
   npm --prefix client install
   ```

3. Create `server/.env` using `.env.example`. Set `MONGODB_URI` to your local MongoDB or Atlas URI.
4. Start MongoDB if using a local instance.
5. Start the API and frontend:

   ```bash
   npm run dev
   ```

6. Open `http://localhost:5173`. API health: `http://localhost:5000/api/health`.

### Seed realistic demo data

With the API stopped or running, execute:

```bash
npm run seed
```

The seed script clears only DeployIQ collections in the configured database and inserts demo projects, environments, releases, deployments, incidents and audit events. **Do not run it against a database containing data you need.**

## Docker

```bash
cp server/.env.example server/.env
# Set MONGODB_URI=mongodb://mongo:27017/deployiq in server/.env when using Compose.
docker compose up --build
```

Frontend: `http://localhost:5173`; API: `http://localhost:5000/api/health`.

## API overview

| Method | Endpoint | Purpose |
|---|---|---|
| GET/POST | `/api/projects` | List/create projects |
| GET/PATCH/DELETE | `/api/projects/:id` | Read/update/delete project |
| GET/POST | `/api/releases` | List/create releases |
| GET/PATCH/DELETE | `/api/releases/:id` | Read/update/delete release |
| GET/POST | `/api/environments` | List/create environments |
| GET/POST | `/api/deployments` | List/create deployments |
| GET | `/api/deployments/:id` | Deployment detail |
| PATCH | `/api/deployments/:id/status` | Transition deployment |
| POST | `/api/deployments/:id/health-checks` | Record simulated health check |
| POST | `/api/deployments/:id/rollback` | Record rollback to previous successful deployment |
| GET | `/api/releases/:id/readiness` | Calculate release readiness |
| GET/POST | `/api/incidents` | List/create incidents |
| PATCH | `/api/incidents/:id` | Update/resolve incident |
| GET | `/api/analytics/overview` | Dashboard metrics |
| GET | `/api/audit-logs` | Paginated audit history |
| GET | `/api/health` | API and database health |

All list endpoints accept `page` and `limit` where applicable. Deployment filtering supports `projectId`, `environmentId`, `status` and `search`.

## Business rules

- Deployment creation is blocked until release readiness reaches 100%.
- Deployment status transitions are validated server-side.
- Rollback requires a previous successful deployment for the same project and environment.
- Closing an incident requires a resolution note.
- Important mutations generate audit log records.
- Health checks are simulated records and are not live infrastructure probes.

## Testing

```bash
npm test
```

API tests use an isolated test database specified by `TEST_MONGODB_URI`. If it is absent, database-dependent integration tests are skipped with a clear message. The test suite also covers readiness and transition rules.

Import `postman/DeployIQ.postman_collection.json` into Postman to explore the API. Set `baseUrl` to `http://localhost:5000`.

## Environment variables

| Variable | Description |
|---|---|
| `PORT` | API port (default 5000) |
| `MONGODB_URI` | MongoDB connection string |
| `CLIENT_URL` | Allowed frontend origin |
| `NODE_ENV` | development / test / production |
| `TEST_MONGODB_URI` | Optional isolated test database |

## Code0 / AI-assisted development record

Frigga Cloud requests 3–5 real development activities using Code0. Complete `docs/CODE0_USAGE.md` while developing in VS Code. Record actual prompts, Code0 output, independent verification and outcome. Do not claim that an activity happened unless you performed it. AI suggestions must be reviewed and tested before acceptance.

## Known limitations

- Deployment execution is simulated; no cloud provider is contacted.
- Health-check entries are recorded by the user; no external monitoring agent runs.
- Authentication and multi-tenant access control are outside this assessment scope.
- Notifications are in-app UI feedback, not email or push notifications.

## Security notes

Never commit `.env`, MongoDB credentials, API keys or other secrets. Use a dedicated assessment database. This project is an assessment/demo application and should receive authentication, authorisation, rate-limit tuning and operational hardening before production use.

## License

For educational and assessment use.
