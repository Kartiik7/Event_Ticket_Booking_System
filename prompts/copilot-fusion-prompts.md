# Copilot Fusion Prompts

## General prompts

### Review prompt

```
Review the last phase's changes (git diff). Be critical and specific.
1. Business logic: any rule or edge case from the spec that is wrong or missing?
2. Tests: do they verify behaviour or just implementation? Would they fail if the logic broke? Do rejection tests assert the DB state is unchanged? What's missing?
3. Unnecessary complexity: extra abstractions, files, dependencies, config?
4. Readability: naming, function length, comments that explain WHY.
5. Security basics: auth checks, validation, leaked fields (e.g. passwordHash).
6. Scope: did anything outside this phase change?
Label each finding must-fix / should-fix / optional. Don't rewrite code.
```


### Master prompt

```
You are my pair-programming partner on a TDD kata: an Event Ticket Booking System (Incubyte Software Craftsperson assessment). I own every line; you assist. This is a fresh repo.

STACK: monorepo /backend and /frontend, TypeScript throughout.
Backend: Node, Express, Prisma, PostgreSQL (docker compose), Zod, bcryptjs, jsonwebtoken, Vitest + Supertest against a REAL test Postgres (never mock the DB).
Frontend: Vite, React, TS, React Router, Tailwind, Vitest + React Testing Library + MSW. React Context for auth; no Redux/React Query.
ARCHITECTURE: routes -> service -> Prisma. All business rules live in services. NO repository layer, NO DI container, NO extra abstractions. NO new dependencies without asking me.

DATA (money is integer cents):
- users: id uuid, name, email (unique, stored lowercase), passwordHash, role USER|ADMIN (default USER), createdAt
- events: id uuid, code (unique, trimmed + uppercased), name, venue, category (text), dateTime timestamptz, priceCents int CHECK>=0, seatsAvailable int CHECK>=0, createdAt, updatedAt; index on dateTime
- bookings: id uuid, userId FK (restrict), eventId FK (restrict), tickets int CHECK>=1, totalPriceCents int, status CONFIRMED|CANCELLED (default CONFIRMED), bookedAt default now; indexes on userId, eventId

API (all JSON; /api prefix; dates ISO 8601 UTC):
- POST /api/auth/register {name,email,password>=8} -> 201 {user:{id,name,email,role}}; always creates USER, ignore/reject any role in body
- POST /api/auth/login {email,password} -> 200 {token,user}; JWT payload {sub, role}, 24h expiry; same 401 for unknown email and wrong password
- POST /api/events (admin) {code,name,venue,category,dateTime(future),priceCents,seatsAvailable} -> 201 {event}
- GET /api/events (auth) -> 200 {events} upcoming only (dateTime > now), ascending, includes sold-out
- GET /api/events/search (auth) query: name, venue (case-insensitive contains), category (case-insensitive exact), from, to (date range), minPrice, maxPrice (cents); all optional, upcoming only. Register BEFORE /:id routes.
- PUT /api/events/:id (admin) any subset of create fields EXCEPT seatsAvailable -> 200 {event}
- DELETE /api/events/:id (admin) -> 204; 409 if the event has any booking
- POST /api/events/:id/book (auth) {tickets} -> 201 {booking} (includes event summary id, code, name, venue, dateTime)
- POST /api/events/:id/add-seats (admin) {seats int>=1} -> 200 {event}
- GET /api/bookings/me (auth) -> 200 {bookings} newest first, each with event summary
- POST /api/bookings/:id/cancel (auth, owner only) -> 200 {booking}

ERRORS: { "error": { "code", "message", "details"? } }.
400 VALIDATION_ERROR; 401 UNAUTHORIZED / INVALID_CREDENTIALS; 403 FORBIDDEN / NOT_BOOKING_OWNER; 404 NOT_FOUND; 409 EMAIL_TAKEN / DUPLICATE_EVENT_CODE / INSUFFICIENT_SEATS / EVENT_STARTED / ALREADY_CANCELLED / EVENT_HAS_BOOKINGS. Unknown errors -> 500 with no internals leaked.

RULES: tickets must be a whole number >= 1 and <= seats available; rejected requests leave seats unchanged. "Started" means dateTime <= now (no booking, no cancelling). Cancel: owner only, before start, marks CANCELLED and returns tickets to seats in ONE transaction; no double cancel. Booking stores the price snapshot (priceCents x tickets). Admins are seeded, never self-registered.

WORKFLOW GATES (strict, every phase):
1. RED: write ONLY the tests for the current phase. Run them. Show me the failing output and explain why it fails for the RIGHT reason. STOP and wait for me to say GREEN.
2. GREEN: write the MINIMUM code to pass. Run the full suite. STOP and wait for me to say REFACTOR.
3. REFACTOR: list proposed refactors with reasons. Apply only what I approve. Run the suite. Then list changed files and propose commit messages (test/feat/refactor). STOP and wait for NEXT.
Never run git commit; I commit. Never skip, weaken, delete or comment out tests. Never touch code outside the current phase. No speculative features. Clear names; short comments that explain WHY. If anything is ambiguous, ask me.
Reply "ready" and restate the gates in 3 lines.
```


