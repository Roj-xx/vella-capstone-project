import { useCallback, useEffect, useMemo, useState } from "react";
import { FiActivity, FiRefreshCw, FiSearch } from "react-icons/fi";

import api from "../services/api";
import SystemAdminShell from "../components/SystemAdminShell";

// Read-only view of the access log: every change made by a signed-in user
// and every read of donor, health, participant or rewards data.

const ACTION = { GET: "Viewed", POST: "Created", PUT: "Updated", PATCH: "Updated", DELETE: "Deleted" };

const RESOURCE = [
  [/^donor-applications/, "Donor applications"],
  [/^donors\//, "Donor profile"],
  [/^donation-records/, "Donation records"],
  [/^donation-drives\/[^/]+\/participants/, "Drive participants"],
  [/^donation-drives/, "Donation drive"],
  [/^blood-requests\/[^/]+\/participants/, "Request participants"],
  [/^blood-requests/, "Blood request"],
  [/^rewards\/(gallooners|recognition)/, "Gallooner recognition"],
  [/^rewards/, "Donor rewards"],
  [/^learn/, "Learn content"],
  [/^system-admin/, "System users"],
  [/^notifications/, "Notifications"],
  [/^users/, "User profile"],
  [/^feedback/, "Feedback"],
];

const ROLE = { system_admin: "System admin", system_user: "Staff", mobile_user: "Donor" };

const resourceOf = (path) => {
  const rest = String(path || "").replace(/^\/api\/v1\//, "");
  return RESOURCE.find(([pattern]) => pattern.test(rest))?.[1] || rest;
};

const formatTime = (iso) =>
  iso
    ? new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })
    : "—";

function ResultPill({ status }) {
  const ok = status < 400;
  const tone = ok ? "bg-emerald-50 text-emerald-700 border-emerald-200"
    : status < 500 ? "bg-amber-50 text-amber-700 border-amber-200"
      : "bg-red-50 text-red-700 border-red-200";
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full border text-[11px] font-bold ${tone}`}>
      {ok ? "Success" : status < 500 ? "Denied" : "Failed"} · {status}
    </span>
  );
}

export default function SystemAdminActivity() {
  const [entries, setEntries] = useState([]);
  const [nextBefore, setNextBefore] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("all");

  const load = useCallback((before = null) => {
    if (before) setLoadingMore(true);
    return api
      .get("/system-admin/audit-logs", { params: before ? { before } : {} })
      .then((response) => {
        const data = response.data?.data || {};
        setEntries((current) => (before ? [...current, ...(data.entries || [])] : data.entries || []));
        setNextBefore(data.nextBefore || null);
        setError("");
      })
      .catch((loadError) => setError(loadError?.response?.data?.message || "Couldn't load the activity log."))
      .finally(() => {
        setLoading(false);
        setLoadingMore(false);
      });
  }, []);

  useEffect(() => {
    // State is only set after the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    return entries.filter((entry) => {
      if (kind === "changes" && entry.method === "GET") return false;
      if (kind === "views" && entry.method !== "GET") return false;
      if (!query) return true;
      return [entry.name, entry.email, entry.path, resourceOf(entry.path)]
        .some((value) => String(value || "").toLowerCase().includes(query));
    });
  }, [entries, kind, search]);

  return (
    <SystemAdminShell subtitle="Activity Log">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-2">
          <FiActivity className="text-slate-400" />
          <span className="text-xs text-slate-400 font-bold uppercase tracking-widest">
            Changes and access to donor data
          </span>
        </div>
        <button
          onClick={() => { setLoading(true); load(); }}
          disabled={loading}
          className="p-2.5 text-slate-500 hover:text-[#C8102E] hover:bg-red-50 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
          title="Refresh"
          aria-label="Refresh activity log"
        >
          <FiRefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      <div className="flex flex-wrap gap-3 mb-4">
        <label className="relative flex-1 min-w-[220px]">
          <span className="sr-only">Search activity</span>
          <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, email or record"
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-full text-sm focus:outline-none focus:border-[#C8102E]"
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-500">
          Show
          <select
            value={kind}
            onChange={(event) => setKind(event.target.value)}
            className="px-3 py-2.5 bg-white border border-slate-200 rounded-full text-sm text-slate-700 focus:outline-none focus:border-[#C8102E]"
          >
            <option value="all">All activity</option>
            <option value="changes">Changes only</option>
            <option value="views">Data access only</option>
          </select>
        </label>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {error ? (
          <div role="alert" className="flex items-center justify-between gap-3 p-5 text-sm text-red-700 bg-red-50">
            <span>{error}</span>
            <button onClick={() => { setLoading(true); load(); }} className="font-bold underline cursor-pointer">Retry</button>
          </div>
        ) : loading ? (
          <p className="p-8 text-center text-sm text-slate-400">Loading activity…</p>
        ) : visible.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-400">
            {entries.length ? "No activity matches your filters." : "No activity recorded yet."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-400 text-left">
                <tr>
                  <th scope="col" className="px-5 py-3">Time</th>
                  <th scope="col" className="px-5 py-3">User</th>
                  <th scope="col" className="px-5 py-3">Action</th>
                  <th scope="col" className="px-5 py-3">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((entry) => (
                  <tr key={entry.id} className="align-top">
                    <td className="px-5 py-3 text-slate-500 whitespace-nowrap">{formatTime(entry.at)}</td>
                    <td className="px-5 py-3">
                      <p className="font-bold text-slate-800">{entry.name || entry.email || "Unknown user"}</p>
                      <p className="text-xs text-slate-400">
                        {ROLE[entry.role] || entry.role || "—"}{entry.email ? ` · ${entry.email}` : ""}
                      </p>
                    </td>
                    <td className="px-5 py-3">
                      <p className="text-slate-800">
                        <span className="font-bold">{ACTION[entry.method] || entry.method}</span> {resourceOf(entry.path).toLowerCase()}
                      </p>
                      <p className="text-xs text-slate-400 font-mono break-all">{entry.method} {entry.path}</p>
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap"><ResultPill status={entry.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {nextBefore && !error && (
        <div className="flex justify-center mt-4">
          <button
            onClick={() => load(nextBefore)}
            disabled={loadingMore}
            className="px-5 py-2.5 text-slate-600 border border-slate-200 bg-white text-sm font-bold rounded-full hover:text-[#C8102E] hover:border-red-200 hover:bg-red-50 transition-all cursor-pointer disabled:opacity-50"
          >
            {loadingMore ? "Loading…" : "Load older activity"}
          </button>
        </div>
      )}
    </SystemAdminShell>
  );
}
