import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiCheckCircle, FiXCircle, FiX, FiEdit3, FiArchive, FiCalendar } from "react-icons/fi";

// --- VARIANT → COLOR MAPPING ---
const VARIANT_STYLES = {
  success: { border: "border-l-[#22C55E]", iconBg: "bg-emerald-50", iconColor: "text-[#22C55E]" },
  warning: { border: "border-l-[#F59E0B]", iconBg: "bg-amber-50", iconColor: "text-[#F59E0B]" },
  error: { border: "border-l-[#C8102E]", iconBg: "bg-red-50", iconColor: "text-[#C8102E]" },
  edit: { border: "border-l-[#22C55E]", iconBg: "bg-emerald-50", iconColor: "text-[#22C55E]" },
};

// --- ICON NAME → COMPONENT MAPPING ---
const ICON_MAP = {
  check: FiCheckCircle,
  x: FiXCircle,
  edit: FiEdit3,
  archive: FiArchive,
  calendar: FiCalendar,
};

// Each variant has a sensible default icon, but any toast can override it via `icon`
// (e.g. variant="warning" defaults to the archive icon for "Deferred", but a
// "Rescheduled" toast wants the calendar icon instead — same amber color, different glyph).
const DEFAULT_ICON_BY_VARIANT = {
  success: "check",
  error: "x",
  warning: "archive",
  edit: "edit",
};

// --- SINGLE TOAST CARD ---
const ToastCard = ({ variant, type, icon, title, message, onClose }) => {
  // `type` is kept as an alias for `variant` so existing pushToast({ type: "success", ... })
  // calls elsewhere in the app keep working unchanged.
  const resolvedVariant = variant || type || "success";
  const styles = VARIANT_STYLES[resolvedVariant] || VARIANT_STYLES.success;
  const IconComp = ICON_MAP[icon || DEFAULT_ICON_BY_VARIANT[resolvedVariant]] || FiCheckCircle;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 40, scale: 0.95, transition: { duration: 0.2 } }}
      transition={{ type: "spring", stiffness: 400, damping: 32 }}
      className={`relative w-full sm:w-[380px] bg-white rounded-2xl shadow-xl border-l-4 pl-4 pr-3 py-4 flex items-start gap-3 overflow-hidden ${styles.border}`}
    >
      <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${styles.iconBg} ${styles.iconColor}`}>
        <IconComp className="w-4 h-4" />
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-sm font-black text-slate-900 tracking-tight">{title}</p>
        <p className="text-xs text-slate-400 font-medium mt-1 leading-relaxed">{message}</p>
      </div>

      <button
        onClick={onClose}
        className="text-slate-300 hover:text-slate-500 transition-colors cursor-pointer shrink-0"
      >
        <FiX className="w-4 h-4" />
      </button>
    </motion.div>
  );
};

// --- TOAST STACK, ANCHORED BOTTOM-RIGHT ---
// `children` (optional) renders in the SAME AnimatePresence/flex stack as the toasts, closest
// to the anchored corner — this is what lets a non-dismissible "in progress" card (e.g. an
// export progress bar) live in the exact same column as the dismissible toasts, complete with
// its own enter/exit animation, without the two overlapping as separate fixed-position elements.
export default function ToastContainer({ toasts, onDismiss, children }) {
  return (
    <div className="fixed bottom-6 right-6 z-[200] flex flex-col gap-3 items-end pointer-events-none">
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <div key={toast.id} className="pointer-events-auto w-full sm:w-[380px]">
            <ToastCard
              variant={toast.variant}
              type={toast.type}
              icon={toast.icon}
              title={toast.title}
              message={toast.message}
              onClose={() => onDismiss(toast.id)}
            />
          </div>
        ))}
        {children}
      </AnimatePresence>
    </div>
  );
}