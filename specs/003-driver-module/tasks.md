# Tasks: Driver Module

**Input**: `specs/003-driver-module/` (spec.md, plan.md)

## Phase 1: Shared pieces (refactor, no behavior change)

- [x] T001 `shared/lib/geo.ts` (bounds, projection) used by the admin `FleetMap`
- [x] T002 `shared/components/Dialog` used by the admin `NewServiceOrderDialog`
- [x] T003 `shared/components/AppShell` used by `AdminLayout`; `SettingsPanel` used by the admin Settings route; `settings.*` moves to `common`: FR-016
- [x] T004 `shared/components/TextAreaField`; new icons

## Phase 2: Driver domain and services

- [x] T005 Types, errors, `trip.ts` rules + tests: FR-004, FR-007, FR-009
- [x] T006 Schemas (inspection, driver order) + tests: FR-006, FR-007, FR-010
- [x] T007 `DriverService` and mock adapter + tests: FR-009, FR-010, FR-012, FR-013, FR-014
- [x] T008 `TelemetryService`: simulator and geolocation adapters + tests: FR-011, FR-013
- [x] T009 `speedAlert`, `DriverProvider`, `useDriver` + tests: FR-009..FR-012
- [x] T010 i18n namespace `driver` in es/pt/en: FR-015

## Phase 3: UI

- [x] T011 Layout, header, unit section and chip: FR-001..FR-004
- [x] T012 Dispatch sheet: FR-008
- [x] T013 Inspection checklist: FR-006, FR-007
- [x] T014 Trip actions and Service Order dialog: FR-009, FR-010
- [x] T015 Route map and speedometer: FR-005, FR-011
- [x] T016 Routes (`/driver`, `/driver/settings`), remove the driver placeholder panel: FR-001

## Phase 4: Delivery

- [x] T017 Page and routing tests; update existing tests
- [x] T018 Lint, typecheck, i18n check, tests, build; visual check in light and dark

## Phase 5: Revision 1.1 (destination and unloading confirmation)

- [x] T022 Spec: US8, FR-017..FR-019
- [x] T023 Types, `distanceMeters`, `DriverService.confirmArrival` / `confirmUnload` + mock + tests
- [x] T024 Provider: both actions and the automatic arrival from GPS + tests
- [x] T025 `DeliveryActions` (confirmation modal, unloading, success modal), header states, i18n es/pt/en
- [x] T026 Page tests; lint, typecheck, i18n, build

## Follow-ups (not in this feature)

- [ ] T019 `HttpDriverService` once `urea-back` exposes the driver endpoints
- [ ] T020 Next trip (new dispatch sheet and inspection) and releasing the unit (maintenance module)
- [ ] T021 Tile map, ETA and remaining distance
