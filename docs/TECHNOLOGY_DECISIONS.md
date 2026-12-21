# Technology Decisions

## Primary stack

The assignment explicitly requests MERN, so the application uses MongoDB, Express, React and Node.js as its primary runtime stack. JavaScript is used consistently to keep the implementation focused and reduce setup friction under the assessment deadline.

## Supporting tools

- Vite provides a fast React development server and production bundling.
- Tailwind CSS is included for utility-first styling; the current polished interface uses a small custom CSS design system for consistent visual control.
- Axios centralises HTTP communication.
- Recharts visualises deployment metrics.
- Zod validates API request payloads.
- Mongoose defines schemas, references, indexes and persistence rules.
- Vitest and Supertest provide automated test coverage.
- Docker Compose offers a repeatable local MongoDB/API/frontend environment.
- GitHub Actions runs tests and a frontend production build.
- Postman collection provides an importable API exploration starting point.

## Deliberate exclusions

Python, Java, C++, Next.js, PostgreSQL and MySQL are not included as runtime dependencies because they are alternatives or separate technology stacks, not requirements to combine into this MERN assessment. The application demonstrates the requested MERN stack and selected complementary engineering tools instead.
