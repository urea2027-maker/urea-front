import { ApiRequestFailure, authenticatedFetch, readApiJson } from '@/shared/lib/http';
import { uploadPhoto } from '@/shared/lib/httpPhotoUpload';
import { FleetError } from '../errors';
import type { Driver, FleetSnapshot, NewServiceOrder, ReleaseInput, ServiceOrder } from '../types';
import type { FleetService } from './fleetService';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isGeoPoint(value: unknown): value is { lat: number; lng: number } {
  return isRecord(value) && typeof value.lat === 'number' && typeof value.lng === 'number';
}

function isDriver(value: unknown): value is Driver {
  return isRecord(value) && isString(value.id) && isString(value.name) && isString(value.phone) &&
    isString(value.tractorPlate) && isString(value.trailerPlate) &&
    (value.destination === null || isString(value.destination)) &&
    (value.tripStatus === undefined || value.tripStatus === null ||
      ['idle', 'on_route', 'arrived', 'completed'].includes(String(value.tripStatus))) &&
    ['completed', 'pending', 'not_done'].includes(String(value.preoperational)) &&
    typeof value.stoppedTemporarily === 'boolean' && isGeoPoint(value.position);
}

function isServiceOrder(value: unknown): value is ServiceOrder {
  return isRecord(value) && isString(value.id) && isString(value.driverId) &&
    ['tractor', 'trailer', 'both'].includes(String(value.unit)) &&
    ['mechanical', 'trailer', 'documentation', 'other'].includes(String(value.problem)) &&
    isString(value.reportedAt) && isString(value.reportedBy) &&
    ['pending', 'in_progress', 'resolved', 'released'].includes(String(value.status)) &&
    (value.description === undefined || isString(value.description)) &&
    (value.openingPhoto === undefined || isString(value.openingPhoto)) &&
    (value.closingPhoto === undefined || isString(value.closingPhoto)) &&
    (value.closingNotes === undefined || isString(value.closingNotes)) &&
    (value.releasedAt === undefined || isString(value.releasedAt));
}

function isWhatsAppContact(value: unknown): boolean {
  return isRecord(value) && isString(value.id) && isString(value.name) && isString(value.phone);
}

function isFleetSnapshot(value: unknown): value is FleetSnapshot {
  return isRecord(value) && Array.isArray(value.tractors) && value.tractors.every(
    (vehicle) => isRecord(vehicle) && isString(vehicle.plate),
  ) && Array.isArray(value.trailers) && value.trailers.every(
    (vehicle) => isRecord(vehicle) && isString(vehicle.plate),
  ) && Array.isArray(value.drivers) && value.drivers.every(isDriver) &&
    Array.isArray(value.serviceOrders) && value.serviceOrders.every(isServiceOrder) &&
    Array.isArray(value.maintenanceContacts) && value.maintenanceContacts.every(isWhatsAppContact);
}

function mapFailure(error: unknown): FleetError {
  if (!(error instanceof ApiRequestFailure)) return new FleetError('unknown', { cause: error });
  switch (error.kind) {
    case 'network':
      return new FleetError('network', { cause: error });
    case 'invalid_input':
      return new FleetError('invalid', { cause: error });
    case 'http':
      if (error.status === 404) return new FleetError('not_found', { cause: error });
      if (error.status === 409) return new FleetError('blocked', { cause: error });
      if (error.status === 422) return new FleetError('invalid', { cause: error });
      return new FleetError('unknown', { cause: error });
    case 'invalid_response':
      return new FleetError('unknown', { cause: error });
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

export function createHttpFleetService(baseUrl: string, token: string): FleetService {
  if (!baseUrl || !token) throw new Error('HTTP fleet service requires an API URL and authenticated token');

  const call = async <T>(work: () => Promise<T>): Promise<T> => {
    try {
      return await work();
    } catch (error) {
      throw mapFailure(error);
    }
  };

  return {
    async getFleet() {
      return call(async () => {
        const body = await requestJson(baseUrl, token, '/fleet', 'GET');
        if (!isFleetSnapshot(body)) throw new ApiRequestFailure('invalid_response');
        return body;
      });
    },

    async assignDestination(_companyId, driverId, destination) {
      return call(async () => {
        const body = await requestJson(
          baseUrl,
          token,
          `/drivers/${encodeURIComponent(driverId)}/destination`,
          'PUT',
          { destination },
        );
        if (!isDriver(body)) throw new ApiRequestFailure('invalid_response');
        return body;
      });
    },

    async createServiceOrder(_companyId, input: NewServiceOrder) {
      return call(async () => {
        const openingPhoto = input.openingPhoto
          ? await uploadPhoto(baseUrl, token, input.openingPhoto)
          : undefined;
        const body = await requestJson(baseUrl, token, '/service-orders', 'POST', {
          driverId: input.driverId,
          unit: input.unit,
          problem: input.problem,
          ...(openingPhoto === undefined ? {} : { openingPhoto }),
        });
        if (!isServiceOrder(body)) throw new ApiRequestFailure('invalid_response');
        return body;
      });
    },

    async releaseServiceOrder(_companyId, orderId, input: ReleaseInput) {
      return call(async () => {
        const photo = input.photo ? await uploadPhoto(baseUrl, token, input.photo) : undefined;
        const body = await requestJson(
          baseUrl,
          token,
          `/service-orders/${encodeURIComponent(orderId)}/release`,
          'POST',
          { notes: input.notes, ...(photo === undefined ? {} : { photo }) },
        );
        if (!isServiceOrder(body)) throw new ApiRequestFailure('invalid_response');
        return body;
      });
    },
  };
}
