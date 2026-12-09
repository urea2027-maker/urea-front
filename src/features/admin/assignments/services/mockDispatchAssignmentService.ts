import { DispatchAssignmentError } from '../dispatchAssignmentError';
import { setMockDriverTrip } from '@/features/driver';
import { DEFAULT_COMPANY_ID } from '@/shared/company/companies';
import type { FleetUnitService } from '../../fleets/services/fleetUnitService';
import type { UserManagementService } from '../../users/services/userManagementService';
import type {
  AssignmentDriver,
  DispatchAssignment,
  DispatchAssignmentOverview,
} from '../types';
import type { DispatchAssignmentService } from './dispatchAssignmentService';

const drivers: AssignmentDriver[] = [
  { id: 'driver-user', name: 'Driver Urea', email: 'driver@urea.com', available: true },
];

const fleetUnits: DispatchAssignmentOverview['fleetUnits'] = [
  { id: 'fleet-demo-1', tractorPlate: 'WMA-8422', trailerPlate: 'CQA-1021', model: 'Volvo FH-540' },
  { id: 'fleet-demo-2', tractorPlate: 'WMA-9104', trailerPlate: 'CQA-0881', model: 'Scania R450' },
];

const pause = (delayMs: number) => new Promise<void>((resolve) => setTimeout(resolve, delayMs));

export function createMockDispatchAssignmentService({
  delayMs = 0,
  fleetUnitService,
  usersService,
}: {
  delayMs?: number;
  fleetUnitService?: FleetUnitService;
  usersService?: UserManagementService;
} = {}): DispatchAssignmentService {
  let currentDrivers = structuredClone(drivers);
  let currentUnits = structuredClone(fleetUnits);
  const assignments: DispatchAssignment[] = [];
  let sequence = 1;

  const readOverview = async (): Promise<DispatchAssignmentOverview> => {
    if (usersService) {
      const users = await usersService.list();
      currentDrivers = users
        .filter((user) => user.role === 'driver')
        .map((user) => {
          const assignment = assignments.find(
            (item) => item.driverId === user.id && item.status !== 'completed',
          );
          return {
            id: user.id,
            name: `${user.firstName} ${user.lastName}`.trim() || user.email,
            email: user.email,
            available: assignment === undefined,
            ...(assignment ? { unavailableReason: 'dispatch_assigned' as const } : {}),
          };
        });
    }
    if (fleetUnitService) currentUnits = await fleetUnitService.list();
    return structuredClone({ drivers: currentDrivers, fleetUnits: currentUnits, assignments });
  };

  return {
    async getOverview() {
      await pause(delayMs);
      return readOverview();
    },
    async create(input) {
      await pause(delayMs);
      await readOverview();
      const driver = currentDrivers.find((item) => item.id === input.driverId);
      const unit = currentUnits.find((item) => item.id === input.fleetUnitId);
      if (!driver || !unit) throw new DispatchAssignmentError('not_found');
      if (!driver.available || (unit.assignedDriverId && unit.assignedDriverId !== driver.id))
        throw new DispatchAssignmentError('blocked');
      if (
        !input.origin.name.trim() || !input.origin.address.trim() || !input.destination.name.trim() ||
        !input.destination.address.trim() || !input.product.trim() ||
        input.origin.name.length > 120 || input.origin.address.length > 120 ||
        input.destination.name.length > 120 || input.destination.address.length > 120 ||
        input.product.length > 120 ||
        !Number.isFinite(input.origin.point.lat) || !Number.isFinite(input.origin.point.lng) ||
        !Number.isFinite(input.destination.point.lat) || !Number.isFinite(input.destination.point.lng) ||
        input.origin.point.lat < -90 || input.origin.point.lat > 90 ||
        input.destination.point.lat < -90 || input.destination.point.lat > 90 ||
        input.origin.point.lng < -180 || input.origin.point.lng > 180 ||
        input.destination.point.lng < -180 || input.destination.point.lng > 180
      ) throw new DispatchAssignmentError('invalid');

      const issuedAt = new Date().toISOString();
      const suffix = String(sequence++).padStart(6, '0');
      const assignment: DispatchAssignment = {
        driverId: driver.id,
        driverName: driver.name,
        fleetUnit: { ...unit, assignedDriverId: driver.id },
        dispatch: {
          number: `HD-${issuedAt.slice(0, 10).replaceAll('-', '')}-${suffix}`,
          origin: `${input.origin.name}, ${input.origin.address}`,
          destination: `${input.destination.name}, ${input.destination.address}`,
          product: input.product.trim(),
          issuedAt,
          signature: { signedBy: 'Demo Urea', signedAt: issuedAt, code: `WM-${suffix}` },
        },
        origin: structuredClone(input.origin),
        destination: structuredClone(input.destination),
        route: [structuredClone(input.origin.point), structuredClone(input.destination.point)],
        status: 'idle',
      };
      await fleetUnitService?.setAssignedDriver?.(unit.id, driver.id);
      unit.assignedDriverId = driver.id;
      driver.available = false;
      driver.unavailableReason = 'dispatch_assigned';
      assignments.unshift(assignment);
      setMockDriverTrip(DEFAULT_COMPANY_ID, driver.id, {
        vehicle: {
          model: unit.model,
          tractorPlate: unit.tractorPlate,
          trailerPlate: unit.trailerPlate,
        },
        dispatch: assignment.dispatch,
        destination: assignment.destination,
        route: assignment.route,
        position: assignment.origin.point,
        inspection: { status: 'pending', completedAt: null },
        serviceOrders: [],
        status: 'idle',
        departedAt: null,
        arrival: null,
        unloadedAt: null,
      });
      return structuredClone(assignment);
    },
  };
}
