# Feature Specification: Backend Contract (urea-back)

**Feature Branch**: `005-backend-contract`

**Created**: 2026-12-01

**Status**: Auth HTTP integration deployed; fleet and driver HTTP adapters remain pending

**Input**: The `AuthService`, `FleetService` and `DriverService` interfaces of the front-end and the rules of specs 001 to 004. Machine-readable contract: [openapi.yaml](./openapi.yaml).

## Context

Everything runs today against in-memory mocks. Only `httpAuthService` exists as an HTTP adapter, and
its contract (`001-login/contracts/auth-api.md`) is incomplete. This spec fixes **what any
back-end must provide**, so the stack can be changed without touching the front-end.

It does not choose a stack. Whatever is chosen must pass the checks in _Acceptance_.

## Scope

| Area        | Endpoints                                                                                                           | Roles                          |
| ----------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| Auth        | `POST /auth/login`, `POST /auth/new-password`                                                                       | public                         |
| Fleet       | `GET /fleet`, `GET/POST /admin/dispatch-assignments`, `POST /service-orders`                                          | admin, maintenance (see below) |
| Maintenance | `POST /service-orders/{id}/release`                                                                                 | maintenance                    |
| Driver      | `GET /driver/trip`, `POST /driver/{inspection,service-orders,trip/start,trip/arrival,trip/unload,speed-violations}` | driver                         |
| Telemetry   | `POST /driver/telemetry` (**new**, the front does not call it yet)                                                  | driver                         |
| Uploads     | `POST /uploads` (signed URL)                                                                                        | any signed-in user             |
| Events      | `GET /events` (SSE, phase 2, optional)                                                                              | any signed-in user             |

Per endpoint role: `GET /fleet` admin and maintenance; dispatch-assignment listing/creation admin
only; `POST /service-orders` admin and maintenance; release maintenance only. The legacy
`PUT /drivers/{id}/destination` endpoint is retained for compatibility but is no longer used by the
admin UI; full driver assignments use the dispatch endpoint so sheet, unit, and route stay in sync.

## Cross-cutting rules

### Identity and tenancy

- The token carries the user id, role and company. **The front never sends `companyId`**; the HTTP
  adapters ignore the `companyId` and `driverId` arguments of the service interfaces and the back-end
  uses the token. (The `driver` endpoints are therefore `/driver/...` and not `/drivers/{id}/...`.)
- A resource of another company answers `404 not_found`, never `403`, so ids cannot be probed.
- A role calling an endpoint that is not its own answers `403`. Missing or expired token: `401`.

### Auth contract fix

`001-login/contracts/auth-api.md` returns `user` with `id`, `name`, `email`, `role` and `companyId`
(`avatarUrl` is optional). A Cognito `NEW_PASSWORD_REQUIRED` response returns a short-lived challenge
for `/auth/new-password`; the browser keeps it in memory only and stores no authenticated session
until Cognito returns a verified ID token. MFA and token refresh remain out of scope.

### Errors

Body `{ "code": "not_found" | "blocked" | "invalid", "message"?: string }`.

| HTTP             | Front-end code      | When                                                                      |
| ---------------- | ------------------- | ------------------------------------------------------------------------- |
| 404              | `not_found`         | Unknown id, or id of another company                                      |
| 409              | `blocked`           | Open order or pending inspection stops the action                         |
| 422              | `invalid`           | Invalid input, or a transition that is not allowed from the current state |
| 400/401 on login | invalid credentials | As in 001                                                                 |
| 202 on login     | password challenge  | Show the first-login password form; do not create a local session         |
| 401 on challenge | expired challenge   | Ask the user to restart sign-in                                           |
| 422 on challenge | weak password       | Ask for a password that satisfies the Cognito policy                      |
| 429              | rate limited        | Ask the user to wait before retrying                                      |
| other / no body  | `unknown`           |                                                                           |
| no response      | `network`           | Raised by the adapter, not by the server                                  |

### Business rules the server MUST enforce

The mocks apply them today; with a real back-end they cannot live only in the client.

1. **Active order**: an order is active until `released`. A unit (tractor, trailer or both, per `unit`) with an active order is not operational.
2. **Departure**: `start` needs `inspection.status = completed` and no active order of the driver, else `409`. Only from `idle`, else `422`. Already `on_route` returns the trip unchanged.
3. **Inspection**: accepted only when all 7 answers are `conforming`, else `422`. Observations are handled by opening an order.
4. **Opening an order from the driver** blocks the unit and, if the trip is `on_route`, sets it to `idle` and clears `departedAt`. After `arrived` the trip status is untouched.
5. **Destination**: cannot be assigned or changed while the driver has an active order (`409`). It never creates an order.
6. **Release**: only an active order; an already released one is `422`. Description required (1 to 500 characters), photo optional. Sets `status=released`, `releasedAt`, `closingNotes`, `closingPhoto`.
7. **Arrival**: from `on_route` only; idempotent when `arrived`. `source` is `driver` or `gps`. The 150 m detection runs on the client today; the server may also check it for `gps`.
8. **Unload**: from `arrived` only; idempotent when `completed`.
9. **Order ids**: `OS-<n>`, incremental per company. `reportedAt` and `reportedBy` are set by the server.
10. **Speed violation**: stored once per excess as sent (the client already de-duplicates).

### Derived data stays on the client

