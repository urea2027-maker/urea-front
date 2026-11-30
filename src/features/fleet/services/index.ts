import type { FleetService } from './fleetService';
import { createMockFleetService } from './mockFleetService';

export type { FleetService } from './fleetService';

/** Mock only for now; an HTTP adapter for urea-back is added here when its endpoints exist. */
export function createFleetService(): FleetService {
  return createMockFleetService();
}
