# Feature Specification: Administration Module (Control Panel) for White Martins

**Feature Branch**: `002-admin-dashboard`

**Created**: 2026-11-30

**Status**: Implemented (mock data, front-end only)

**Input**: Technical specification "Módulo de Administración v1.1 — Frota White Martins, sistema UREA" (SDD). The backend is not available yet, so everything runs against an in-memory mock behind a service interface.

## Context

UREA is the parent platform and hosts several companies, each with its own logo, users and data. This phase delivers **only the administration module for White Martins**. The admin menu has two entries: **Control Panel** and **Settings** (language and theme); more entries come in later phases.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - See the state of the fleet at a glance (Priority: P1)

The administrator signs in and lands on the Control Panel, which shows three summary cards.

**Independent Test**: Sign in as admin and check the cards and their numbers.

**Acceptance Scenarios**:

1. **Given** the admin signs in, **When** the panel loads, **Then** the main screen shows an "Active operational fleet" card: the operational tractor units out of the registered ones as a large "9 / 10", the operational percentage, the totals of tractor units and trailers on one line, and chips with the units in maintenance, immobilized and the trailers that are OK; plus cards with the active Service Orders and the drivers on route.
2. **Given** an active Service Order on the tractor, the trailer or both, **When** the numbers are computed, **Then** the affected units are not counted as operational.
3. **Given** active orders, **When** the chips are computed, **Then** "in maintenance" counts the orders In progress or Resolved and "immobilized" the ones still Pending.
4. **Given** a Service Order that is not yet closed (unit released), **When** the cards are computed, **Then** it counts as active; orders already released do not.
5. **Given** a driver with a destination, no open Service Order and not stopped, **When** the cards are computed, **Then** they count as "on route".

---

### User Story 2 - Issue a dispatch assignment (Priority: P1; expanded by [008-dispatch-assignment](../008-dispatch-assignment/spec.md))

The administrator assigns an available driver and registered tractor/trailer unit, entering the
dispatch origin, destination, coordinates and product. The dispatch assignment is the source for the
driver's dispatch sheet, route and operational fleet data. The legacy destination-only API is not used
by the admin interface.

**Independent Test**: Create an assignment and verify that the dispatch, route map, driver card and
fleet unit all reflect the issued trip.

**Acceptance Scenarios**:

1. **Given** a driver, unit, origin, destination and product are valid, **When** the admin issues the assignment, **Then** the system creates the dispatch sheet and route and leaves the trip pending departure/inspection.
2. **Given** a driver with an active trip or service order, **When** the admin tries to assign another dispatch, **Then** the operation is blocked and existing trip data remains unchanged.
3. **Given** a unit already reserved by another driver, **When** the admin selects it, **Then** the unit is unavailable and the server rejects concurrent duplicate assignment.
4. **Given** the driver confirms unloading, **When** the trip completes, **Then** the unit is released and the driver can receive a later dispatch.

---

### User Story 3 - Locate drivers on the GPS map (Priority: P1)

The administrator sees each active driver on a map and can filter them.

**Independent Test**: Open the panel, filter one driver, and verify only that marker remains; check marker colors.

**Acceptance Scenarios**:

1. **Given** the map, **When** it loads, **Then** every driver is selected in the table and has a marker.
2. **Given** a driver on route, with an open Service Order, or temporarily stopped without one, **When** shown, **Then** the marker is green, red or yellow respectively, and the state is also conveyed by text (not color alone).
3. **Given** the drivers table, **When** the admin checks or unchecks a driver, **Then** that driver marker appears or disappears, so drivers can be viewed one by one or several at once.
4. **Given** the select-all checkbox of the table, **When** it is toggled, **Then** every driver is shown or hidden at once; it shows a mixed state when only some are selected.
5. **Given** a marker, **When** selected, **Then** the driver card is shown.
6. **Given** no driver is selected in the table, **When** the map is shown, **Then** it says so and shows no markers. There is no driver filter on the map itself.

---

### User Story 4 - Driver card (Priority: P1)

The administrator opens the detailed card of a driver.

**Independent Test**: Select a driver from the table or the map and verify every field, the Service Order detail and the WhatsApp link.

**Acceptance Scenarios**:

1. **Given** a selected driver, **When** the card is shown, **Then** it displays: full name, tractor plate, trailer plate, scheduled destination, preoperational inspection (completed / pending / not done), operational status, active Service Orders, and a WhatsApp contact button.
2. **Given** a driver with an open Service Order, **When** the card is shown, **Then** the affected unit, problem type, report date and time, reporter and current step of the order are visible.
3. **Given** the WhatsApp button, **When** activated, **Then** a WhatsApp chat with that driver opens in a new tab.
4. **Given** a driver without orders, **When** the card is shown, **Then** it says there are no active orders.

---

### User Story 5 - Register a Service Order (Priority: P1)

The administrator registers an incident that stops a unit, from a **New Service Order** button in the header.

**Independent Test**: Click the button, choose driver, unit and problem, save; the driver turns red and the active count grows.

**Acceptance Scenarios**:

1. **Given** the Control Panel, **When** it is shown, **Then** a "New Service Order" button sits on the right of the page title, aligned with it; the header does not have it.
2. **Given** the form, **When** the admin selects a driver, the affected unit (tractor / trailer / both) and the problem type and saves, **Then** a Pending order is created with the current date and time and the admin as reporter.
3. **Given** the form with a missing field, **When** saved, **Then** validation messages are shown and no order is created.
4. **Given** a created order, **When** the panel updates, **Then** the driver shows as stopped (red), the destination form is blocked, the affected units are no longer operational and the active count grows.

