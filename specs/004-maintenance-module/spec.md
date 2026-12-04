# Feature Specification: Maintenance Module and Photo Evidence in Service Orders

**Feature Branch**: `004-maintenance-module`

**Created**: 2026-12-01

**Status**: Implemented (mock and HTTP services)

**Input**: Technical specification "Modulo de Mantenimiento v1.1, Frota White Martins, sistema UREA" (SDD). The module uses the in-memory fleet mock in mock mode and the authenticated `urea-back` API in HTTP mode.

## Context

The `maintenance` role used to land on a placeholder panel (`/maintenance`). This phase replaces it with the maintenance module: the technician receives, manages, repairs and closes the Service Orders (SO) reported by drivers or opened by hand. It also adds **photo evidence** to the SO across modules: the driver attaches an opening photo, maintenance attaches a closing photo, and the admin sees both.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - See what is broken and where (Priority: P1)

**Independent Test**: Sign in as maintenance; the header shows the title, photo and name; the map and list show only the units with an open SO.

**Acceptance Scenarios**:

1. **Given** the technician signs in, **When** the module loads, **Then** the top bar shows the title "MAINTENANCE" on the left and the photo (initials when there is none) and full name on the right.
2. **Given** the fleet has open and released SO, **When** the module loads, **Then** the map has a red marker only for each unit with an open SO, and the list shows only open SO.
3. **Given** the map, **When** the technician clicks a marker, **Then** it shows the driver name, the unit, the reason of the failure and the current location, and the SO detail opens.
4. **Given** the list, **When** shown, **Then** each row shows SO number, opening date and time, driver, unit, reason and status.
5. **Given** there are no open SO, **When** the module loads, **Then** the map and the list say so.

---

### User Story 2 - Find a unit (Priority: P1)

**Acceptance Scenarios**:

1. **Given** the search box, **When** the technician types, **Then** the list and the map keep only the SO whose driver name, tractor number or trailer number contain the text (case and accent insensitive).
2. **Given** a text that matches nothing, **When** typed, **Then** a "no results" message is shown.
3. **Given** the text is cleared, **When** done, **Then** every open SO is shown again.

---

### User Story 3 - Open a Service Order by hand (Priority: P2)

**Acceptance Scenarios**:

1. **Given** the module, **When** shown, **Then** the button "OPEN SERVICE ORDER" is visible and, when pressed, opens the same form the admin uses (driver, unit, problem and an optional photo of the failure).
2. **Given** a valid form, **When** saved, **Then** a Pending SO appears in the list and on the map.
3. **Given** the form (admin or maintenance), **When** the user takes or chooses a photo, **Then** it is previewed (and can be removed) and, once saved, it is the opening photo of the SO; without a photo the SO is created anyway.

---

### User Story 4 - Read the SO detail with the opening photo (Priority: P1)

**Acceptance Scenarios**:

1. **Given** the technician selects a SO (row or marker), **When** the detail opens, **Then** section 1 shows driver, tractor, trailer, reason, date and time.
2. **Given** the SO has an opening photo, **When** the detail opens, **Then** section 2 shows the photo taken by the driver.
3. **Given** the SO has no opening photo, **When** the detail opens, **Then** section 2 says "No image attached".

---

### User Story 5 - Close the repair and release the unit (Priority: P1)

**Independent Test**: Select an open SO, describe the work, attach a photo and press "COMPLETE AND RELEASE UNIT"; the SO leaves the open list and becomes "Unit released".

**Acceptance Scenarios**:

1. **Given** an open SO, **When** the detail opens, **Then** section 3 has the work-description field, the button "Take / upload repair photo" and the button "COMPLETE AND RELEASE UNIT".
2. **Given** the description is empty, **When** the technician presses the release button, **Then** a validation message appears and nothing is saved.
3. **Given** a valid description (with or without photo), **When** the technician releases the unit, **Then** the SO is closed with status "Unit released", the description, the photo and the release time are stored, and the unit leaves the map and the open list.
4. **Given** the unit was released, **When** the service confirms, **Then** the technician is told that the driver and the administrator were notified.
5. **Given** a released SO is still selected, **When** the detail is shown, **Then** it is read-only and shows the closing photo, the work description and the release time.
6. **Given** releasing fails, **When** it happens, **Then** the error is shown in place and the SO stays open.

---

### User Story 6 - Driver attaches a photo of the failure (Priority: P1)

**Acceptance Scenarios**:

1. **Given** the Service Order form of the driver (opened from the "Open Service Order" button or from the inspection), **When** shown, **Then** it offers "Take photo of the failure" (device camera) and "Choose from gallery".
2. **Given** a photo is picked, **When** it is accepted, **Then** a preview is shown with an option to remove it.
3. **Given** the driver removes the photo, **When** done, **Then** the preview disappears and the form says "No photo attached".
4. **Given** a file that is not an image, or larger than 10 MB, **When** picked, **Then** a message explains it and nothing is attached.
5. **Given** the form with or without a photo, **When** sent, **Then** the SO is created; the photo, if any, is attached to the SO. The photo never blocks the submission.

