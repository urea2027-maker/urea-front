import { env } from '@/config/env';
import type { FleetService } from './fleetService';
import { createHttpFleetService } from './httpFleetService';
import { createMockFleetService } from './mockFleetService';

export type { FleetService } from './fleetService';

export function createFleetService(token?: string): FleetService {
  if (env.authMode === 'http') {
    if (!env.apiUrl) throw new Error('VITE_API_URL is required when VITE_AUTH_MODE=http');
    if (!token) throw new Error('An authenticated session is required for the fleet API');
    return createHttpFleetService(env.apiUrl, token);
  }
  return createMockFleetService();
}
