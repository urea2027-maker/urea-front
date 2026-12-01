import { Route, Routes } from 'react-router-dom';
import { MOCK_USERS } from '@/features/auth/services/mockAuthService';
import { sessionStore } from '@/features/auth/state/sessionStore';
import type { FleetService } from '@/features/fleet';
import { createMockFleetService } from '@/features/fleet/services/mockFleetService';
import { MaintenanceRoutes } from '@/features/maintenance';
import { renderWithProviders } from './renderWithProviders';

/** Renders the maintenance module as the signed-in technician, with a fast mock fleet unless told otherwise. */
export function renderMaintenance({
  service = createMockFleetService({ delayMs: 0 }),
  route = '/maintenance',
}: { service?: FleetService; route?: string } = {}) {
  sessionStore.save({ token: 't', user: MOCK_USERS.maintenance }, false);
  return renderWithProviders(
    <Routes>
      <Route path="/maintenance/*" element={<MaintenanceRoutes service={service} />} />
    </Routes>,
    { route },
  );
}