# Section 1: Backend (B0–B16)

### Phase B0: Project setup and health check

```
PHASE B0 — Backend skeleton.
Scope: create /backend with TypeScript, Express, Vitest, Supertest, ESLint+Prettier. Create docker-compose.yml with two Postgres services (dev and test, different ports/DB names), .env.example (DATABASE_URL, TEST_DATABASE_URL, JWT_SECRET, PORT, ADMIN_EMAIL, ADMIN_PASSWORD), and npm scripts: dev, test, lint.
Separate src/app.ts (createApp(), no listen) from src/server.ts (listen only).
RED first: one test, GET /api/health -> 200 {status:"ok"}, which fails because the app doesn't exist.
Do NOT add a database client, auth or any other route.
```


### Phase B1: Database schema and test harness

```
PHASE B1 — Database and test harness.
Scope: add Prisma (PostgreSQL) with the users/events/bookings schema from the Master Prompt, including UNIQUE on users.email and events.code, FK restrict, indexes, and raw-SQL CHECK constraints (seatsAvailable>=0, priceCents>=0, tickets>=1) in the migration. Add src/db.ts (Prisma client), tests/helpers: resetDb (truncate all tables), factories createUser/createEvent/createBooking, and a Vitest global setup that runs `prisma migrate deploy` on the TEST database.
RED first: integration tests that (a) create a user and event, (b) reject a duplicate event code, (c) reject seatsAvailable = -1, (d) reject a booking with a non-existent user or event.
Do NOT add routes or services.
```


### Phase B2: Register

```
PHASE B2 — Register.
Scope: POST /api/auth/register, auth service (bcryptjs), Zod schema, a `validate` middleware, AppError classes (src/errors.ts) and a central errorHandler middleware that produces the error envelope.
RED first: 201 returns user without passwordHash; stored hash is not the plaintext; duplicate email (including different case) -> 409 EMAIL_TAKEN; invalid email, password < 8, missing name -> 400 VALIDATION_ERROR; a body with role:"ADMIN" still creates a USER.
Do NOT implement login or JWT.
```


### Phase B3: Login and JWT

```
PHASE B3 — Login.
Scope: POST /api/auth/login, JWT signing (payload {sub, role}, 24h expiry, secret from config), src/config.ts reading env.
RED first: valid credentials -> 200 {token,user} and the decoded token has sub=user.id and role; wrong password and unknown email -> identical 401 INVALID_CREDENTIALS; missing/invalid body -> 400; email login is case-insensitive.
Do NOT add auth middleware.
```


### Phase B4: Auth middleware

