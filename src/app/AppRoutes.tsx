import { Route, Routes } from 'react-router-dom';
import {
  LoginPage,
  ProtectedRoute,
  PublicOnlyRoute,
  ROLE_HOME_PATH,
  ROLES,
  RoleHomeRedirect,
  RoleRoute,
} from '@/features/auth';
import { NotFoundPage } from '@/features/home/NotFoundPage';
import { PanelPage } from '@/features/panels/PanelPage';

/** Route table. New features register their routes here. */
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<RoleHomeRedirect />} />
        {ROLES.map((role) => (
          <Route key={role} element={<RoleRoute role={role} />}>
            <Route path={ROLE_HOME_PATH[role]} element={<PanelPage role={role} />} />
          </Route>
        ))}
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
