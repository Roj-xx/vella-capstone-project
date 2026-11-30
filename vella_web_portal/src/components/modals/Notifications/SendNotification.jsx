import { useState } from "react";
import { motion } from "framer-motion";
import { FiX, FiSend, FiExternalLink, FiAlertCircle } from "react-icons/fi";
import { notificationStore } from "../../../services/notificationStore";

const TITLE_MAX = 100;
const MESSAGE_MAX = 500;
const RED_GRADIENT = "linear-gradient(to right, #C80017 0%, #870013 51%, #6B0101 100%)";
const field =
  "w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#870013]/10 focus:border-[#870013] font-medium text-slate-800";
const label = "text-xs font-black uppercase tracking-widest text-slate-600 mb-1.5 block";

// Staff write any notification and send it to every mobile app user. It shows
// up in each donor's in-app notifications (and as a push when they allow it).
export default function SendNotificationModal({ onClose, onSent }) {
  const [form, setForm] = useState({ title: "", message: "", url: "" });
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const update = (key) => (event) => {
    setConfirming(false);
    setForm((current) => ({ ...current, [key]: event.target.value }));
  };

  const title = form.title.trim();
  const message = form.message.trim();
  const url = form.url.trim();

  const review = (event) => {
    event.preventDefault();
    setError("");
    if (!title || !message) return setError("Title and message are required.");
    if (url && !/^https:\/\/\S+$/i.test(url)) return setError("The link must start with https://");
    setConfirming(true);
  };

  const send = async () => {
    setSending(true);
    setError("");
    try {
      await notificationStore.sendBroadcast({ title, message, url });
      onSent?.();
      onClose();
    } catch (sendError) {
      setConfirming(false);
      setError(sendError.response?.data?.message || "Unable to send the notification. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
      onClick={() => !sending && onClose()}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-lg bg-white rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-200/80">
          <div>
            <h2 className="font-black text-slate-900 text-base">Send Notification</h2>
            <p className="text-[11px] text-slate-400 font-medium mt-0.5">
              Appears in the in-app notifications of every VELLA mobile user.
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={sending}
            className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
            aria-label="Close send notification"
          >
            <FiX className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={review} className="p-6 space-y-4">
          <div>
            <label className={label}>
              Title <span className="text-red-500">*</span>
            </label>
            <input
              value={form.title}
              onChange={update("title")}
              maxLength={TITLE_MAX}
              placeholder="e.g. Blood drive this Saturday"
              className={field}
            />
            <p className="text-[11px] text-slate-400 mt-1 text-right">
              {form.title.length}/{TITLE_MAX}
            </p>
          </div>

          <div>
            <label className={label}>
              Message <span className="text-red-500">*</span>
            </label>
            <textarea
              value={form.message}
              onChange={update("message")}
              maxLength={MESSAGE_MAX}
              rows={4}
              placeholder="What should donors know?"
              className={`${field} resize-none`}
            />
            <p className="text-[11px] text-slate-400 mt-1 text-right">
              {form.message.length}/{MESSAGE_MAX}
            </p>
          </div>

          <div>
            <label className={label}>Link (optional, opened on tap)</label>
            <div className="relative">
              <FiExternalLink className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
              <input
                value={form.url}
                onChange={update("url")}
                placeholder="https://..."
                className={`${field} pl-10`}
              />
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 px-3.5 py-2.5 bg-red-50 border border-red-100 rounded-xl text-xs text-[#C8102E] font-semibold">
              <FiAlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {confirming && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 font-medium">
              This goes to <span className="font-bold">all mobile users</span> right away and cannot be
              recalled. Check the title and message once more, then confirm.
            </div>
          )}

          <div className="flex justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={sending}
              className="px-5 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>
            {confirming ? (
              <button
                type="button"
                onClick={send}
                disabled={sending}
                className="px-5 py-2.5 text-white text-sm font-bold flex items-center gap-2 rounded-full shadow-md hover:opacity-95 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ background: RED_GRADIENT }}
              >
                <FiSend className="text-base" />
                {sending ? "Sending..." : "Confirm and send"}
              </button>
            ) : (
              <button
                type="submit"
                className="px-5 py-2.5 text-white text-sm font-bold flex items-center gap-2 rounded-full shadow-md hover:opacity-95 transition-all cursor-pointer"
                style={{ background: RED_GRADIENT }}
              >
                Review
              </button>
            )}
          </div>
        </form>
      </motion.div>
    </div>
  );
}
