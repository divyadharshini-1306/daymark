import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

function FullPageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg text-primary">
      <Loader2 className="h-6 w-6 animate-spin" />
    </div>
  );
}

export function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageLoader />;
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) return <FullPageLoader />;
  if (isAuthenticated) {
    return <Navigate to={user?.onboardingCompleted ? '/' : '/onboarding'} replace />;
  }
  return <Outlet />;
}