`operationalStatus` of a driver and the summary counters are computed by the front from the raw
snapshot (`fleet/status.ts`). The back-end returns raw data. If the volume grows, a
`GET /fleet/summary` can be added later without changing the rest.

### Photos

Today photos travel as image data URLs inside the order (specs 003 and 004). With a back-end:

1. Client asks `POST /uploads` with `contentType` (`image/jpeg|png|webp|heic`) and `sizeBytes` (up to 10 MB).
2. Client `PUT`s the file to `uploadUrl`.
3. Client sends `photoUrl` as `openingPhoto` / `photo` in the order or release.

Orders always return photo **URLs**. The front already types them as `string`, so it keeps working
with data URLs while the mocks exist. The photo never blocks an order: sending the order without
`openingPhoto` is valid.

### Notifications

Releasing an order MUST notify the driver and the administrators of the company (004, FR-007).
The channel is open (see _Open questions_); the contract only requires that the notification is
**triggered by the release and never fails it**: a delivery error is logged and retried, the release
stays `200`.

### Real time

The front has no polling or streaming today, so maps and lists show data as of the last load.

- **Phase 1**: poll `GET /fleet` (and `GET /driver/trip`) on an interval. No server work.
- **Phase 2**: `GET /events` (SSE) with `service_order.created`, `service_order.released`, `driver.position`.

### Telemetry (new)

`Driver.position` has to come from somewhere. The driver screen reads GPS locally and only keeps
the last position in `DriverTrip.position`. `POST /driver/telemetry` sends batches of samples
(`at`, `position`, `speedKmh`) while a trip is `on_route`, and the server updates `Driver.position`.

### CORS and transport

HTTPS only. CORS allows the CloudFront/S3 domain, `capacitor://localhost` and `https://localhost`.
Open question: refresh tokens and `httpOnly` cookie (carried over from 001). If cookies are chosen,
the native shells need the bearer flow anyway.

## Suggested data model (stack-agnostic)

| Table              | Key fields                                                                                                                                                                            |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `companies`        | `id` (slug), `name`                                                                                                                                                                   |
| `users`            | `id`, `company_id`, `email` (unique), `password_hash`, `name`, `role`, `avatar_url`                                                                                                   |
| `drivers`          | `id`, `company_id`, `user_id`, `phone`, `tractor_plate`, `trailer_plate`, `destination`, `stopped_temporarily`, `last_position`, `last_position_at`                                   |
| `vehicles`         | `id`, `company_id`, `plate` (unique per company), `kind` (`tractor` or `trailer`), `model`                                                                                            |
| `service_orders`   | `id`, `company_id`, `number`, `driver_id`, `unit`, `problem`, `status`, `description`, `reported_at`, `reported_by`, `opening_photo`, `closing_photo`, `closing_notes`, `released_at` |
| `trips`            | `id`, `company_id`, `driver_id`, `status`, `route`, `destination_*`, `dispatch_*`, `inspection_*`, `departed_at`, `arrival_at`, `arrival_source`, `unloaded_at`                       |
| `speed_violations` | `id`, `trip_id`, `at`, `speed_kmh`, `limit_kmh`, `position`                                                                                                                           |
| `telemetry`        | `trip_id`, `at`, `position`, `speed_kmh` (partition or retention policy needed)                                                                                                       |

Every table with `company_id` MUST be filtered by it in every query (or by row-level security).

## Front-end changes this contract implies

Not part of this spec's delivery; listed so the work is visible.

1. `createHttpFleetService(baseUrl, getToken)` and `createHttpDriverService(baseUrl, getToken)`, with unit tests that mock `fetch` like `httpAuthService.test.ts`.
2. Add the `Authorization` header to all HTTP adapters (the token comes from `sessionStore`); map 401 to a sign-out.
3. Add `VITE_FLEET_MODE` and `VITE_DRIVER_MODE` (`mock` or `http`) to `src/config/env.ts`, or a single `VITE_DATA_MODE`.
4. A photo upload helper next to `shared/lib/photo.ts` that turns a picked file into a `photoUrl` through `POST /uploads`.
5. Send telemetry in `DriverProvider` while the trip is `on_route`.
6. Polling in `FleetProvider` and `DriverProvider` (phase 1), then SSE (phase 2).

## Acceptance

- **AC-001**: `openapi.yaml` validates (`npx @redocly/cli lint`).
- **AC-002**: The chosen back-end passes a contract test suite that runs every rule 1 to 10 above against it, using two companies to prove isolation.
- **AC-003**: With the three adapters in `http` mode, demo flows work end to end: admin assigns a driver, unit and complete dispatch, driver inspects and starts, driver reports a problem, maintenance releases, and admin sees both photos.
- **AC-004**: Lint, type-check, i18n check and tests of the front-end still pass.

## Open questions

1. **Notification channel** for the release: push (needs FCM/APNs through Capacitor), email, WhatsApp, or only in-app through SSE.
2. **Refresh tokens / `httpOnly` cookie** (from 001).
3. **Telemetry volume and retention**: sampling interval, how long samples are kept.
4. Legacy driver/fleet records may still need a seed or import. Admins can create driver accounts, register fleet units, and issue dispatch assignments from the admin module.
5. **Dispatch sheet and route**: today they are fixture data. Who issues the sheet and who traces the route (admin screen, external TMS, or both)?
