import { FleetUnitError } from '../fleetUnitError';
import type { FleetUnit, SaveFleetUnit } from '../types';
import type { FleetUnitService } from './fleetUnitService';

const initialUnits: FleetUnit[] = [
  { id: 'fleet-demo-1', tractorPlate: 'WMA-8422', trailerPlate: 'CQA-1021', model: 'Volvo FH-540' },
  { id: 'fleet-demo-2', tractorPlate: 'WMA-9104', trailerPlate: 'CQA-0881', model: 'Scania R450' },
];

const normalized = (input: SaveFleetUnit): SaveFleetUnit => ({
  tractorPlate: input.tractorPlate.trim().toUpperCase(),
  trailerPlate: input.trailerPlate.trim().toUpperCase(),
  model: input.model.trim(),
});

function validate(input: SaveFleetUnit, currentId?: string, units: FleetUnit[] = []) {
  const value = normalized(input);
  if (
    !/^[A-Z0-9-]{1,16}$/.test(value.tractorPlate) ||
    !/^[A-Z0-9-]{1,16}$/.test(value.trailerPlate) ||
    value.tractorPlate === value.trailerPlate ||
    !value.model ||
    value.model.length > 100
  )
    throw new FleetUnitError('invalid');
  if (units.some((unit) => unit.id !== currentId &&
      [unit.tractorPlate, unit.trailerPlate].some((plate) =>
        plate === value.tractorPlate || plate === value.trailerPlate))) {
    throw new FleetUnitError('blocked');
  }
  return value;
}

const pause = (delayMs: number) => new Promise<void>((resolve) => setTimeout(resolve, delayMs));

export function createMockFleetUnitService({ delayMs = 0 }: { delayMs?: number } = {}): FleetUnitService {
  const units = structuredClone(initialUnits);
  let nextId = 1;
  return {
    async list() {
      await pause(delayMs);
      return structuredClone(units).sort((a, b) => a.tractorPlate.localeCompare(b.tractorPlate));
    },
    async create(input) {
      await pause(delayMs);
      const value = validate(input, undefined, units);
      const unit = { id: `fleet-unit-${nextId++}`, ...value };
      units.push(unit);
      return structuredClone(unit);
    },
    async update(id, input) {
      await pause(delayMs);
      const index = units.findIndex((unit) => unit.id === id);
      if (index < 0) throw new FleetUnitError('not_found');
      if (units[index].assignedDriverId) throw new FleetUnitError('blocked');
      units[index] = { id, ...validate(input, id, units) };
      return structuredClone(units[index]);
    },
    async delete(id) {
      await pause(delayMs);
      const index = units.findIndex((unit) => unit.id === id);
      if (index < 0) throw new FleetUnitError('not_found');
      if (units[index].assignedDriverId) throw new FleetUnitError('blocked');
      units.splice(index, 1);
    },
    async setAssignedDriver(id, driverId) {
      await pause(delayMs);
      const unit = units.find((item) => item.id === id);
      if (!unit) throw new FleetUnitError('not_found');
      if (unit.assignedDriverId && unit.assignedDriverId !== driverId)
        throw new FleetUnitError('blocked');
      unit.assignedDriverId = driverId;
    },
  };
}