---

### User Story 6 - Header, settings and company identity (Priority: P2)

The header shows the signed-in administrator; language and theme live in a **Settings** menu entry.

**Acceptance Scenarios**:

1. **Given** the admin header, **When** shown, **Then** it displays the photo and name of the administrator in session (initials when there is no photo) and no language or theme controls.
2. **Given** the menu, **When** the admin opens **Settings**, **Then** a page offers the language (es/pt/en) and the theme (light/dark/system).
3. **Given** the login screen, **When** shown, **Then** it keeps the UREA logo; the White Martins logo is used in the admin menu.

---

### User Story 7 - Company identity and data isolation (Priority: P2)

Everything belongs to the company White Martins inside UREA.

**Acceptance Scenarios**:

1. **Given** the admin menu, **When** shown, **Then** the White Martins logo is displayed, and "UREA" appears as the parent platform in the footer.
2. **Given** a signed-in user, **When** fleet data is requested, **Then** it is requested only for the company of that user; a company without data gets an empty fleet.

### Edge Cases

- Fleet data fails to load: an error message with a "Retry" action.
- The fleet is empty: empty states in table, map and cards (zeros).
- A stored session without a company is ignored (the user signs in again).
- 320px width: no horizontal page scrolling (the table scrolls inside its own container).

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The admin menu MUST contain the control panel, user management, fleet management, dispatch assignments and settings.
- **FR-002**: Panel MUST show an "Active operational fleet" card (operational / registered tractor units, operational percentage, totals of tractor units and trailers, chips for maintenance, immobilized and trailers OK), plus the active Service Orders and the drivers on route. A unit is operational unless an active Service Order affects it.
- **FR-003**: Admin MUST issue complete dispatch assignments from the dedicated admin module; see `008-dispatch-assignment/spec.md`.
- **FR-004**: Dispatch assignment MUST NOT create a Service Order, and is rejected while the driver has an open order or an unfinished dispatch.
- **FR-005**: A Service Order represents only an event that prevents normal operation (tractor failure, trailer problem, missing or expired documentation, or other stoppage). Affected unit: tractor / trailer / both.
- **FR-006**: A Service Order records the affected unit, problem type, report date and time, reporter and a status: Pending → In progress → Resolved → Unit released. It is **active** until the unit is released.
- **FR-007**: Operational status of a driver MUST distinguish assigned/awaiting departure from on-route; an open Service Order remains stopped (red), a temporary stop remains yellow, and only a started trip is counted as on route.
- **FR-008**: Map MUST show a marker for each driver selected in the drivers table (all by default), colored by operational status with a legend. Selection is only done in the table (one by one or all at once); the map has no filter of its own.
- **FR-009**: Driver card MUST show the fields listed in User Story 4, including a WhatsApp link (`wa.me`) that opens in a new tab.
- **FR-010**: Preoperational inspection MUST be shown as completed, pending or not done.
- **FR-011**: The White Martins logo MUST appear in the admin menu and the UREA platform in the footer; the login screen keeps the UREA logo.
- **FR-012**: Users MUST belong to a company; fleet data MUST be requested and held per company.
- **FR-013**: Fleet data MUST come from a `FleetService` interface with an in-memory mock adapter; no component calls `fetch`.
- **FR-014**: All new text MUST exist in `es`, `pt` and `en`; styling MUST use design tokens and work in light and dark.
- **FR-015**: The panel MUST be responsive from 320px, keyboard accessible, with controls of at least 44px.
- **FR-016**: The drivers table MUST have a selection checkbox per driver and a select-all checkbox (with mixed state) that control which drivers are shown on the map.
- **FR-017**: A "New Service Order" button, on the right of the Control Panel title, MUST open a form (driver, affected unit, problem type) that creates a Pending order reported by the signed-in admin. Only events that stop the operation are registered with it.
- **FR-018**: The admin header MUST show the photo (or initials) and name of the user in session, and MUST NOT contain language or theme controls; those live in Settings.

### Key Entities

- **Company**: id, name, logo.
- **Driver**: id, name, WhatsApp phone, tractor plate, trailer plate, destination (optional), preoperational status, temporary-stop flag, GPS position.
- **Tractor / Trailer**: plate.
- **Service Order**: id, driver, affected unit, problem type, reported at, reporter, status.
- **User**: also has an optional photo URL.
- **Operational status**: `on_route | stopped_os | stopped_temp | unassigned` (derived).

## Success Criteria _(mandatory)_

- **SC-001**: An admin assigns a destination in under 15 seconds.
- **SC-002**: 100% of new strings exist in the three languages (`npm run i18n:check`).
- **SC-003**: The panel works from 320px to desktop in both themes with no horizontal page scroll.
- **SC-004**: Lint, type-check, i18n check and tests pass.

## Assumptions

- Mock data is fictitious and resets on reload; there is no persistence until the backend exists.
- The map is a schematic SVG that projects GPS coordinates; swapping in a tile map later only touches the map component. Chosen to avoid a dependency and keep the shell offline-capable (constitution VII).
- **Out of scope** (later phases): advancing Service Orders (maintenance module) and reporting them from the driver module, the driver screen showing only the destination, more menu entries, a company management screen, a real GPS feed, real-time updates, notifications.
