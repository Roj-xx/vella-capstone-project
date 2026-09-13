import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import {
  onAuthStateChanged,
  signOut,
} from "firebase/auth";

import { auth } from "../config/firebase";
import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Safety net: never let the app sit on a permanent "loading" state if the
    // Firebase auth listener stalls (blocked network, SDK hiccup, etc.).
    // Force-loading off after a grace period so pages always render.
    const bootTimer = setTimeout(() => {
      setLoading(false);
    }, 12000);

    const unsubscribe = onAuthStateChanged(
      auth,
      async (firebaseUser) => {
        clearTimeout(bootTimer);
        try {
          if (!firebaseUser) {
            setUser(null);
            setProfile(null);
            setLoading(false);
            return;
          }

          setUser(firebaseUser);

          // The profile has not been loaded yet. Keep "loading" true while we
          // fetch it so route guards wait for the confirmed role instead of
          // evaluating on an empty profile and bouncing the user back to login.
          setLoading(true);

          const response = await api.get(
            "/users/profile",
            { timeout: 10000 }
          );

          const userProfile =
            response.data?.data ||
            response.data;

          setProfile(userProfile);
        } catch (error) {
          console.error(
            "Failed to load authenticated user profile:",
            error.response?.data || error
          );

          setUser(null);
          setProfile(null);

          try {
            await signOut(auth);
          } catch (signOutError) {
            console.error("Sign out failed:", signOutError);
          }
        } finally {
          clearTimeout(bootTimer);
          setLoading(false);
        }
      }
    );

    return () => {
      clearTimeout(bootTimer);
      unsubscribe();
    };
  }, []);

  const logout = async () => {
    await signOut(auth);

    setUser(null);
    setProfile(null);
  };

  const isAuthenticated = !!user;

  // role "system_user" -> web portal (/system-user/*)
  const isSystemUser = profile?.role === "system_user";

  // role "system_admin" -> super-admin page (/system-admin/*)
  const isSystemAdmin = profile?.role === "system_admin";

  // Backward-compatible alias for the web portal role.
  const isAdmin = isSystemUser;

  const value = {
    user,
    profile,

    loading,

    isAuthenticated,
    isSystemUser,
    isSystemAdmin,
    isAdmin,

    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside an AuthProvider."
    );
  }

  return context;
}