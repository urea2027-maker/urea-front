import type { FleetUnit, SaveFleetUnit } from '../types';

export interface FleetUnitService {
  list(): Promise<FleetUnit[]>;
  create(input: SaveFleetUnit): Promise<FleetUnit>;
  update(id: string, input: SaveFleetUnit): Promise<FleetUnit>;
  delete(id: string): Promise<void>;
  /** Mock adapter hook; HTTP assignment writes the reservation on the server. */
  setAssignedDriver?(id: string, driverId: string | null): Promise<void>;
}
