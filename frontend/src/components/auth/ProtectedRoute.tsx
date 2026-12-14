import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getSession, getPortalPathForRole, type Role } from '../../services/auth';

interface ProtectedRouteProps {
  allowedRole?: Role;
}

export function ProtectedRoute({ allowedRole }: ProtectedRouteProps) {
  const session = getSession();
  const location = useLocation();

  if (!session) {
    return <Navigate to="/login" state={{ from: location.pathname + location.search + location.hash }} replace />;
  }

  if (allowedRole && session.role !== allowedRole) {
    const targetPath = getPortalPathForRole(session.role);
    return <Navigate to={targetPath} replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;

