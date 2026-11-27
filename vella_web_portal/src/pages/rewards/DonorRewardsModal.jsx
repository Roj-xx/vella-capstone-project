import { useEffect, useMemo, useRef, useState } from "react";
import { FiChevronLeft, FiChevronRight, FiDownload, FiSearch, FiX } from "react-icons/fi";
import { FaTrophy } from "react-icons/fa";
import { filterDonorRewards, getDonorStatusText, sortDonorRewards } from "./rewardsUtils";

const statusOptions = ["All", "Verified", "Awaiting verification", "In progress"];
const levelOptions = ["All", "1", "2", "3", "4", "5"];

function csvCell(value) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

function Avatar({ name }) {
  const initials = name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();
  return <span className="rwd-avatar" aria-hidden="true">{initials}</span>;
}

function LevelBadge({ level }) {
  return <span className="rwd-level" aria-label={`Level ${level}`}>{level}</span>;
}

function StatusChip({ donor }) {
  const variant = donor.gallooneerStatus === "verified" ? "verified" : donor.gallooneerStatus === "awaiting" ? "awaiting" : "progress";
  return <span className={`rwd-status is-${variant}`}>{getDonorStatusText(donor)}</span>;
}

function Arrow({ direction }) {
  return <span className={`rwd-sort-arrow${direction !== "ascending" && direction !== "descending" ? " is-inactive" : ""}`} aria-hidden="true">{direction === "ascending" ? "↑" : "↓"}</span>;
}

