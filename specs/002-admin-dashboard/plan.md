# Implementation Plan: Administration Module (Control Panel)

**Branch**: `002-admin-dashboard` | **Date**: 2026-11-30 | **Spec**: [spec.md](./spec.md)

## Summary

Two feature modules: `features/fleet` (domain: types, derived status, `FleetService` + mock adapter,
provider and hook) and `features/admin` (layout and Control Panel UI). Company identity lives in
`shared/company` because auth and admin both use it. The admin route replaces the placeholder panel.

## Technical Context

Same stack as 001. **No new dependencies.** The map is an SVG base with HTML markers that project lat/lng.

## Constitution Check

| Principle             | Status                                                                           |
| --------------------- | -------------------------------------------------------------------------------- |
| I. Spec-Driven        | This folder                                                                      |
| II. Feature-first     | `fleet` (data) and `admin` (UI) expose only `index.ts`; shared company in shared |
| III. Test-first       | Status logic, dispatch assignment, panel flows, routing                          |
| IV. i18n              | New namespaces `fleet` and `admin`, plus `common.company`                        |
| V. Tokens, light/dark | New tokens: `--brand-white`, `--color-warning`                                   |
| VI. Store-ready       | Safe-area, 16px inputs, `wa.me` link works in the Capacitor shell                |
| VII. Simplicity       | No map, chart or UI library; plain context state                                 |

## Source Code

```text
src/
├── shared/company/            # companies registry (White Martins), CompanyId
├── shared/components/CompanyLogo/
├── features/fleet/
│   ├── types.ts               # Driver, ServiceOrder, FleetSnapshot, statuses
│   ├── status.ts              # operationalStatus(), summarize(), activeOrders()
│   ├── services/              # FleetService, mock adapter + seed data per company
│   ├── state/                 # fleetContext, FleetProvider, useFleet
│   └── index.ts
└── features/admin/
    ├── layout/AdminLayout     # admin navigation, user header and UREA footer
    ├── assignments/           # complete dispatch assignment form, list, HTTP/mock service
    ├── pages/                 # ControlPanelPage, DispatchAssignmentsPage, SettingsPage, AdminRoutes
    └── components/            # SummaryCards, FleetMap, DriversTable, DriverCard, NewServiceOrderDialog
```

## Key Decisions

1. **Operational status is derived**, never stored; scheduled dispatches are distinguished from trips
   that have actually started.
2. **Mock per company** (`Record<CompanyId, seed>`): isolation is exercised from day one.
3. **The admin can register a Service Order** (New Service Order button) but not advance it; advancing
   is for the maintenance module in a later phase. A unit is operational unless an active order affects it.
4. **Markers are real buttons** over an SVG base map: keyboard and screen-reader friendly, with text
   as well as color for the status.
5. **`User.companyId`** is added to the session; sessions without it are discarded.
6. **Admin routes are nested** (`/admin`, `/admin/settings`) under one shell that holds the fleet state,
   so moving between pages does not reload it. The shell also hosts the header (user, logout).
7. **Map visibility is owned by the table** (set of hidden driver ids; empty means all shown).
8. **Photo with fallback**: `User.avatarUrl` is optional; initials are shown until the backend provides it.
9. The New Service Order form uses a native `<dialog>` (no dependency); tests stub `showModal` for jsdom.

## Complexity Tracking

No constitution violations.
