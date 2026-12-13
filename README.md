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

[TODO: Add the verified test and coverage output.]

**My AI Usage placeholder:** Write this section yourself after completing the setup verification.
