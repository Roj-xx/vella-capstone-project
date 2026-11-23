import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../config/firebase";
import api from "../services/api";

import logo from "../assets/images/VELLA-LOGO_LOGIN.png";
import bgImage from "../assets/images/bg-image.png";

export default function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
  if (location.state?.error) {
    setError(location.state.error);

    // Clear the navigation state so the message
    // does not reappear unexpectedly.
    window.history.replaceState({}, document.title);
  }
}, [location.state]);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });

    // Clear previous error when the user starts editing again
    if (error) {
      setError("");
    }
  };

  const handleLogin = async (e) => {
  e.preventDefault();

  setLoading(true);
  setError("");

    try {
      // Step 1: Authenticate the account with Firebase
      await signInWithEmailAndPassword(
        auth,
        form.email,
        form.password
      );

      // Step 2: Get the authenticated user's profile
      // from the VELLA backend.
      const response = await api.get("/users/profile");

      const userProfile =
        response.data?.data ||
        response.data;

      // Step 3: Check whether the account is authorized for any
      // VELLA web application (system_user portal or system_admin page).
      const role = userProfile?.role;

      if (!["system_user", "system_admin"].includes(role)) {
        setError(
          "Access restricted. This account is for the VELLA mobile app. Please use the VELLA mobile app to access your donor account."
        );

        // The Firebase account is valid, but it is not
        // authorized for the web applications.
        await auth.signOut();

        return;
      }

      // Step 4: Only navigate after authorization has been confirmed
      // by the backend, routing each role to its own application.
      navigate(
        role === "system_admin" ? "/system-admin" : "/system-user/dashboard"
      );

    } catch (error) {
      console.error("Login error:", error);

      switch (error.code) {
        case "auth/invalid-credential":
          setError("Invalid email or password.");
          break;

        case "auth/user-not-found":
          setError("Invalid email or password.");
          break;

        case "auth/wrong-password":
          setError("Invalid email or password.");
          break;

        case "auth/invalid-email":
          setError("Please enter a valid email address.");
          break;

        case "auth/user-disabled":
          setError(
            "This account has been deactivated. Please contact the administrator."
          );
          break;

        case "auth/too-many-requests":
          setError(
            "Too many unsuccessful attempts. Please try again later."
          );
          break;

        case "auth/network-request-failed":
          setError(
            "Network error. Please check your connection and try again."
          );
          break;

        default:
          // Deactivated account (backend returns 403 with its own message).
          if (error.response?.status === 403) {
            setError(error.response.data?.message || "Access denied.");
            await auth.signOut();
            break;
          }

          setError(
            "Unable to log in. Please try again."
          );
      }
    } finally {
      setLoading(false);
    }
  };

  // FADESOFT VARIANTS ENGINE
  const fadeSoft = {
    initial: { opacity: 0, y: 15 },
    animate: (delay = 0) => ({
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.7,
        delay,
        ease: [0.22, 1, 0.36, 1],
      },
    }),
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen w-full flex items-center justify-center bg-cover bg-center relative overflow-hidden px-4 sm:px-10 lg:px-20"
      style={{ backgroundImage: `url(${bgImage})` }}
    >
      {/* RICH GRADIENT OVERLAY */}
      <div
        className="absolute inset-0 z-0 opacity-90"
        style={{
          background:
            "linear-gradient(135deg, rgba(30,3,4,0.92) 0%, rgba(140,10,38,0.88) 50%, rgba(55,6,12,0.92) 100%)",
        }}
      />

      {/* INNER WRAPPER CONTAINER */}
      <div className="relative z-10 w-full max-w-[1440px] flex flex-col lg:flex-row items-center justify-between gap-12 lg:gap-8">
        
        {/* LEFT COLUMN: LOGO & SYSTEM CAPTION */}
        <div className="w-full lg:w-1/2 text-white text-center lg:text-left flex flex-col items-center lg:items-start">
          <motion.img
            variants={fadeSoft}
            initial="initial"
            animate="animate"
            custom={0}
            src={logo}
            alt="Vella Core Logo"
            className="w-[180px] sm:w-[220px] xl:w-[260px] mb-6 object-contain"
          />

          <motion.h2
            variants={fadeSoft}
            initial="initial"
            animate="animate"
            custom={0.15}
            className="text-3xl sm:text-4xl xl:text-5xl font-extrabold tracking-tight leading-tight max-w-md"
          >
            Saving Lives, Just a Heartbeat Away.
          </motion.h2>

          <motion.p
            variants={fadeSoft}
            initial="initial"
            animate="animate"
            custom={0.3}
            className="mt-4 text-white/80 text-sm sm:text-base max-w-md leading-relaxed"
          >
            Create and manage blood requests, organize donation drives,
            track donor participation, and monitor system data.
          </motion.p>
        </div>

        {/* RIGHT COLUMN: GLASSMORPHISM CARD */}
        <motion.div
          variants={fadeSoft}
          initial="initial"
          animate="animate"
          custom={0.2}
          className="w-full lg:w-[540px]"
        >
          <div className="bg-white/10 backdrop-blur-xl border border-white/15 rounded-3xl p-8 sm:p-12 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.5)]">
            
            {/* HEADER */}
            <h3 className="text-3xl font-bold text-white tracking-tight">
              Welcome, Admin!
            </h3>

            <p className="text-white/70 text-sm mt-1 mb-8">
              Please enter your admin credentials to continue
            </p>

            {/* ACTION INTERFACE */}
            <form className="space-y-5" onSubmit={handleLogin}>
              
              <div>
                <label className="text-xs font-semibold tracking-wide text-white/90 uppercase">
                  Email
                </label>

                <input
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  type="email"
                  placeholder="admin@vella.com"
                  className="w-full mt-1.5 px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-red-400/50 focus:border-transparent transition-all"
                />
              </div>

              <div>
                <label className="text-xs font-semibold tracking-wide text-white/90 uppercase">
                  Password
                </label>

                <div className="relative mt-1.5">
                  <input
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    type={showPassword ? "text" : "password"}
                    placeholder="•••••••••••••••••••"
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-red-400/50 focus:border-transparent transition-all"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword(!showPassword)
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-white/50 hover:text-white transition-colors"
                  >
                    {showPassword ? (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={2}
                        stroke="currentColor"
                        className="w-5 h-5"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 11-4.243-4.243m4.242 4.242L9.88 9.88"
                        />
                      </svg>
                    ) : (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={2}
                        stroke="currentColor"
                        className="w-5 h-5"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {/* ERROR MESSAGE */}
              {error && (
                <div className="rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                  {error}
                </div>
              )}

              {/* ACTION LINKS ROW */}
              <div className="flex items-center justify-between text-xs sm:text-sm text-white/80 pt-1">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    className="rounded accent-red-500 border-white/20 bg-white/10 w-4 h-4"
                  />
                  Remember Me
                </label>

                <a
                  href="#forgot"
                  className="hover:underline hover:text-white transition-colors"
                >
                  Forgot Password?
                </a>
              </div>

              {/* ACTION SUBMIT BUTTON */}
              <button
                type="submit"
                disabled={loading}
                className="w-full mt-4 py-3.5 bg-gradient-to-r from-[#FF5874] to-[#D60037] hover:from-[#ff6b84] hover:to-[#eb003c] text-white font-semibold rounded-xl shadow-lg transition-all active:scale-[0.99] disabled:opacity-50 cursor-pointer text-center"
              >
                {loading ? "Signing In..." : "Log In"}
              </button>

              <div className="text-center text-xs text-white/60 pt-4 flex items-center justify-center gap-1.5">
                <span>🔒</span> Authorized Personnel Only
              </div>
            </form>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}