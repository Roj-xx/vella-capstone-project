import axios from "axios";
import { signOut } from "firebase/auth";
import { auth } from "../config/firebase";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  async (config) => {
    const user = auth.currentUser;

    if (user) {
      // Mint the token with a timeout so a stalled Firebase
      // SDK can never block the request (and the UI) forever.
      const token = await Promise.race([
        user.getIdToken(),
        new Promise((_, reject) =>
          setTimeout(
            () => reject(new Error("Token minting timed out")),
            10000
          )
        ),
      ]);

      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

let redirectingToLogin = false;

api.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    if (error.response?.status === 401) {
      console.warn("Authentication required or token expired.");

      // Session expired or invalidated — sign out and send the admin to the
      // login page so they can authenticate again, instead of leaving them
      // stranded on a page whose requests keep failing.
      if (auth.currentUser && !redirectingToLogin) {
        redirectingToLogin = true;
        try {
          await signOut(auth);
        } catch (signOutError) {
          console.error("Sign out failed after 401:", signOutError);
        } finally {
          window.location.assign("/login");
        }
      }
    }

    if (error.response?.status === 403) {
      console.warn("You are not authorized to perform this action.");
    }

    return Promise.reject(error);
  }
);

export default api;