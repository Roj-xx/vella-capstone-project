import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiUserPlus,
  FiUsers,
  FiSearch,
  FiX,
  FiCheckCircle,
  FiAlertCircle,
  FiShield,
  FiEye,
  FiEyeOff,
  FiRefreshCw,
  FiLogOut,
  FiSend,
  FiExternalLink,
  FiMessageSquare,
  FiActivity,
} from "react-icons/fi";

import api from "../services/api";
import { notificationStore } from "../services/notificationStore";
import { useAuth } from "../context/AuthContext";
import { buildFullName, NAME_SUFFIXES } from "../lib/nameUtil";

const RED_GRADIENT = "linear-gradient(135deg, #C8102E 0%, #870013 100%)";

const VELLA_PORTAL_URL = "https://vella-savinglives.com";

export default function SystemAdmin() {
  const { profile, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const adminName =
    profile?.profile?.fullName || profile?.fullName || "System Admin";
  const initials = adminName.trim()
    ? adminName
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0])
        .join("")
        .toUpperCase()
    : "SA";

  // ----- Account list state -----
  const [accounts, setAccounts] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState("");

  // ----- Create-account form state -----
  const [showCreate, setShowCreate] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ firstName: "", lastName: "", middleName: "", nameSuffix: "", email: "", password: "" });
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState("");
  const [createSuccess, setCreateSuccess] = useState("");

  // ----- Update (activate / deactivate) state -----
  const [savingUid, setSavingUid] = useState(null);
  const [actionError, setActionError] = useState("");

  // ----- Search filter -----
  const [query, setQuery] = useState("");

  // ----- Broadcast / version notification state -----
  const [showBroadcast, setShowBroadcast] = useState(false);
  const [broadcastSending, setBroadcastSending] = useState(false);
  const [broadcastError, setBroadcastError] = useState("");
  const [broadcastSuccess, setBroadcastSuccess] = useState("");
  const [broadcastForm, setBroadcastForm] = useState({
    title: "",
    message: "",
    url: VELLA_PORTAL_URL,
  });

  const applyVersionPreset = () => {
    setBroadcastError("");
    setBroadcastForm({
      title: "New version available!",
      message:
        "A new version of VELLA (v1.1.x) is now available. Tap to open the website and download the latest update.",
      url: VELLA_PORTAL_URL,
    });
  };

  const handleBroadcast = async (e) => {
    e.preventDefault();
    setBroadcastError("");
    setBroadcastSuccess("");

    if (!broadcastForm.title.trim() || !broadcastForm.message.trim()) {
      setBroadcastError("Title and message are required.");
      return;
    }

    setBroadcastSending(true);
    try {
      await notificationStore.sendBroadcast({
        title: broadcastForm.title.trim(),
        message: broadcastForm.message.trim(),
        url: broadcastForm.url.trim(),
      });
      setShowBroadcast(false);
      setBroadcastSuccess("Notification sent to all mobile users.");
      setBroadcastForm({
        title: "",
        message: "",
        url: VELLA_PORTAL_URL,
      });
    } catch (error) {
      setBroadcastError(
        error.response?.data?.message ||
          "Unable to send the notification. Please try again."
      );
    } finally {
      setBroadcastSending(false);
    }
  };

  const loadAccounts = useCallback(async () => {
    setLoadingList(true);
    setListError("");
    try {
      const response = await api.get("/system-admin/system-users", {
        timeout: 15000,
      });
      const data = response.data?.data || response.data || [];
      setAccounts(Array.isArray(data) ? data : []);
    } catch (error) {
      setListError(
        error.response?.data?.message ||
          "Unable to load system user accounts. Please try again."
      );
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreateError("");
    setCreateSuccess("");
    setCreateLoading(true);
    try {
      const response = await api.post(
        "/system-admin/system-users",
        form,
        { timeout: 15000 }
      );
      const created =
        response.data?.data?.profile?.fullName ||
        buildFullName(form);
      setCreateSuccess(`System user "${created}" created successfully.`);
      setForm({ firstName: "", lastName: "", middleName: "", nameSuffix: "", email: "", password: "" });
      setShowPassword(false);
      setShowCreate(false);
      loadAccounts();
    } catch (error) {
      setCreateError(
        error.response?.data?.message ||
          "Unable to create the account. Please try again."
      );
    } finally {
      setCreateLoading(false);
    }
  };

  const handleToggleActive = async (account) => {
    setSavingUid(account.uid);
    setActionError("");
    try {
      const nextStatus =
        account.accountStatus === "active" ? "inactive" : "active";
      const response = await api.put(
        `/system-admin/system-users/${account.uid}`,
        { accountStatus: nextStatus },
        { timeout: 15000 }
      );
      const updated = response.data?.data;
      setAccounts((prev) =>
        prev.map((a) =>
          a.uid === updated?.uid ? { ...a, ...updated } : a
        )
      );
    } catch (error) {
      setActionError(
        error.response?.data?.message ||
          "Unable to update the account status."
      );
    } finally {
      setSavingUid(null);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return accounts;
    return accounts.filter((a) =>
      `${a.email || ""} ${a.profile?.fullName || ""}`
        .toLowerCase()
        .includes(q)
    );
  }, [query, accounts]);

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-slate-900 font-['Google_Sans',_sans-serif] font-medium">
      {/* TOP BAR */}
      <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-sm"
              style={{ background: RED_GRADIENT }}
            >
              <FiShield className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <p className="font-black text-slate-900 text-sm tracking-tight">
                System Admin
              </p>
              <p className="text-[11px] text-slate-400 font-medium">
                System User Account Management
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2.5">
              <div
                className="w-9 h-9 text-white flex items-center justify-center rounded-full font-bold text-sm shadow-sm"
                style={{ background: RED_GRADIENT }}
              >
                {initials}
              </div>
              <div className="leading-tight text-right">
                <p className="font-bold text-slate-800 text-sm truncate">
                  {adminName}
                </p>
                <p className="text-[11px] text-slate-400 font-medium">
                  System Administrator
                </p>
              </div>
            </div>

            <button
              onClick={() => {
                setBroadcastError("");
                setBroadcastSuccess("");
                setShowBroadcast((v) => !v);
              }}
              className="flex items-center gap-2 px-4 py-2 text-white rounded-full shadow-sm hover:opacity-95 transition-all cursor-pointer text-sm font-bold"
              style={{ background: RED_GRADIENT }}
              title="Send a notification to mobile users"
            >
              <FiSend className="text-base" />
              {showBroadcast ? "Close" : "Send Notification"}
            </button>

            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 text-slate-600 hover:text-[#C8102E] hover:bg-red-50 rounded-xl font-bold text-sm transition-colors cursor-pointer"
            >
              <FiLogOut className="text-base" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-6 py-8">
        {/* PAGE HEADER */}
        <div className="flex items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-xl font-black text-slate-900 tracking-tight">
              System Users
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Create and manage accounts for web portal (system_user)
              personnel.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate("/system-admin/feedback")}
              className="px-5 py-2.5 text-slate-600 border border-slate-200 text-sm font-bold flex items-center gap-2 rounded-full hover:text-[#C8102E] hover:border-red-200 hover:bg-red-50 transition-all cursor-pointer whitespace-nowrap"
            >
              <FiMessageSquare className="text-base" />
              User Feedback
            </button>
            <button
              onClick={() => navigate("/system-admin/activity")}
              className="px-5 py-2.5 text-slate-600 border border-slate-200 text-sm font-bold flex items-center gap-2 rounded-full hover:text-[#C8102E] hover:border-red-200 hover:bg-red-50 transition-all cursor-pointer whitespace-nowrap"
            >
              <FiActivity className="text-base" />
              Activity Log
            </button>
            <button
              onClick={loadAccounts}
              disabled={loadingList}
              className="p-2.5 text-slate-500 hover:text-[#C8102E] hover:bg-red-50 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              title="Refresh"
            >
              <FiRefreshCw
                className={`w-4 h-4 ${loadingList ? "animate-spin" : ""}`}
              />
            </button>
            <button
              onClick={() => {
                setCreateSuccess("");
                setCreateError("");
                setShowCreate((v) => !v);
              }}
              className="px-5 py-2.5 text-white text-sm font-bold flex items-center gap-2 rounded-full shadow-md hover:opacity-95 transition-all cursor-pointer whitespace-nowrap"
              style={{ background: RED_GRADIENT }}
            >
              <FiUserPlus className="text-base" />
              {showCreate ? "Close" : "Create Account"}
            </button>
          </div>
        </div>

        {/* SUCCESS BANNER */}
        <AnimatePresence>
          {createSuccess && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="flex items-start gap-2 px-4 py-3 mb-4 bg-emerald-50 border border-emerald-100 rounded-xl text-sm text-emerald-700 font-semibold"
            >
              <FiCheckCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{createSuccess}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ERROR BANNER (action level) */}
        {actionError && (
          <div className="flex items-start gap-2 px-4 py-3 mb-4 bg-red-50 border border-red-100 rounded-xl text-sm text-[#C8102E] font-semibold">
            <FiAlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {/* SUCCESS BANNER (broadcast) */}
        <AnimatePresence>
          {broadcastSuccess && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="flex items-start gap-2 px-4 py-3 mb-4 bg-emerald-50 border border-emerald-100 rounded-xl text-sm text-emerald-700 font-semibold"
            >
              <FiCheckCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{broadcastSuccess}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* SEND NOTIFICATION MODAL */}
        <AnimatePresence>
          {showBroadcast && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
              onClick={() => setShowBroadcast(false)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 12 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-lg bg-white rounded-2xl shadow-2xl"
              >
                <div className="flex items-center justify-between px-6 py-5 border-b border-slate-200/80">
                  <div>
                    <h2 className="font-black text-slate-900 text-base">
                      Send Notification to Mobile Users
                    </h2>
                    <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                      Sent to every donor using the VELLA mobile app.
                    </p>
                  </div>
                  <button
                    onClick={() => setShowBroadcast(false)}
                    className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                    aria-label="Close send notification modal"
                  >
                    <FiX className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleBroadcast} className="p-6 space-y-4">
                  <div className="flex items-center justify-end">
                    <button
                      type="button"
                      onClick={applyVersionPreset}
                      className="px-4 py-2 text-xs font-bold text-[#C8102E] border border-[#C8102E]/20 rounded-full hover:bg-red-50 transition-colors cursor-pointer"
                    >
                      New version available preset
                    </button>
                  </div>

                  <div>
                    <label className="text-xs font-black uppercase tracking-widest text-slate-600 mb-1.5 block">
                      Title <span className="text-red-500">*</span>
                    </label>
                    <input
                      value={broadcastForm.title}
                      onChange={(e) =>
                        setBroadcastForm((f) => ({
                          ...f,
                          title: e.target.value,
                        }))
                      }
                      placeholder="e.g. New version available"
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#870013]/10 focus:border-[#870013] font-medium text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-black uppercase tracking-widest text-slate-600 mb-1.5 block">
                      Message <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      value={broadcastForm.message}
                      onChange={(e) =>
                        setBroadcastForm((f) => ({
                          ...f,
                          message: e.target.value,
                        }))
                      }
                      rows={3}
                      placeholder="What should donors know?"
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#870013]/10 focus:border-[#870013] font-medium text-slate-800 resize-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-black uppercase tracking-widest text-slate-600 mb-1.5 block">
                      Link (opened on tap)
                    </label>
                    <div className="relative">
                      <FiExternalLink className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                      <input
                        value={broadcastForm.url}
                        onChange={(e) =>
                          setBroadcastForm((f) => ({
                            ...f,
                            url: e.target.value,
                          }))
                        }
                        placeholder="https://..."
                        className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#870013]/10 focus:border-[#870013] font-medium text-slate-800"
                      />
                    </div>
                  </div>

                  {broadcastError && (
                    <div className="flex items-start gap-2 px-3.5 py-2.5 bg-red-50 border border-red-100 rounded-xl text-xs text-[#C8102E] font-semibold">
                      <FiAlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                      <span>{broadcastError}</span>
                    </div>
                  )}

                  <div className="flex justify-end gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowBroadcast(false)}
                      className="px-5 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={broadcastSending}
                      className="px-5 py-2.5 text-white text-sm font-bold flex items-center gap-2 rounded-full shadow-md hover:opacity-95 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      style={{ background: RED_GRADIENT }}
                    >
                      <FiSend className="text-base" />
                      {broadcastSending ? "Sending..." : "Send Notification"}
                    </button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* CREATE ACCOUNT FORM */}
        <motion.div
          initial={false}
          animate={{
            height: showCreate ? "auto" : 0,
            opacity: showCreate ? 1 : 0,
          }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="overflow-hidden"
        >
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 mb-6 shadow-sm">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-black text-slate-900 text-base">
                Create System User Account
              </h2>
              <button
                onClick={() => setShowCreate(false)}
                className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                aria-label="Close create form"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-600 mb-1.5 block">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <input
                      value={form.firstName}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, firstName: e.target.value }))
                      }
                      placeholder="First Name"
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#870013]/10 focus:border-[#870013] font-medium text-slate-800"
                    />
                    <input
                      value={form.middleName}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, middleName: e.target.value }))
                      }
                      placeholder="Middle Name (optional)"
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#870013]/10 focus:border-[#870013] font-medium text-slate-800"
                    />
                    <input
                      value={form.lastName}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, lastName: e.target.value }))
                      }
                      placeholder="Last Name"
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#870013]/10 focus:border-[#870013] font-medium text-slate-800"
                    />
                    <select
                      value={form.nameSuffix || ""}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, nameSuffix: e.target.value }))
                      }
                      className="w-full px-3 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#870013]/10 focus:border-[#870013] font-medium cursor-pointer"
                    >
                      <option value="">Suffix (optional)</option>
                      {NAME_SUFFIXES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-black uppercase tracking-widest text-slate-600 mb-1.5 block">
                    Email
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, email: e.target.value }))
                    }
                    placeholder="user@vella.com"
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#870013]/10 focus:border-[#870013] font-medium text-slate-800"
                  />
                </div>
                <div>
                  <label className="text-xs font-black uppercase tracking-widest text-slate-600 mb-1.5 block">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={form.password}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, password: e.target.value }))
                      }
                      placeholder="Set a password"
                      minLength={6}
                      className="w-full px-4 py-3 pr-12 bg-white border border-slate-200 rounded-xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#870013]/10 focus:border-[#870013] font-medium text-slate-800"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? (
                        <FiEyeOff className="w-5 h-5" />
                      ) : (
                        <FiEye className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {createError && (
                <div className="flex items-start gap-2 px-3.5 py-2.5 bg-red-50 border border-red-100 rounded-xl text-xs text-[#C8102E] font-semibold">
                  <FiAlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  <span>{createError}</span>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-5 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createLoading}
                  className="px-5 py-2.5 text-white text-sm font-bold flex items-center gap-2 rounded-full shadow-md hover:opacity-95 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ background: RED_GRADIENT }}
                >
                  <FiUserPlus className="text-base" />
                  {createLoading ? "Creating..." : "Create Account"}
                </button>
              </div>
            </form>
          </div>
        </motion.div>

        {/* ACCOUNT LIST */}
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm">
          <div className="p-5 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FiUsers className="text-slate-400" />
              <span className="text-sm font-bold text-slate-700">
                {filtered.length} {filtered.length === 1 ? "account" : "accounts"}
              </span>
            </div>
            <div className="relative w-full sm:w-72">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name or email"
                className="pl-9 pr-3 py-2 w-full text-sm bg-slate-50 border border-slate-200 rounded-xl placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#870013]/10 focus:border-[#870013] text-slate-700"
              />
            </div>
          </div>

          {loadingList ? (
            <div className="p-12 text-center text-sm text-slate-400 font-medium">
              <FiRefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-slate-300" />
              Loading accounts...
            </div>
          ) : listError ? (
            <div className="p-12 text-center">
              <p className="text-sm text-[#C8102E] font-semibold">{listError}</p>
              <button
                onClick={loadAccounts}
                className="mt-3 px-4 py-2 text-xs font-bold text-[#C8102E] border border-[#C8102E]/20 rounded-xl hover:bg-red-50 transition-colors cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-400 font-medium">
              No system user accounts found.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filtered.map((account) => {
                const name =
                  account.profile?.fullName || account.email || "—";
                const active = account.accountStatus === "active";
                const first = name.trim().charAt(0).toUpperCase() || "?";
                return (
                  <div
                    key={account.uid}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-10 h-10 text-white flex items-center justify-center rounded-full font-bold text-sm shrink-0"
                        style={{ background: RED_GRADIENT }}
                      >
                        {first}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-slate-800 text-sm truncate">
                          {name}
                        </p>
                        <p className="text-xs text-slate-400 truncate">
                          {account.email}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          active
                            ? "bg-emerald-50 text-emerald-600 border border-emerald-100"
                            : "bg-slate-100 text-slate-500 border border-slate-200"
                        }`}
                      >
                        {active ? "Active" : "Inactive"}
                      </span>
                      <button
                        onClick={() => handleToggleActive(account)}
                        disabled={savingUid === account.uid}
                        className="px-3.5 py-1.5 text-xs font-bold border rounded-xl transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed text-[#C8102E] border-[#C8102E]/20 hover:bg-red-50"
                      >
                        {savingUid === account.uid
                          ? "Saving..."
                          : active
                          ? "Deactivate"
                          : "Activate"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}