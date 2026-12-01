# Implementation Plan: Maintenance Module and Photo Evidence

**Branch**: `004-maintenance-module` | **Date**: 2026-12-01 | **Spec**: [spec.md](./spec.md)

## Summary

A new feature `features/maintenance` (UI over the existing `features/fleet` state). The fleet domain
grows: photo and closure fields on `ServiceOrder` and `FleetService.releaseServiceOrder`. Pieces used
by more than one feature move or are created in shared places (constitution II): the "new Service
Order" form, the order facts and the order badge go to `features/fleet/components`; the photo picker
and the photo viewer go to `shared/components`.

## Technical Context

Same stack as 001-003. **No new dependencies.**

## Constitution Check

| Principle             | Status                                                                                   |
| --------------------- | ---------------------------------------------------------------------------------------- |
| I. Spec-Driven        | This folder                                                                              |
| II. Feature-first     | `maintenance` exposes only `index.ts`; shared UI in `fleet` / `shared`                   |
| III. Test-first       | Photo lib, service, schema, search, picker, driver form, admin detail, maintenance flows |
| IV. i18n              | New namespace `maintenance`; `photo.*` in `common`; `serviceOrder.*` moves to `fleet`    |
| V. Tokens, light/dark | Existing tokens only                                                                     |
| VI. Store-ready       | File inputs with `capture` work in the browser and in the Capacitor webview; 16px inputs |
| VII. Simplicity       | Data URLs and file inputs; no camera plugin, no image library, no map library            |

## Source Code

```text
src/
├── shared/
│   ├── lib/photo.ts                    # readPhoto(file): validates type/size, returns a data URL
│   └── components/
│       ├── PhotoField/                 # take / choose / preview / remove
│       └── PhotoEvidence/              # labelled photo, or "No image attached"
├── features/fleet/
│   ├── types.ts                        # ServiceOrder + photos and closure; ReleaseInput
│   ├── services/                       # FleetService.releaseServiceOrder + mock
│   ├── state/                          # FleetProvider.releaseServiceOrder
│   └── components/                     # NewServiceOrderDialog/Form (from admin), ServiceOrderFacts, OrderStatusBadge
├── features/driver/                    # SO form gets the photo picker
├── features/admin/                     # ServiceOrdersTable + ServiceOrderDetailDialog
└── features/maintenance/
    ├── lib/orders.ts                   # openOrders(), matchesQuery()
    ├── schemas/releaseSchema.ts
    ├── layout/MaintenanceLayout.tsx
    ├── pages/                          # MaintenanceRoutes, MaintenancePage
    └── components/                     # OrdersMap, OrdersList, OrderSheet (ficha), ReleaseForm
```

## Key Decisions

1. **Maintenance reuses `FleetProvider`**: the data it needs (drivers with position, orders) is the fleet
   snapshot; releasing updates the order in place and the "open" views are derived (`isOrderActive`).
2. **Photos are data URLs** inside the order for now. The service contract hides it: the HTTP adapter will
   upload and return URLs without touching the UI.
3. **`PhotoField` has two file inputs**: one with `capture="environment"` (camera) and one without
   (gallery); a single input with `capture` would hide the gallery on phones.
4. **Release notification belongs to the backend**: the mock records who was notified, the UI only reports
   the outcome of the service call.
5. **Search is pure** (`matchesQuery`), normalizing accents and case, applied to both map and list.
6. **Detail stays after release** (read-only) so the technician sees what was stored.

## Complexity Tracking

No constitution violations.
