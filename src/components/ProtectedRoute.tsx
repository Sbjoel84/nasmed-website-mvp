import { Link, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { LoadingScreen } from './ui/loading-spinner';

interface ProtectedRouteProps {
  requireAdmin?: boolean;
}

export function ProtectedRoute({ requireAdmin = false }: ProtectedRouteProps) {
  const { user, loading, isAdmin, mustChangePassword, signOut } = useAuth();

  if (loading) {
    return <LoadingScreen message="Checking your session..." size="medium" />;
  }

  if (!user) {
    return <Navigate to="/member-login" replace />;
  }

  // Force password change before accessing any protected page
  if (mustChangePassword) {
    return <Navigate to="/member-login" replace />;
  }

  // Applicants get the member area only after an admin approves them.
  if (!isAdmin && (user.status === 'pending' || user.status === 'rejected')) {
    return (
      <div className="pt-[120px] pb-20 px-4 min-h-screen text-center">
        <h1 className="font-heading text-nasmed-navy text-2xl mb-3">
          {user.status === 'pending' ? 'Awaiting approval' : 'Application not approved'}
        </h1>
        <p className="text-nasmed-text-muted text-sm max-w-md mx-auto mb-6">
          {user.status === 'pending'
            ? 'Member access opens once an admin approves your application. If you have not applied yet, please complete the membership form.'
            : 'Please contact info@nasmed.org for more information.'}
        </p>
        <div className="flex gap-4 justify-center items-center text-sm font-semibold">
          <Link to="/membership" className="text-nasmed-mid-blue">Membership form</Link>
          <button onClick={() => signOut()} className="bg-nasmed-green text-white border-none py-2.5 px-5 rounded-lg cursor-pointer">Sign Out</button>
        </div>
      </div>
    );
  }

  if (requireAdmin && !isAdmin) {
    return <Navigate to="/member-dashboard" replace />;
  }

  return <Outlet />;
}

export function PublicRoute() {
  const { user, loading, isAdmin, mustChangePassword } = useAuth();

  if (loading) {
    return <LoadingScreen message="Checking your session..." size="medium" />;
  }

  // Allow user to stay on login page if they must change their password
  if (user && mustChangePassword) {
    return <Outlet />;
  }

  // An admin session still gets the form, so a member can sign in individually.
  if (user && !isAdmin) {
    return <Navigate to="/member-dashboard" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
