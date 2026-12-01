# Implementation Plan: Driver Module

**Branch**: `003-driver-module` | **Date**: 2026-11-30 | **Spec**: [spec.md](./spec.md)

## Summary

A new feature `features/driver` (domain, services, state, UI). Pieces that now have two consumers move
to `shared/` (constitution II): the app shell (sidebar, top bar, footer), the settings page, the
native-dialog wrapper, a textarea field and the map projection helpers. `features/fleet` is only used for
its types (`ServiceOrder`, `ServiceUnit`, `ProblemType`, `GeoPoint`) and `activeOrdersOf`.

## Technical Context

Same stack as 001/002. **No new dependencies.**

## Constitution Check

| Principle             | Status                                                                                 |
| --------------------- | -------------------------------------------------------------------------------------- |
| I. Spec-Driven        | This folder                                                                            |
| II. Feature-first     | `driver` exposes only `index.ts`; shell/settings/dialog/geo moved to `shared`          |
| III. Test-first       | Rules, schemas, services, telemetry, provider, page flows, routing                     |
| IV. i18n              | New namespace `driver` (es/pt/en); `settings.*` moves to `common`                      |
| V. Tokens, light/dark | Existing tokens only                                                                   |
| VI. Store-ready       | Geolocation, audio and vibration are optional with a fallback; 16px inputs; safe areas |
| VII. Simplicity       | SVG gauge and map, Web Audio beep, no chart/map/UI library                             |

## Source Code

```text
src/
├── shared/
│   ├── components/AppShell/          # sidebar + top bar + footer (was AdminLayout)
│   ├── components/SettingsPanel/     # language + theme page (was admin SettingsPage)
│   ├── components/Dialog/            # native <dialog> wrapper (was inside the admin dialog)
│   ├── components/TextAreaField/
│   └── lib/geo.ts                    # bounds + projection (was inside FleetMap)
└── features/driver/
    ├── types.ts                      # DriverTrip, DispatchSheet, inspection, speed violation
    ├── trip.ts                       # INSPECTION_ITEMS, departureBlockers(), orderDefaultsFor()
    ├── errors.ts                     # DriverError(code)
    ├── schemas/                      # inspectionSchema, driverOrderSchema
    ├── services/                     # DriverService + mock; TelemetryService + mock + geolocation
    ├── lib/speedAlert.ts             # beep + vibration, both best-effort
    ├── state/                        # driverContext, DriverProvider, useDriver
    ├── layout/DriverLayout.tsx
    ├── pages/                        # DriverRoutes, DriverHomePage
    └── components/                   # UnitSection, RouteMap, InspectionChecklist, DispatchSheet,
                                      # TripActions, Speedometer, ServiceOrderDialog/Form
```

## Key Decisions

1. **Blocking rules are derived** (`departureBlockers`) from the inspection status and the active orders,
   never stored: the chip, the reasons and the start button cannot disagree. The mock service applies the
   same rule when starting the trip (it rejects with `blocked`).
2. **Every mutation returns the updated trip**, so the provider just replaces its state and the server
   stays the source of truth for the rules.
3. **Two interfaces**: `DriverService` (trip data and actions) and `TelemetryService` (GPS samples). The
   simulator is the default; `geolocation` is chosen with `VITE_TELEMETRY_MODE=gps`.
4. **Speed excess is edge-triggered** in the provider: one record, one alert per excess (crossing from
   up to 80 to above 80), while the red state follows the speed.
5. **Inspection and Service Order**: an observation never creates an order silently; the inspection
   "Open Service Order" button opens the same form with unit, problem and description inferred from the
   failing items (`orderDefaultsFor`).
6. **Opening an order stops the trip** (see spec assumptions).
7. The gauge is an SVG arc with `role="meter"`; the alert is a `role="alert"` message, so it does not
   depend on color alone.

## Complexity Tracking

No constitution violations.
