import type { GeoPoint } from '@/shared/lib/geo';

export type { GeoPoint };

export type PreoperationalStatus = 'completed' | 'pending' | 'not_done';

/** Derived, never stored: see `operationalStatus` in `status.ts`. */
export type OperationalStatus = 'assigned' | 'on_route' | 'arrived' | 'stopped_os' | 'stopped_temp' | 'unassigned';
export type DriverTripStatus = 'idle' | 'on_route' | 'arrived' | 'completed';

export type ServiceUnit = 'tractor' | 'trailer' | 'both';

export type ProblemType = 'mechanical' | 'trailer' | 'documentation' | 'other';

/** `released` closes the order; every earlier step still keeps the unit blocked. */
export type ServiceOrderStatus = 'pending' | 'in_progress' | 'resolved' | 'released';

export interface Vehicle {
  plate: string;
}

export interface Driver {
  id: string;
  name: string;
  /** Digits only, with country code (used for wa.me). */
  phone: string;
  tractorPlate: string;
  trailerPlate: string;
  destination: string | null;
  /** Present when the driver has a stored dispatch trip; legacy records may omit it. */
  tripStatus?: DriverTripStatus | null;
  preoperational: PreoperationalStatus;
  /** Stopped for a reason that is not an incident (traffic, rest, loading...). */
  stoppedTemporarily: boolean;
  position: GeoPoint;
}

/** Only exists for an event that prevents normal operation. */
export interface ServiceOrder {
  id: string;
  driverId: string;
  unit: ServiceUnit;
  problem: ProblemType;
  /** ISO 8601. */
  reportedAt: string;
  reportedBy: string;
  status: ServiceOrderStatus;
  /** What the reporter wrote about the problem; the driver always writes one, the admin may not. */
  description?: string;
  /** Photo of the failure taken by the reporter (image data URL, or a URL once the backend stores it). */
  openingPhoto?: string;
  /** Photo of the repaired unit, attached by maintenance when releasing it. */
  closingPhoto?: string;
  /** What maintenance did to fix it; set with the release. */
  closingNotes?: string;
  /** ISO 8601; set when the unit is released. */
  releasedAt?: string;
}

export interface WhatsAppContact {
  id: string;
  name: string;
  /** Digits only, with country code. */
  phone: string;
}

export interface FleetSnapshot {
  tractors: Vehicle[];
  trailers: Vehicle[];
  drivers: Driver[];
  serviceOrders: ServiceOrder[];
  maintenanceContacts: WhatsAppContact[];
}

export interface FleetAssignmentUpdate {
  driverId: string;
  driverName: string;
  tractorPlate: string;
  trailerPlate: string;
  destination: string;
  position: GeoPoint;
}

export interface FleetSummary {
  /** Registered tractor units and how many of them are not blocked by an active order. */
  tractors: { operational: number; total: number };
  trailers: { operational: number; total: number };
  activeServiceOrders: number;
  /** Active orders already being worked on (In progress or Resolved). */
  inMaintenance: number;
  /** Active orders still waiting for the shop (Pending). */
  immobilized: number;
  driversOnRoute: number;
}

/** What maintenance enters to close an order and release the unit. */
export interface ReleaseInput {
  /** Description of the work done. */
  notes: string;
  /** Optional photo of the repaired unit (image data URL). */
  photo?: string;
}

/** Who was told that a unit was released. */
export interface ReleaseNotification {
  orderId: string;
  driverId: string;
  /** ISO 8601. */
  at: string;
}

/** What the admin enters to register an incident; the rest is filled in by the service. */
export interface NewServiceOrder {
  driverId: string;
  unit: ServiceUnit;
  problem: ProblemType;
  reportedBy: string;
  /** Optional photo of the failure (image data URL). */
  openingPhoto?: string;
}
