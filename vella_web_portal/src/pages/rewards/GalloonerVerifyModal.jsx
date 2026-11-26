import { useEffect, useRef } from "react";
import { FaTrophy } from "react-icons/fa";
import { FiCheck, FiX } from "react-icons/fi";

export default function GalloonerVerifyModal({
  donor,
  canVerify,
  isAlreadyVerified,
  isSubmitting,
  onClose,
  onConfirm,
  onReviewDonations,
}) {
  const dialogRef = useRef(null);
  const cancelButtonRef = useRef(null);
  const isSubmittingRef = useRef(isSubmitting);
  const donationCount = Math.min(8, donor.verifiedDonations || 0);

  useEffect(() => {
    isSubmittingRef.current = isSubmitting;
  }, [isSubmitting]);

  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    cancelButtonRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        if (!isSubmittingRef.current) onClose();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;

      const focusable = [...dialogRef.current.querySelectorAll(
        'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
      )];
      if (!focusable.length) {
        event.preventDefault();
        dialogRef.current.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!focusable.includes(document.activeElement)) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && document.activeElement === first) {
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

  return <div className="rvc-backdrop" onMouseDown={(event) => {
    if (!isSubmitting && event.target === event.currentTarget) onClose();
  }}>
    <section className="rvc-dialog" ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="rvc-title" aria-describedby="rvc-description">
      <header className="rvc-header">
        <span className="rvc-trophy" aria-hidden="true"><FaTrophy /></span>
        <h2 id="rvc-title">Verify {donor.name} as Gallooner?</h2>
        <button className="rvc-close" type="button" aria-label="Close verification dialog" disabled={isSubmitting} onClick={onClose}><FiX /></button>
      </header>

      <div className="rvc-body">
        <p id="rvc-description" className="rvc-description">
          {isAlreadyVerified
            ? `${donor.name} has already been verified as a Gallooner.`
            : `This confirms ${donor.name} has completed 8 verified donations and will be marked as a Gallooner.`}
        </p>
        <div className="rvc-summary">
          <div className="rvc-summary-line"><strong>{donationCount} of 8 verified donations</strong><span>Last donation: {donor.date}</span></div>
          <div className="rvc-progress" role="img" aria-label={`${donationCount} of 8 verified donations`}>
            {Array.from({ length: 8 }, (_, index) => <i key={index} className={index < donationCount ? "is-filled" : ""} />)}
          </div>
          <p>Based on verified donations, not XP.</p>
        </div>
        {!isAlreadyVerified && <>
          <h3 className="rvc-next-title">What happens next</h3>
          <ul className="rvc-next-list">
            <li><FiCheck aria-hidden="true" />Status changes from “Awaiting verification” to “Verified”</li>
            <li><FiCheck aria-hidden="true" />Donor moves to the Verified tab</li>
            <li><FiCheck aria-hidden="true" />Donor becomes eligible for the recognition event invitation</li>
          </ul>
          <button className="rvc-review-link" type="button" disabled={isSubmitting} onClick={onReviewDonations}>Review donations first</button>
        </>}
      </div>

      <footer className="rvc-footer">
        <button ref={cancelButtonRef} type="button" className="rvc-cancel" disabled={isSubmitting} onClick={onClose}>Cancel</button>
        <button type="button" className="rvc-confirm" disabled={(!canVerify && !isAlreadyVerified) || isSubmitting} onClick={isAlreadyVerified ? onClose : onConfirm}>
          {isSubmitting ? <><i className="rvc-spinner" aria-hidden="true" />Verifying...</> : isAlreadyVerified ? "Already verified" : "Confirm verification"}
        </button>
      </footer>
    </section>
  </div>;
}
