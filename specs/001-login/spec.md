# Feature Specification: Login

**Feature Branch**: `001-login`

**Created**: 2026-11-29

**Status**: Implemented (mock backend)

**Input**: User description: "Create a login for the company Urea using its logo, with light and dark mode, in Spanish, Portuguese and English, as a web app that can later ship to the Android and iOS stores."

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Sign in with email and password (Priority: P1)

A Urea user opens the app, enters their email and password, and reaches the home screen.

**Why this priority**: Without authentication nothing else in the product is reachable.

**Independent Test**: Open `/login`, submit the demo credentials, and land on `/` showing a greeting with the user's name.

**Acceptance Scenarios**:

1. **Given** an anonymous visitor, **When** they open any protected URL, **Then** they are redirected to `/login` and, after signing in, returned to the URL they wanted.
2. **Given** valid credentials, **When** the user submits the form, **Then** a session is created and the home screen is shown.
3. **Given** wrong credentials, **When** the user submits, **Then** a clear error is shown and no session is created.
4. **Given** a signed-in user, **When** they open `/login`, **Then** they are sent to the home screen.
5. **Given** a signed-in user, **When** they choose "Sign out", **Then** the session is removed and `/login` is shown.

---

### User Story 2 - Helpful validation and feedback (Priority: P1)

The form tells the user what is wrong before and after contacting the server.

**Why this priority**: It prevents failed attempts and support requests.

**Independent Test**: Submit the empty form and a malformed email; verify the messages and that no request is made.

**Acceptance Scenarios**:

1. **Given** an empty form, **When** submitted, **Then** both fields show a "required" message and no request is sent.
2. **Given** a malformed email, **When** submitted, **Then** an "invalid email" message is shown.
3. **Given** a request in progress, **When** the user waits, **Then** the button is disabled and shows progress, preventing double submission.
4. **Given** the server is unreachable, **When** the user submits, **Then** a connection error is shown (distinct from wrong credentials).
5. **Given** the password field, **When** the user toggles visibility, **Then** the password is shown or hidden.

---

### User Story 3 - Language selection (Priority: P2)

The user can use the app in Spanish, Portuguese or English.

**Why this priority**: Urea operates in several markets.

**Independent Test**: Change the language on the login screen and verify all texts change without reloading.

**Acceptance Scenarios**:

1. **Given** a first visit, **When** the app loads, **Then** the browser language is used if supported (`pt-BR` maps to `pt`), otherwise Spanish.
2. **Given** the language selector, **When** the user picks a language, **Then** all texts update immediately and the choice is remembered.

---

### User Story 4 - Light and dark mode (Priority: P2)

The user can choose light, dark, or follow the system.

**Why this priority**: Comfort and accessibility; the brand identity is dark.

**Independent Test**: Toggle each mode and verify the page theme and persistence.

**Acceptance Scenarios**:

1. **Given** no stored preference, **When** the app loads, **Then** it follows the system theme without a flash of the wrong theme.
2. **Given** a manual choice, **When** the user reloads, **Then** the choice is restored and system changes are ignored.

---

### User Story 5 - Keep me signed in (Priority: P3)

The user can choose to stay signed in across browser restarts.

**Acceptance Scenarios**:

1. **Given** "Keep me signed in" checked, **When** the user signs in, **Then** the session survives closing the browser.
2. **Given** it unchecked, **When** the user signs in, **Then** the session lasts only for that tab.

### Edge Cases

- Local storage is unavailable (private mode): the app keeps working for the current visit.
- Stored session data is corrupted: it is ignored and the user sees the login.
- The user's language is not supported: Spanish is used.
- Email with surrounding spaces or uppercase letters is still accepted.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: System MUST authenticate users with email and password through an `AuthService` adapter.
- **FR-002**: System MUST protect all routes except `/login` and redirect anonymous users to it, preserving the requested URL.
- **FR-003**: System MUST validate email format and required fields on the client with translated messages.
- **FR-004**: System MUST distinguish invalid credentials, network failures and unknown errors.
- **FR-005**: System MUST prevent duplicate submissions while a request is in progress.
- **FR-006**: System MUST support `es`, `pt`, `en` with identical key sets and remember the choice.
- **FR-007**: System MUST support light, dark and system themes, persisted, without flashing on load.
- **FR-008**: System MUST display the Urea logo and use the brand palette via design tokens.
- **FR-009**: System MUST be installable as a PWA and usable inside a Capacitor shell.
- **FR-010**: System MUST be accessible: labelled controls, keyboard operation, announced errors, AA contrast.
- **FR-011**: System MUST let the user choose session persistence ("Keep me signed in").
- **FR-012**: System MUST ship with a mock backend selectable by `VITE_AUTH_MODE`, and an HTTP adapter for `urea-back`.

### Key Entities

- **User**: id, name, email.
- **Session**: access token and the signed-in user.
- **Credentials**: email and password (never stored).

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: A user can sign in in under 15 seconds with valid credentials.
- **SC-002**: 100% of user-visible strings exist in the three languages (checked in CI).
- **SC-003**: The login works at widths from 320px to desktop in both themes with no horizontal scrolling.
- **SC-004**: Unit tests, lint, type-check and translation check pass in CI before every deployment.

## Assumptions

- The real login endpoint in `urea-back` does not exist yet; the contract in `contracts/auth-api.md` is a proposal to agree with the backend team.
- Mock credentials (`demo@urea.com` / `Urea1234`) are for development only.
- Password recovery, registration, social login and MFA are out of scope for this feature.
- Tokens are kept in web storage for now; moving to `httpOnly` cookies or secure native storage is a follow-up before production.
