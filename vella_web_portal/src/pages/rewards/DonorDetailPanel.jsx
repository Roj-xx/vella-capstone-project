import { useCallback, useEffect, useRef, useState } from "react";
import { FiX } from "react-icons/fi";
import { errorMessage, fetchDonorDetail } from "./rewardsApi";

// Read-only donor rewards panel (Web Rewards guide §4.6). Never shows blood
// type, contact details or medical information.

const SOURCE_LABEL = { donation: "Verified donation", referral: "Successful referral", quiz: "Passed learning quiz" };
const PENDING_LABEL = { donation: "Pending verification", referral: "Waiting for first donation" };
const CATEGORY_LABEL = { donations: "Blood Donations", referrals: "Successful Referrals", quizzes: "Learning Quizzes" };
const UNIT = { donations: "donation", referrals: "referral", quizzes: "quiz" };

const plural = (count, unit) => `${count} ${count === 1 ? unit : unit === "quiz" ? "quizzes" : `${unit}s`}`;

function formatDate(value) {
  if (!value) return "";
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function initials(name) {
  return name.split(/\s+/).filter(Boolean).map((part) => part[0]).slice(0, 2).join("").toUpperCase();
}

function BadgeCategory({ category, badges }) {
  const next = badges.find((badge) => !badge.unlockedAt);
  return (
    <div className="rwdp-badge-group">
      <div className="rwdp-badge-heading"><strong>{CATEGORY_LABEL[category]}</strong>
        <span>{next ? `${plural(next.threshold - next.progress, UNIT[category])} more to go` : "All tiers earned"}</span>
      </div>
      <div className="rwdp-tiers">{badges.map((badge) => (
        <span key={badge.tier} className={`rwdp-tier rwdp-tier-${badge.tier}${badge.unlockedAt ? " is-earned" : ""}`}
          title={badge.unlockedAt ? `Unlocked ${formatDate(badge.unlockedAt)}` : `Requires ${badge.threshold}`}>
          {badge.tier} · {badge.threshold}
        </span>
      ))}</div>
    </div>
  );
}

export default function DonorDetailPanel({ donor, returnFocusRef, onClose }) {
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState("");
  const panelRef = useRef(null);

  const load = useCallback(() => fetchDonorDetail(donor.id)
    .then(setDetail)
    .catch((loadError) => setError(errorMessage(loadError, "We couldn't load this donor's rewards."))), [donor.id]);
  const retry = () => {
    setError("");
    load();
  };

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const returnTarget = returnFocusRef?.current;
    panelRef.current?.focus();
    const onKeyDown = (event) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (returnTarget instanceof HTMLElement && returnTarget.isConnected) returnTarget.focus();
    };
  }, [onClose, returnFocusRef]);

  const verifiedHistory = detail?.history.filter((item) => item.status === "verified") || [];
  const pendingHistory = detail?.history.filter((item) => item.status === "pending") || [];
  const badgesBy = (category) => detail?.badges.filter((badge) => badge.category === category) || [];

  return <div className="rwdp-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <aside className="rwdp-panel" ref={panelRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="rwdp-title" aria-busy={!detail && !error}>
      <header className="rwdp-header">
        <span className="rwdp-avatar" aria-hidden="true">{initials(donor.fullName)}</span>
        <div><h2 id="rwdp-title">{donor.fullName}</h2><p>Rewards record · view only</p></div>
        <button className="rwdp-close" type="button" aria-label="Close donor rewards" onClick={onClose}><FiX /></button>
      </header>

      <div className="rwdp-body">
        {error ? <div className="rwdp-error" role="alert"><span>{error}</span><button type="button" onClick={retry}>Retry</button></div>
          : !detail ? <div className="rwdp-skeleton" aria-label="Loading donor rewards"><i /><i /><i /><i /></div>
            : <>
              <section className="rwdp-summary" aria-label="Summary">
                <div><span>Level</span><strong><span className="rw-level">{detail.level}</span></strong></div>
                <div><span>Total XP</span><strong>{detail.totalXp.toLocaleString()} XP</strong></div>
                <div><span>Verified donations</span><strong>{detail.verifiedDonations}</strong><small>Based on verified donations, not XP.</small></div>
              </section>

              <section className="rwdp-section" aria-labelledby="rwdp-history-title">
                <h3 id="rwdp-history-title">Points history</h3>
                {verifiedHistory.length === 0 ? <p className="rwdp-empty">No earned XP yet.</p>
                  : <ul className="rwdp-history">{verifiedHistory.map((item) => <li key={`${item.source}-${item.sourceId}`}>
                    <span>{SOURCE_LABEL[item.source]}</span><b>+{item.xp} XP</b><time>{formatDate(item.date)}</time>
                  </li>)}</ul>}
                {pendingHistory.length > 0 && <>
                  <h4>Pending (not counted)</h4>
                  <ul className="rwdp-history is-pending">{pendingHistory.map((item) => <li key={`${item.source}-${item.sourceId}`}>
                    <span>{PENDING_LABEL[item.source]}</span><b>{item.xp} XP</b><time>{formatDate(item.date)}</time>
                  </li>)}</ul>
                </>}
              </section>

              <section className="rwdp-section" aria-labelledby="rwdp-badges-title">
                <h3 id="rwdp-badges-title">Badges</h3>
                {["donations", "referrals", "quizzes"].map((category) => <BadgeCategory key={category} category={category} badges={badgesBy(category)} />)}
              </section>

              <section className="rwdp-section" aria-labelledby="rwdp-referrals-title">
                <h3 id="rwdp-referrals-title">Referrals</h3>
                <p className="rwdp-referrals"><strong>{detail.successfulReferrals}</strong> successful {detail.successfulReferrals === 1 ? "referral" : "referrals"} · <strong>{detail.successfulReferrals * 25} XP</strong> earned</p>
              </section>
            </>}
      </div>
    </aside>
  </div>;
}
