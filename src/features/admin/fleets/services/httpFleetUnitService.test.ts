import { afterEach, describe, expect, it, vi } from 'vitest';
import { createHttpFleetUnitService } from './httpFleetUnitService';

afterEach(() => vi.unstubAllGlobals());

const unit = {
  id: 'unit-1',
  tractorPlate: 'T-101',
  trailerPlate: 'R-101',
  model: 'Volvo FH',
};

describe('createHttpFleetUnitService', () => {
  it('uses authenticated CRUD endpoints and normalizes saved plates', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ units: [unit] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(unit), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(unit), { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetchMock);
    const service = createHttpFleetUnitService('https://api.example', 'token');

    await expect(service.list()).resolves.toEqual([unit]);
    await expect(service.create({
      tractorPlate: ' t-101 ', trailerPlate: ' r-101 ', model: ' Volvo FH ',
    })).resolves.toEqual(unit);
    await expect(service.update('unit/1', {
      tractorPlate: 'T-101', trailerPlate: 'R-101', model: 'Volvo FH',
    })).resolves.toEqual(unit);
    await expect(service.delete('unit/1')).resolves.toBeUndefined();

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      'https://api.example/admin/fleet-units',
      'https://api.example/admin/fleet-units',
      'https://api.example/admin/fleet-units/unit%2F1',
      'https://api.example/admin/fleet-units/unit%2F1',
    ]);
    expect(fetchMock.mock.calls[0][1].headers.get('Authorization')).toBe('Bearer token');
    expect(JSON.parse(fetchMock.mock.calls[1][1].body as string)).toEqual({
      tractorPlate: 'T-101', trailerPlate: 'R-101', model: 'Volvo FH',
    });
  });

  it('maps duplicate plate conflicts to a user-facing domain error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 409 })));
    const service = createHttpFleetUnitService('https://api.example', 'token');
    await expect(service.create({ tractorPlate: 'T-101', trailerPlate: 'R-101', model: 'Volvo' }))
      .rejects.toMatchObject({ kind: 'blocked' });
  });
});
