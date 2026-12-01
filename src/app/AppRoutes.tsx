import { Route, Routes } from 'react-router-dom';
import { AdminRoutes } from '@/features/admin';
import { DriverRoutes } from '@/features/driver';
import { MaintenanceRoutes } from '@/features/maintenance';
import {
  LoginPage,
  ProtectedRoute,
  PublicOnlyRoute,
  ROLE_HOME_PATH,
  RoleHomeRedirect,
  RoleRoute,
} from '@/features/auth';
import { NotFoundPage } from '@/features/home/NotFoundPage';

/** Route table. New features register their routes here. */
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<RoleHomeRedirect />} />
        <Route element={<RoleRoute role="admin" />}>
          <Route path={`${ROLE_HOME_PATH.admin}/*`} element={<AdminRoutes />} />
        </Route>
        <Route element={<RoleRoute role="driver" />}>
          <Route path={`${ROLE_HOME_PATH.driver}/*`} element={<DriverRoutes />} />
        </Route>
        <Route element={<RoleRoute role="maintenance" />}>
          <Route path={`${ROLE_HOME_PATH.maintenance}/*`} element={<MaintenanceRoutes />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
