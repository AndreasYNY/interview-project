# Quiz Web App

Full-stack quiz app built with NestJS, GraphQL, TypeORM, PostgreSQL, Vite, React, TypeScript, Apollo Client, and shadcn-style UI primitives.

## Setup

1. Copy environment defaults if you want to customize values:

```bash
cp .env.example .env
```

2. Start everything:

```bash
docker compose up --build
```

3. Open the app at `http://localhost:5173`.

The API runs on `http://localhost:4000`, GraphQL is available at `/graphql`, and PDF reports are served from `/report/:attemptId/pdf`.

## Local Development

Backend:

```bash
cd backend
cp .env.example .env
npm install
npm run start:dev
```

Frontend:

```bash
cd web
npm install
npm run dev
```

The Vite dev server proxies `/graphql` and `/report` to the backend.

## Notes

- `TYPEORM_SYNC=true` is used for the Docker/dev path to keep setup simple. Use migrations before production.
- All authenticated users can create, edit, and delete quizzes. `@Roles()` and `RolesGuard` are present but not applied to quiz CRUD yet.
- The frontend is currently bundled as one Vite entry chunk. For larger production deployments, split routes with dynamic imports.
