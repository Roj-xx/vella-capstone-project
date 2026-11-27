import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FiCalendar, FiChevronLeft, FiChevronRight, FiClock, FiEdit2, FiInfo, FiMail,
  FiMapPin, FiSend, FiSearch,
} from "react-icons/fi";
import { FaTrophy } from "react-icons/fa";
import {
  createRecognitionEvent, errorMessage, fetchDonorRewards, fetchRecognition, fetchVerifiedDonations,
  sendInvitations, sendReminders, toMilestoneRow, updateRecognitionEvent, verifyGallooners,
} from "./rewards/rewardsApi";
import DonorDetailPanel from "./rewards/DonorDetailPanel";
import GalloonerReviewModal from "./rewards/GalloonerReviewModal";
import GalloonerVerifyModal from "./rewards/GalloonerVerifyModal";
import GalloonerVerifyAllModal from "./rewards/GalloonerVerifyAllModal";
import GalloonerInvitationModal from "./rewards/GalloonerInvitationModal";
import GalloonerReminderModal from "./rewards/GalloonerReminderModal";
import GalloonerResponsesModal from "./rewards/GalloonerResponsesModal";
import GalloonerEditEventModal from "./rewards/GalloonerEditEventModal";
import LeaderboardModal from "./rewards/LeaderboardModal";
import DonorRewardsModal from "./rewards/DonorRewardsModal";
import { filterDonorRewards, formatLeaderboardMetric, getDonorStatusText, getRankedLeaderboardRows, periodFor } from "./rewards/rewardsUtils";
import "./rewards/rewards.css";

const categories = ["Overall XP", "Blood Donations", "Referrals", "Learning"];

