import { createContext } from 'react';
import type { Driver, FleetAssignmentUpdate, FleetSnapshot, NewServiceOrder, ReleaseInput, ServiceOrder } from '../types';

export type FleetState =
  { status: 'loading' } | { status: 'error' } | { status: 'ready'; fleet: FleetSnapshot };

export interface FleetContextValue {
  state: FleetState;
  reload: () => void;
  /** Rejects with a `FleetError`; on success the fleet in `state` is already updated. */
  assignDestination: (driverId: string, destination: string) => Promise<Driver>;
  applyDispatchAssignment: (assignment: FleetAssignmentUpdate) => void;
  /** Rejects with a `FleetError`; on success the new order is already part of `state`. */
  createServiceOrder: (input: NewServiceOrder) => Promise<ServiceOrder>;
  /** Rejects with a `FleetError`; on success the order in `state` is already released. */
  releaseServiceOrder: (orderId: string, input: ReleaseInput) => Promise<ServiceOrder>;
}

export const FleetContext = createContext<FleetContextValue | null>(null);
