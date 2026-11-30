import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiChevronDown,
  FiCheck,
  FiUserPlus,
  FiAlertTriangle,
  FiCalendar,
  FiUserCheck,
  FiSend,
  FiCheckCircle,
} from "react-icons/fi";

import CheckIconImg from "../assets/images/Icons/Check-Icon.png";

import { notificationStore } from "../services/notificationStore";
import SendNotificationModal from "../components/modals/Notifications/SendNotification";

// --- NOTIFICATION TYPE → ICON + COLOR MAP ---
// Para sa mga normalized type keys galing sa NotificationStore.
const NOTIF_TYPES = {
  application: { icon: FiUserPlus, bg: "bg-amber-50", text: "text-amber-500" },
  critical: { icon: FiAlertTriangle, bg: "bg-rose-50", text: "text-rose-500" },
  drive: { icon: FiCalendar, bg: "bg-blue-50", text: "text-blue-500" },
  fulfilled: { iconSrc: CheckIconImg, bg: "bg-emerald-50", text: "text-emerald-500" },
  verified: { icon: FiUserCheck, bg: "bg-emerald-50", text: "text-emerald-500" },
};

const SORT_OPTIONS = [
  { id: "newest", label: "Newest first" },
  { id: "oldest", label: "Oldest first" },
];

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [activeFilter, setActiveFilter] = useState("all"); // "all" | "unread"
  const [sortOrder, setSortOrder] = useState("newest");
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [isSendOpen, setIsSendOpen] = useState(false);
  const [sentNotice, setSentNotice] = useState(false);

  useEffect(() => {
    const unsubscribe = notificationStore.subscribe((snapshot) => {
      setNotifications(snapshot.items);
    });
    return unsubscribe;
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllAsRead = () => {
    notificationStore.markAllAsRead();
  };

  const markAsRead = (id) => {
    notificationStore.markRead(id);
  };

  const filtered = notifications.filter((n) => (activeFilter === "unread" ? !n.read : true));

  // Group by day, preserving each group's first-seen order; reverse group order for "oldest first"
  const groupsInOrder = [];
  filtered.forEach((n) => {
    if (!groupsInOrder.includes(n.group)) groupsInOrder.push(n.group);
  });
  const orderedGroups = sortOrder === "oldest" ? [...groupsInOrder].reverse() : groupsInOrder;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-5 font-['Google_Sans',_sans-serif]"
    >
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Notifications</h1>
          <p className="text-slate-400 text-sm mt-1 font-medium">
            Stay updated with system activity and important updates.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
        <button
          onClick={() => setIsSendOpen(true)}
          style={{ background: "linear-gradient(to right, #C80017 0%, #870013 51%, #6B0101 100%)" }}
          className="flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-bold text-white shadow-sm hover:opacity-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FiSend className="w-4 h-4" /> Send notification
        </button>

        <button
          onClick={markAllAsRead}
          disabled={unreadCount === 0}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-bold border transition-all whitespace-nowrap shrink-0 ${
            unreadCount === 0
              ? "border-slate-100 text-slate-300 cursor-not-allowed"
              : "border-red-100 bg-red-50/60 text-[#C8102E] hover:bg-red-50 cursor-pointer"
          }`}
        >
          <img src={CheckIconImg} alt="" className="w-4 h-4 object-contain" /> Mark all as read
        </button>
        </div>
      </div>

      {sentNotice && (
        <div className="flex items-start gap-2 px-4 py-3 bg-emerald-50 border border-emerald-100 rounded-xl text-sm text-emerald-700 font-semibold">
          <FiCheckCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>Notification sent to all mobile users.</span>
        </div>
      )}

      {isSendOpen && (
        <SendNotificationModal
          onClose={() => setIsSendOpen(false)}
          onSent={() => {
            setSentNotice(true);
            window.setTimeout(() => setSentNotice(false), 6000);
          }}
        />
      )}

      {/* FILTER TABS + SORT */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 bg-white rounded-full p-1 border border-slate-100 shadow-sm w-fit">
          <button
            onClick={() => setActiveFilter("all")}
            className={`px-4 py-2 rounded-full text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeFilter === "all" ? "bg-white text-slate-900 shadow-sm border border-slate-100" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            All
          </button>
          <button
            onClick={() => setActiveFilter("unread")}
            className={`px-4 py-2 rounded-full text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeFilter === "unread" ? "bg-white text-slate-900 shadow-sm border border-slate-100" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            Unread {unreadCount > 0 && <span className="text-slate-400 font-semibold">· {unreadCount}</span>}
          </button>
        </div>

        <div className="relative">
          <button
            onClick={() => setIsSortOpen((o) => !o)}
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-full text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-all cursor-pointer whitespace-nowrap"
          >
            <span className="text-slate-400 font-medium">Sort:</span>
            {SORT_OPTIONS.find((o) => o.id === sortOrder)?.label}
            <FiChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isSortOpen ? "rotate-180" : ""}`} />
          </button>

          <AnimatePresence>
            {isSortOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setIsSortOpen(false)} />
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="absolute right-0 mt-2 w-44 bg-white border border-slate-100 rounded-xl shadow-lg p-1.5 z-40"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => {
                        setSortOrder(opt.id);
                        setIsSortOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-sm font-bold text-left cursor-pointer transition-colors ${
                        sortOrder === opt.id ? "text-[#C8102E] bg-red-50/60" : "text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {opt.label}
                      {sortOrder === opt.id && <FiCheck className="w-3.5 h-3.5" />}
                    </button>
                  ))}
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* GROUPED NOTIFICATION LIST */}
      {orderedGroups.length === 0 ? (
        <div className="py-20 text-center text-sm text-slate-400 font-medium">
          {activeFilter === "unread" ? "You're all caught up — no unread notifications." : "No notifications to show."}
        </div>
      ) : (
        orderedGroups.map((group) => {
          const groupItems = filtered.filter((n) => n.group === group);
          return (
            <div key={group} className="space-y-2">
              <p className="text-xs font-black text-slate-400 uppercase tracking-widest px-1">{group}</p>
              <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] overflow-hidden">
                {groupItems.map((n, idx) => {
                  const cfg = NOTIF_TYPES[n.type] || NOTIF_TYPES.application;
                  const Icon = cfg.icon;
                  return (
                    <button
                      key={n.id}
                      onClick={() => markAsRead(n.id)}
                      className={`w-full text-left flex items-start gap-3.5 px-5 py-4 transition-colors cursor-pointer hover:bg-slate-50/70 ${
                        idx !== groupItems.length - 1 ? "border-b border-slate-50" : ""
                      } ${!n.read ? "bg-red-50/40" : "bg-white"}`}
                    >
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${cfg.bg}`}>
                        {cfg.iconSrc ? (
                          <img src={cfg.iconSrc} alt="" className="w-4 h-4 object-contain" />
                        ) : (
                          <Icon className={`w-4 h-4 ${cfg.text}`} />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold text-slate-800">{n.title}</p>
                          {!n.read && <span className="w-1.5 h-1.5 rounded-full bg-[#C8102E] shrink-0" />}
                        </div>
                        <p className="text-sm text-slate-500 font-medium mt-0.5">{n.description}</p>
                      </div>
                      <span className="text-xs text-slate-400 font-medium shrink-0 whitespace-nowrap">{n.time}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })
      )}
    </motion.div>
  );
}