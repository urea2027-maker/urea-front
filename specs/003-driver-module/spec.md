# Feature Specification: Driver Module (Cabina del Conductor) for White Martins

**Feature Branch**: `003-driver-module`

**Created**: 2026-11-30

**Status**: Implemented (mock and HTTP services)

**Input**: Technical specification "Modulo del Conductor v1.0, Frota White Martins, sistema UREA" (SDD). Services use in-memory mocks in mock mode and authenticated `urea-back` endpoints in HTTP mode.

## Context

The `driver` role lands on its own panel (`/driver`). Until now it was a placeholder; this phase replaces it with the driver module. The driver sees their unit, completes the pre-trip (check-in) inspection, reads the dispatch sheet, follows the route and reports problems. Settings (language and theme) live in a second menu entry, as in the admin module.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Know my unit and whether it may leave (Priority: P1)

The driver signs in and sees the operational state, their name and photo, the data of the unit and a status chip.

**Independent Test**: Sign in as driver and check the header, the unit data and the chip.

**Acceptance Scenarios**:

1. **Given** the driver signs in, **When** the module loads, **Then** the header shows the operational state ("On route" / "Off route") on the left and the photo (initials when there is none) and full name on the right.
2. **Given** the module, **When** it loads, **Then** it shows the vehicle model, the tractor number (plate), the trailer number (plate) and a status chip.
3. **Given** the inspection is pending or a Service Order is open, **When** the chip is computed, **Then** it is red "BLOCKED"; the text "UNIT BLOCKED" is shown prominently.
4. **Given** the inspection is completed and there is no open Service Order, **When** the chip is computed, **Then** it is green "CLEARED TO DEPART".

---

### User Story 2 - Complete the check-in inspection (Priority: P1)

The driver checks seven points of the unit before leaving.

**Independent Test**: Mark all items "Conforming", submit; the chip turns green. Mark one as "Observation" and check the rest of the flow.

**Acceptance Scenarios**:

1. **Given** the inspection, **When** shown, **Then** it lists: exterior condition, tires and pressure, oil and coolant levels, lights and signals, brakes and steering, trailer/cargo condition, valid documentation. Each is "Conforming" or "Observation", plus a free-text "Additional observations" field.
2. **Given** every item is "Conforming", **When** the driver completes the inspection, **Then** it is marked completed and the state moves toward the final departure check.
3. **Given** an item is left unanswered, **When** the driver submits, **Then** a validation message appears on that item and nothing is saved.
4. **Given** one or more items are "Observation", **When** the driver has not described the problem, **Then** the "Open Service Order" action of the inspection is disabled and asks for the description.
5. **Given** an "Observation" with its description, **When** the driver presses "Open Service Order", **Then** the Service Order form opens with the affected unit, the problem type and the description pre-filled; once created, the unit is BLOCKED.
6. **Given** the inspection is completed, **When** the module is shown, **Then** the form is replaced by a completed summary with date and time.

---

### User Story 3 - Read the dispatch sheet (Priority: P1)

**Acceptance Scenarios**:

1. **Given** the module, **When** shown, **Then** the dispatch sheet displays the sheet number, origin, destination, product/cargo, issue date and time and the digital signature of the dispatcher (name, signing time and code).

---

### User Story 4 - Start the trip (Priority: P1)

**Independent Test**: With the inspection completed, press "Start trip"; the state becomes "On route" and the speedometer starts.

**Acceptance Scenarios**:

1. **Given** the inspection is completed and there is no open Service Order, **When** shown, **Then** "Start trip" is enabled.
2. **Given** the inspection is pending, **When** shown, **Then** "Start trip" is disabled and says "Complete the inspection before leaving".
3. **Given** an open Service Order, **When** shown, **Then** "Start trip" is disabled and says "There is an open Service Order. Unit blocked". Both reasons are shown when both apply.
4. **Given** "Start trip" is pressed, **When** it succeeds, **Then** the departure time is recorded, the state becomes "On route" and GPS tracking is activated.
5. **Given** the trip is in progress, **When** shown, **Then** the departure time is displayed instead of the start button.

---

### User Story 5 - Report a problem at any time (Priority: P1)

**Acceptance Scenarios**:

