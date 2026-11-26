import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FiCalendar, FiChevronLeft, FiChevronRight, FiClock, FiInfo, FiMail,
  FiMapPin, FiSend, FiSearch,
} from "react-icons/fi";
import { FaTrophy } from "react-icons/fa";
import {
  donationHistory, donors, leaderboardData, milestoneAwaiting, milestoneVerified,
} from "./rewards/rewardsMockData";
import GalloonerReviewModal from "./rewards/GalloonerReviewModal";
import GalloonerVerifyModal from "./rewards/GalloonerVerifyModal";
import "./rewards/rewards.css";

const categories = ["Overall XP", "Blood Donations", "Referrals", "Learning"];

function TrophyMark({ className = "" }) {
  return <span className={`rw-trophy ${className}`} aria-hidden="true"><FaTrophy /></span>;
}

function LevelBadge({ level }) {
  return <span className="rw-level" aria-label={`Level ${level}`}>{level}</span>;
}

function Avatar({ name, small = false }) {
  const initials = name.split(/[ _]+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();
  return <span className={`rw-avatar${small ? " rw-avatar-small" : ""}`} aria-hidden="true">{initials}</span>;
}

function StatTile({ count, children, icon }) {
  return <div className="rw-stat-tile">{icon}<strong>{count}</strong><span>{children}</span></div>;
}

function MilestoneRow({ donor, onRequestVerify, onReview, verifyingId, isAwaiting }) {
  return (
    <article className="rw-milestone-row">
      <Avatar name={donor.name} />
      <LevelBadge level={donor.level} />
      <div className="rw-milestone-info">
        <div className="rw-person-line"><strong>{donor.name}</strong><span>{donor.progress}</span></div>
        <div className="rw-progress" aria-label="8 of 8 donations"><i /><i /><i /><i /><i /><i /><i /><i /></div>
        <p>8th donation · {donor.date}</p>
      </div>
      <div className="rw-row-actions">
        <button className="rw-text-button" type="button" onClick={(event) => onReview(donor, event)}>Review</button>
        {isAwaiting ? <button className="rw-button rw-button-primary rw-verify-button" type="button" disabled={donor.verifiedDonations < 8 || Boolean(verifyingId)} onClick={(event) => onRequestVerify(donor, event)}>{verifyingId === donor.id ? "Verifying…" : "Verify"}</button> : <span className="rw-verified-row-label">Verified</span>}
      </div>
    </article>
  );
}

function StatusPill({ status }) {
  const variant = status === "Verified" ? "verified" : status.startsWith("Awaiting") ? "awaiting" : "progress";
  return <span className={`rw-status rw-status-${variant}`}>{status}</span>;
}

function PodiumItem({ person, place }) {
  return (
    <div className={`rw-podium-item rw-podium-${place}`}>
      {place === 1 && <span className="rw-crown" aria-label="First place">♕</span>}
      <Avatar name={person.name} />
      <strong>{person.name}</strong>
      <span>{person.xp} XP</span>
      <div className="rw-podium-block" aria-label={`${place}${place === 1 ? "st" : place === 2 ? "nd" : "rd"} place`}>{place}</div>
    </div>
  );
}

function Leaderboard({ category, setCategory, period, setPeriod }) {
  const data = leaderboardData[category][period];
  return (
    <section className="rw-leaderboard" aria-labelledby="rw-leaderboard-title">
      <div className="rw-leaderboard-inner">
        <header className="rw-leaderboard-heading">
          <TrophyMark />
          <div><h2 id="rw-leaderboard-title">Leaderboard</h2><p>{category} · {period === "allTime" ? "All time" : "Monthly"}</p></div>
          <button className="rw-gold-link" type="button">See all ›</button>
        </header>
        <div className="rw-category-tabs" role="tablist" aria-label="Leaderboard category">
          {categories.map((item) => <button key={item} type="button" role="tab" aria-selected={category === item} className={category === item ? "is-active" : ""} onClick={() => setCategory(item)}>{item}</button>)}
        </div>
        <div className="rw-period-tabs" role="tablist" aria-label="Leaderboard period">
          <button type="button" role="tab" aria-selected={period === "monthly"} className={period === "monthly" ? "is-active" : ""} onClick={() => setPeriod("monthly")}>Monthly</button>
          <button type="button" role="tab" aria-selected={period === "allTime"} className={period === "allTime" ? "is-active" : ""} onClick={() => setPeriod("allTime")}>All-time</button>
        </div>
        <div className="rw-podium" aria-label="Top three donors">
          <PodiumItem person={data.podium[1]} place={2} />
          <PodiumItem person={data.podium[0]} place={1} />
          <PodiumItem person={data.podium[2]} place={3} />
        </div>
        <div className="rw-rank-list">
          {data.ranks.map((person) => <div className="rw-rank-row" key={`${person.name}-${person.xp}`}>
            <span className="rw-rank">#{person.rank}</span><Avatar name={person.name} small />
            <strong>{person.name}</strong><span className="rw-rank-xp">{person.xp} XP</span><LevelBadge level={person.level} />
          </div>)}
        </div>
      </div>
      <footer className="rw-leaderboard-footer"><strong>12 donors have not opted in</strong><p>Rankings recognize verified activity. Donors should donate only when medically eligible.<br />Rankings do not grant XP or badges.</p></footer>
    </section>
  );
}

function RecognitionEvent() {
  return (
    <section className="rw-card rw-recognition" aria-labelledby="rw-recognition-title">
      <header className="rw-card-heading">
        <span className="rw-calendar-icon"><FiCalendar aria-hidden="true" /></span>
        <div><h2 id="rw-recognition-title">Recognition event</h2><p>Plan and monitor Gallooner recognition.</p></div>
      </header>
      <div className="rw-recognition-body">
        <div className="rw-event-panel">
          <div className="rw-event-top"><span className="rw-upcoming"><FiClock /> UPCOMING</span><TrophyMark /></div>
          <h3>National Blood Donor Month Recognition</h3>
          <ul className="rw-event-details">
            <li><span><FiCalendar /></span>July 25, 2027 · 2:00 PM</li>
            <li><span><FiMapPin /></span>Marinduque Provincial Hospital Auditorium</li>
            <li><span><FiClock /></span>RSVP deadline: July 18, 2027</li>
          </ul>
          <div className="rw-rsvp-bar" role="img" aria-label="RSVP responses: Accepted 64%, Declined 14%, No response 22%"><i /><i /><i /></div>
          <div className="rw-rsvp-legend"><span>Accepted 9 · 64%</span><span>Declined 2 · 14%</span><span>No response 3 · 22%</span></div>
        </div>
        <div className="rw-event-actions"><button className="rw-button rw-button-primary"><FiMail />Send invitation</button><button className="rw-button rw-button-outline"><FiSend />Send reminder</button><button className="rw-text-button">View responses</button></div>
        <p className="rw-event-note"><FiInfo />Donors who cannot attend still receive their digital certificate.</p>
      </div>
    </section>
  );
}

function DonorTable({ donors: donorRows, search, setSearch, statusFilter, setStatusFilter, page, setPage }) {
  const filtered = useMemo(() => donorRows.filter((donor) => {
    const matchesSearch = donor.name.toLowerCase().includes(search.trim().toLowerCase());
    const matchesStatus = statusFilter === "All" || (statusFilter === "Awaiting verification" ? donor.status.startsWith("Awaiting") : donor.status === statusFilter);
    return matchesSearch && matchesStatus;
  }), [donorRows, search, statusFilter]);
  const pageSize = 5;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);
  const start = filtered.length ? (page - 1) * pageSize + 1 : 0;
  const end = Math.min(page * pageSize, filtered.length);
  return (
    <section className="rw-card rw-donor-card" aria-labelledby="rw-donor-title">
      <header className="rw-donor-heading"><div><h2 id="rw-donor-title">Donor rewards</h2><p>Verified reward activity. Records are view-only.</p></div><button className="rw-text-button">See all</button></header>
      <div className="rw-filters">
        <label className="rw-search-label">Search donor<span className="rw-search-wrap"><FiSearch aria-hidden="true" /><input type="search" placeholder="Search donor" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></span></label>
        <label>Gallooner status<select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}><option>All</option><option>Awaiting verification</option><option>Verified</option><option>In progress</option></select></label>
      </div>
      <div className="rw-table-scroll"><table className="rw-table"><thead><tr><th scope="col">DONOR</th><th scope="col">LEVEL</th><th scope="col">TOTAL XP</th><th scope="col">VERIFIED DONATIONS</th><th scope="col">GALLOONER STATUS</th></tr></thead>
        <tbody>{visible.map((donor) => <tr key={donor.id}><td><span className="rw-table-donor"><Avatar name={donor.name} />{donor.name}</span></td><td><LevelBadge level={donor.level} /></td><td className="rw-xp-cell">{donor.xp.toLocaleString()} XP</td><td>{donor.donations}</td><td><StatusPill status={donor.status} /></td></tr>)}
          {!visible.length && <tr><td className="rw-empty" colSpan="5">No donors match your search.</td></tr>}
        </tbody></table></div>
      <footer className="rw-table-footer"><span>{start} to {end} of {filtered.length === donors.length ? "248" : filtered.length}</span><button className="rw-text-button">See all</button><div className="rw-pagination"><button aria-label="Previous page" type="button" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}><FiChevronLeft /></button><button aria-label="Next page" type="button" disabled={page >= pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))}><FiChevronRight /></button></div></footer>
    </section>
  );
}

