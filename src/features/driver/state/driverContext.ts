import { createContext } from 'react';
import type { GeoPoint, ServiceOrder } from '@/features/fleet';
import type {
  ArrivalSource,
  DriverTrip,
  InspectionSubmission,
  NewDriverServiceOrder,
} from '../types';

export type DriverState =
  { status: 'loading' } | { status: 'error' } | { status: 'ready'; trip: DriverTrip };

/** What the GPS reports while the trip is in progress. */
export interface LiveData {
  /** Last sample, or the last known position of the trip before one arrives. */
  position: GeoPoint;
  /** Current speed in km/h; 0 when no trip is in progress. */
  speedKmh: number;
  /** The trip is in progress but the position cannot be read. */
  gpsUnavailable: boolean;
  /** Excesses of the speed limit recorded in the current trip. */
  violations: number;
}

export interface DriverContextValue {
  state: DriverState;
  /** Null until the trip is loaded. */
  live: LiveData | null;
  reload: () => void;
  /** Rejects with a `DriverError`; on success the trip in `state` is already updated. */
  submitInspection: (submission: InspectionSubmission) => Promise<void>;
  /** Rejects with a `DriverError`; on success the unit is blocked and a trip in progress is stopped. */
  openServiceOrder: (input: NewDriverServiceOrder) => Promise<ServiceOrder>;
  /** Rejects with a `DriverError`; on success the trip is in progress and tracking is on. */
  startTrip: () => Promise<void>;
  /** Rejects with a `DriverError`; on success the trip is "arrived" and tracking is off. */
  confirmArrival: (source?: ArrivalSource) => Promise<void>;
  /** Rejects with a `DriverError`; on success the trip is "completed". */
  confirmUnload: () => Promise<void>;
}

export const DriverContext = createContext<DriverContextValue | null>(null);
