import { useEffect, useMemo, useRef, useState } from "react";
import { FiCalendar, FiClock, FiDownload, FiMail, FiSearch, FiX } from "react-icons/fi";

const responseTabs = [
  { id: "all", label: "All" },
  { id: "accepted", label: "Accepted" },
  { id: "declined", label: "Declined" },
  { id: "no_response", label: "No response" },
];

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value.length === 10 ? `${value}T12:00:00` : value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatDateTime(value) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}

function formatEventDateTime(value) {
  const date = new Date(value);
  const dateLabel = date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const timeLabel = date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return `${dateLabel} · ${timeLabel}`;
}

function statusLabel(status) {
  return status === "no_response" ? "No response" : status.charAt(0).toUpperCase() + status.slice(1);
}

function deadlineHasPassed(deadline) {
  return new Date(`${deadline}T23:59:59`).getTime() < Date.now();
}

function csvCell(value) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

function SummaryCard({ gallooners }) {
  const counts = {
    accepted: gallooners.filter((donor) => donor.rsvpStatus === "accepted").length,
    declined: gallooners.filter((donor) => donor.rsvpStatus === "declined").length,
    no_response: gallooners.filter((donor) => donor.rsvpStatus === "no_response").length,
  };
  const total = gallooners.length;
  const exactPercentages = total ? Object.fromEntries(Object.entries(counts).map(([key, count]) => [key, (count / total) * 100])) : { accepted: 0, declined: 0, no_response: 0 };
  const percentages = Object.fromEntries(Object.entries(exactPercentages).map(([key, value]) => [key, Math.floor(value)]));
  let remainder = 100 - Object.values(percentages).reduce((sum, value) => sum + value, 0);
  const byRemainder = Object.keys(exactPercentages).sort((a, b) => (exactPercentages[b] % 1) - (exactPercentages[a] % 1));
  for (let index = 0; total > 0 && remainder > 0; index += 1, remainder -= 1) percentages[byRemainder[index % byRemainder.length]] += 1;
  const percentage = (status) => percentages[status];
  return <section className="rws-summary" aria-label="RSVP summary">
    <div className="rws-summary-stats">
      <div><span>Invited</span><strong>{total}</strong><small>{total ? 100 : 0}%</small></div>
      {responseTabs.slice(1).map((tab) => <div key={tab.id}><span>{tab.label}</span><strong>{counts[tab.id]}</strong><small>{percentage(tab.id)}%</small></div>)}
    </div>
    <div className="rws-bar" role="img" aria-label={`Accepted ${counts.accepted}, declined ${counts.declined}, no response ${counts.no_response}`}>
      <i className="is-accepted" style={{ width: `${percentage("accepted")}%` }} />
      <i className="is-declined" style={{ width: `${percentage("declined")}%` }} />
      <i className="is-pending" style={{ width: `${percentage("no_response")}%` }} />
    </div>
    <div className="rws-legend"><span><i className="is-accepted" />Accepted</span><span><i className="is-declined" />Declined</span><span><i className="is-pending" />No response</span></div>
  </section>;
}

function ResponseRow({ donor, onRemind, deadlinePassed }) {
  const initials = donor.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();
  return <article className="rws-row">
    <span className="rws-avatar" aria-hidden="true">{initials}</span>
    <div className="rws-donor"><strong>{donor.name}</strong><small>Level {donor.level} · Verified {formatDate(donor.verifiedAt)}</small></div>
    <span className={`rws-status is-${donor.rsvpStatus}`}>{statusLabel(donor.rsvpStatus)}</span>
    <div className="rws-response">
      {donor.respondedAt ? <span><FiClock aria-hidden="true" />{formatDateTime(donor.respondedAt)}</span> : <span className="rws-muted">No response yet</span>}
      {donor.reminderCount > 0 && <small>{donor.reminderCount} {donor.reminderCount === 1 ? "reminder" : "reminders"} sent</small>}
      {donor.rsvpStatus === "declined" && <small className="rws-certificate-note">Digital certificate will still be provided.</small>}
    </div>
    {donor.rsvpStatus === "no_response" && <button className="rws-remind" type="button" onClick={() => onRemind([donor.id])} disabled={deadlinePassed}><FiMail aria-hidden="true" />Remind</button>}
  </article>;
}