1. **Given** the module in any state, **When** shown, **Then** the button "Open Service Order" is always visible.
2. **Given** the form (affected unit, problem type, description), **When** a field is missing, **Then** validation messages are shown and no order is created.
3. **Given** a valid form, **When** saved, **Then** a Pending order is created for the driver, the unit becomes BLOCKED and "Start trip" is disabled.
4. **Given** the trip is in progress, **When** a Service Order is opened, **Then** the trip stops (state "Off route", tracking off) because the unit is blocked.

---

### User Story 6 - Follow the route on the map (Priority: P2)

**Acceptance Scenarios**:

1. **Given** the module, **When** shown, **Then** the map shows the traced route, the destination programmed by the administrator (name and address) and a marker with the current position of the vehicle.
2. **Given** the trip is in progress, **When** GPS samples arrive, **Then** the position marker moves.

---

### User Story 7 - Speedometer and speed limit (Priority: P2)

**Acceptance Scenarios**:

1. **Given** the module, **When** shown, **Then** the speedometer shows the current speed in km/h and, permanently, the limit of 80 km/h.
2. **Given** the speed goes above 80 km/h, **When** the sample arrives, **Then** the speedometer turns red, an alert message is announced, and a sound and vibration alert is triggered (where the device supports them).
3. **Given** the limit is exceeded, **When** the excess starts, **Then** it is recorded in the system once per excess (speed, limit, time, position); staying above the limit does not record it again, going back below and above again does.
4. **Given** no GPS data can be read, **When** the trip is in progress, **Then** the speedometer says GPS is unavailable.

---

### User Story 8 - Confirm the destination and the unloading (Priority: P1)

**Independent Test**: Start a trip, confirm the destination in the modal, then confirm the unloading; the success modal says the driver waits for the next trip.

**Acceptance Scenarios**:

1. **Given** the module, **When** shown, **Then** it has the buttons "Confirm destination" and "Confirm unloading".
2. **Given** the trip is not in progress, **When** shown, **Then** both buttons are disabled; while it is in progress only "Confirm destination" is enabled; "Confirm unloading" stays disabled until the destination is confirmed.
3. **Given** the trip is in progress, **When** the driver presses "Confirm destination", **Then** a confirmation modal asks for it; cancelling changes nothing.
4. **Given** the confirmation modal, **When** the driver confirms, **Then** the arrival is registered (time and source "driver"), the state becomes "At destination", GPS tracking stops and "Confirm unloading" is enabled.
5. **Given** the trip is in progress, **When** a GPS sample places the vehicle within 150 m of the destination, **Then** it has the same effect as confirming the destination (source "GPS"), without the modal, and a message says the arrival was detected.
6. **Given** the destination is confirmed, **When** the driver presses "Confirm unloading", **Then** the unloading is registered and a modal says that the trip and the unloading were successful and that the driver waits for the next trip; the state becomes "Waiting for next trip" and "Start trip" is not offered.
7. **Given** a failure while confirming, **When** it happens, **Then** the error is shown in place and nothing changes.

---

### User Story 9 - Settings (Priority: P3)

1. **Given** the driver menu, **When** the driver opens **Settings**, **Then** the same page as the admin offers language (es/pt/en) and theme (light/dark/system).

### Edge Cases

