import type { Driver, ServiceOrder } from '@/features/fleet';
import { matchesQuery, openOrders } from './orders';

const driver = (id: string, name: string, tractorPlate: string, trailerPlate: string): Driver => ({
  id,
  name,
  phone: '5511900000000',
  tractorPlate,
  trailerPlate,
  destination: null,
  preoperational: 'completed',
  stoppedTemporarily: false,
  position: { lat: -23.5, lng: -46.6 },
});

const order = (id: string, driverId: string, reportedAt: string, status: ServiceOrder['status']) =>
  ({
    id,
    driverId,
    unit: 'tractor',
    problem: 'mechanical',
    reportedAt,
    reportedBy: 'x',
    status,
  }) as const;

const drivers = [
  driver('d1', 'André Guimarães', 'WMA-4415', 'CQA-0842'),
  driver('d2', 'Lucas Alencar', 'WMA-7310', 'CQA-0447'),
];

describe('openOrders', () => {
  it('keeps only the open orders, newest first, with their driver', () => {
    const result = openOrders(
      [
        order('OS-1', 'd1', '2026-11-30T07:00:00Z', 'pending'),
        order('OS-2', 'd2', '2026-11-30T09:00:00Z', 'in_progress'),
        order('OS-3', 'd2', '2026-11-29T09:00:00Z', 'released'),
        order('OS-4', 'd1', '2026-11-30T08:00:00Z', 'resolved'),
      ],
      drivers,
    );

    expect(result.map((r) => r.order.id)).toEqual(['OS-2', 'OS-4', 'OS-1']);
    expect(result[0]!.driver.name).toBe('Lucas Alencar');
  });

  it('leaves out an order whose driver is unknown', () => {
    expect(
      openOrders([order('OS-1', 'ghost', '2026-11-30T07:00:00Z', 'pending')], drivers),
    ).toEqual([]);
  });
});

describe('matchesQuery', () => {
  const [andre, lucas] = openOrders(
    [
      order('OS-1', 'd1', '2026-11-30T07:00:00Z', 'pending'),
      order('OS-2', 'd2', '2026-11-30T06:00:00Z', 'pending'),
    ],
    drivers,
  ) as [ReturnType<typeof openOrders>[number], ReturnType<typeof openOrders>[number]];

  it('matches everything for an empty or blank text', () => {
    expect(matchesQuery(andre, '')).toBe(true);
    expect(matchesQuery(lucas, '   ')).toBe(true);
  });

  it('finds by driver name, ignoring case and accents', () => {
    expect(matchesQuery(andre, 'ANDRE')).toBe(true);
    expect(matchesQuery(andre, 'guimar')).toBe(true);
    expect(matchesQuery(lucas, 'andre')).toBe(false);
  });

  it('finds by tractor number and by trailer number', () => {
    expect(matchesQuery(lucas, 'wma-7310')).toBe(true);
    expect(matchesQuery(lucas, '0447')).toBe(true);
    expect(matchesQuery(andre, '0447')).toBe(false);
  });
});
