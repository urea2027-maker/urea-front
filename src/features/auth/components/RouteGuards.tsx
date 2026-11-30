import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ROLE_HOME_PATH } from '../roles';
import { useAuth } from '../state/useAuth';
import type { Role } from '../types';

/** Renders child routes only for signed-in users; otherwise sends them to /login. */
export function ProtectedRoute() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return <Outlet />;
}

/** Keeps signed-in users away from /login, sending them to their own panel. */
export function PublicOnlyRoute() {
  const { session } = useAuth();
  return session ? <Navigate to={ROLE_HOME_PATH[session.user.role]} replace /> : <Outlet />;
}

/** Inside a `ProtectedRoute`: only lets `role` through; anyone else goes to their own panel. */
export function RoleRoute({ role }: { role: Role }) {
  const { session } = useAuth();
  if (session && session.user.role !== role) {
    return <Navigate to={ROLE_HOME_PATH[session.user.role]} replace />;
  }
  return <Outlet />;
}

/** Sends the signed-in user from `/` to the panel of their role. */
export function RoleHomeRedirect() {
  const { session } = useAuth();
  return <Navigate to={session ? ROLE_HOME_PATH[session.user.role] : '/login'} replace />;
}