- Trip data fails to load: error message with "Retry".
- The driver has no trip data (unknown id): same error state.
- Opening an order or starting the trip fails: the error is shown in place and nothing changes.
- Two quick presses of "Start trip" start a single trip (button busy while saving).
- Vibration or audio unavailable: the visual alert still works.
- 320px width: no horizontal page scrolling.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The driver role MUST land on `/driver` showing the driver module; its menu has "Driver Module" and "Settings".
- **FR-002**: The header MUST show the operational state ("On route" / "Off route"), the photo (or initials) and the full name of the signed-in driver.
- **FR-003**: The unit section MUST show vehicle model, tractor number, trailer number and a status chip.
- **FR-004**: The chip MUST be green "Cleared to depart" only when the inspection is completed AND there is no open Service Order; otherwise red "Blocked", with the text "UNIT BLOCKED".
- **FR-005**: The map MUST show the current position, the traced route and the destination assigned by the administrator.
- **FR-006**: The inspection MUST contain the seven items of the specification, each "Conforming" or "Observation", and a free-text additional observations field.
- **FR-007**: With every item conforming, the inspection MUST complete; with any observation, the description MUST be required and the "Open Service Order" action MUST be enabled only with it.
- **FR-008**: The dispatch sheet MUST show number, origin, destination, product, issue date and time and the digital signature of the dispatcher.
- **FR-009**: "Start trip" MUST be enabled only with a completed inspection and no open Service Order; when disabled it MUST show every reason. Starting records the departure time, sets "On route" and activates GPS tracking.
- **FR-010**: "Open Service Order" MUST always be available; creating one MUST block the unit and, if a trip is in progress, stop it.
- **FR-011**: The speedometer MUST show the real-time speed in km/h and the 80 km/h limit permanently; above the limit it MUST turn red, show an alert and trigger sound and vibration.
- **FR-012**: Every excess of the limit MUST be recorded through the driver service (once per excess).
- **FR-013**: Driver data MUST come from a `DriverService` interface and GPS samples from a `TelemetryService` interface, with mock and HTTP service adapters (plus a browser-geolocation adapter for telemetry); no component calls `fetch`.
- **FR-014**: In HTTP mode, the driver trip and actions MUST be scoped by the authenticated token; client-supplied company and driver IDs MUST NOT select another user's data.
- **FR-015**: All text MUST exist in `es`, `pt` and `en`; styling MUST use design tokens and work in light and dark; controls MUST be at least 44px, labelled and keyboard accessible; responsive from 320px.
- **FR-016**: Settings MUST be the same page for admin and driver (shared).
- **FR-017**: "Confirm destination" MUST only be enabled while the trip is in progress and MUST ask for confirmation in a modal; confirming registers the arrival, stops tracking and enables "Confirm unloading".
- **FR-018**: A GPS position within 150 m of the destination while the trip is in progress MUST register the arrival exactly as FR-017 does (source "GPS"), without the modal. Registering twice (driver and GPS) is harmless.
- **FR-019**: "Confirm unloading" MUST only be enabled once the destination is confirmed; it registers the unloading, shows a success modal and leaves the driver waiting for the next trip.

### Key Entities

- **Driver trip**: vehicle (model, tractor plate, trailer plate), dispatch sheet, destination (name, address, point), route (list of points), last position, inspection (pending/completed, date), the Service Orders of the driver, trip status (`idle` / `on_route` / `arrived` / `completed`), departure time, arrival (time and source `driver` | `gps`) and unloading time.
- **Dispatch sheet**: number, origin, destination, product, issued at, signature (signed by, signed at, code).
- **Inspection item**: `exterior`, `tires`, `fluids`, `lights`, `brakes`, `trailerCargo`, `documents`; result `conforming` | `observation`.
- **Telemetry sample**: position and speed in km/h.
- **Speed violation**: speed, limit, time and position.

## Success Criteria _(mandatory)_

- **SC-001**: A driver with a conforming unit goes from sign-in to "On route" in under 1 minute.
- **SC-002**: 100% of new strings exist in the three languages (`npm run i18n:check`).
- **SC-003**: The module works from 320px to desktop in both themes with no horizontal page scroll.
- **SC-004**: Lint, type-check, i18n check and tests pass.

## Assumptions

- Mock data is fictitious and resets on reload. In HTTP mode, trip and incident data is shared with the admin and maintenance modules through the backend.
- Opening a Service Order during a trip stops it: the specification does not say, and a blocked unit cannot keep moving.
- The inspection is not repeatable once completed in the same session; re-inspection after a release belongs to the maintenance phase.
- Real telemetry uses the browser/Capacitor geolocation (`VITE_TELEMETRY_MODE=gps`) and is persisted in HTTP mode; the default simulator is not persisted in HTTP mode.
- Sound uses a short Web Audio beep (no asset) and vibration uses `navigator.vibrate`, both optional.
- The map is the same schematic SVG as the admin one (no tile map, no dependency).
- Opening a Service Order after the arrival does not change the trip status; unloading can still be confirmed.
- **Out of scope** (later phases): the next trip (new dispatch sheet and inspection), releasing the unit (maintenance module), ETA/remaining distance, real routing, push notifications, offline queue of speed violations.
