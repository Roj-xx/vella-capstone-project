import React, { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  FiBell,
  FiUserPlus,
  FiAlertTriangle,
  FiCalendar,
  FiCheckCircle,
  FiUserCheck,
  FiCheck,
  FiArrowRight,
} from "react-icons/fi";

import { notificationStore } from "../../../services/notificationStore";

const RED = "#C8102E";

// --- NOTIFICATION TYPE -> ICON/COLOR LOOKUP ---
const TYPE_CONFIG = {
  application: { icon: FiUserPlus, bg: "bg-amber-50", color: "text-amber-500" },
  critical: { icon: FiAlertTriangle, bg: "bg-rose-50", color: "text-rose-500" },
  drive: { icon: FiCalendar, bg: "bg-blue-50", color: "text-blue-500" },
  fulfilled: { icon: FiCheckCircle, bg: "bg-emerald-50", color: "text-emerald-500" },
  verified: { icon: FiUserCheck, bg: "bg-emerald-50", color: "text-emerald-500" },
};

// --- NOTIFICATION BELL: trigger button + dropdown panel, self-contained ---
// Basa ito sa shared NotificationStore (backend `users/{uid}/notifications`),
// kaya pareho ang laman ng dropdown at ng Notifications page.
export default function NotificationBell({ onViewAll }) {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const ref = React.useRef(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const unsubscribe = notificationStore.subscribe((snapshot) => {
      setNotifications(snapshot.items);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    function handleClickOutside(event) {
      if (ref.current && !ref.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleMarkAllRead = () => {
    notificationStore.markAllAsRead();
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setIsOpen((v) => !v)}
        className="relative w-9 h-9 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 transition-colors cursor-pointer shrink-0"
      >
        <FiBell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#C8102E] text-white text-[9px] font-bold flex items-center justify-center">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-full mt-2 w-[380px] max-w-[92vw] bg-white border border-slate-100 rounded-2xl shadow-2xl z-50 overflow-hidden font-['Google_Sans',_sans-serif]"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-black text-slate-800 tracking-tight">Notifications</h3>
                <p className="text-xs text-slate-400 font-medium mt-0.5">Updates and activity</p>
              </div>
              {unreadCount > 0 && (
                <span className="shrink-0 px-2.5 py-1 rounded-full bg-red-50 text-[#C8102E] text-[11px] font-bold whitespace-nowrap">
                  {unreadCount} unread
                </span>
              )}
            </div>

            {/* List */}
            <div className="max-h-[420px] overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="px-5 py-10 text-center text-sm text-slate-400 font-medium">
                  No notifications yet.
                </div>
              ) : (
                notifications.slice(0, 8).map((n) => {
                  const cfg = TYPE_CONFIG[n.type] || TYPE_CONFIG.application;
                  const Icon = cfg.icon;
                  return (
                    <div
                      key={n.id}
                      className="flex items-start gap-3 px-5 py-4 border-b border-slate-50 last:border-0 hover:bg-slate-50/60 transition-colors cursor-pointer"
                    >
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${cfg.bg}`}>
                        <Icon className={`w-4 h-4 ${cfg.color}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-slate-800 leading-snug">{n.title}</p>
                        <p className="text-xs text-slate-500 font-medium leading-relaxed mt-0.5">{n.description}</p>
                        <p className="text-[11px] text-slate-400 font-medium mt-1.5">{n.time}</p>
                      </div>
                      {!n.read && <span className="w-2 h-2 rounded-full bg-[#C8102E] mt-1.5 shrink-0" />}
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-5 py-3.5 border-t border-slate-100 bg-slate-50/40">
              <button
                onClick={handleMarkAllRead}
                disabled={unreadCount === 0}
                className={`flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  unreadCount === 0 ? "text-slate-300 cursor-not-allowed" : "text-[#C8102E] hover:text-[#870013]"
                }`}
              >
                <FiCheck className="text-sm stroke-[3]" /> Mark all as read
              </button>
              <button
                onClick={() => {
                  setIsOpen(false);
                  onViewAll?.();
                }}
                className="flex items-center gap-1.5 text-xs font-bold text-[#C8102E] hover:text-[#870013] transition-colors cursor-pointer"
              >
                View all notifications <FiArrowRight className="text-sm" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}