# Tasks: Administration Module (Control Panel)

**Input**: `specs/002-admin-dashboard/` (spec.md, plan.md)

## Phase 1: Foundation

- [x] T001 Company registry, logo asset, `CompanyLogo`, `User.companyId` (`shared/company`, `shared/components`, `features/auth`): FR-011, FR-012
- [x] T002 Tokens `--brand-white`, `--color-warning` (`theme/tokens.css`)
- [x] T003 i18n namespaces `fleet`, `admin` in es/pt/en (`i18n/`): FR-014
- [x] T004 Fleet types, derived status, summary + tests (`features/fleet`): FR-002, FR-005..007
- [x] T005 Destination schema + test: FR-003
- [x] T006 `FleetService` and mock adapter with per-company seed + tests: FR-012, FR-013
- [x] T007 `FleetProvider` and `useFleet`: FR-013

## Phase 2: US1 + US2 + US3 + US4

- [x] T008 Admin layout: logo, single menu entry, header, UREA footer: FR-001, FR-011
- [x] T009 Summary cards: FR-002
- [x] T010 Map with status markers, legend and driver filter: FR-008
- [x] T011 Drivers table and driver card with Service Order detail and WhatsApp: FR-009, FR-010
- [x] T012 Destination form (disabled while blocked): FR-003, FR-004
- [x] T013 Control Panel page (loading, error, retry), admin route, login branding: FR-001, FR-011

## Phase 3: Delivery

- [x] T014 Panel and routing tests; update existing tests
- [x] T015 Lint, typecheck, i18n check, tests, build

## Phase 4: Revision 1.2 (header, settings, Service Order, selection)

- [x] T021 Restore the UREA logo on the login screen; White Martins stays in the admin menu: FR-011
- [x] T022 Nested admin routes with a shared shell; Settings page with language and theme: FR-001, FR-018
- [x] T023 Header with photo (or initials) and name of the admin; remove language and theme from it: FR-018
- [x] T024 Operational fleet counts and combined tractors/trailers card: FR-002
- [x] T025 Table selection checkboxes (with select-all) drive the map; remove the map filter: FR-008, FR-016
- [x] T026 `createServiceOrder` in the service, schema, `NewServiceOrderDialog` and header button: FR-017
- [x] T027 Update and add tests; lint, typecheck, i18n, build

## Phase 5: Revision 1.3 (operational fleet card, button placement)

- [x] T028 Operational fleet card (x / y, percentage, totals, maintenance / immobilized / trailers OK chips): FR-002
- [x] T029 Move New Service Order from the header to the right of the Control Panel title: FR-017
- [x] T030 Update tests; lint, typecheck, i18n, build

## Follow-ups (not in this feature)

- [ ] T016 `HttpFleetService` once `urea-back` exposes fleet endpoints
- [ ] T017 Real tile map and live GPS feed
- [ ] T018 Advance Service Orders (maintenance module) and report them from the driver module
- [ ] T019 Driver screen showing only their destination
- [ ] T020 Company management screen