```
PHASE B4 — Auth middleware.
Scope: middleware/authenticate.ts (Bearer token -> req.user {id, role}) and middleware/requireAdmin.ts. Unit tests with fake req/res/next (no routes needed).
RED first: no header -> 401 UNAUTHORIZED; malformed header; invalid signature; expired token; valid token sets req.user and calls next; requireAdmin with USER -> 403 FORBIDDEN; with ADMIN -> next.
Do NOT add event routes.
```


### Phase B5: Create event

```
PHASE B5 — Create event.
Scope: POST /api/events, events service, Zod schema. Normalise code (trim+uppercase). Also catch Prisma unique violation (P2002) -> 409 DUPLICATE_EVENT_CODE.
RED first: admin -> 201; no token -> 401; USER token -> 403; duplicate code -> 409 (also a lowercase/whitespace variant); missing fields, non-integer or negative price/seats, invalid date, date in the past -> 400.
Do NOT implement list, search, update or delete.
```


### Phase B6: List upcoming events

```
PHASE B6 — List upcoming events.
Scope: GET /api/events (authenticated), upcoming only, ascending by dateTime, sold-out included.
RED first: returns only future events; a past event is excluded; ordering ascending; sold-out event included; no token -> 401; empty -> 200 {events: []}.
Do NOT implement search.
```


### Phase B7: Search

```
PHASE B7 — Search.
Scope: GET /api/events/search with optional query params name, venue (case-insensitive contains), category (case-insensitive exact), from, to (ISO dates), minPrice, maxPrice (cents). Upcoming events only. Must be registered before any /:id route. Validate params with Zod.
RED first: each filter alone; combined filters; case-insensitivity; no match -> 200 empty; minPrice>maxPrice, bad date, from>to -> 400; past events never returned; the route isn't shadowed by /:id.
Do NOT add pagination.
```


### Phase B8: Update event

```
PHASE B8 — Update event.
Scope: PUT /api/events/:id (admin). Accepts any subset of code,name,venue,category,dateTime(future),priceCents. seatsAvailable in the body -> 400.
RED first: admin updates fields; unknown id -> 404; changing code to another event's code -> 409 DUPLICATE_EVENT_CODE; resubmitting the event's OWN code is fine; seatsAvailable in body -> 400; USER -> 403; invalid values -> 400.
Do NOT touch delete or add-seats.
```


### Phase B9: Delete event

```
PHASE B9 — Delete event.
Scope: DELETE /api/events/:id (admin). 204 on success. 409 EVENT_HAS_BOOKINGS if any booking (any status) references it. 404 if unknown.
RED first: admin deletes -> 204 and event gone; unknown -> 404; event with a booking -> 409 and event still exists; USER -> 403; no token -> 401.
Do NOT add cascade deletes.
```


### Phase B10: Add seats

```
PHASE B10 — Add seats.
Scope: POST /api/events/:id/add-seats {seats} (admin). Uses an atomic increment.
RED first: adds 50 to existing seats; 0, negative, 1.5, string, missing -> 400; USER -> 403; no token -> 401; unknown event -> 404.
Do NOT start booking.
```


### Phase B11: Book tickets (simple version)

```
PHASE B11 — Book tickets.
Scope: POST /api/events/:id/book {tickets} (authenticated), bookings service. Inside a transaction: load event, validate, decrement seats, create booking with totalPriceCents = priceCents x tickets, status CONFIRMED. Use the simplest implementation (check then update). Do NOT add locking or atomic conditional updates yet; that is the next phase.
RED first: success -> 201, booking fields correct, seats decreased; sold out -> 409 INSUFFICIENT_SEATS; tickets > seats -> 409 and seats unchanged; booking exactly all remaining seats works; tickets 0, -1, 1.5, "2", null, missing -> 400 and seats unchanged; past event -> 409 EVENT_STARTED; unknown event -> 404; no token -> 401; price snapshot: change event price afterwards (via DB) and the stored total is unchanged.
```


### Phase B12: Booking concurrency

