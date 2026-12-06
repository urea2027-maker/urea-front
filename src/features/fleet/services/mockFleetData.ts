import type { CompanyId } from '@/shared/company/companies';
import type { Driver, FleetSnapshot, ServiceOrder } from '../types';

/** Stand-in for a photo: a captioned grey frame as an SVG data URL. */
const photo = (caption: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400"><rect width="640" height="400" fill="#64748b"/><text x="320" y="210" font-family="sans-serif" font-size="28" fill="#f1f5f9" text-anchor="middle">${caption}</text></svg>`,
  )}`;

// Fictitious data around Sao Paulo. Plates and phone numbers are made up.
const drivers: Driver[] = [
  {
    id: 'drv-01',
    name: 'Marcos Peña',
    phone: '5511900000001',
    tractorPlate: 'WMA-8422',
    trailerPlate: 'CQA-1021',
    destination: 'Hospital Central, São Paulo',
    preoperational: 'completed',
    stoppedTemporarily: false,
    position: { lat: -23.56, lng: -46.65 },
  },
  {
    id: 'drv-02',
    name: 'Thiago Silva',
    phone: '5511900000002',
    tractorPlate: 'WMA-9104',
    trailerPlate: 'CQA-0881',
    destination: 'Planta Campinas',
    preoperational: 'completed',
    stoppedTemporarily: false,
    position: { lat: -23.38, lng: -46.78 },
  },
  {
    id: 'drv-03',
    name: 'Lucas Alencar',
    phone: '5511900000003',
    tractorPlate: 'WMA-7310',
    trailerPlate: 'CQA-0447',
    destination: 'Santos',
    preoperational: 'pending',
    stoppedTemporarily: false,
    position: { lat: -23.72, lng: -46.52 },
  },
  {
    id: 'drv-04',
    name: 'Roberto Costa',
    phone: '5511900000004',
    tractorPlate: 'WMA-5120',
    trailerPlate: 'CQA-0527',
    destination: 'Paulínia',
    preoperational: 'completed',
    stoppedTemporarily: false,
    position: { lat: -23.3, lng: -46.5 },
  },
  {
    id: 'drv-05',
    name: 'Fernando Melo',
    phone: '5511900000005',
    tractorPlate: 'WMA-3304',
    trailerPlate: 'CQA-1186',
    destination: 'Base Guarulhos',
    preoperational: 'completed',
    stoppedTemporarily: false,
    position: { lat: -23.47, lng: -46.42 },
  },
  {
    id: 'drv-06',
    name: 'Diego Prado',
    phone: '5511900000006',
    tractorPlate: 'WMA-1988',
    trailerPlate: 'CQA-3057',
    destination: 'Cubatão',
    preoperational: 'completed',
    stoppedTemporarily: true,
    position: { lat: -23.88, lng: -46.4 },
  },
  {
    id: 'drv-07',
    name: 'André Guimarães',
    phone: '5511900000007',
    tractorPlate: 'WMA-4415',
    trailerPlate: 'CQA-0842',
    destination: 'Sorocaba',
    preoperational: 'pending',
    stoppedTemporarily: false,
    position: { lat: -23.6, lng: -46.95 },
  },
  {
    id: 'drv-08',
    name: 'Juliana Valente',
    phone: '5511900000008',
    tractorPlate: 'WMA-8820',
    trailerPlate: 'CQA-2210',
    destination: null,
    preoperational: 'not_done',
    stoppedTemporarily: false,
    position: { lat: -23.5, lng: -46.7 },
  },
];

const serviceOrders: ServiceOrder[] = [
  {
    id: 'OS-4921',
    driverId: 'drv-03',
    unit: 'tractor',
    problem: 'mechanical',
    reportedAt: '2026-11-30T08:42:00-03:00',
    reportedBy: 'Lucas Alencar',
    status: 'pending',
  },
  {
    id: 'OS-4917',
    driverId: 'drv-07',
    unit: 'trailer',
    problem: 'documentation',
    reportedAt: '2026-11-30T07:15:00-03:00',
    reportedBy: 'André Guimarães',
    status: 'in_progress',
    description: 'El certificado de la carreta figura vencido en el control de la ruta.',
    openingPhoto: photo('Certificado vencido'),
  },
  {
    id: 'OS-4880',
    driverId: 'drv-04',
    unit: 'trailer',
    problem: 'trailer',
    reportedAt: '2026-11-27T16:05:00-03:00',
    reportedBy: 'Roberto Costa',
    status: 'released',
    description: 'Pérdida de presión en el sistema de frenos de la carreta.',
    openingPhoto: photo('Falla en frenos'),
    closingNotes: 'Se reemplazó la válvula de freno y se probó la presión.',
    closingPhoto: photo('Unidad reparada'),
    releasedAt: '2026-11-28T10:30:00-03:00',
  },
];

const whiteMartins: FleetSnapshot = {
  tractors: [
    ...drivers.map((d) => ({ plate: d.tractorPlate })),
    { plate: 'WMA-6001' },
    { plate: 'WMA-6002' },
  ],
  trailers: [
    ...drivers.map((d) => ({ plate: d.trailerPlate })),
    { plate: 'CQA-4001' },
    { plate: 'CQA-4002' },
    { plate: 'CQA-4003' },
  ],
  drivers,
  serviceOrders,
  maintenanceContacts: [],
};

/** Seed per company: a company without an entry has an empty fleet. */
export const MOCK_FLEET: Partial<Record<CompanyId, FleetSnapshot>> = {
  'white-martins': whiteMartins,
};

export const EMPTY_FLEET: FleetSnapshot = {
  tractors: [],
  trailers: [],
  drivers: [],
  serviceOrders: [],
  maintenanceContacts: [],
};
