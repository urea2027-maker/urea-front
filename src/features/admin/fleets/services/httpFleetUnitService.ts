import { ApiRequestFailure, authenticatedFetch, readApiJson } from '@/shared/lib/http';
import { FleetUnitError } from '../fleetUnitError';
import type { FleetUnit, SaveFleetUnit } from '../types';
import type { FleetUnitService } from './fleetUnitService';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isFleetUnit(value: unknown): value is FleetUnit {
  return isRecord(value) && typeof value.id === 'string' &&
    typeof value.tractorPlate === 'string' && typeof value.trailerPlate === 'string' &&
    typeof value.model === 'string' &&
    (value.assignedDriverId === undefined || value.assignedDriverId === null || typeof value.assignedDriverId === 'string');
}

function mapFailure(error: unknown): FleetUnitError {
  if (!(error instanceof ApiRequestFailure)) return new FleetUnitError('unknown', { cause: error });
  if (error.kind === 'network') return new FleetUnitError('network', { cause: error });
  if (error.kind === 'invalid_input') return new FleetUnitError('invalid', { cause: error });
  if (error.kind === 'http') {
    switch (error.status) {
      case 403: return new FleetUnitError('forbidden', { cause: error });
      case 404: return new FleetUnitError('not_found', { cause: error });
      case 409: return new FleetUnitError('blocked', { cause: error });
      case 422: return new FleetUnitError('invalid', { cause: error });
    }
  }
  return new FleetUnitError('unknown', { cause: error });
}

export function createHttpFleetUnitService(baseUrl: string, token: string): FleetUnitService {
  if (!baseUrl || !token) throw new Error('HTTP fleet management requires API URL and token');

  const call = async <T>(work: () => Promise<T>): Promise<T> => {
    try {
      return await work();
    } catch (error) {
      throw mapFailure(error);
    }
  };

  const request = (path: string, method: string, body?: SaveFleetUnit) =>
    authenticatedFetch(baseUrl, token, path, {
      method,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });

  const readJson = async (response: Response): Promise<unknown> => {
    if (!response.ok) throw new ApiRequestFailure('http', response.status);
    return readApiJson(response);
  };

  const payload = (input: SaveFleetUnit): SaveFleetUnit => ({
    tractorPlate: input.tractorPlate.trim().toUpperCase(),
    trailerPlate: input.trailerPlate.trim().toUpperCase(),
    model: input.model.trim(),
  });

  return {
    async list() {
      return call(async () => {
        const body = await readJson(await request('/admin/fleet-units', 'GET'));
        if (!isRecord(body) || !Array.isArray(body.units) || !body.units.every(isFleetUnit))
          throw new ApiRequestFailure('invalid_response');
        return body.units;
      });
    },
    async create(input) {
      return call(async () => {
        const unit = await readJson(await request('/admin/fleet-units', 'POST', payload(input)));
        if (!isFleetUnit(unit)) throw new ApiRequestFailure('invalid_response');
        return unit;
      });
    },
    async update(id, input) {
      return call(async () => {
        const unit = await readJson(await request(
          `/admin/fleet-units/${encodeURIComponent(id)}`, 'PUT', payload(input),
        ));
        if (!isFleetUnit(unit)) throw new ApiRequestFailure('invalid_response');
        return unit;
      });
    },
    async delete(id) {
      await call(async () => {
        const response = await request(`/admin/fleet-units/${encodeURIComponent(id)}`, 'DELETE');
        if (!response.ok) throw new ApiRequestFailure('http', response.status);
      });
    },
  };
}
