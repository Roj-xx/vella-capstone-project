import { auth } from "../config/firebase";
import api from "./api";

// ---------------------------------------------------------------------------
// Notification add-on (web portal).
//
// Shared in-memory store: ang parehong listang ito ang ginagamit ng
// NotificationBell dropdown at ng Notifications page, para iisang source of
// truth sila. Polling every 30s + refresh on any subscriber being active.
// ---------------------------------------------------------------------------

const TICK_MS = 30000;

const UI_TYPE_BY_API = {
  new_application: "application",
  application_incomplete: "application",
  application_approved: "verified",
  application_rejected: "critical",
};

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

let items = [];
let unreadCount = 0;
let timer = null;
let activeSubscribers = 0;
let started = false;

function notifyListeners() {
  const snapshot = {
    items: [...items],
    unreadCount,
  };
  listeners.forEach((listener) => listener(snapshot));
}

const listeners = new Set();

function startPolling() {
  if (started) return;
  started = true;
  notificationStore.refresh();
  timer = setInterval(() => notificationStore.refresh(), TICK_MS);
}

function stopPolling() {
  started = false;
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}

function parseDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function sameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatRelativeTime(date) {
  if (!date) return "";
  const now = new Date();
  const diffMs = now - date;
  const minutes = Math.floor(diffMs / 60000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24 && sameDay(date, now)) return `${hours} hr${hours > 1 ? "s" : ""} ago`;

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(date, yesterday)) return "Yesterday";

  return `${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

function groupLabel(date) {
  if (!date) return "Today";
  const now = new Date();
  if (sameDay(date, now)) return "Today";
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(date, yesterday)) return "Yesterday";
  return `${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

/** Ginagawang UI-ready (shape na inaasahan ng bell + page):
 *  { id, type, title, description, time, group, read } */
export function normalizeNotification(n) {
  const date = parseDate(n.createdAt);
  return {
    id: n.id,
    type: UI_TYPE_BY_API[n.type] || "application",
    title: n.title || "",
    description: n.message || "",
    time: formatRelativeTime(date),
    group: groupLabel(date),
    read: Boolean(n.isRead),
  };
}

export const notificationStore = {
  get items() {
    return [...items];
  },

  get unreadCount() {
    return unreadCount;
  },

  subscribe(listener) {
    listeners.add(listener);
    activeSubscribers += 1;
    startPolling();
    return () => {
      listeners.delete(listener);
      activeSubscribers -= 1;
      if (activeSubscribers <= 0) {
        activeSubscribers = 0;
        stopPolling();
      }
    };
  },

  async refresh() {
    if (!auth.currentUser) {
      items = [];
      unreadCount = 0;
      notifyListeners();
      return;
    }

    try {
      const response = await api.get("/notifications?limit=50");
      const data = response.data?.data;
      items = (data?.items ?? []).map(normalizeNotification);
      unreadCount = Number(data?.unreadCount ?? 0);
      notifyListeners();
    } catch {
      // Network error — keep current cached state.
    }
  },

  async markRead(id) {
    const target = items.find((n) => n.id === id);
    if (!target) return;

    items = items.map((n) => (n.id === id ? { ...n, read: true } : n));
    unreadCount = items.filter((n) => !n.read).length;
    notifyListeners();

    try {
      await api.patch(`/notifications/${id}/read`);
    } catch {
      notificationStore.refresh();
    }
  },

  async markAllAsRead() {
    items = items.map((n) => ({ ...n, read: true }));
    unreadCount = 0;
    notifyListeners();

    try {
      await api.post("/notifications/read-all");
    } catch {
      notificationStore.refresh();
    }
  },

  async registerDeviceToken(token) {
    if (!auth.currentUser) return;
    try {
      await api.put("/notifications/token", { token });
    } catch {
      // Best-effort lang.
    }
  },

  async sendBroadcast({ title, message, url }) {
    await api.post("/notifications/broadcast", { title, message, url });
  },
};

export default notificationStore;