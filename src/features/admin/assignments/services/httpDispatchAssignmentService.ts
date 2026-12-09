import { ApiRequestFailure, authenticatedFetch, readApiJson } from '@/shared/lib/http';
import { DispatchAssignmentError } from '../dispatchAssignmentError';
import type {
  AssignmentDriver,
  AssignmentLocation,
  CreateDispatchAssignment,
  DispatchAssignment,
  DispatchAssignmentOverview,
} from '../types';
import type { FleetUnit } from '../../fleets/types';
import type { DispatchAssignmentService } from './dispatchAssignmentService';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isPoint(value: unknown): boolean {
  return isRecord(value) && typeof value.lat === 'number' && typeof value.lng === 'number';
}

function isLocation(value: unknown): value is AssignmentLocation {
  return isRecord(value) && typeof value.name === 'string' && typeof value.address === 'string' && isPoint(value.point);
}

function isFleetUnit(value: unknown): value is FleetUnit {
  return isRecord(value) && typeof value.id === 'string' && typeof value.tractorPlate === 'string' &&
    typeof value.trailerPlate === 'string' && typeof value.model === 'string' &&
    (value.assignedDriverId === undefined || value.assignedDriverId === null || typeof value.assignedDriverId === 'string');
}

function isAssignmentDriver(value: unknown): value is AssignmentDriver {
  return isRecord(value) && typeof value.id === 'string' && typeof value.name === 'string' &&
    typeof value.email === 'string' && typeof value.available === 'boolean' &&
    (value.unavailableReason === undefined || value.unavailableReason === null ||
      value.unavailableReason === 'trip_active' || value.unavailableReason === 'service_order_active' ||
      value.unavailableReason === 'dispatch_assigned');
}

function isDispatchAssignment(value: unknown): value is DispatchAssignment {
  if (!isRecord(value) || !isFleetUnit(value.fleetUnit) || !isLocation(value.origin) || !isLocation(value.destination) ||
      !isRecord(value.dispatch) || !isRecord(value.dispatch.signature)) return false;
  return typeof value.driverId === 'string' && typeof value.driverName === 'string' &&
    typeof value.dispatch.number === 'string' && typeof value.dispatch.origin === 'string' &&
    typeof value.dispatch.destination === 'string' && typeof value.dispatch.product === 'string' &&
    typeof value.dispatch.issuedAt === 'string' && typeof value.dispatch.signature.signedBy === 'string' &&
    typeof value.dispatch.signature.signedAt === 'string' && typeof value.dispatch.signature.code === 'string' &&
    Array.isArray(value.route) && value.route.length >= 2 && value.route.every(isPoint) &&
    ['idle', 'on_route', 'arrived', 'completed'].includes(String(value.status));
}

function isOverview(value: unknown): value is DispatchAssignmentOverview {
  return isRecord(value) && Array.isArray(value.drivers) && value.drivers.every(isAssignmentDriver) &&
    Array.isArray(value.fleetUnits) && value.fleetUnits.every(isFleetUnit) &&
    Array.isArray(value.assignments) && value.assignments.every(isDispatchAssignment);
}

function mapFailure(error: unknown): DispatchAssignmentError {
  if (!(error instanceof ApiRequestFailure)) return new DispatchAssignmentError('unknown', { cause: error });
  if (error.kind === 'network') return new DispatchAssignmentError('network', { cause: error });
  if (error.kind === 'invalid_input') return new DispatchAssignmentError('invalid', { cause: error });
  if (error.kind === 'http') {
    switch (error.status) {
      case 403: return new DispatchAssignmentError('forbidden', { cause: error });
      case 404: return new DispatchAssignmentError('not_found', { cause: error });
      case 409: return new DispatchAssignmentError('blocked', { cause: error });
      case 422: return new DispatchAssignmentError('invalid', { cause: error });
    }
  }
  return new DispatchAssignmentError('unknown', { cause: error });
}

export function createHttpDispatchAssignmentService(
  baseUrl: string,
  token: string,
): DispatchAssignmentService {
  if (!baseUrl || !token) throw new Error('HTTP dispatch assignments require API URL and token');

  const call = async <T>(work: () => Promise<T>): Promise<T> => {
    try {
      return await work();
    } catch (error) {
      throw mapFailure(error);
    }
  };

  const request = (method: string, body?: CreateDispatchAssignment) =>
    authenticatedFetch(baseUrl, token, '/admin/dispatch-assignments', {
      method,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });

  const responseJson = async (response: Response): Promise<unknown> => {
    if (!response.ok) throw new ApiRequestFailure('http', response.status);
    return readApiJson(response);
  };

  return {
    async getOverview() {
      return call(async () => {
        const body = await responseJson(await request('GET'));
        if (!isOverview(body)) {
          throw new ApiRequestFailure('invalid_response');
        }
        return body;
      });
    },
    async create(input) {
      return call(async () => {
        const body = await responseJson(await request('POST', input));
        if (!isDispatchAssignment(body)) throw new ApiRequestFailure('invalid_response');
        return body;
      });
    },
  };
}
