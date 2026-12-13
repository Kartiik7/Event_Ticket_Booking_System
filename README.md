# Event Ticket Booking System

## Overview

A full-stack event ticket booking application. Users can discover upcoming events, book tickets, and manage their bookings; admins can manage events and seat inventory.

## Tech stack

- **TypeScript** — provides type checking across the backend and frontend.
- **Node.js and Express** — host the JSON API and its route handlers.
- **PostgreSQL and Prisma** — provide relational storage, migrations, constraints, and transactions.
- **Zod** — validates API input at the boundary.
- **bcryptjs and JSON Web Tokens** — hash passwords and authenticate API requests.
- **React, Vite, and React Router** — build the interactive interface and client-side routes.
- **Tailwind CSS** — style the frontend with utility classes.
- **Vitest** — runs tests in both applications; backend integration tests use PostgreSQL, while frontend tests use React Testing Library and MSW.

## Architecture

The backend follows **routes → services → Prisma**: routes handle HTTP concerns and validation, services contain business rules, and Prisma accesses PostgreSQL. The React frontend uses React Router for navigation and React Context for authentication state. In development, Vite proxies `/api` requests to the backend at `http://localhost:3000`.

## Prerequisites

- Node.js 22.12 or newer and npm.
- Docker with Docker Compose.

## Setup

Run commands from the repository root unless a step says otherwise.

### Start PostgreSQL

The Compose file starts separate development and test databases. The API uses port `5434` to avoid conflicts with a local PostgreSQL server; backend tests use port `5433`.

```powershell
docker compose up -d postgres postgres-test
```

### Configure environment

Create local environment files from the example. The root file is read by the backend test setup; the backend copy is used by Prisma, the seed command, and the backend development server.

```powershell
Copy-Item .env.example .env
Copy-Item .env.example backend\.env
```

Generate a private JWT secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` and set it as `JWT_SECRET` in both local files. Set your desired `ADMIN_EMAIL` and `ADMIN_PASSWORD` there too. Keep these files out of version control; do not put real credentials in `.env.example`.

### Backend

```powershell
Set-Location backend
npm ci
npx prisma migrate deploy
npm run seed
```

The seed command creates or updates the admin account from `ADMIN_EMAIL` and `ADMIN_PASSWORD`; it is safe to run again.

Start the backend development server. The script loads values from `backend/.env` when present; environment variables already set in the shell take precedence.

```powershell
npm run dev
```

In another terminal, run the backend integration tests and lint:

```powershell
Set-Location backend
npm test
npm run lint
```

Backend tests use the real test PostgreSQL database configured by `TEST_DATABASE_URL` and clear its application tables between tests. Do not point that variable at a database containing data you need to keep.

### Frontend

In another terminal:

```powershell
Set-Location frontend
npm ci
npm run dev
```

Vite prints the local frontend URL when it starts. Its development proxy forwards `/api` requests to the backend.

Run frontend tests and lint with:

```powershell
Set-Location frontend
npm test
npm run lint
```

## Production build and deployment

For separate frontend and backend hosts, configure `FRONTEND_ORIGIN` in the
backend environment to the exact frontend origin (scheme and host, with an
optional port and no path). Set `VITE_API_BASE_URL` in the frontend build
environment to the backend origin. This Vite variable is included in the
browser bundle, so it must not contain secrets. Copy
`frontend/.env.example` to `frontend/.env` when building locally.

Build and run the backend from `backend/`:

```powershell
npm ci
npm run build
npm start
```

The backend build emits compiled JavaScript; Prisma Client is generated during
dependency installation. Set `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_ORIGIN`,
and `PORT` in the deployment environment; apply migrations and seed the admin
as part of deployment setup. The host must install development dependencies
during the build stage.

Build the frontend from `frontend/` and publish the generated `dist/` directory
to a static hosting service:

```powershell
npm ci
npm run build
```

When the frontend and backend share one origin, leave `VITE_API_BASE_URL` empty
and route `/api` to the backend at the hosting layer.

## API summary

The JSON API is served under `/api`. It supports registration and login, event listing and search, admin event management, booking and cancellation, and a health check. See the [API reference](docs/api.md) for routes, request fields, access rules, and error responses.

## Design decisions

- **Admin seeding:** admins are created by the seed command, not by public registration.
- **Seat updates:** `PUT /api/events/:id` cannot change `seatsAvailable`; admins use the add-seats endpoint instead.
- **Event deletion:** deleting an event with any bookings is rejected.
- **Event lists:** list and search endpoints return upcoming events only, including sold-out events.
- **Booking ownership:** only the booking owner can cancel; a non-owner receives `403 Forbidden`, including an admin.
- **Money:** prices and booking totals are stored and exchanged as integer cents.
- **Pagination:** list endpoints do not currently paginate results.

## Future improvements (not implemented)

- Show the booking date and time in My Bookings using the existing `bookedAt` field.
- Support partial cancellation, such as cancelling 3 of 10 tickets, while showing the remaining ticket count and its estimated value. Payments and refunds are not currently supported.

## Screenshots

### User flow

1. **Register an account**

   ![Registration page](screenshots/register.png)

2. **Sign in**

   ![User sign-in page](screenshots/User_login.png)

3. **Browse and filter upcoming events**

   ![Upcoming events dashboard](screenshots/events_dashboard.png)

4. **Book tickets from the events dashboard**

   ![Booking tickets from the events dashboard](screenshots/event_booking_via_user_dashboard.png)

5. **Review bookings**

   ![My bookings page](screenshots/My_bookings.png)

### Admin flow

1. **View and manage events**

   ![Admin events dashboard](screenshots/Amin_dashboard.png)

2. **Create an event**

   ![Admin create-event form](screenshots/add_event.png)

3. **Edit an event**

   ![Admin edit-event form](screenshots/edit_event.png)

4. **Add seats to an event**

   ![Admin add-seats form](screenshots/add_seats.png)

5. **See deletion blocked for an event with bookings**

   ![Event deletion blocked because bookings exist](screenshots/Dlt_event_with_bookings.png)

## Test Report

Results recorded on 2026-12-13 with Vitest. Backend integration tests use a
dedicated PostgreSQL test database.

| Suite | Test files | Tests | Passed | Failed | Statements | Branches | Functions | Lines |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Backend | 17 | 113 | 113 | 0 | 88.62% | 82.35% | 96.22% | 88.58% |
| Frontend | 10 | 48 | 48 | 0 | 89.76% | 83.43% | 94.30% | 91.22% |

Coverage was measured with Vitest's V8 provider. To reproduce, start the
PostgreSQL test service, configure `TEST_DATABASE_URL` in the repository-root
`.env`, then run:

```powershell
Set-Location backend
npm test -- --coverage