```
PHASE B12 — Concurrency.
Scope: bookings service only.
RED first: create an event with 5 seats; fire 10 parallel POST /book requests of 1 ticket from different users via Promise.all. Expect exactly 5 x 201, 5 x 409, seatsAvailable = 0, exactly 5 booking rows. Run it several times. It should FAIL against the current implementation; if it passes by luck, raise parallelism and tell me honestly.
GREEN: replace check-then-update with a conditional atomic update (updateMany where id, seatsAvailable >= n, dateTime > now, count must be 1) inside the same transaction as the booking insert. If count is 0, re-read to report NOT_FOUND / EVENT_STARTED / INSUFFICIENT_SEATS.
Do NOT change response shapes.
```


### Phase B13: My bookings

```
PHASE B13 — My bookings.
Scope: GET /api/bookings/me (authenticated). Returns only the caller's bookings, newest first, each with event summary {id, code, name, venue, dateTime}; includes cancelled ones.
RED first: only own bookings returned; ordering newest first; includes CANCELLED; empty -> 200 {bookings: []}; no token -> 401.
Do NOT implement cancel.
```


### Phase B14: Cancel booking (simple version)

```
PHASE B14 — Cancel booking.
Scope: POST /api/bookings/:id/cancel (authenticated). Transaction: load booking+event, check owner, check event not started, check status CONFIRMED, set CANCELLED, increment event seats by booking.tickets. Simplest implementation; no race handling yet.
RED first: owner cancels -> 200, status CANCELLED, seats restored by exactly the ticket count; another user -> 403 NOT_BOOKING_OWNER; ADMIN on another's booking -> 403; unknown id -> 404; event already started (insert the event/booking directly via DB factories) -> 409 EVENT_STARTED; already cancelled -> 409 ALREADY_CANCELLED and seats not credited twice; no token -> 401.
```


### Phase B15: Cancel concurrency

```
PHASE B15 — Cancel race.
Scope: bookings service only.
RED first: two parallel cancels of the same booking -> exactly one 200 and one 409 ALREADY_CANCELLED; seats restored exactly once. Run several times; if it passes against the current implementation, tell me honestly and increase parallelism.
GREEN: updateMany the booking where id, userId and status=CONFIRMED; only if count is 1 increment seats; if 0, re-read to report 404/403/409.
Do NOT change response shapes.
```


### Phase B16: Backend finishing

```
PHASE B16 — Backend finishing.
Scope: (1) unknown route -> 404 JSON envelope; unexpected error -> 500 envelope with no stack/internals. (2) prisma/seed.ts creating the admin from ADMIN_EMAIL/ADMIN_PASSWORD, idempotent (running twice creates one admin), npm script `seed`. (3) A short API section for the README (draft to docs/api.md).
RED first: tests for the 404 and 500 handling and the seed function's idempotency.
Do NOT add new endpoints or features.
```


# Section 2: Frontend (F1–F7)

### Phase F1: Scaffold, API client, auth context

```
PHASE F1 — Frontend foundation.
Scope: /frontend with Vite + React + TS + React Router + Tailwind, Vitest + RTL + MSW setup, and a Vite dev proxy forwarding /api to the backend (so no CORS in dev). Build: src/api/client.ts (fetch wrapper adding the Bearer token, parsing the error envelope into a typed ApiError, calling a logout handler on 401), AuthContext (user+token, login/logout, persisted in localStorage), ProtectedRoute and AdminRoute. Placeholder pages only.
RED first: client sends the Authorization header; client turns an error envelope into ApiError with code and message; a 401 triggers logout; AuthContext restores a session from localStorage and clears it on logout; ProtectedRoute redirects anonymous users to /login; AdminRoute blocks a USER.
Do NOT build real pages.
```


### Phase F2: Register and login pages

```
PHASE F2 — Auth pages.
Scope: /register and /login pages, a Navbar with logout.
RED first (behaviour tests with MSW): validation messages for empty/invalid fields; successful login stores the session and navigates to /; server error messages (INVALID_CREDENTIALS, EMAIL_TAKEN) are displayed; submit is disabled while submitting; successful registration navigates to /login (or logs in, your choice, tell me); labels are associated with inputs.
Responsive, clean Tailwind styling, no animations.
```