export default function RewardsLeaderboard() {
  const [milestoneTab, setMilestoneTab] = useState("awaiting");
  const [awaiting, setAwaiting] = useState(milestoneAwaiting);
  const [verified, setVerified] = useState(milestoneVerified);
  const [verifiedCount, setVerifiedCount] = useState(14);
  const [donorRows, setDonorRows] = useState(donors);
  const [selectedDonor, setSelectedDonor] = useState(null);
  const [confirmDonor, setConfirmDonor] = useState(null);
  const [reviewDonations, setReviewDonations] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [verifyingId, setVerifyingId] = useState(null);
  const [successToast, setSuccessToast] = useState("");
  const [category, setCategory] = useState("Overall XP");
  const [period, setPeriod] = useState("allTime");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [page, setPage] = useState(1);
  const currentMilestones = milestoneTab === "awaiting" ? awaiting : verified;
  const closeReview = useCallback(() => setSelectedDonor(null), []);
  const closeConfirmation = useCallback(() => setConfirmDonor(null), []);
  const openReview = (donor) => {
    setReviewDonations([]);
    setHistoryLoading(true);
    setSelectedDonor(donor);
  };
  const openVerifyConfirmation = (donor) => {
    setSelectedDonor(null);
    setConfirmDonor(donor);
  };
  const reviewFromConfirmation = (donor) => {
    setConfirmDonor(null);
    openReview(donor);
  };

  useEffect(() => {
    if (!selectedDonor) return undefined;
    const timeout = window.setTimeout(() => {
      setReviewDonations(donationHistory.filter((record) => record.donorId === selectedDonor.id));
      setHistoryLoading(false);
    }, 280);
    return () => window.clearTimeout(timeout);
  }, [selectedDonor]);

  const onVerifyGallooner = async (id, source = "review") => {
    const donor = awaiting.find((item) => item.id === id);
    if (!donor) {
      if (verified.some((item) => item.id === id)) {
        setConfirmDonor(null);
        setSelectedDonor(null);
        setSuccessToast("Already verified");
        window.setTimeout(() => setSuccessToast(""), 3500);
      }
      return;
    }
    if (donor.verifiedDonations < 8 || verifyingId) return;

    setVerifyingId(id);
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 450));
      // TODO: call the Gallooner verification API here when that endpoint is available.
      setAwaiting((current) => current.filter((item) => item.id !== id));
      setVerified((current) => [...current, donor]);
      setVerifiedCount((current) => current + 1);
      setDonorRows((current) => current.map((item) => item.id === id ? { ...item, status: "Verified" } : item));
      setSelectedDonor(null);
      setConfirmDonor(null);
      setSuccessToast(source === "confirmation"
        ? `${donor.name} is now a verified Gallooner`
        : `${donor.name} verified as a Gallooner.`);
      window.setTimeout(() => setSuccessToast(""), 3500);
    } finally {
      setVerifyingId(null);
    }
  };

  const verifyAll = () => {
    const eligible = awaiting.filter((donor) => donor.verifiedDonations >= 8);
    if (verifyingId || !eligible.length || !window.confirm(`Verify all ${eligible.length} Gallooners?`)) return;
    const eligibleIds = new Set(eligible.map((donor) => donor.id));
    setVerified((current) => [...current, ...eligible]);
    setVerifiedCount((current) => current + eligible.length);
    setAwaiting((current) => current.filter((donor) => !eligibleIds.has(donor.id)));
    setDonorRows((current) => current.map((donor) => eligibleIds.has(donor.id) ? { ...donor, status: "Verified" } : donor));
  };
  const confirmDonorIsAwaiting = confirmDonor && awaiting.some((donor) => donor.id === confirmDonor.id);
  const confirmDonorIsVerified = confirmDonor && verified.some((donor) => donor.id === confirmDonor.id);
  return (
    <div className="rw-page">
      <header className="rw-page-header"><h1>Rewards &amp; Leaderboard</h1><p>Donor rewards and rankings based on verified donations.</p><span aria-hidden="true" /></header>
      <section className="rw-overview" aria-label="Program overview">
        <div className="rw-overview-main"><span className="rw-overview-pill"><i />PROGRAM OVERVIEW</span><div className="rw-total"><strong>248</strong><span>donors with rewards<br />activity</span></div></div>
        <div className="rw-overview-stats"><StatTile count={verifiedCount} icon={<TrophyMark />}>verified Gallooners</StatTile><StatTile count={awaiting.length}>awaiting verification</StatTile></div>
      </section>
      <div className="rw-main-grid">
        <div className="rw-left-stack">
          <section className="rw-card rw-milestone" aria-labelledby="rw-milestone-title">
            <header className="rw-card-heading rw-milestone-heading"><TrophyMark /><div className="rw-milestone-title"><span>MILESTONE</span><h2 id="rw-milestone-title">Gallooner</h2><p>Based on eight verified completed donations, not XP.</p></div><button className="rw-button rw-button-outline rw-verify-all" type="button" disabled={!awaiting.length || Boolean(verifyingId)} onClick={verifyAll}>Verify all ({awaiting.length})</button></header>
            <div className="rw-milestone-content"><div className="rw-switch" role="tablist" aria-label="Gallooner verification status"><button role="tab" aria-selected={milestoneTab === "awaiting"} className={milestoneTab === "awaiting" ? "is-active" : ""} onClick={() => setMilestoneTab("awaiting")}>Awaiting ({awaiting.length})</button><button role="tab" aria-selected={milestoneTab === "verified"} className={milestoneTab === "verified" ? "is-active" : ""} onClick={() => setMilestoneTab("verified")}>Verified ({verifiedCount})</button></div>
              <div className="rw-milestone-list">{currentMilestones.length ? currentMilestones.map((donor) => <MilestoneRow key={donor.id} donor={donor} onRequestVerify={openVerifyConfirmation} onReview={openReview} verifyingId={verifyingId} isAwaiting={milestoneTab === "awaiting"} />) : <p className="rw-empty-milestones">No donors in this group.</p>}</div>
            </div>
          </section>
          <RecognitionEvent />
        </div>
        <Leaderboard category={category} setCategory={setCategory} period={period} setPeriod={setPeriod} />
      </div>
      <DonorTable donors={donorRows} search={search} setSearch={setSearch} statusFilter={statusFilter} setStatusFilter={setStatusFilter} page={page} setPage={setPage} />
      {confirmDonor ? <GalloonerVerifyModal donor={confirmDonor} canVerify={confirmDonorIsAwaiting && confirmDonor.verifiedDonations >= 8} isAlreadyVerified={Boolean(confirmDonorIsVerified)} isSubmitting={verifyingId === confirmDonor.id} onClose={closeConfirmation} onConfirm={() => onVerifyGallooner(confirmDonor.id, "confirmation")} onReviewDonations={() => reviewFromConfirmation(confirmDonor)} /> : selectedDonor && <GalloonerReviewModal donor={selectedDonor} donations={reviewDonations} isLoading={historyLoading} isSubmitting={verifyingId === selectedDonor.id} canVerify={milestoneAwaiting.some((donor) => donor.id === selectedDonor.id) && awaiting.some((donor) => donor.id === selectedDonor.id) && selectedDonor.verifiedDonations >= 8} onClose={closeReview} onVerify={onVerifyGallooner} />}
      {successToast && <div className="rw-success-toast" role="status" aria-live="polite">{successToast}</div>}
    </div>
  );
}
