import { ApiRequestFailure, authenticatedFetch, readApiJson } from '@/shared/lib/http';
import { uploadPhoto } from '@/shared/lib/httpPhotoUpload';
import type { ServiceOrder } from '@/features/fleet';
import { DriverError } from '../errors';
import type { DriverTrip, NewDriverServiceOrder, SpeedViolation } from '../types';
import type { DriverService } from './driverService';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isGeoPoint(value: unknown): boolean {
  return isRecord(value) && typeof value.lat === 'number' && typeof value.lng === 'number';
}

function isServiceOrder(value: unknown): value is ServiceOrder {
  return isRecord(value) && isString(value.id) && isString(value.driverId) &&
    isString(value.reportedAt) && isString(value.reportedBy) &&
    ['pending', 'in_progress', 'resolved', 'released'].includes(String(value.status));
}

function isDriverTrip(value: unknown): value is DriverTrip {
  if (!isRecord(value) || !isRecord(value.vehicle) || !isRecord(value.dispatch) ||
      !isRecord(value.dispatch.signature) || !isRecord(value.destination) || !isRecord(value.inspection)) return false;
  return isString(value.vehicle.model) && isString(value.vehicle.tractorPlate) && isString(value.vehicle.trailerPlate) &&
    isString(value.dispatch.number) && isString(value.dispatch.origin) && isString(value.dispatch.destination) &&
    isString(value.dispatch.product) && isString(value.dispatch.issuedAt) &&
    isString(value.dispatch.signature.signedBy) && isString(value.dispatch.signature.signedAt) &&
    isString(value.dispatch.signature.code) && isString(value.destination.name) && isString(value.destination.address) &&
    isGeoPoint(value.destination.point) && Array.isArray(value.route) && value.route.every(isGeoPoint) &&
    isGeoPoint(value.position) && ['pending', 'completed'].includes(String(value.inspection.status)) &&
    Array.isArray(value.serviceOrders) && value.serviceOrders.every(isServiceOrder) &&
    ['idle', 'on_route', 'arrived', 'completed'].includes(String(value.status)) &&
    (value.departedAt === null || isString(value.departedAt)) &&
    (value.arrival === null || (isRecord(value.arrival) && isString(value.arrival.at) &&
      ['driver', 'gps'].includes(String(value.arrival.source)))) &&
    (value.unloadedAt === null || isString(value.unloadedAt));
}

function mapFailure(error: unknown): DriverError {
  if (!(error instanceof ApiRequestFailure)) return new DriverError('unknown', { cause: error });
  switch (error.kind) {
    case 'network':
      return new DriverError('network', { cause: error });
    case 'invalid_input':
      return new DriverError('invalid', { cause: error });
    case 'http':
      if (error.status === 404) return new DriverError('not_found', { cause: error });
      if (error.status === 409) return new DriverError('blocked', { cause: error });
      if (error.status === 422) return new DriverError('invalid', { cause: error });
      return new DriverError('unknown', { cause: error });
    case 'invalid_response':
      return new DriverError('unknown', { cause: error });
  }
}

async function requestJson(baseUrl: string, token: string, path: string, method: string, body?: unknown): Promise<unknown> {
  const response = await authenticatedFetch(baseUrl, token, path, {
    method,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (!response.ok) throw new ApiRequestFailure('http', response.status);
  return readApiJson(response);
}

async function requestNoContent(baseUrl: string, token: string, path: string, body: unknown): Promise<void> {
  const response = await authenticatedFetch(baseUrl, token, path, {
    method: 'POST',
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new ApiRequestFailure('http', response.status);
}

export function createHttpDriverService(baseUrl: string, token: string): DriverService {
  if (!baseUrl || !token) throw new Error('HTTP driver service requires an API URL and authenticated token');

  const call = async <T>(work: () => Promise<T>): Promise<T> => {
    try {
      return await work();
    } catch (error) {
      throw mapFailure(error);
    }
  };

  const readTrip = async (path: string, method = 'POST', body?: unknown): Promise<DriverTrip> => {
    const result = await requestJson(baseUrl, token, path, method, body);
    if (!isDriverTrip(result)) throw new ApiRequestFailure('invalid_response');
    return result;
  };

  return {
    async getTrip() {
      return call(() => readTrip('/driver/trip', 'GET'));
    },

    async submitInspection(_companyId, _driverId, submission) {
      return call(() => readTrip('/driver/inspection', 'POST', submission));
    },

    async openServiceOrder(_companyId, _driverId, input: NewDriverServiceOrder) {
      return call(async () => {
        const openingPhoto = input.openingPhoto
          ? await uploadPhoto(baseUrl, token, input.openingPhoto)
          : undefined;
        const result = await requestJson(baseUrl, token, '/driver/service-orders', 'POST', {
          unit: input.unit,
          problem: input.problem,
          description: input.description,
          ...(openingPhoto === undefined ? {} : { openingPhoto }),
        });
        if (!isRecord(result) || !isDriverTrip(result.trip) || !isServiceOrder(result.order)) {
          throw new ApiRequestFailure('invalid_response');
        }
        return { trip: result.trip, order: result.order };
      });
    },

    async startTrip() {
      return call(() => readTrip('/driver/trip/start'));
    },

    async confirmArrival(_companyId, _driverId, source) {
      return call(() => readTrip('/driver/trip/arrival', 'POST', { source }));
    },

    async confirmUnload() {
      return call(() => readTrip('/driver/trip/unload'));
    },

    async recordSpeedViolation(_companyId, _driverId, violation: SpeedViolation) {
      return call(() => requestNoContent(baseUrl, token, '/driver/speed-violations', violation));
    },

    async sendTelemetry(_companyId, _driverId, samples) {
      return call(() => requestNoContent(baseUrl, token, '/driver/telemetry', { samples }));
    },
  };
}
