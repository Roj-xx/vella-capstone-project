import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import api from "../services/api";
import ToastContainer from "../components/toast/ToastContainer";

const RED_GRADIENT = "linear-gradient(135deg, #FF233D 0%, #CB001D 47%, #750000 100%)";

export default function Settings() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [demoMode, setDemoMode] = useState(false);
  const [email, setEmail] = useState("");
  const [savedEmail, setSavedEmail] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [toasts, setToasts] = useState([]);

  const dismissToast = (id) => setToasts((prev) => prev.filter((t) => t.id !== id));
  const pushToast = (variant, title, message) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, variant, title, message }]);
    setTimeout(() => dismissToast(id), 4000);
  };

  const applySettings = (data) => {
    setDemoMode(!!data?.demoMode);
    setSavedEmail(data?.demoRecipientEmail || null);
    setEmail(data?.demoRecipientEmail || "");
  };

  useEffect(() => {
    let alive = true;
    api
      .get("/system-settings")
      .then((res) => alive && applySettings(res.data?.data))
      .catch((error) => alive && setLoadError(error.response?.data?.message || "Unable to load settings."))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [reloadKey]);

  const retry = () => {
    setLoading(true);
    setLoadError("");
    setReloadKey((k) => k + 1);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await api.put("/system-settings", {
        demoMode,
        demoRecipientEmail: email.trim() || null,
      });
      applySettings(res.data?.data);
      pushToast("success", "Settings Saved", "Demo mode settings have been updated.");
    } catch (error) {
      pushToast("error", "Save Failed", error.response?.data?.message || "Unable to save settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-5 font-['Google_Sans',_sans-serif]"
    >
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Settings</h1>
        <p className="text-slate-400 text-sm mt-1 font-medium">Manage system-wide options.</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] p-6 max-w-2xl">
        {loading ? (
          <p className="text-sm text-slate-400 font-medium">Loading settings...</p>
        ) : loadError ? (
          <div className="space-y-3">
            <p className="text-sm font-semibold text-[#C8102E]">{loadError}</p>
            <button
              onClick={retry}
              className="px-4 py-2 rounded-full border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-slate-800">Demo mode</p>
                <p className="text-xs text-slate-400 font-medium mt-0.5">
                  Demo mode ON: SMS, in-app and push notifications for drives and requests go only to the recipient below. The recipient must also be an eligible, verified donor (and match the blood type for requests), or nothing is sent.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={demoMode}
                aria-label="Demo mode"
                onClick={() => setDemoMode((v) => !v)}
                className={`relative w-11 h-6 rounded-full shrink-0 transition-colors cursor-pointer ${
                  demoMode ? "bg-[#C8102E]" : "bg-slate-200"
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    demoMode ? "translate-x-5" : ""
                  }`}
                />
              </button>
            </div>

            <div>
              <label htmlFor="demo-recipient-email" className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                Demo recipient email
              </label>
              <input
                id="demo-recipient-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="donor@example.com"
                className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#C8102E]/10 focus:border-[#C8102E] transition-all"
              />
              <p className="text-xs text-slate-400 font-medium mt-1.5">
                Currently saved: {savedEmail || "None"}
              </p>
            </div>

            <button
              onClick={handleSave}
              disabled={saving}
              style={{ background: RED_GRADIENT }}
              className="px-6 py-2.5 rounded-full text-white text-sm font-bold shadow-md hover:opacity-95 transition-opacity cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        )}
      </div>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </motion.div>
  );
}
