import { useEffect, useMemo, useRef, useState } from "react";
import { FiChevronLeft, FiChevronRight, FiSearch, FiX } from "react-icons/fi";
import { FaTrophy } from "react-icons/fa";
import { getRankedLeaderboardRows } from "./rewardsUtils";

const categories = ["Overall XP", "Blood Donations", "Referrals", "Learning"];
const pageSize = 25;
const safetyNote = "Rankings recognize verified activity. Donors should donate only when medically eligible. Rankings do not grant XP or badges.";

function initials(username) {
  return username.split(/[^a-zA-Z0-9]+/).filter(Boolean).map((part) => part[0]).slice(0, 2).join("").toUpperCase();
}

function metricLabel(category, value) {
  if (category === "Overall XP") return `${value.toLocaleString()} XP`;
  if (category === "Blood Donations") return `${value.toLocaleString()} ${value === 1 ? "donation" : "donations"}`;
  if (category === "Referrals") return `${value.toLocaleString()} ${value === 1 ? "referral" : "referrals"}`;
  return `${value.toLocaleString()} ${value === 1 ? "lesson" : "lessons"}`;
}

function focusableElements(dialog) {
  return [...dialog.querySelectorAll('button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')];
}

export default function LeaderboardModal({ donors, initialCategory, initialPeriod, returnFocusRef, onClose }) {
  const [category, setCategory] = useState(initialCategory);
  const [period, setPeriod] = useState(initialPeriod);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loadedView, setLoadedView] = useState("");
  const dialogRef = useRef(null);
  const searchRef = useRef(null);
  const categoryTabsRef = useRef(null);
  const periodTabsRef = useRef(null);

  const rankedRows = useMemo(() => getRankedLeaderboardRows(donors, category, period), [donors, category, period]);
  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return rankedRows.filter((donor) => donor.username.toLowerCase().includes(query));
  }, [rankedRows, search]);
  const pageCount = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const visibleRows = filteredRows.slice((page - 1) * pageSize, page * pageSize);
  const start = filteredRows.length ? (page - 1) * pageSize + 1 : 0;
  const end = Math.min(page * pageSize, filteredRows.length);
  const optedOutCount = donors.filter((donor) => !donor.leaderboardOptIn).length;
  const viewKey = `${category}:${period}`;
  const isLoading = loadedView !== viewKey;

  useEffect(() => {
    const timeout = window.setTimeout(() => setLoadedView(viewKey), 220);
    return () => window.clearTimeout(timeout);
  }, [viewKey]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const returnTarget = returnFocusRef?.current;
    document.body.style.overflow = "hidden";
    searchRef.current?.focus();
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === "Tab" && dialogRef.current) {
        const focusable = focusableElements(dialogRef.current);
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
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (returnTarget instanceof HTMLElement && returnTarget.isConnected) returnTarget.focus();
    };
  }, [onClose, returnFocusRef]);

  const changeCategory = (value) => {
    setCategory(value);
    setPage(1);
  };
  const changePeriod = (value) => {
    setPeriod(value);
    setPage(1);
  };
  const onTabKeyDown = (event, listRef) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    const tabs = [...listRef.current.querySelectorAll('[role="tab"]')];
    const current = tabs.indexOf(event.target);
    const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (current + (event.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length;
    event.preventDefault();
    tabs[next]?.focus();
    tabs[next]?.click();
  };

  return <div className="rwl-backdrop" onMouseDown={(event) => {
    if (event.target === event.currentTarget) onClose();
  }}>
    <section className="rwl-dialog" ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="rwl-title" aria-describedby="rwl-description" aria-busy={isLoading}>
      <header className="rwl-header">
        <span className="rwl-trophy" aria-hidden="true"><FaTrophy /></span>
        <div className="rwl-heading"><h2 id="rwl-title">Leaderboard</h2><p id="rwl-description">{category} · {period === "allTime" ? "All time" : "Monthly"}</p></div>
        <button className="rwl-close" type="button" aria-label="Close leaderboard" onClick={onClose}><FiX /></button>
      </header>

      <div className="rwl-scroll-area">
        <div className="rwl-controls">
          <div className="rwl-category-tabs" role="tablist" aria-label="Leaderboard category" ref={categoryTabsRef} onKeyDown={(event) => onTabKeyDown(event, categoryTabsRef)}>
            {categories.map((item) => <button key={item} id={`rwl-category-${categories.indexOf(item)}`} type="button" role="tab" aria-selected={category === item} aria-controls="rwl-list-panel" tabIndex={category === item ? 0 : -1} className={category === item ? "is-active" : ""} onClick={() => changeCategory(item)}>{item}</button>)}
          </div>
          <div className="rwl-controls-row">
            <div className="rwl-period-tabs" role="tablist" aria-label="Leaderboard period" ref={periodTabsRef} onKeyDown={(event) => onTabKeyDown(event, periodTabsRef)}>
              <button id="rwl-period-monthly" type="button" role="tab" aria-selected={period === "monthly"} aria-controls="rwl-list-panel" tabIndex={period === "monthly" ? 0 : -1} className={period === "monthly" ? "is-active" : ""} onClick={() => changePeriod("monthly")}>Monthly</button>
              <button id="rwl-period-allTime" type="button" role="tab" aria-selected={period === "allTime"} aria-controls="rwl-list-panel" tabIndex={period === "allTime" ? 0 : -1} className={period === "allTime" ? "is-active" : ""} onClick={() => changePeriod("allTime")}>All-time</button>
            </div>
            <label className="rwl-search"><FiSearch aria-hidden="true" /><input ref={searchRef} type="search" placeholder="Search username" aria-label="Search leaderboard username" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></label>
          </div>
        </div>

        <div className="rwl-list-area" id="rwl-list-panel" role="tabpanel" aria-labelledby={`rwl-category-${categories.indexOf(category)}`} aria-describedby={period === "monthly" ? "rwl-period-monthly" : "rwl-period-allTime"} aria-live="polite">
          {isLoading ? <div className="rwl-skeleton" aria-hidden="true">{Array.from({ length: 8 }, (_, index) => <div key={index}><i /><span><i /><i /></span><i /><i /></div>)}</div>
            : rankedRows.length === 0 ? <div className="rwl-empty">No ranked donors for this category yet.</div>
              : filteredRows.length === 0 ? <div className="rwl-empty">No donors match your search.</div>
                : <ol className="rwl-list">{visibleRows.map((donor) => <li className={`rwl-row${donor.rank <= 3 ? ` is-rank-${donor.rank}` : ""}`} key={donor.id}>
                  <span className="rwl-rank">#{donor.rank}</span>
                  <span className="rwl-avatar" aria-hidden="true">{initials(donor.username)}</span>
                  <strong className="rwl-username">{donor.username}</strong>
                  <span className="rwl-metric">{metricLabel(category, donor.metricValue)}</span>
                  <span className="rwl-level" aria-label={`Level ${donor.level}`}>{donor.level}</span>
                </li>)}</ol>}
        </div>

        {!isLoading && filteredRows.length > 0 && <div className="rwl-pagination"><span>Showing {start} to {end} of {filteredRows.length}</span><div><button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}><FiChevronLeft aria-hidden="true" /></button><button type="button" aria-label="Next page" disabled={page >= pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))}><FiChevronRight aria-hidden="true" /></button></div></div>}
      </div>

      <footer className="rwl-footer"><div><strong>{optedOutCount} donors have not opted in</strong><p>{safetyNote}</p></div><button type="button" className="rwl-footer-close" onClick={onClose}>Close</button></footer>
    </section>
  </div>;
}