function formatEventDate(value) {
  return new Date(`${value.slice(0, 10)}T12:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

function formatEventDateTime(value) {
  const date = new Date(value);
  const dateLabel = date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const timeLabel = date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return `${dateLabel} · ${timeLabel}`;
}

function formatEventUpdatedTime(value) {
  const elapsed = Date.now() - new Date(value).getTime();
  if (!Number.isFinite(elapsed) || elapsed < 60_000) return "just now";
  const minutes = Math.floor(elapsed / 60_000);
  if (minutes < 60) return `${minutes} ${minutes === 1 ? "minute" : "minutes"} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  const days = Math.floor(hours / 24);
  return `${days} ${days === 1 ? "day" : "days"} ago`;
}

function calculateRsvpStats(gallooners) {
  const invited = gallooners.filter((donor) => donor.invited && donor.rsvpStatus !== "not_invited");
  const counts = {
    accepted: invited.filter((donor) => donor.rsvpStatus === "accepted").length,
    declined: invited.filter((donor) => donor.rsvpStatus === "declined").length,
    noResponse: invited.filter((donor) => donor.rsvpStatus === "no_response").length,
  };
  const total = counts.accepted + counts.declined + counts.noResponse;
  const percentages = total === 0
    ? { accepted: 0, declined: 0, noResponse: 0 }
    : (() => {
      const exact = {
        accepted: (counts.accepted / total) * 100,
        declined: (counts.declined / total) * 100,
        noResponse: (counts.noResponse / total) * 100,
      };
      const rounded = Object.fromEntries(Object.entries(exact).map(([key, value]) => [key, Math.floor(value)]));
      let remainder = 100 - Object.values(rounded).reduce((sum, value) => sum + value, 0);
      const byRemainder = Object.keys(exact).sort((a, b) => (exact[b] % 1) - (exact[a] % 1));
      for (let index = 0; remainder > 0; index += 1, remainder -= 1) rounded[byRemainder[index % byRemainder.length]] += 1;
      return rounded;
    })();
  return {
    ...counts,
    total,
    acceptedPct: percentages.accepted,
    declinedPct: percentages.declined,
    noResponsePct: percentages.noResponse,
  };
}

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

function StatTile({ count, children, icon, variant, isZero = false }) {
  return <div className={`rw-stat-tile rw-stat-${variant}${isZero ? " rw-stat-zero" : ""}`} role="group" aria-label={`${count} ${children}`}>
    <span className="rw-stat-icon" aria-hidden="true">{icon}</span>
    <span className="rw-stat-copy"><strong>{count}</strong><span>{children}</span></span>
  </div>;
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

function PodiumItem({ person, place, category }) {
  if (!person) return <div className={`rw-podium-item rw-podium-${place}`} aria-hidden="true" />;
  return (
    <div className={`rw-podium-item rw-podium-${place}`}>
      {place === 1 && <span className="rw-crown" aria-label="First place">♕</span>}
      <Avatar name={person.username} />
      <strong>{person.username}</strong>
      <span>{formatLeaderboardMetric(person.metricValue, category)}</span>
      <div className="rw-podium-block" aria-label={`${place}${place === 1 ? "st" : place === 2 ? "nd" : "rd"} place`}>{place}</div>
    </div>
  );
}

function Leaderboard({ donors, category, setCategory, period: chosenPeriod, setPeriod, optedOutCount, onSeeAll }) {
  const period = periodFor(category, chosenPeriod);
  const ranked = useMemo(() => getRankedLeaderboardRows(donors, category, period), [donors, category, period]);
  const podium = ranked.slice(0, 3);
  return (
    <section className="rw-leaderboard" aria-labelledby="rw-leaderboard-title">
      <div className="rw-leaderboard-inner">
        <header className="rw-leaderboard-heading">
          <TrophyMark />
          <div><h2 id="rw-leaderboard-title">Leaderboard</h2><p>{category} · {period === "allTime" ? "All time" : "Monthly"}</p></div>
          <button className="rw-gold-link" type="button" onClick={onSeeAll}>See all ›</button>
        </header>
        <div className="rw-category-tabs" role="tablist" aria-label="Leaderboard category">
          {categories.map((item) => <button key={item} type="button" role="tab" aria-selected={category === item} className={category === item ? "is-active" : ""} onClick={() => setCategory(item)}>{item}</button>)}
        </div>
        <div className="rw-period-tabs" role="tablist" aria-label="Leaderboard period">
          <button type="button" role="tab" aria-selected={period === "monthly"} className={period === "monthly" ? "is-active" : ""} disabled={category === "Blood Donations"} title={category === "Blood Donations" ? "Blood donations are ranked all-time only" : undefined} onClick={() => setPeriod("monthly")}>Monthly</button>
          <button type="button" role="tab" aria-selected={period === "allTime"} className={period === "allTime" ? "is-active" : ""} onClick={() => setPeriod("allTime")}>All-time</button>
        </div>
        {ranked.length === 0 ? <p className="rw-empty-milestones">No ranked donors yet. Donors appear here after they opt in and earn verified activity.</p> : <>
          <div className="rw-podium" aria-label="Top three donors">
            <PodiumItem person={podium[1]} place={2} category={category} />
            <PodiumItem person={podium[0]} place={1} category={category} />
            <PodiumItem person={podium[2]} place={3} category={category} />
          </div>
          <div className="rw-rank-list">
            {ranked.slice(3, 8).map((person) => <div className="rw-rank-row" key={person.id}>
              <span className="rw-rank">#{person.rank}</span><Avatar name={person.username} small />
              <strong>{person.username}</strong><span className="rw-rank-xp">{formatLeaderboardMetric(person.metricValue, category)}</span><LevelBadge level={person.level} />
            </div>)}
          </div>
        </>}
      </div>
      <footer className="rw-leaderboard-footer"><strong>{optedOutCount} donors have not opted in</strong><p>Rankings recognize verified activity. Donors should donate only when medically eligible.<br />Rankings do not grant XP or badges.</p></footer>
    </section>
  );
}

function RecognitionEvent({ event, rsvpStats, onSendInvitation, onSendReminder, onViewResponses, onEditEvent }) {
  const [, setMinute] = useState(0);
  const isPast = event ? new Date(event.startsAt).getTime() <= Date.now() : true;

  useEffect(() => {
    const interval = window.setInterval(() => setMinute((minute) => minute + 1), 60_000);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <section className="rw-card rw-recognition" aria-labelledby="rw-recognition-title">
      <header className="rw-card-heading">
        <span className="rw-calendar-icon"><FiCalendar aria-hidden="true" /></span>
        <div><h2 id="rw-recognition-title">Recognition event</h2><p>Plan and monitor Gallooner recognition.</p></div>
      </header>
      {!event ? <div className="rw-recognition-body">
        <p className="rw-empty-milestones">No recognition event yet.</p>
        <div className="rw-event-actions"><button className="rw-button rw-button-primary" type="button" onClick={onEditEvent}><FiCalendar />Create event</button></div>
      </div> : <div className="rw-recognition-body">
        <div className="rw-event-panel">
          <div className="rw-event-top"><span className="rw-upcoming"><FiClock /> UPCOMING</span><div className="rw-event-tools">
            {event.updatedAt && <span className="rw-event-updated">Updated {formatEventUpdatedTime(event.updatedAt)}</span>}
            {!isPast && <button className="rw-event-edit" type="button" title="Edit event" aria-label="Edit event" onClick={onEditEvent}><FiEdit2 aria-hidden="true" /></button>}
            <TrophyMark />
          </div></div>
          <h3>{event.title}</h3>
          <ul className="rw-event-details">
            <li><span><FiCalendar /></span>{formatEventDateTime(event.startsAt)}</li>
            <li><span><FiMapPin /></span>{event.venue}</li>
            <li><span><FiClock /></span>RSVP deadline: {formatEventDate(event.rsvpDeadline)}</li>
          </ul>
          <div className={`rw-rsvp-bar${rsvpStats.total === 0 ? " is-empty" : ""}`} role="img" aria-label={`RSVP responses: Accepted ${rsvpStats.accepted} · ${rsvpStats.acceptedPct}%, Declined ${rsvpStats.declined} · ${rsvpStats.declinedPct}%, No response ${rsvpStats.noResponse} · ${rsvpStats.noResponsePct}%`}>
            <i style={{ width: `${rsvpStats.acceptedPct}%` }} /><i style={{ width: `${rsvpStats.declinedPct}%` }} /><i style={{ width: `${rsvpStats.noResponsePct}%` }} />
          </div>
          <div className="rw-rsvp-legend"><span>Accepted {rsvpStats.accepted} · {rsvpStats.acceptedPct}%</span><span>Declined {rsvpStats.declined} · {rsvpStats.declinedPct}%</span><span>No response {rsvpStats.noResponse} · {rsvpStats.noResponsePct}%</span></div>
        </div>
        <div className="rw-event-actions"><button className="rw-button rw-button-primary" type="button" onClick={onSendInvitation}><FiMail />Send invitation</button><button className="rw-button rw-button-outline" type="button" onClick={onSendReminder}><FiSend />Send reminder</button><button className="rw-text-button" type="button" onClick={onViewResponses}>View responses</button></div>
        <p className="rw-event-note"><FiInfo />Donors who cannot attend still receive their digital certificate.</p>
      </div>}
    </section>
  );
}

function DonorTable({ donors: donorRows, search, setSearch, statusFilter, setStatusFilter, page, setPage, onSeeAll, onSelect }) {
  const filtered = useMemo(() => filterDonorRewards(donorRows, { search, status: statusFilter }), [donorRows, search, statusFilter]);
  const pageSize = 5;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const start = filtered.length ? (currentPage - 1) * pageSize + 1 : 0;
  const end = Math.min(currentPage * pageSize, filtered.length);
  return (
    <section className="rw-card rw-donor-card" aria-labelledby="rw-donor-title">
      <header className="rw-donor-heading"><div><h2 id="rw-donor-title">Donor rewards</h2><p>Verified reward activity. Records are view-only.</p></div><button className="rw-text-button" type="button" onClick={onSeeAll}>See all</button></header>
      <div className="rw-filters">
        <label className="rw-search-label">Search donor<span className="rw-search-wrap"><FiSearch aria-hidden="true" /><input type="search" placeholder="Search donor" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></span></label>
        <label>Gallooner status<select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}><option>All</option><option>Awaiting verification</option><option>Verified</option><option>In progress</option></select></label>
      </div>
      <div className="rw-table-scroll"><table className="rw-table"><thead><tr><th scope="col">DONOR</th><th scope="col">LEVEL</th><th scope="col">TOTAL XP</th><th scope="col">VERIFIED DONATIONS</th><th scope="col">GALLOONER STATUS</th></tr></thead>
        <tbody>{visible.map((donor) => <tr key={donor.id}><td><button type="button" className="rw-table-donor rw-donor-link" onClick={(event) => onSelect(donor, event)}><Avatar name={donor.fullName} />{donor.fullName}</button></td><td><LevelBadge level={donor.level} /></td><td className="rw-xp-cell">{donor.totalXp.toLocaleString()} XP</td><td>{donor.verifiedDonations}</td><td><StatusPill status={getDonorStatusText(donor)} /></td></tr>)}
          {!visible.length && <tr><td className="rw-empty" colSpan="5">No donors match your search.</td></tr>}
        </tbody></table></div>
      <footer className="rw-table-footer"><span>{start} to {end} of {filtered.length}</span><button className="rw-text-button" type="button" onClick={onSeeAll}>See all</button><div className="rw-pagination"><button aria-label="Previous page" type="button" disabled={currentPage <= 1} onClick={() => setPage((current) => Math.max(1, Math.min(current, pageCount) - 1))}><FiChevronLeft aria-hidden="true" /></button><button aria-label="Next page" type="button" disabled={currentPage >= pageCount} onClick={() => setPage((current) => Math.min(pageCount, Math.min(current, pageCount) + 1))}><FiChevronRight aria-hidden="true" /></button></div></footer>
    </section>
  );
}

export default function RewardsLeaderboard() {
  const [milestoneTab, setMilestoneTab] = useState("awaiting");
  const [donorRows, setDonorRows] = useState([]);
  const [gallooners, setGallooners] = useState([]);
  const [eventData, setEventData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [detailDonor, setDetailDonor] = useState(null);
  const awaiting = useMemo(() => donorRows.filter((donor) => donor.galloonerStatus === "awaiting").map(toMilestoneRow), [donorRows]);
  const verified = useMemo(() => donorRows.filter((donor) => donor.galloonerStatus === "verified").map(toMilestoneRow), [donorRows]);
  const verifiedCount = verified.length;
  const awaitingRef = useRef(awaiting);
  const [selectedDonor, setSelectedDonor] = useState(null);
  const [confirmDonor, setConfirmDonor] = useState(null);
  const [isInvitationOpen, setIsInvitationOpen] = useState(false);
  const [reminderRequest, setReminderRequest] = useState(null);
  const [isResponsesOpen, setIsResponsesOpen] = useState(false);
  const [isVerifyAllOpen, setIsVerifyAllOpen] = useState(false);
  const [isLeaderboardModalOpen, setIsLeaderboardModalOpen] = useState(false);
  const [isDonorRewardsModalOpen, setIsDonorRewardsModalOpen] = useState(false);
  const [isEditEventOpen, setIsEditEventOpen] = useState(false);
  const modalReturnFocusRef = useRef(null);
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
  const eligibleRecipients = useMemo(() => gallooners.filter((donor) => !donor.invited && donor.rsvpStatus === "not_invited"), [gallooners]);
  const invitedRecipients = useMemo(() => gallooners.filter((donor) => donor.invited && donor.rsvpStatus !== "not_invited"), [gallooners]);
  const pendingResponders = useMemo(() => gallooners.filter((donor) => donor.invited && donor.rsvpStatus === "no_response"), [gallooners]);
  const rsvpStats = useMemo(() => calculateRsvpStats(gallooners), [gallooners]);
  const optedOutCount = useMemo(() => donorRows.filter((donor) => !donor.leaderboardOptIn).length, [donorRows]);
  const closeReview = useCallback(() => setSelectedDonor(null), []);
  const closeConfirmation = useCallback(() => setConfirmDonor(null), []);
  const closeInvitation = useCallback(() => setIsInvitationOpen(false), []);
  const closeVerifyAll = useCallback(() => setIsVerifyAllOpen(false), []);
  const closeEditEvent = useCallback(() => setIsEditEventOpen(false), []);
  const showToast = useCallback((message) => {
    setSuccessToast(message);
    window.setTimeout(() => setSuccessToast(""), 3500);
  }, []);
  const loadRecognition = useCallback(async () => {
    const recognition = await fetchRecognition();
    setEventData(recognition?.event ?? null);
    setGallooners(recognition?.gallooners ?? []);
  }, []);
  const loadAll = useCallback(() => Promise.all([fetchDonorRewards(), loadRecognition()])
    .then(([rows]) => {
      setDonorRows(rows);
      setLoadError("");
    })
    .catch((error) => setLoadError(errorMessage(error, "We couldn't load rewards data.")))
    .finally(() => setIsLoading(false)), [loadRecognition]);
  useEffect(() => {
    // State is only set after the requests resolve.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadAll();
  }, [loadAll]);
  useEffect(() => {
    awaitingRef.current = awaiting;
  }, [awaiting]);
  const openInvitation = (event) => {
    modalReturnFocusRef.current = event?.currentTarget || null;
    setSelectedDonor(null);
    setConfirmDonor(null);
    setReminderRequest(null);
    setIsResponsesOpen(false);
    setIsLeaderboardModalOpen(false);
    setIsDonorRewardsModalOpen(false);
    setIsVerifyAllOpen(false);
    setIsInvitationOpen(true);
  };
  const openEditEvent = (event) => {
    modalReturnFocusRef.current = event?.currentTarget || null;
    setSelectedDonor(null);
    setConfirmDonor(null);
    setIsInvitationOpen(false);
    setReminderRequest(null);
    setIsResponsesOpen(false);
    setIsLeaderboardModalOpen(false);
    setIsDonorRewardsModalOpen(false);
    setIsVerifyAllOpen(false);
    setIsEditEventOpen(true);
  };
  const openReminder = (event, initialRecipientIds = null) => {
    if (event?.currentTarget) modalReturnFocusRef.current = event.currentTarget;
    setSelectedDonor(null);
    setConfirmDonor(null);
    setIsInvitationOpen(false);
    setIsResponsesOpen(false);
    setIsLeaderboardModalOpen(false);
    setIsDonorRewardsModalOpen(false);
    setIsVerifyAllOpen(false);
    setReminderRequest({ initialRecipientIds });
  };
  const openResponses = (event) => {
    modalReturnFocusRef.current = event?.currentTarget || null;
    setSelectedDonor(null);
    setConfirmDonor(null);
    setIsInvitationOpen(false);
    setReminderRequest(null);
    setIsLeaderboardModalOpen(false);
    setIsDonorRewardsModalOpen(false);
    setIsVerifyAllOpen(false);
    setIsResponsesOpen(true);
  };
  const openLeaderboardModal = (event) => {
    modalReturnFocusRef.current = event?.currentTarget || null;
    setIsInvitationOpen(false);
    setReminderRequest(null);
    setIsResponsesOpen(false);
    setIsDonorRewardsModalOpen(false);
    setIsVerifyAllOpen(false);
    setConfirmDonor(null);
    setSelectedDonor(null);
    setIsLeaderboardModalOpen(true);
  };
  const openDonorRewardsModal = (event) => {
    modalReturnFocusRef.current = event?.currentTarget || null;
    setIsInvitationOpen(false);
    setReminderRequest(null);
    setIsResponsesOpen(false);
    setIsLeaderboardModalOpen(false);
    setIsVerifyAllOpen(false);
    setConfirmDonor(null);
    setSelectedDonor(null);
    setIsDonorRewardsModalOpen(true);
  };
  const openDetail = (donor, event) => {
    modalReturnFocusRef.current = event?.currentTarget || null;
    setIsDonorRewardsModalOpen(false);
    setDetailDonor(donor);
  };
  const closeDetail = useCallback(() => setDetailDonor(null), []);
  const closeLeaderboardModal = useCallback(() => setIsLeaderboardModalOpen(false), []);
  const closeDonorRewardsModal = useCallback(() => setIsDonorRewardsModalOpen(false), []);
  const openVerifyAll = (event) => {
    if (!awaitingRef.current.length || verifyingId) return;
    modalReturnFocusRef.current = event?.currentTarget || null;
    setSelectedDonor(null);
    setConfirmDonor(null);
    setIsInvitationOpen(false);
    setReminderRequest(null);
    setIsResponsesOpen(false);
    setIsLeaderboardModalOpen(false);
    setIsDonorRewardsModalOpen(false);
    setIsVerifyAllOpen(true);
  };
  const closeReminder = useCallback(() => setReminderRequest(null), []);
  const closeResponses = useCallback(() => setIsResponsesOpen(false), []);
  const remindFromResponses = (recipientIds) => openReminder(null, recipientIds);
  const openReview = (donor) => {
    setIsLeaderboardModalOpen(false);
    setIsDonorRewardsModalOpen(false);
    setReviewDonations([]);
    setHistoryLoading(true);
    setSelectedDonor(donor);
  };
  const openVerifyConfirmation = (donor) => {
    setIsLeaderboardModalOpen(false);
    setIsDonorRewardsModalOpen(false);
    setSelectedDonor(null);
    setConfirmDonor(donor);
  };
  const reviewFromConfirmation = (donor) => {
    setConfirmDonor(null);
    openReview(donor);
  };

  useEffect(() => {
    if (!selectedDonor) return undefined;
    let active = true;
    fetchVerifiedDonations(selectedDonor.id)
      .then((records) => { if (active) setReviewDonations(records); })
      .catch(() => { if (active) setReviewDonations([]); })
      .finally(() => { if (active) setHistoryLoading(false); });
    return () => { active = false; };
  }, [selectedDonor]);

  const onVerifyGallooner = async (id, source = "review") => {
    const donor = awaitingRef.current.find((item) => item.id === id);
    if (!donor) {
      if (verified.some((item) => item.id === id)) {
        setConfirmDonor(null);
        setSelectedDonor(null);
        if (source !== "bulk") {
          setSuccessToast("Already verified");
          window.setTimeout(() => setSuccessToast(""), 3500);
        }
      }
      return false;
    }
    if (donor.verifiedDonations < 8 || verifyingId) return false;

    setVerifyingId(id);
    try {
      await verifyGallooners([id]);
      await Promise.all([fetchDonorRewards().then(setDonorRows), loadRecognition()]);
      setSelectedDonor(null);
      setConfirmDonor(null);
      showToast(source === "confirmation"
        ? `${donor.name} is now a verified Gallooner`
        : `${donor.name} verified as a Gallooner.`);
      return true;
    } catch (error) {
      showToast(errorMessage(error, "Verification failed. Please retry."));
      return false;
    } finally {
      setVerifyingId(null);
    }
  };

  const verifyAll = async () => {
    const donorsToVerify = [...awaitingRef.current];
    if (!donorsToVerify.length) {
      setIsVerifyAllOpen(false);
      showToast("No donors awaiting verification.");
      return;
    }
    try {
      await verifyGallooners(donorsToVerify.map((donor) => donor.id));
      await Promise.all([fetchDonorRewards().then(setDonorRows), loadRecognition()]);
      setMilestoneTab("verified");
      showToast(donorsToVerify.length === 1 ? "1 donor is now a verified Gallooner" : `${donorsToVerify.length} donors are now verified Gallooners`);
    } catch (error) {
      showToast(errorMessage(error, "Verification failed. No donors were verified."));
    } finally {
      setIsVerifyAllOpen(false);
    }
  };

  const handleSendInvitations = async (recipientIds, message) => {
    const eligibleIds = new Set(eligibleRecipients.map((recipient) => recipient.id));
    if (recipientIds.some((id) => !eligibleIds.has(id))) {
      throw new Error("The recipient list changed. Please review your selections and retry.");
    }
    if (new Date(`${eventData.rsvpDeadline}T23:59:59`).getTime() < Date.now()) {
      throw new Error("The RSVP deadline has passed.");
    }
    try {
      await sendInvitations(eventData.id, recipientIds, message);
    } catch (error) {
      throw new Error(errorMessage(error, "Invitations could not be sent. Please retry."), { cause: error });
    }
    await loadRecognition();
    setIsInvitationOpen(false);
    showToast(`Invitation sent to ${recipientIds.length} Gallooner${recipientIds.length === 1 ? "" : "s"}`);
  };
  const handleSendReminders = async (recipientIds, message) => {
    const pendingIds = new Set(pendingResponders.map((recipient) => recipient.id));
    if (recipientIds.some((id) => !pendingIds.has(id))) {
      throw new Error("One or more recipients have already responded. Refresh the recipient list and retry.");
    }
    if (new Date(`${eventData.rsvpDeadline}T23:59:59`).getTime() < Date.now()) {
      throw new Error("The RSVP deadline has passed.");
    }
    try {
      await sendReminders(eventData.id, recipientIds, message);
    } catch (error) {
      throw new Error(errorMessage(error, "Reminders could not be sent. Please retry."), { cause: error });
    }
    await loadRecognition();
    showToast(`Reminder sent to ${recipientIds.length} Gallooner${recipientIds.length === 1 ? "" : "s"}`);
  };
  const handleUpdateEvent = async (changes, notice) => {
    if (eventData) {
      await updateRecognitionEvent(eventData.id, changes, {
        notify: notice.notify,
        recipientIds: notice.recipientIds,
        message: notice.message,
        askToReconfirm: notice.askToReconfirm,
      });
    } else {
      await createRecognitionEvent(changes);
    }
    await loadRecognition();
    setIsEditEventOpen(false);
    showToast(!eventData ? "Event created" : notice.notify
      ? `Event updated. Notice sent to ${notice.recipientIds.length} Gallooner${notice.recipientIds.length === 1 ? "" : "s"}`
      : "Event updated");
  };
  const confirmDonorIsAwaiting = confirmDonor && awaiting.some((donor) => donor.id === confirmDonor.id);
  const confirmDonorIsVerified = confirmDonor && verified.some((donor) => donor.id === confirmDonor.id);
  return (
    <div className="rw-page">
      <header className="rw-page-header"><h1>Rewards &amp; Leaderboard</h1><p>Donor rewards and rankings based on verified donations.</p><span aria-hidden="true" /></header>
      {loadError && <div className="rw-load-error" role="alert"><span>{loadError}</span><button type="button" onClick={loadAll}>Retry</button></div>}
      <section className="rw-overview" aria-label="Program overview">
        <span className="rw-overview-orb" aria-hidden="true" />
        <div className="rw-overview-main"><span className="rw-overview-pill"><i aria-hidden="true" />PROGRAM OVERVIEW</span><div className="rw-total"><strong>{isLoading ? "—" : donorRows.length.toLocaleString()}</strong><span>donors with rewards activity</span></div></div>
        <div className="rw-overview-stats">
          <StatTile count={verifiedCount} icon={<TrophyMark />} variant="verified">verified Gallooners</StatTile>
          <StatTile count={awaiting.length} icon={<FiClock />} variant="awaiting" isZero={awaiting.length === 0}>awaiting verification</StatTile>
        </div>
      </section>
      <div className="rw-main-grid">
        <div className="rw-left-stack">
          <section className="rw-card rw-milestone" aria-labelledby="rw-milestone-title">
            <header className="rw-card-heading rw-milestone-heading"><TrophyMark /><div className="rw-milestone-title"><span>MILESTONE</span><h2 id="rw-milestone-title">Gallooner</h2><p>Based on eight verified completed donations, not XP.</p></div><button className="rw-button rw-button-outline rw-verify-all" type="button" aria-disabled={!awaiting.length || Boolean(verifyingId)} onClick={openVerifyAll}>Verify all ({awaiting.length})</button></header>
            <div className="rw-milestone-content"><div className="rw-switch" role="tablist" aria-label="Gallooner verification status"><button role="tab" aria-selected={milestoneTab === "awaiting"} className={milestoneTab === "awaiting" ? "is-active" : ""} onClick={() => setMilestoneTab("awaiting")}>Awaiting ({awaiting.length})</button><button role="tab" aria-selected={milestoneTab === "verified"} className={milestoneTab === "verified" ? "is-active" : ""} onClick={() => setMilestoneTab("verified")}>Verified ({verifiedCount})</button></div>
              <div className="rw-milestone-list">{currentMilestones.length ? currentMilestones.map((donor) => <MilestoneRow key={donor.id} donor={donor} onRequestVerify={openVerifyConfirmation} onReview={openReview} verifyingId={verifyingId} isAwaiting={milestoneTab === "awaiting"} />) : <p className="rw-empty-milestones">No donors in this group.</p>}</div>
            </div>
          </section>
          <RecognitionEvent event={eventData} rsvpStats={rsvpStats} onSendInvitation={openInvitation} onSendReminder={openReminder} onViewResponses={openResponses} onEditEvent={openEditEvent} />
        </div>
        <Leaderboard donors={donorRows} category={category} setCategory={setCategory} period={period} setPeriod={setPeriod} optedOutCount={optedOutCount} onSeeAll={openLeaderboardModal} />
      </div>
      <DonorTable donors={donorRows} search={search} setSearch={setSearch} statusFilter={statusFilter} setStatusFilter={setStatusFilter} page={page} setPage={setPage} onSeeAll={openDonorRewardsModal} onSelect={openDetail} />
      {isEditEventOpen ? <GalloonerEditEventModal event={eventData || {}} recipients={invitedRecipients} returnFocusRef={modalReturnFocusRef} onClose={closeEditEvent} onSave={handleUpdateEvent} /> : isInvitationOpen ? <GalloonerInvitationModal recipients={eligibleRecipients} event={eventData} onClose={closeInvitation} onSend={handleSendInvitations} /> : reminderRequest ? <GalloonerReminderModal recipients={pendingResponders} event={eventData} initialRecipientIds={reminderRequest.initialRecipientIds} returnFocusRef={modalReturnFocusRef} onClose={closeReminder} onSend={handleSendReminders} /> : isResponsesOpen ? <GalloonerResponsesModal gallooners={gallooners} event={eventData} returnFocusRef={modalReturnFocusRef} onClose={closeResponses} onRemind={remindFromResponses} /> : isLeaderboardModalOpen ? <LeaderboardModal donors={donorRows} initialCategory={category} initialPeriod={period} returnFocusRef={modalReturnFocusRef} onClose={closeLeaderboardModal} /> : isDonorRewardsModalOpen ? <DonorRewardsModal donors={donorRows} initialSearch={search} initialStatus={statusFilter} returnFocusRef={modalReturnFocusRef} onClose={closeDonorRewardsModal} onSelect={openDetail} /> : isVerifyAllOpen ? <GalloonerVerifyAllModal count={awaiting.length} returnFocusRef={modalReturnFocusRef} onClose={closeVerifyAll} onConfirm={verifyAll} /> : confirmDonor ? <GalloonerVerifyModal donor={confirmDonor} canVerify={confirmDonorIsAwaiting && confirmDonor.verifiedDonations >= 8} isAlreadyVerified={Boolean(confirmDonorIsVerified)} isSubmitting={verifyingId === confirmDonor.id} onClose={closeConfirmation} onConfirm={() => onVerifyGallooner(confirmDonor.id, "confirmation")} onReviewDonations={() => reviewFromConfirmation(confirmDonor)} /> : selectedDonor && <GalloonerReviewModal donor={selectedDonor} donations={reviewDonations} isLoading={historyLoading} isSubmitting={verifyingId === selectedDonor.id} canVerify={awaiting.some((donor) => donor.id === selectedDonor.id) && selectedDonor.verifiedDonations >= 8} onClose={closeReview} onVerify={onVerifyGallooner} />}
      {detailDonor && <DonorDetailPanel key={detailDonor.id} donor={detailDonor} returnFocusRef={modalReturnFocusRef} onClose={closeDetail} />}
      {successToast && <div className="rw-success-toast" role="status" aria-live="polite">{successToast}</div>}
    </div>
  );
}
