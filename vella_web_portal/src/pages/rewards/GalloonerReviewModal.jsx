import { useEffect, useMemo, useRef } from "react";
import { FaTrophy } from "react-icons/fa";
import { FiCheck, FiX } from "react-icons/fi";

const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const countWords = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"];

function DonationTimeline({ donations, isLoading }) {
  const grouped = useMemo(() => {
    return [...donations]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .reduce((years, record) => {
        const year = new Date(`${record.date}T12:00:00`).getFullYear();
        years[year] ||= [];
        years[year].push(record);
        return years;
      }, {});
  }, [donations]);

  if (isLoading) {
    return <div className="rwm-loading" aria-label="Loading donation history" aria-busy="true">
      {[0, 1, 2].map((item) => <div className="rwm-skeleton-entry" key={item}><span /><div><i /><i /><i /></div></div>)}
    </div>;
  }

  if (donations.length === 0) {
    return <div className="rwm-empty-state"><FaTrophy aria-hidden="true" /><strong>No donation history available</strong><span>There are no donation records to show for this donor yet.</span></div>;
  }

  return <div className="rwm-timeline">
    {Object.entries(grouped).sort(([yearA], [yearB]) => Number(yearB) - Number(yearA)).map(([year, records]) => (
      <section className="rwm-year-group" key={year} aria-label={year}>
        <h3 className="rwm-year-heading"><span>{year}</span><i /></h3>
        <div className="rwm-year-records">
          {records.map((record, index) => {
            const date = new Date(`${record.date}T12:00:00`);
            return <article className="rwm-timeline-entry" key={record.id}>
              <div className="rwm-date"><span>{months[date.getMonth()]}</span><strong>{date.getDate()}</strong></div>
              <div className={`rwm-track${index === records.length - 1 ? " rwm-track-last" : ""}`}><i /></div>
              <div className="rwm-entry-content">
                <div className="rwm-entry-top"><span className="rwm-entry-type">{record.type === "blood_request" ? "BLOOD REQUEST" : "DONATION DRIVE"}</span><span className="rwm-sequence">Donation {record.sequenceNo}</span></div>
                <h4>{record.title}</h4>
                <p className="rwm-location">{record.location} · {record.municipality}</p>
                <p className="rwm-verified-by"><FiCheck aria-hidden="true" />Verified by {record.verifiedBy || "MBD Team"}</p>
                <span className="rwm-verified-chip">Verified</span>
              </div>
            </article>;
          })}
        </div>
      </section>
    ))}
  </div>;
}

export default function GalloonerReviewModal({
  donor,
  donations,
  isLoading,
  isSubmitting,
  canVerify,
  onClose,
  onVerify,
}) {
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);

  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;

      const focusable = [...dialogRef.current.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, [onClose]);

  const donationCount = Math.min(8, donor.verifiedDonations || 0);
  const countLabel = countWords[donationCount] || donationCount;
  return <div className="rwm-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="rwm-dialog" ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="rwm-title" aria-describedby="rwm-subtitle">
      <header className="rwm-header">
        <div className="rwm-title-row">
          <div><h2 id="rwm-title">{donor.name}</h2><p id="rwm-subtitle">{countLabel} verified completed donation{donationCount === 1 ? "" : "s"}</p></div>
          <button className="rwm-close-icon" ref={closeButtonRef} type="button" aria-label="Close donation history" onClick={onClose}><FiX /></button>
        </div>
        <div className="rwm-summary">
          <span className="rwm-trophy-mark" aria-hidden="true"><FaTrophy /></span>
          <strong>{donationCount} of 8 verified donations</strong>
          <div className="rwm-segment-progress" role="img" aria-label={`${donationCount} of 8 verified donations`}>
            {Array.from({ length: 8 }, (_, index) => <i key={index} className={index < donationCount ? "is-filled" : ""} />)}
          </div>
          <span className="rwm-summary-note">Based on verified donations, not XP.</span>
        </div>
      </header>
      <div className="rwm-scroll-area"><DonationTimeline donations={donations} isLoading={isLoading} /></div>
      <footer className="rwm-footer">
        <button type="button" className="rwm-button-secondary" onClick={onClose}>Close</button>
        <button type="button" className="rwm-button-primary" disabled={!canVerify || isSubmitting} onClick={() => onVerify(donor.id)}>
          {isSubmitting ? <><i className="rwm-spinner" aria-hidden="true" />Verifying…</> : "Verify as Gallooner"}
        </button>
      </footer>
    </section>
  </div>;
}