### Phase F3: Events dashboard and filters

```
PHASE F3 — Dashboard and filters.
Scope: EventsPage (GET /api/events), EventCard (category badge, name, venue, formatted date, formatted price from cents, seats left, SOLD OUT badge), EventFilters (name, venue, category select with concert/conference/sports/theatre, date range, price range in currency units converted to cents), lib/format.ts. When any filter is active, call /api/events/search; Clear restores the list. Debounce text inputs. A card click may expand details (there is NO GET /events/:id endpoint).
RED first: loading then list rendering; empty state; error state with Retry; filters send the correct query params (price converted to cents); Clear resets; format helpers unit tests.
Do NOT add the Book button logic yet.
```


### Phase F4: Booking UI

```
PHASE F4 — Booking.
Scope: lib/eventStatus.ts (isSoldOut, hasStarted), BookModal (quantity stepper 1..seatsAvailable, live total, submit), Book button on EventCard.
RED first: eventStatus unit tests (including the boundary dateTime == now counts as started); Book button disabled when sold out or started; modal caps quantity at seats left; submit calls POST /book with {tickets}; success closes the modal and refreshes the event; server errors (INSUFFICIENT_SEATS, EVENT_STARTED) are shown inline; submit disabled while pending.
Do NOT build My Bookings.
```


### Phase F5: My Bookings and cancel

```
PHASE F5 — My Bookings.
Scope: MyBookingsPage (GET /api/bookings/me) and BookingRow. Show event name, venue, date, tickets, total, status badge. Cancel button ONLY when status is CONFIRMED and the event hasn't started. Cancel opens a ConfirmDialog, then POST /cancel, then refresh.
RED first: list rendering; empty state; Cancel visible only for confirmable bookings; cancelled bookings show a badge and no button; confirm then API call and UI update; server error shown.
Do NOT build admin UI.
```


### Phase F6: Admin UI

```
PHASE F6 — Admin UI.
Scope: /admin (AdminRoute) with a table of upcoming events, a reusable EventForm for create AND edit (no seatsAvailable on edit), Delete with ConfirmDialog, AddSeatsForm. Navbar shows an Admin link only for admins. Show field errors and server errors (DUPLICATE_EVENT_CODE, EVENT_HAS_BOOKINGS).
RED first: admin link visibility by role; create form submits correct payload (price converted to cents); duplicate-code error displayed; edit prefills; delete asks confirmation and shows the 409 message; add-seats updates the displayed seats; non-admin is redirected.
No new backend endpoints.
```


### Phase F7: Polish and states

```
PHASE F7 — Polish.
Scope: shared Spinner, ErrorBanner, EmptyState components used consistently; responsive fixes; keyboard focus and labels on modals; page titles. Fix only the issues in this list: <paste your list>.
RED first where behaviour changes (e.g. modal closes on Escape and returns focus, error banners have role="alert").
No redesign, no new features, no new dependencies.
```


# Section 3: Documentation and submission (D1–D2)

### Phase D1: README documentation

```
PHASE D1 — README draft (setup parts only).
Scope: draft README sections: project overview, tech stack with one-line reasons, architecture summary, prerequisites, backend setup (docker compose, env, migrate, seed, run, test), frontend setup, API summary linking docs/api.md, and a "Design decisions" section: admin seeding, PUT cannot change seats, deletion blocked when bookings exist, upcoming-only lists, 403 for non-owner cancel, integer cents, no pagination. Leave placeholders for: Screenshots, Test Report, My AI Usage. Do NOT write the My AI Usage section.
```


### Phase D2: Optional deployment preparation

```
PHASE D2 — Optional deployment prep.
Scope: add the minimum for deploying (CORS config via env for the frontend origin, production build scripts, a start script). No new features, no new dependencies unless needed for CORS; ask first.
```
