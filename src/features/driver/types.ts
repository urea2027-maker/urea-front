import type { GeoPoint, ServiceOrder } from '@/features/fleet';

/** Points the driver checks before leaving, in the order of the form. */
export const INSPECTION_ITEMS = [
  'exterior',
  'tires',
  'fluids',
  'lights',
  'brakes',
  'trailerCargo',
  'documents',
] as const;

export type InspectionItemId = (typeof INSPECTION_ITEMS)[number];

export type InspectionResult = 'conforming' | 'observation';

export type InspectionAnswers = Record<InspectionItemId, InspectionResult>;

/** What the driver sends when completing the inspection. */
export interface InspectionSubmission {
  answers: InspectionAnswers;
  /** Free text ("Additional observations"). */
  notes: string;
}

export interface Signature {
  signedBy: string;
  /** ISO 8601. */
  signedAt: string;
  /** Verification code printed on the signature stamp. */
  code: string;
}

/** Official document that authorizes the departure. */
export interface DispatchSheet {
  number: string;
  origin: string;
  destination: string;
  product: string;
  /** ISO 8601, generated when the sheet is issued. */
  issuedAt: string;
  signature: Signature;
}

/** Arrival point scheduled by the administrator. */
export interface Destination {
  name: string;
  address: string;
  point: GeoPoint;
}

export interface Vehicle {
  /** Make and model of the tractor unit. */
  model: string;
  tractorPlate: string;
  trailerPlate: string;
}

/** `arrived` waits for the unloading; `completed` waits for the next trip. */
export type TripStatus = 'idle' | 'on_route' | 'arrived' | 'completed';

/** Who registered the arrival: the driver in the modal, or the GPS reaching the destination. */
export type ArrivalSource = 'driver' | 'gps';

export interface Arrival {
  /** ISO 8601. */
  at: string;
  source: ArrivalSource;
}

export interface Inspection {
  status: 'pending' | 'completed';
  /** ISO 8601; only when completed. */
  completedAt: string | null;
}

/** Everything the driver screen needs, for the driver in session. */
export interface DriverTrip {
  vehicle: Vehicle;
  dispatch: DispatchSheet;
  destination: Destination;
  /** Traced route from the origin to the destination. */
  route: GeoPoint[];
  /** Last known position. */
  position: GeoPoint;
  inspection: Inspection;
  /** Orders of this driver, open and closed; see `activeOrdersOf`. */
  serviceOrders: ServiceOrder[];
  status: TripStatus;
  /** ISO 8601; set from the departure on. */
  departedAt: string | null;
  /** Set when the destination is confirmed. */
  arrival: Arrival | null;
  /** ISO 8601; set when the unloading is confirmed. */
  unloadedAt: string | null;
}

/** What the driver enters to report a problem; the rest is filled in by the service. */
export interface NewDriverServiceOrder {
  unit: ServiceOrder['unit'];
  problem: ServiceOrder['problem'];
  description: string;
  /** Optional photo of the failure (image data URL); the order is created with or without it. */
  openingPhoto?: string;
  reportedBy: string;
}

/** Recorded every time the speed goes above the limit. */
export interface SpeedViolation {
  /** ISO 8601. */
  at: string;
  speedKmh: number;
  limitKmh: number;
  position: GeoPoint;
}

/** Reasons that keep the unit from leaving. */
export type DepartureBlocker = 'inspection_pending' | 'open_service_order';
