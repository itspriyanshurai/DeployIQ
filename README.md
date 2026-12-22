# DeployIQ

**Deployment & Release Management Platform** — a full-stack MERN application for managing software projects, releases, environments, deployment workflows, readiness checks, incidents and audit history.

> **Note:** DeployIQ records and simulates deployment workflows. It does not execute real cloud deployments or monitor production infrastructure.

## Live Demo

- **Application:** https://deployiq-web.onrender.com
- **Backend API:** https://deployiq-api.onrender.com
- **API Health Check:** https://deployiq-api.onrender.com/api/health

The frontend and Express API are deployed on Render and connected to a dedicated `deployiq` database in MongoDB Atlas. The backend health endpoint returned HTTP 200 after deployment. The demo workspace is populated with sample projects, environments, releases, deployments and incidents.

## Features

- **Project Management:** Create, view and manage software projects with repository and team information.
- **Release Management:** Track release versions, descriptions and readiness status.
- **Environment Management:** Organise Development, Staging and Production environments.
- **Release Readiness:** Evaluate releases through configurable readiness checks and blocking rules.
- **Deployment Lifecycle:** Track deployment attempts and enforce valid deployment state transitions.
- **Health Checks & Rollbacks:** Record simulated deployment health checks and rollback operations.
- **Incident Management:** Track incidents with severity, investigation status, assignment and resolution details.
- **Analytics Dashboard:** View deployment metrics, success rates and project activity.
- **Audit Logging:** Maintain an activity history for important application operations.
- **Backend Validation:** Apply server-side request validation, consistent API errors and database relationship checks.
- **Responsive Interface:** Dark-themed dashboard with charts, filters and interactive navigation.
- **Developer Experience:** Includes demo data, Docker Compose configuration, automated tests and Code0-assisted development documentation.

## Application Screenshots

### Overview Dashboard

![DeployIQ Overview Dashboard](docs/screenshots/overview.png)

### Project Management

![DeployIQ Projects](docs/screenshots/projects.png)

### Release Management

![DeployIQ Releases](docs/screenshots/releases.png)

### Deployment Management

![DeployIQ Deployments](docs/screenshots/deployments.png)

### Incident Management

![DeployIQ Incidents](docs/screenshots/incidents.png)

### Analytics Dashboard

![DeployIQ Analytics](docs/screenshots/analytics.png)

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite, JavaScript |
| Styling | Tailwind CSS |
| Routing | React Router |
| API Communication | Axios |
| Data Visualization | Recharts |
| Icons | Lucide React |
| Notifications | React Hot Toast |
| Backend | Node.js, Express.js |
| Database | MongoDB |
| ODM | Mongoose |
| Validation | Zod |
| Security Middleware | Helmet, CORS, express-rate-limit |
| Testing | Vitest, Supertest |
| API Testing | Postman |
| Development Tools | Docker Compose, Code0, Git, GitHub |

## Architecture

```mermaid
flowchart TD
    A[React + Vite Frontend] -->|Axios / JSON| B[Express REST API]
    B --> C[Routes and Zod Validation]
    C --> D[Controllers and Services]
    D --> E[Mongoose Models]
    E --> F[(MongoDB)]
    D --> G[Audit Logging]
```

The application follows a modular client-server architecture.

- **Frontend:** React components provide the dashboard, forms, navigation and data visualizations.
- **Backend:** Express handles REST API requests and routes them through validation middleware, controllers and services.
- **Database:** MongoDB stores projects, releases, environments, deployments, incidents and audit records.
- **Validation:** Zod validates incoming request data before business logic is executed.
- **Business Logic:** Server-side services enforce application rules and maintain data consistency.

## Project Structure

```text
DeployIQ/
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── utils/
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   └── validators/
│   └── tests/
│
├── docs/
│   ├── screenshots/
│   ├── ARCHITECTURE.md
│   ├── CODE0_USAGE.md
│   ├── DEMO_SCRIPT.md
│   ├── TECHNOLOGY_DECISIONS.md
│   └── TESTING.md
│
├── postman/
├── .env.example
├── docker-compose.yml
└── package.json
```

## Requirements

- Node.js 20 or newer.
- npm 10 or newer.
- MongoDB 7 or newer, either locally or through MongoDB Atlas.
- Docker Desktop (optional, for containerized MongoDB and application services).

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/itspriyanshurai/DeployIQ.git
cd DeployIQ
```

### 2. Install dependencies

```bash
npm install
npm --prefix server install
npm --prefix client install
```

### 3. Configure environment variables

Create the backend environment file using the provided example:

```bash
cp .env.example server/.env
```

Configure `server/.env`:

```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/deployiq
CLIENT_URL=http://localhost:5173
API_PREFIX=/api
```

For MongoDB Atlas, replace the local MongoDB URI with your Atlas connection string.

**Never commit real credentials or `.env` files to GitHub.**

### 4. Start MongoDB

If using a local MongoDB installation, ensure the MongoDB service is running.

Alternatively, start the MongoDB container using Docker Compose:

```bash
docker compose up -d mongo
```

### 5. Start the application

From the project root:

```bash
npm run dev
```

This starts both the backend API and frontend development server.

| Service | URL |
|---|---|
| React Frontend | http://localhost:5173 |
| Express API | http://localhost:5000 |
| API Health Check | http://localhost:5000/api/health |

## Demo Data

DeployIQ includes a seed script to populate the database with sample application records.

Run:

```bash
npm run seed
```

The script creates:

- 3 sample projects.
- 9 environments.
- 6 releases.
- 6 deployment records.
- 1 sample incident.
- Audit log entries.

**Important:** The seed script deletes existing records from all six DeployIQ collections before inserting demo data. Run it only against a dedicated database where existing data can safely be replaced.

## Docker Deployment

The application includes a Docker Compose configuration for running MongoDB, the backend and the frontend.

Start the complete application stack:

```bash
docker compose up --build
```

The Compose configuration manages the MongoDB container, backend API and frontend services.

Access the application at:

- Frontend: `http://localhost:5173`
- Backend health endpoint: `http://localhost:5000/api/health`

