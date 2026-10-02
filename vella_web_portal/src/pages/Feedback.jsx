import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  FiStar,
  FiMessageSquare,
  FiArrowDown,
  FiArrowUp,
  FiRefreshCw,
  FiSmile,
  FiThumbsUp,
  FiPaperclip,
} from "react-icons/fi";

import api from "../services/api";

const RED_GRADIENT = "linear-gradient(135deg, #C8102E 0%, #870013 100%)";

const STAR_LABELS = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very Good",
  5: "Excellent",
};

function StarRow({ rating, size = 16 }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <FiStar
          key={i}
          className="w-5 h-5"
          style={{
            color: i <= rating ? "#F2B21B" : "#E4E7EC",
            fill: i <= rating ? "#F2B21B" : "transparent",
            strokeWidth: i <= rating ? 0 : 1.5,
          }}
        />
      ))}
    </div>
  );
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("en-PH", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function Feedback() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [sortOrder, setSortOrder] = useState("newest"); // newest | oldest | highest | lowest

  const loadFeedback = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const response = await api.get("/feedback/admin", { timeout: 15000 });
      const data = response.data?.data || [];
      setItems(Array.isArray(data) ? data : []);
    } catch (error) {
      setLoadError(
        error.response?.data?.message ||
          "Unable to load feedback. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFeedback();
  }, [loadFeedback]);

  const stats = useMemo(() => {
    const total = items.length;
    if (total === 0) return { total, avg: 0, distribution: {} };
    const sum = items.reduce((acc, item) => acc + (item.rating || 0), 0);
    const distribution = {};
    items.forEach((item) => {
      const key = item.rating || 1;
      distribution[key] = (distribution[key] || 0) + 1;
    });
    return { total, avg: sum / total, distribution };
  }, [items]);

  const sorted = useMemo(() => {
    const list = [...items];
    switch (sortOrder) {
      case "oldest":
        list.sort(
          (a, b) =>
            new Date(a.updatedAt || 0) - new Date(b.updatedAt || 0)
        );
        break;
      case "highest":
        list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
        break;
      case "lowest":
        list.sort((a, b) => (a.rating || 0) - (b.rating || 0));
        break;
      default:
        list.sort(
          (a, b) =>
            new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0)
        );
    }
    return list;
  }, [items, sortOrder]);

  const SortButton = ({ id, label }) => (
    <button
      onClick={() => setSortOrder(id)}
      className={`px-3.5 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
        sortOrder === id
          ? "bg-[#C8102E] text-white shadow-sm"
          : "bg-white text-slate-500 hover:bg-red-50 hover:text-[#C8102E]"
      }`}
    >
      {label}
    </button>
  );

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
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Feedback
          </h1>
          <p className="text-slate-400 text-sm mt-1 font-medium">
            See what mobile app users are saying about VELLA.
          </p>
        </div>
        <button
          onClick={loadFeedback}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-bold border transition-all whitespace-nowrap shrink-0 text-[#C8102E] border-red-100 bg-white hover:bg-red-50 cursor-pointer disabled:opacity-50"
        >
          <FiRefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-red-50 text-[#C8102E]">
              <FiMessageSquare className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-black text-slate-900">
                {stats.total}
              </p>
              <p className="text-xs text-slate-400 font-bold mt-0.5">
                Total Feedback
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-amber-50 text-amber-500">
              <FiStar className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-black text-slate-900">
                {stats.total === 0
                  ? "—"
                  : `${stats.avg.toFixed(1)} / 5`}
              </p>
              <p className="text-xs text-slate-400 font-bold mt-0.5">
                Average Rating
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <FiSmile className="w-4 h-4 text-emerald-500" />
              <p className="text-xs text-slate-400 font-bold">
                Positive (4-5 stars)
              </p>
            </div>
            <p className="text-sm font-black text-slate-900">
              {stats.total
                ? Math.round(
                    ((stats.distribution[4] || 0) +
                      (stats.distribution[5] || 0)) /
                      stats.total *
                      100
                  )
                : 0}
              %
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <FiThumbsUp className="w-4 h-4 text-[#C8102E]" />
              <p className="text-xs text-slate-400 font-bold">
                Needs Attention (1-2 stars)
              </p>
            </div>
            <p className="text-sm font-black text-slate-900">
              {stats.total
                ? Math.round(
                    ((stats.distribution[1] || 0) +
                      (stats.distribution[2] || 0)) /
                      stats.total *
                      100
                  )
                : 0}
              %
            </p>
          </div>
        </div>
      </div>

      {/* RATING DISTRIBUTION */}
      {stats.total > 0 && (
        <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
          <p className="text-sm font-black text-slate-800 mb-3">
            Rating Distribution
          </p>
          <div className="space-y-2">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = stats.distribution[star] || 0;
              const pct = stats.total ? (count / stats.total) * 100 : 0;
              return (
                <div key={star} className="flex items-center gap-3">
                  <span className="w-10 text-xs font-bold text-slate-500">
                    {star} {star === 1 ? "star" : "stars"}
                  </span>
                  <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${pct}%`,
                        background: RED_GRADIENT,
                      }}
                    />
                  </div>
                  <span className="w-8 text-right text-xs font-bold text-slate-500">
                    {count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SORT + LIST */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-bold text-slate-700">
          {sorted.length} {sorted.length === 1 ? "feedback" : "feedback"}
        </p>
        <div className="inline-flex items-center gap-1 p-1 bg-slate-50 border border-slate-100 rounded-full">
          <SortButton id="newest" label="Newest" />
          <SortButton id="oldest" label="Oldest" />
          <SortButton id="highest" label="Highest" />
          <SortButton id="lowest" label="Lowest" />
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center text-sm text-slate-400 font-medium">
          <FiRefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-slate-300" />
          Loading feedback...
        </div>
      ) : loadError ? (
        <div className="py-20 text-center">
          <p className="text-sm text-[#C8102E] font-semibold">{loadError}</p>
          <button
            onClick={loadFeedback}
            className="mt-3 px-4 py-2 text-xs font-bold text-[#C8102E] border border-[#C8102E]/20 rounded-xl hover:bg-red-50 transition-colors cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : sorted.length === 0 ? (
        <div className="py-20">
          <div className="w-16 h-16 mx-auto rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center mb-4">
            <FiMessageSquare className="w-7 h-7 text-slate-300" />
          </div>
          <p className="text-center text-sm text-slate-400 font-medium">
            No feedback yet. Once mobile app users submit feedback, it will
            appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {sorted.map((item, idx) => {
            const name =
              item.fullName ||
              (item.uid ? `User (${item.uid.slice(0, 8)})` : "Anonymous user");
            const rating = Math.max(1, Math.min(5, item.rating || 1));
            const hasComment = Boolean(item.comment && item.comment.trim());
            return (
              <motion.div
                key={item.uid || idx}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.3) }}
                className="bg-white rounded-2xl border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] p-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0"
                      style={{ background: RED_GRADIENT }}
                    >
                      {name.trim().charAt(0).toUpperCase() || "?"}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 text-sm truncate">
                        {name}
                      </p>
                      <p className="text-xs text-slate-400 truncate mt-0.5">
                        {item.email || "No email on file"}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="flex justify-end">
                      <StarRow rating={rating} />
                    </div>
                    <p className="text-[11px] text-slate-400 font-bold mt-1.5">
                      {STAR_LABELS[rating]}
                    </p>
                  </div>
                </div>

                {hasComment && (
                  <div className="mt-4 flex items-start gap-2.5 bg-slate-50 border border-slate-100 rounded-xl px-4 py-3">
                    <FiPaperclip className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                    <p className="text-sm text-slate-600 font-medium leading-relaxed">
                      {item.comment}
                    </p>
                  </div>
                )}

                <div className="mt-3 flex items-center gap-3 text-xs text-slate-400 font-bold">
                  <span>
                    {formatDate(item.updatedAt)}{" "}
                    {formatTime(item.updatedAt)}
                  </span>
                  {sortOrder === "oldest" || sortOrder === "newest" ? (
                    <FiArrowUp className="w-3 h-3 text-slate-300" />
                  ) : rating >= 4 ? (
                    <FiArrowUp className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <FiArrowDown className="w-3 h-3 text-amber-400" />
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}