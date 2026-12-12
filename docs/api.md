# API reference

All routes use the `/api` prefix. Requests and responses are JSON unless a route returns `204 No Content`. Dates are ISO 8601 UTC strings; prices are integer cents. Authenticated routes require `Authorization: Bearer <token>`.

## Endpoints

| Method | Path | Access | Result |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Create a USER; returns `201 { user }`. |
| `POST` | `/api/auth/login` | Public | Returns `200 { token, user }`; token expires after 24 hours. |
| `POST` | `/api/events` | ADMIN | Create an event; returns `201 { event }`. |
| `GET` | `/api/events` | Authenticated | List upcoming events, including sold-out events, in date order; returns `200 { events }`. |
| `GET` | `/api/events/search` | Authenticated | Search upcoming events; returns `200 { events }`. |
| `PUT` | `/api/events/:id` | ADMIN | Update any subset of event creation fields except `seatsAvailable`; returns `200 { event }`. |
| `DELETE` | `/api/events/:id` | ADMIN | Delete an event; returns `204`, or `409` if it has bookings. |
| `POST` | `/api/events/:id/book` | Authenticated | Book tickets; returns `201 { booking }`. |
| `POST` | `/api/events/:id/add-seats` | ADMIN | Add seats; returns `200 { event }`. |
| `GET` | `/api/bookings/me` | Authenticated | List the caller's bookings newest first, including cancelled bookings; returns `200 { bookings }`. |
| `POST` | `/api/bookings/:id/cancel` | Owner | Cancel a booking before its event starts; returns `200 { booking }`. |

`GET /api/health` is an unauthenticated health check and returns `200 { "status": "ok" }`.

## Request fields

- Registration: `{ "name": "...", "email": "...", "password": "..." }`. Passwords must contain at least 8 characters; registration always creates a USER.
- Login: `{ "email": "...", "password": "..." }`.
- Event creation: `{ "code": "...", "name": "...", "venue": "...", "category": "...", "dateTime": "2030-01-01T20:00:00Z", "priceCents": 2500, "seatsAvailable": 100 }`. Event codes are trimmed and uppercased; `dateTime` must be in the future.
- Event search accepts optional `name`, `venue`, `category`, `from`, `to`, `minPrice`, and `maxPrice` query parameters. Name and venue are case-insensitive contains matches, category is a case-insensitive exact match, and price bounds are in cents.
- Booking: `{ "tickets": 2 }`. The response includes an event summary (`id`, `code`, `name`, `venue`, `dateTime`) and a price snapshot.
- Add seats: `{ "seats": 10 }`.

## Errors

Errors use `{ "error": { "code": "...", "message": "...", "details": ... } }`; `details` is omitted when absent. Common codes include `VALIDATION_ERROR`, `UNAUTHORIZED`, `INVALID_CREDENTIALS`, `FORBIDDEN`, `NOT_BOOKING_OWNER`, `NOT_FOUND`, `EMAIL_TAKEN`, `DUPLICATE_EVENT_CODE`, `INSUFFICIENT_SEATS`, `EVENT_STARTED`, `ALREADY_CANCELLED`, and `EVENT_HAS_BOOKINGS`. Unexpected failures return a generic `500 INTERNAL_SERVER_ERROR` response without internal details.