export default function GalloonerResponsesModal({ gallooners, event, returnFocusRef, onClose, onRemind }) {
  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("name");
  const [isLoading, setIsLoading] = useState(true);
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const tabsRef = useRef(null);
  const invited = useMemo(() => gallooners.filter((donor) => donor.invited && donor.rsvpStatus !== "not_invited"), [gallooners]);
  const counts = useMemo(() => ({
    all: invited.length,
    accepted: invited.filter((donor) => donor.rsvpStatus === "accepted").length,
    declined: invited.filter((donor) => donor.rsvpStatus === "declined").length,
    no_response: invited.filter((donor) => donor.rsvpStatus === "no_response").length,
  }), [invited]);
  const pending = useMemo(() => invited.filter((donor) => donor.rsvpStatus === "no_response"), [invited]);
  const deadlinePassed = deadlineHasPassed(event.rsvpDeadline);
  const visibleRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    const rows = invited.filter((donor) => {
      const tabMatches = activeTab === "all" || donor.rsvpStatus === activeTab;
      return tabMatches && donor.name.toLowerCase().includes(query);
    });
    const byName = (a, b) => a.name.localeCompare(b.name);
    rows.sort((a, b) => {
      if (sort === "level") return b.level - a.level || byName(a, b);
      if (sort === "recent") return (new Date(b.respondedAt || 0).getTime() - new Date(a.respondedAt || 0).getTime()) || byName(a, b);
      if (sort === "reminded") return (b.reminderCount || 0) - (a.reminderCount || 0) || byName(a, b);
      return byName(a, b);
    });
    return rows;
  }, [activeTab, invited, search, sort]);

  useEffect(() => {
    const timeout = window.setTimeout(() => setIsLoading(false), 180);
    return () => window.clearTimeout(timeout);
  }, []);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const returnTarget = returnFocusRef?.current;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === "Tab" && dialogRef.current) {
        const focusable = [...dialogRef.current.querySelectorAll(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
        )];
        if (!focusable.length) {
          event.preventDefault();
          dialogRef.current.focus();
        } else if (!focusable.includes(document.activeElement)) {
          event.preventDefault();
          focusable[0].focus();
        } else if (event.shiftKey && document.activeElement === focusable[0]) {
          event.preventDefault();
          focusable[focusable.length - 1].focus();
        } else if (!event.shiftKey && document.activeElement === focusable[focusable.length - 1]) {
          event.preventDefault();
          focusable[0].focus();
        }
      }
      if (tabsRef.current && ["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key) && event.target.matches('[role="tab"]')) {
        event.preventDefault();
        const tabs = [...tabsRef.current.querySelectorAll('[role="tab"]')];
        const currentIndex = tabs.indexOf(event.target);
        const nextIndex = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (currentIndex + (event.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length;
        tabs[nextIndex]?.focus();
        tabs[nextIndex]?.click();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (returnTarget instanceof HTMLElement && returnTarget.isConnected) returnTarget.focus();
    };
  }, [onClose, returnFocusRef]);

  const exportCsv = () => {
    const rows = [
      ["Name", "Level", "Status", "Responded at", "Reminder count", "Invited at"],
      ...visibleRows.map((donor) => [
        donor.name,
        donor.level,
        statusLabel(donor.rsvpStatus),
        donor.respondedAt ? formatDateTime(donor.respondedAt) : "No response",
        donor.reminderCount || 0,
        formatDateTime(donor.invitedAt),
      ]),
    ];
    const csv = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "gallooner-event-responses.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const selectTab = (tabId) => setActiveTab(tabId);
  const handleRemind = (ids) => onRemind(ids);

  return <div className="rws-backdrop" onMouseDown={(event) => {
    if (event.target === event.currentTarget) onClose();
  }}>
    <section className="rws-dialog" ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="rws-title" aria-describedby="rws-description" aria-busy={isLoading}>
      <header className="rws-header">
        <span className="rws-calendar-tile" aria-hidden="true"><FiCalendar /></span>
        <div><h2 id="rws-title">Event responses</h2><p id="rws-description">{event.title}</p></div>
        <button className="rws-close" ref={closeButtonRef} type="button" aria-label="Close responses dialog" onClick={onClose}><FiX /></button>
      </header>

      <div className="rws-scroll-area">
        <section className="rws-event-summary" aria-label="Event details">
          <strong>{event.title}</strong>
          <p><FiCalendar aria-hidden="true" />{formatEventDateTime(event.startsAt)}</p>
          <p><FiClock aria-hidden="true" />RSVP deadline: {formatDate(event.rsvpDeadline)}</p>
        </section>
        <SummaryCard gallooners={invited} />

        <div className="rws-controls">
          <div className="rws-tabs" role="tablist" aria-label="Filter event responses" ref={tabsRef}>
            {responseTabs.map((tab) => <button key={tab.id} id={`rws-tab-${tab.id}`} type="button" role="tab" aria-selected={activeTab === tab.id} aria-controls="rws-response-panel" tabIndex={activeTab === tab.id ? 0 : -1} className={activeTab === tab.id ? "is-active" : ""} onClick={() => selectTab(tab.id)}>{tab.label}<span>{counts[tab.id]}</span></button>)}
          </div>
          <div className="rws-filters">
            <label className="rws-search"><FiSearch aria-hidden="true" /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search donor" aria-label="Search donor responses" /></label>
            <label className="rws-sort">Sort by<select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort responses"><option value="name">Name A–Z</option><option value="level">Level</option><option value="recent">Most recent response</option><option value="reminded">Most reminded</option></select></label>
          </div>
        </div>

        <div className="rws-response-panel" id="rws-response-panel" role="tabpanel" aria-labelledby={`rws-tab-${activeTab}`}>
          {isLoading ? <div className="rws-skeleton" aria-hidden="true">{[0, 1, 2, 3].map((item) => <div key={item}><i /><span><i /><i /></span><i /><i /></div>)}</div>
              : invited.length === 0 ? <div className="rws-empty-state"><strong>No invitations sent yet. Use Send invitation to get started.</strong></div>
              : visibleRows.length === 0 ? <div className="rws-empty-state"><strong>No responses found</strong><span>{search ? "Try another donor name or clear your search." : "There are no donors in this response group."}</span></div>
                : <div className="rws-list">{visibleRows.map((donor) => <ResponseRow key={donor.id} donor={donor} onRemind={handleRemind} deadlinePassed={deadlinePassed} />)}</div>}
        </div>
      </div>

      <footer className="rws-footer">
        <button type="button" className="rws-close-button" onClick={onClose}>Close</button>
        <button type="button" className="rws-export" onClick={exportCsv} disabled={isLoading}><FiDownload aria-hidden="true" />Export CSV</button>
        {pending.length > 0 && !deadlinePassed && <button type="button" className="rws-remind-all" onClick={() => handleRemind(pending.map((donor) => donor.id))}><FiMail aria-hidden="true" />Remind all pending ({pending.length})</button>}
      </footer>
    </section>
  </div>;
}