---

### User Story 7 - Admin sees both photos (Priority: P1)

**Acceptance Scenarios**:

1. **Given** the Control Panel, **When** it loads, **Then** a "Service Orders" table lists every SO (open and released), newest first, each with a "View detail" action.
2. **Given** an SO detail, **When** opened, **Then** it shows the opening photo and the closing photo, each with its label ("Opening photo" / "Closing photo") and placed side by side (stacked on narrow screens).
3. **Given** a photo is missing, **When** shown, **Then** its slot says "No image attached".
4. **Given** the detail, **When** shown, **Then** it also shows the observations of the driver (opening) and of the technician (closing), and the report time and the release time.

---

### User Story 8 - Settings (Priority: P3)

1. **Given** the maintenance menu, **When** the technician opens **Settings**, **Then** the shared page offers language and theme.

### Edge Cases

- Fleet data fails to load: message with "Retry".
- Two quick presses of the release button release once (button busy while saving).
- Releasing an SO that is already released: rejected, nothing changes.
- 320px width: no horizontal page scrolling; tables scroll inside their own box.
- Camera unavailable: the gallery choice still works (it is a file input).

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The maintenance role MUST land on `/maintenance` showing the maintenance module; its menu has "Maintenance" and "Settings".
- **FR-002**: The top bar MUST show the title "MAINTENANCE" and the photo (or initials) and full name of the signed-in user.
- **FR-003**: The module MUST offer "OPEN SERVICE ORDER" (shared form with the admin) and a search by driver name, tractor number and trailer number.
- **FR-004**: The map MUST show only units with an open SO, as red markers; selecting one MUST show driver, unit, reason and current location.
- **FR-005**: The list MUST show only open SO with number, opening date and time, driver, unit, reason and status.
- **FR-006**: The SO detail MUST have three sections: general information, opening photo evidence, repair and closure.
- **FR-007**: Releasing MUST require the work description, accept an optional closing photo, close the SO ("Unit released"), store description, photo and release time, and notify the driver and the administrator (through the service).
- **FR-008**: Maintenance data MUST come from `FleetService` (`releaseServiceOrder` is new), with mock and HTTP adapters; no component calls `fetch`.
- **FR-009**: The SO forms of the driver, the admin and maintenance MUST allow taking or choosing one photo, previewing it and removing it; the photo is optional and never blocks the submission.
- **FR-010**: A photo MUST be an image of at most 10 MB; otherwise it is rejected with a message.
- **FR-011**: The SO MUST keep the opening photo, the closing photo, the description of the driver, the description of the technician and the release time.
- **FR-012**: The admin MUST be able to open the detail of any SO and see both photos with clear labels, both observations and both dates.
- **FR-013**: All text MUST exist in `es`, `pt` and `en`; styling MUST use design tokens and work in light and dark; controls MUST be at least 44px, labelled and keyboard accessible; responsive from 320px.
- **FR-014**: Settings MUST be the same shared page as admin and driver.

### Key Entities

- **Service Order** (extends the existing one): `openingPhoto?`, `closingPhoto?`, `closingNotes?`, `releasedAt?`. Photos travel as image data URLs in the mock; the HTTP adapter will upload them.
- **Release**: description of the work (required, up to 500 characters) and an optional photo.

## Success Criteria _(mandatory)_

- **SC-001**: A technician releases a unit from sign-in in under 1 minute.
- **SC-002**: 100% of new strings exist in the three languages (`npm run i18n:check`).
- **SC-003**: The module works from 320px to desktop in both themes with no horizontal page scroll.
- **SC-004**: Lint, type-check, i18n check and tests pass.

## Assumptions

- Mock data is fictitious and resets on reload. The admin, driver and maintenance mocks are independent in this phase (an SO opened by the driver is not seen by maintenance until the backend exists); maintenance and admin are seeded from the same fleet data.
- The closing photo is **optional** (the specification does not say it is mandatory); the work description is required.
- "Current location" is shown as coordinates; there is no reverse geocoding.
- The notification on release is a contract of `FleetService.releaseServiceOrder` (the backend notifies the driver and the admin); the mock only records it. Push notifications to maintenance when an SO is opened are out of scope.
- The shared "new Service Order" form (and its `serviceOrder.*` texts) moves from `admin` to `fleet` because two modules use it.
- Photo files are read with the browser (a file input, with `capture` for the camera); no native camera plugin.
- **Out of scope** (later phases): moving an SO through "In progress" / "Resolved" from this screen, re-inspection of the driver after a release, push notifications to maintenance when an SO is opened, a tile map.
