# DeployIQ Architecture

## Components

1. **React client:** route-based pages, reusable UI components and a single Axios API client.
2. **Express API:** routes, Zod validation, controllers and domain services.
3. **MongoDB:** project, release, environment, deployment, incident and audit collections.
4. **Business services:** readiness calculation, state transitions and rollback validation.

## Domain relationships

- Project 1—N Release
- Project 1—N Environment
- Release 1—N Deployment
- Environment 1—N Deployment
- Deployment 1—N Incident
- Mutations 1—N AuditLog entries

## Deployment lifecycle

`pending -> running -> successful | failed`

`failed -> rolled_back` is permitted only when a previous successful deployment exists in the same project/environment. Terminal states cannot be changed through the normal status endpoint.

## Readiness scoring

Five required checks are stored on a release: automated tests, code review, environment verification, build validation and migration review. Score = passed checks / 5 × 100. A deployment is blocked unless all five checks pass.

## Trust boundaries

All input is validated at the API boundary. Object IDs are checked before database access. Business rules are enforced in services. The browser is not treated as a trusted source of deployment state.