To stop the containers:

```bash
docker compose down
```

The named MongoDB volume is retained unless explicitly removed.

## REST API Overview

| Method | Endpoint | Description |
|---|---|---|
| GET / POST | `/api/projects` | List and create projects |
| GET / PATCH / DELETE | `/api/projects/:id` | Read, update and delete projects |
| GET / POST | `/api/releases` | List and create releases |
| GET / PATCH / DELETE | `/api/releases/:id` | Read, update and delete releases |
| GET / POST | `/api/environments` | List and create environments |
| GET / POST | `/api/deployments` | List and create deployments |
| GET | `/api/deployments/:id` | Retrieve deployment details |
| PATCH | `/api/deployments/:id/status` | Update deployment status |
| POST | `/api/deployments/:id/health-checks` | Record simulated health checks |
| POST | `/api/deployments/:id/rollback` | Record rollback operations |
| GET | `/api/releases/:id/readiness` | Calculate release readiness |
| GET / POST | `/api/incidents` | List and create incidents |
| PATCH | `/api/incidents/:id` | Update or resolve incidents |
| GET | `/api/analytics/overview` | Retrieve dashboard analytics |
| GET | `/api/audit-logs` | Retrieve audit history |
| GET | `/api/health` | Check API and database health |

List endpoints support pagination where applicable. Deployment filtering supports project, environment, status and search parameters.

## Key Business Rules

- Deployment creation is blocked until release readiness reaches 100%.
- Deployment status transitions are validated on the backend.
- Rollback requires a previous successful deployment for the same project and environment.
- Closing an incident requires a resolution note.
- Important mutations generate audit log entries.
- Archived projects cannot receive the protected write operations.
- Health checks and deployment execution are simulated rather than connected to real infrastructure.

## Testing and Verification

Run the complete test suite:

```bash
npm test
```

Run the frontend production build:

```bash
npm run build
```

**Verified local results (22 December 2026):**

| Verification | Result |
|---|---|
| Backend tests | 18 passed |
| Backend integration tests | 1 skipped |
| Frontend tests | 1 passed |
| Total executed tests | 19 passed |
| Frontend production build | Successful |

The MongoDB-dependent integration test was skipped because `TEST_MONGODB_URI` was not configured during verification.

The production build completed successfully. Vite reported a bundle-size advisory for a JavaScript chunk exceeding 500 KB; this is a future optimization opportunity.

### Postman API Testing

Import the following collection into Postman:

```text
postman/DeployIQ.postman_collection.json
```

Set the `baseUrl` collection variable to:

```text
http://localhost:5000
```

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `NODE_ENV` | Application environment | `development` |
| `PORT` | Backend server port | `5000` |
| `MONGODB_URI` | MongoDB connection string | Local MongoDB |
| `CLIENT_URL` | Allowed frontend origin | `http://localhost:5173` |
| `API_PREFIX` | API route prefix | `/api` |
| `TEST_MONGODB_URI` | Optional isolated test database | Not configured |

## Code0 / AI-Assisted Development

Code0, the Frigga Labs VS Code extension, was used during development for:

- Repository architecture analysis.
- Backend validation and security auditing.
- Backend validation and security implementation.
- Archived-project write protection and regression testing.

Four actual Code0-assisted development activities, including prompt summaries, contributions, independent verification and outcomes, are documented in:

[**Code0 Development Activity Log**](docs/CODE0_USAGE.md)

AI-assisted changes were reviewed and tested independently before being committed.

## Known Limitations

- Deployment execution is simulated; no cloud provider is contacted.
- Health-check entries are recorded by the application; no external monitoring agent runs.
- Authentication and multi-tenant access control are not implemented.
- Notifications are limited to in-app UI feedback rather than email or push notifications.
- MongoDB integration testing requires a separately configured test database.

## Security Considerations

- Backend request validation is implemented using Zod.
- Explicit update-field restrictions and relationship checks are applied.
- Helmet and rate-limiting middleware are included.
- Environment variables and credentials must remain outside version control.
- Authentication, authorization, production rate-limit tuning and further operational hardening are required before production use.

DeployIQ is an educational and technical assessment project and should not be treated as a production deployment platform without those additional controls.

## License

For educational and assessment use.