Set-Location ..\frontend
npm test -- --coverage
```

The suites cover authentication and authorization, event creation and search,
seat validation, booking and cancellation rules, database constraints,
concurrent booking/cancellation, CORS preflights, and the corresponding
frontend flows.

## My AI Usage

I used AI tools for requirements analysis, planning, implementation, test
authoring, debugging, and review. I made the final decisions and verified
behavior with the test suites and application screenshots.

### Tools and roles

| Tool | How I used it |
| --- | --- |
| Claude (Anthropic) | Primarily for analyzing the assessment, exploring stack and architecture options, defining business-rule decisions, planning TDD phases, and drafting prompts for coding work. |
| OpenAI GPT (Luna 6) | For code and test assistance across the backend and frontend. |
| GitHub Copilot (Fusion) | For code and test assistance, including implementation and inline suggestions. |

The repository history does not reliably assign each file or test to GPT
versus Copilot, so I describe their coding contributions together rather than
claiming a per-feature split. Claude also appears in some commit trailers; the
session exports should be used to confirm the exact contribution of each tool.

### Workflow and decisions

I worked in small phases and used a test-first Red-Green-Refactor workflow.
The history shows test commits before implementation commits for areas such as
authentication, event operations, and bookings. I chose the final stack and
documented interpretations of ambiguous requirements, including integer-cent
prices, admin seeding, immutable seat counts during event updates, and
preventing deletion when bookings exist.

For concurrency, the history shows a parallel-booking test followed by a fix
using a conditional database seat update. It also shows a race test and a
follow-up cancellation fix. I do not claim an observed Red failure unless the
corresponding test-run output is preserved.

### Where AI fell short

Local setup needed more verification than the initial suggestions provided.
The development command initially did not load `backend/.env`; after that was
addressed, a local PostgreSQL server on port 5432 conflicted with the Compose
database. Later, a coverage run without the repository-root
`TEST_DATABASE_URL` stopped before running tests and produced an empty JUnit
report. Checking the actual environment and test output exposed these issues;
the Compose development database now uses port 5434, and the test database
remains on port 5433.

### Transparency and remaining artifacts

Some commits include Copilot or Claude co-author trailers, but several
AI-assisted commits do not, including the initial README/`.gitignore` commit
(`ce96855`), the `prompts/.gitkeep` commit (`1b474e2`), and multiple event and
booking test/implementation commits. The commit-trailer requirement is
therefore not fully met. The supplied Copilot Fusion prompt text is archived
verbatim in `prompts/copilot-fusion-prompts.md`, and the Claude planning prompt
is archived verbatim in `prompts/claude-planning-prompt.md`. These are prompt
texts, not complete conversation exports; the assessment asks for the complete,
unedited history of every session, and those exports still need to be added to
`prompts/`.

### Reflection

AI made boilerplate, test scaffolding, and exploring design options faster.
The phase-by-phase workflow kept the changes reviewable, while the environment
and reporting issues reinforced that AI output and test reports need to be
verified against the actual project setup. Next time, I would configure the
test database and save each session export as work progresses.
