import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function SystemUserRoute() {
  const {
    loading,
    isAuthenticated,
    isSystemUser,
  } = useAuth();

  // Firebase authentication and backend
  // profile verification are still in progress.
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-sm text-gray-400">
          Verifying administrator access...
        </p>
      </div>
    );
  }

  // No Firebase account is authenticated.
  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
      />
    );
  }

  // Authenticated, but not authorized for the web portal.
  if (!isSystemUser) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          error:
            "Access restricted. Only authorized personnel are allowed to access this portal. Please use the appropriate application for your account.",
        }}
      />
    );
  }

  // Only render the portal application after
  // authentication AND authorization are confirmed.
  return <Outlet />;
}