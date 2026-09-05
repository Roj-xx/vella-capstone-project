import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function SystemAdminRoute() {
  const {
    loading,
    isAuthenticated,
    isSystemAdmin,
  } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-sm text-gray-400">
          Verifying system administrator access...
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
      />
    );
  }

  if (!isSystemAdmin) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          error:
            "Access restricted. Only system administrators are allowed to access this page.",
        }}
      />
    );
  }

  return <Outlet />;
}