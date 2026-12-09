import type { FleetUnit } from '../fleets/types';

export interface AssignmentPoint {
  lat: number;
  lng: number;
}

export interface AssignmentLocation {
  name: string;
  address: string;
  point: AssignmentPoint;
}

export type AssignmentUnavailableReason = 'trip_active' | 'service_order_active' | 'dispatch_assigned';
export type AssignmentTripStatus = 'idle' | 'on_route' | 'arrived' | 'completed';

export interface AssignmentDriver {
  id: string;
  name: string;
  email: string;
  available: boolean;
  unavailableReason?: AssignmentUnavailableReason | null;
}

export interface DispatchSignature {
  signedBy: string;
  signedAt: string;
  code: string;
}

export interface DispatchSheet {
  number: string;
  origin: string;
  destination: string;
  product: string;
  issuedAt: string;
  signature: DispatchSignature;
}

export interface DispatchAssignment {
  driverId: string;
  driverName: string;
  fleetUnit: FleetUnit;
  dispatch: DispatchSheet;
  origin: AssignmentLocation;
  destination: AssignmentLocation;
  route: AssignmentPoint[];
  status: AssignmentTripStatus;
}

export interface DispatchAssignmentOverview {
  drivers: AssignmentDriver[];
  fleetUnits: FleetUnit[];
  assignments: DispatchAssignment[];
}

export interface CreateDispatchAssignment {
  driverId: string;
  fleetUnitId: string;
  origin: AssignmentLocation;
  destination: AssignmentLocation;
  product: string;
}
