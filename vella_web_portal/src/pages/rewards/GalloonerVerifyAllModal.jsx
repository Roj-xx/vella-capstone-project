import { useCallback, useEffect, useRef, useState } from "react";
import { FaTrophy } from "react-icons/fa";

export default function GalloonerVerifyAllModal({ count, returnFocusRef, onClose, onConfirm }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const dialogRef = useRef(null);
  const cancelButtonRef = useRef(null);
  const isSubmittingRef = useRef(isSubmitting);
  const closeRequestRef = useRef(onClose);

  useEffect(() => {
    isSubmittingRef.current = isSubmitting;
  }, [isSubmitting]);

  const requestClose = useCallback(() => {
    if (!isSubmittingRef.current) onClose();
  }, [onClose]);

  useEffect(() => {
    closeRequestRef.current = requestClose;
  }, [requestClose]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const returnTarget = returnFocusRef?.current;
    document.body.style.overflow = "hidden";
    cancelButtonRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeRequestRef.current();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = [...dialogRef.current.querySelectorAll('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')];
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
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (returnTarget instanceof HTMLElement && returnTarget.isConnected) returnTarget.focus();
    };
  }, [returnFocusRef]);

  const confirm = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      await onConfirm();
    } finally {
      setIsSubmitting(false);
    }
  };

  return <div className="rvam-backdrop" onMouseDown={(event) => {
    if (!isSubmittingRef.current && event.target === event.currentTarget) requestClose();
  }}>
    <section className="rvam-dialog" ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="rvam-title" aria-describedby="rvam-description">
      <header className="rvam-header">
        <span className="rvam-trophy" aria-hidden="true"><FaTrophy /></span>
        <h2 id="rvam-title">Verify all {count} donors?</h2>
      </header>
      <div className="rvam-body">
        <p id="rvam-description">Are you sure you want to verify all {count} donors as Gallooners? This will change their status to Verified and move them to the Verified tab.</p>
      </div>
      <footer className="rvam-footer">
        <button ref={cancelButtonRef} type="button" className="rvam-cancel" onClick={requestClose} disabled={isSubmitting}>Cancel</button>
        <button type="button" className="rvam-confirm" onClick={confirm} disabled={isSubmitting}>{isSubmitting ? "Verifying..." : "Yes, verify all"}</button>
      </footer>
    </section>
  </div>;
}
