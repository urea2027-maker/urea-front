import type { CompanyId } from '@/shared/company/companies';
import type { DriverTrip } from '../types';

// Fictitious data around Sao Paulo. Plates and numbers are made up.
const campinasToSaoPaulo: DriverTrip = {
  vehicle: { model: 'Volvo FH-540', tractorPlate: 'WMA-8422', trailerPlate: 'CQA-1021' },
  dispatch: {
    number: 'HD-2026-04921',
    origin: 'Planta White Martins, Campinas',
    destination: 'Complejo Hospitalario Metropolitano, São Paulo',
    product: 'Oxígeno líquido (LOX), UN 1073, Clase 2.2',
    issuedAt: '2026-11-30T06:30:00-03:00',
    signature: {
      signedBy: 'Patricia Almeida',
      signedAt: '2026-11-30T06:31:00-03:00',
      code: 'WM-7F3A21',
    },
  },
  destination: {
    name: 'Complejo Hospitalario Metropolitano',
    address: 'Av. das Nações 4500, São Paulo',
    point: { lat: -23.55, lng: -46.63 },
  },
  route: [
    { lat: -22.91, lng: -47.06 },
    { lat: -23.05, lng: -46.98 },
    { lat: -23.17, lng: -46.9 },
    { lat: -23.3, lng: -46.78 },
    { lat: -23.4, lng: -46.7 },
    { lat: -23.48, lng: -46.66 },
    { lat: -23.55, lng: -46.63 },
  ],
  position: { lat: -22.91, lng: -47.06 },
  inspection: { status: 'pending', completedAt: null },
  serviceOrders: [],
  status: 'idle',
  departedAt: null,
  arrival: null,
  unloadedAt: null,
};

/** Seed per company and driver id (the id of the user in session). */
export const MOCK_TRIPS: Partial<Record<CompanyId, Record<string, DriverTrip>>> = {
  'white-martins': { 'driver-user': campinasToSaoPaulo },
};

export function setMockDriverTrip(companyId: CompanyId, driverId: string, trip: DriverTrip) {
  const company = MOCK_TRIPS[companyId] ?? {};
  company[driverId] = structuredClone(trip);
  MOCK_TRIPS[companyId] = company;
}

/** Orders of the admin mock go up to this number; the next one continues the sequence. */
export const LAST_ORDER_NUMBER = 4921;