export default function DonorRewardsModal({ donors, initialSearch = "", initialStatus = "All", returnFocusRef, onClose, onSelect }) {
  const [search, setSearch] = useState(initialSearch);
  const [status, setStatus] = useState(initialStatus);
  const [level, setLevel] = useState("All");
  const [sort, setSort] = useState("totalXp-desc");
  const [pageSize, setPageSize] = useState(25);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const dialogRef = useRef(null);
  const searchRef = useRef(null);

  const filteredRows = useMemo(() => filterDonorRewards(donors, { search, status, level }), [donors, search, status, level]);
  const sortedRows = useMemo(() => sortDonorRewards(filteredRows, sort), [filteredRows, sort]);
  const pageCount = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const visibleRows = sortedRows.slice((page - 1) * pageSize, page * pageSize);
  const start = sortedRows.length ? (page - 1) * pageSize + 1 : 0;
  const end = Math.min(page * pageSize, sortedRows.length);
  const summary = useMemo(() => ({
    total: donors.length,
    verified: donors.filter((donor) => donor.gallooneerStatus === "verified").length,
    awaiting: donors.filter((donor) => donor.gallooneerStatus === "awaiting").length,
    inProgress: donors.filter((donor) => donor.gallooneerStatus === "in_progress").length,
  }), [donors]);
  const hasActiveFilters = search.trim() !== "" || status !== "All" || level !== "All";

  useEffect(() => {
    const timeout = window.setTimeout(() => setIsLoading(false), 220);
    return () => window.clearTimeout(timeout);
  }, []);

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
        const focusable = [...dialogRef.current.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')];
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

  const resetPage = (setter, value) => {
    setter(value);
    setPage(1);
  };
  const clearFilters = () => {
    setSearch("");
    setStatus("All");
    setLevel("All");
    setPage(1);
  };
  const exportCsv = () => {
    const rows = [
      ["Name", "Level", "Total XP", "Verified donations", "Status"],
      ...sortedRows.map((donor) => [donor.fullName, donor.level, donor.totalXp, donor.verifiedDonations, getDonorStatusText(donor)]),
    ];
    const csv = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "donor-rewards.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const changeSort = (key) => {
    if (key === "totalXp") setSort((current) => current === "totalXp-desc" ? "totalXp-asc" : "totalXp-desc");
    if (key === "verifiedDonations") setSort((current) => current === "verifiedDonations-desc" ? "verifiedDonations-asc" : "verifiedDonations-desc");
    if (key === "level") setSort((current) => current === "level-desc" ? "level-asc" : "level-desc");
    setPage(1);
  };
  const sortDirection = (key) => sort === `${key}-asc` ? "ascending" : sort === `${key}-desc` ? "descending" : "none";
  const tableRows = isLoading ? [] : visibleRows;

  return <div className="rwd-backdrop" onMouseDown={(event) => {
    if (event.target === event.currentTarget) onClose();
  }}>
    <section className="rwd-dialog" ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="rwd-title" aria-describedby="rwd-description" aria-busy={isLoading}>
      <header className="rwd-header">
        <span className="rwd-trophy" aria-hidden="true"><FaTrophy /></span>
        <div><h2 id="rwd-title">Donor rewards</h2><p id="rwd-description">Verified reward activity. Records are view-only.</p></div>
        <button className="rwd-close" type="button" aria-label="Close donor rewards" onClick={onClose}><FiX /></button>
      </header>

      <div className="rwd-scroll-area">
        <div className="rwd-summary" aria-label="Donor reward totals">
          <div><span>Total donors</span><strong>{summary.total}</strong></div>
          <div className="is-verified"><span>Verified</span><strong>{summary.verified}</strong></div>
          <div className="is-awaiting"><span>Awaiting verification</span><strong>{summary.awaiting}</strong></div>
          <div className="is-progress"><span>In progress</span><strong>{summary.inProgress}</strong></div>
        </div>

        <div className="rwd-controls">
          <label className="rwd-search"><span>Search donor</span><span className="rwd-input-wrap"><FiSearch aria-hidden="true" /><input ref={searchRef} type="search" placeholder="Search donor name" value={search} onChange={(event) => resetPage(setSearch, event.target.value)} /></span></label>
          <label>Gallooner status<select value={status} onChange={(event) => resetPage(setStatus, event.target.value)}>{statusOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
          <label>Level<select value={level} onChange={(event) => resetPage(setLevel, event.target.value)}>{levelOptions.map((option) => <option key={option} value={option}>{option === "All" ? "All levels" : `Level ${option}`}</option>)}</select></label>
          <label>Sort by<select value={sort} onChange={(event) => resetPage(setSort, event.target.value)}><option value="totalXp-desc">Total XP (high to low)</option><option value="totalXp-asc">Total XP (low to high)</option><option value="name-asc">Name A–Z</option><option value="verifiedDonations-desc">Verified donations (high to low)</option><option value="verifiedDonations-asc">Verified donations (low to high)</option><option value="level-desc">Level (high to low)</option><option value="level-asc">Level (low to high)</option></select></label>
          {hasActiveFilters && <button className="rwd-clear-link" type="button" onClick={clearFilters}>Clear filters</button>}
        </div>

        <div className="rwd-table-wrap" aria-live="polite">
          {isLoading ? <div className="rwd-skeleton" aria-hidden="true">{Array.from({ length: 7 }, (_, index) => <div key={index}><i /><span><i /><i /></span><i /><i /><i /></div>)}</div>
            : sortedRows.length === 0 ? <div className="rwd-empty"><strong>No donors match your filters.</strong><button type="button" onClick={clearFilters}>Clear filters</button></div>
              : <table className="rwd-table"><thead><tr>
                <th scope="col">DONOR</th>
                <th scope="col" aria-sort={sortDirection("level")}><button type="button" onClick={() => changeSort("level")}>LEVEL <Arrow direction={sortDirection("level")} /></button></th>
                <th scope="col" aria-sort={sortDirection("totalXp")}><button type="button" onClick={() => changeSort("totalXp")}>TOTAL XP <Arrow direction={sortDirection("totalXp")} /></button></th>
                <th scope="col" aria-sort={sortDirection("verifiedDonations")}><button type="button" onClick={() => changeSort("verifiedDonations")}>VERIFIED DONATIONS <Arrow direction={sortDirection("verifiedDonations")} /></button></th>
                <th scope="col">GALLOONER STATUS</th>
              </tr></thead>
              <tbody>{tableRows.map((donor) => <tr key={donor.id}>
                <td data-label="Donor"><button type="button" className="rwd-donor-cell rw-donor-link" onClick={(event) => onSelect(donor, event)}><Avatar name={donor.fullName} /><strong>{donor.fullName}</strong></button></td>
                <td data-label="Level"><LevelBadge level={donor.level} /></td>
                <td data-label="Total XP" className="rwd-xp">{donor.totalXp.toLocaleString()} XP</td>
                <td data-label="Verified donations">{donor.verifiedDonations}</td>
                <td data-label="Gallooner status"><StatusChip donor={donor} /></td>
              </tr>)}</tbody></table>}
        </div>

        {!isLoading && sortedRows.length > 0 && <div className="rwd-pagination"><span>Showing {start} to {end} of {sortedRows.length}</span><label>Rows per page<select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}><option value={10}>10</option><option value={25}>25</option><option value={50}>50</option></select></label><div><button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}><FiChevronLeft aria-hidden="true" /></button><button type="button" aria-label="Next page" disabled={page >= pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))}><FiChevronRight aria-hidden="true" /></button></div></div>}
      </div>

      <footer className="rwd-footer"><button type="button" className="rwd-close-button" onClick={onClose}>Close</button><button type="button" className="rwd-export" onClick={exportCsv} disabled={isLoading}><FiDownload aria-hidden="true" />Export CSV</button></footer>
    </section>
  </div>;
}
