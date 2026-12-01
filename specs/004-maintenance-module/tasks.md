# Tasks: Maintenance Module and Photo Evidence

**Input**: `specs/004-maintenance-module/` (spec.md, plan.md)

## Phase 1: Shared pieces

- [ ] T001 `shared/lib/photo.ts` (`readPhoto`, `PhotoError`) + tests: FR-010
- [ ] T002 `shared/components/PhotoField` and `PhotoEvidence`, `common` texts, new icons + tests: FR-009, FR-010, FR-012
- [ ] T003 Move the "new Service Order" form/dialog from `admin` to `fleet`; `serviceOrder.*` texts to `fleet`: FR-003

## Phase 2: Fleet domain

- [ ] T004 `ServiceOrder` photo and closure fields, `ReleaseInput`, `FleetError` `invalid`: FR-011
- [ ] T005 `FleetService.releaseServiceOrder` + mock (+ seed photos) + provider + tests: FR-007, FR-008
- [ ] T006 `ServiceOrderFacts` and `OrderStatusBadge` in `fleet/components`

## Phase 3: Driver

- [ ] T007 Photo in the Service Order form of the driver and `openServiceOrder` + tests: FR-009, FR-011

## Phase 4: Admin

- [ ] T008 `ServiceOrdersTable` and `ServiceOrderDetailDialog` (both photos, observations, dates) + tests: FR-012

## Phase 5: Maintenance

- [ ] T009 `lib/orders.ts` (open orders, search) and `releaseSchema` + tests: FR-005, FR-007
- [ ] T010 Layout, routes (`/maintenance`, `/maintenance/settings`), remove the placeholder panel: FR-001, FR-002, FR-014
- [ ] T011 Orders map and list, search, "Open Service Order": FR-003..FR-005
- [ ] T012 Order sheet (3 sections) and release form: FR-006, FR-007
- [ ] T013 i18n namespace `maintenance` in es/pt/en: FR-013
- [ ] T014 Page and routing tests; update existing tests

## Phase 6: Delivery

- [ ] T015 Lint, typecheck, i18n check, tests, build; visual check in light and dark

## Follow-ups (not in this feature)

- [ ] T016 `HttpFleetService` with photo upload once `urea-back` exposes the endpoints
- [ ] T017 "In progress" / "Resolved" transitions, re-inspection of the driver after release, push notifications
