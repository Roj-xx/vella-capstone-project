import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FiCalendar, FiClock, FiMapPin, FiSearch, FiX } from "react-icons/fi";

function formatDate(value) {
  return new Date(`${value.slice(0, 10)}T12:00:00`).toLocaleDateString("en-US", {
    month: "long", day: "numeric", year: "numeric",
  });
}

function eventDateTime(value) {
  const date = new Date(value);
  const dateLabel = date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const timeLabel = date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return `${dateLabel} · ${timeLabel}`;
}

function firstName(fullName) {
  return fullName?.trim().split(/\s+/)[0] || "there";
}

function defaultMessage(recipient, event) {
  return `Hi ${firstName(recipient?.name)}, congratulations on becoming a verified Gallooner! You are invited to the ${event.title} on ${eventDateTime(event.startsAt)} at ${event.venue}. Please RSVP on or before ${formatDate(event.rsvpDeadline)}. If you cannot attend, you will still receive your digital certificate.`;
}

function RecipientRow({ recipient, checked, onToggle, checkboxRef, disabled }) {
  const initials = recipient.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();
  return <label className="rwi-recipient-row">
    <input ref={checkboxRef} type="checkbox" checked={checked} onChange={() => onToggle(recipient.id)} disabled={disabled} />
    <span className="rwi-avatar" aria-hidden="true">{initials}</span>
    <span className="rwi-recipient-info"><strong>{recipient.name}</strong><small>Verified {formatDate(recipient.verifiedAt)}</small></span>
    <span className="rwi-level" aria-label={`Level ${recipient.level}`}>{recipient.level}</span>
  </label>;
}

export default function GalloonerInvitationModal({ recipients, event, onClose, onSend }) {
  const [selectedIds, setSelectedIds] = useState(() => recipients.map((recipient) => recipient.id));
  const [search, setSearch] = useState("");
  const [customMessage, setCustomMessage] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [channels, setChannels] = useState(["in_app"]);
  const [isSending, setIsSending] = useState(false);
  const [deadlinePassed, setDeadlinePassed] = useState(false);
  const [error, setError] = useState("");
  const dialogRef = useRef(null);
  const firstCheckboxRef = useRef(null);
  const cancelButtonRef = useRef(null);
  const selectAllRef = useRef(null);
  const closeRequestRef = useRef(onClose);

  const validIds = useMemo(() => new Set(recipients.map((recipient) => recipient.id)), [recipients]);
  const filteredRecipients = useMemo(() => {
    const query = search.trim().toLowerCase();
    return recipients.filter((recipient) => !query || recipient.name.toLowerCase().includes(query));
  }, [recipients, search]);
  const activeSelectedIds = selectedIds.filter((id) => validIds.has(id));
  const selectedRecipients = recipients.filter((recipient) => activeSelectedIds.includes(recipient.id));
  const firstSelected = selectedRecipients[0] || recipients[0];
  const message = customMessage ?? defaultMessage(firstSelected, event);
  const isMessageEdited = message !== defaultMessage(firstSelected, event);
  const selectedChannels = channels;
  const allVisibleSelected = filteredRecipients.length > 0 && filteredRecipients.every((recipient) => activeSelectedIds.includes(recipient.id));
  const canSend = activeSelectedIds.length > 0 && message.trim().length > 0 && selectedChannels.length > 0 && !deadlinePassed && !isSending;

  useEffect(() => {
    const checkDeadline = () => setDeadlinePassed(new Date(`${event.rsvpDeadline}T23:59:59`).getTime() < Date.now());
    const timeout = window.setTimeout(checkDeadline, 0);
    const interval = window.setInterval(checkDeadline, 60_000);
    return () => {
      window.clearTimeout(timeout);
      window.clearInterval(interval);
    };
  }, [event.rsvpDeadline]);

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = !allVisibleSelected && filteredRecipients.some((recipient) => selectedIds.includes(recipient.id));
    }
  }, [allVisibleSelected, filteredRecipients, selectedIds]);

  const requestClose = useCallback(() => {
    if (isSending) return;
    if (isMessageEdited && !window.confirm("Discard changes?")) return;
    onClose();
  }, [isMessageEdited, isSending, onClose]);

  useEffect(() => {
    closeRequestRef.current = requestClose;
  }, [requestClose]);

  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    (recipients.length ? firstCheckboxRef.current : cancelButtonRef.current)?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeRequestRef.current();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = [...dialogRef.current.querySelectorAll(
        'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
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
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, [recipients.length]);

  const toggleRecipient = (id) => {
    setSelectedIds((current) => {
      const valid = current.filter((item) => validIds.has(item));
      return valid.includes(id) ? valid.filter((item) => item !== id) : [...valid, id];
    });
    setError("");
  };

  const toggleChannel = (channel) => {
    setChannels((current) => current.includes(channel) ? current.filter((item) => item !== channel) : [...current, channel]);
  };

  const toggleAll = () => {
    const visibleIds = filteredRecipients.map((recipient) => recipient.id);
    setSelectedIds((current) => {
      const valid = current.filter((id) => validIds.has(id));
      return allVisibleSelected
        ? valid.filter((id) => !visibleIds.includes(id))
        : [...new Set([...valid, ...visibleIds])];
    });
  };

  const submit = async () => {
    if (!canSend) return;
    setIsSending(true);
    setError("");
    try {
      await onSend(activeSelectedIds, message, selectedChannels);
    } catch {
      setError("We couldn't send the invitations. Please try again.");
    } finally {
      setIsSending(false);
    }
  };

  return <div className="rwi-backdrop" onMouseDown={(event) => {
    if (event.target === event.currentTarget) closeRequestRef.current();
  }}>
    <section className="rwi-dialog" ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="rwi-title" aria-describedby="rwi-description">
      <header className="rwi-header">
        <span className="rwi-calendar-tile" aria-hidden="true"><FiCalendar /></span>
        <div><h2 id="rwi-title">Send invitation</h2><p id="rwi-description">{event.title}</p></div>
        <button className="rwi-close" type="button" aria-label="Close invitation dialog" disabled={isSending} onClick={requestClose}><FiX /></button>
      </header>

      <div className="rwi-scroll-area">
        <section className="rwi-event-summary" aria-label="Event details">
          <div className="rwi-event-title"><span>{event.title}</span><span className="rwi-upcoming-pill">UPCOMING</span></div>
          <p><FiCalendar aria-hidden="true" />{eventDateTime(event.startsAt)}</p>
          <p><FiMapPin aria-hidden="true" />{event.venue}</p>
          <p><FiClock aria-hidden="true" />RSVP deadline: {formatDate(event.rsvpDeadline)}</p>
        </section>

        <section className="rwi-section" aria-labelledby="rwi-recipients-heading">
          <div className="rwi-section-heading"><h3 id="rwi-recipients-heading">Recipients <span>{selectedIds.length} of {recipients.length} selected</span></h3>
          {recipients.length > 0 && <label className="rwi-select-all"><input ref={selectAllRef} type="checkbox" checked={allVisibleSelected} onChange={toggleAll} disabled={isSending} />Select all</label>}
          </div>
          {recipients.length === 0 ? <div className="rwi-empty-state">All verified Gallooners have already been invited. Newly verified Gallooners will appear here.</div> : <>
            {recipients.length > 5 && <label className="rwi-search"><FiSearch aria-hidden="true" /><input type="search" placeholder="Search Gallooner" value={search} onChange={(event) => setSearch(event.target.value)} disabled={isSending} /></label>}
            <div className="rwi-recipient-list">
              {filteredRecipients.length ? filteredRecipients.map((recipient, index) => <RecipientRow key={recipient.id} recipient={recipient} checked={activeSelectedIds.includes(recipient.id)} onToggle={toggleRecipient} checkboxRef={index === 0 ? firstCheckboxRef : undefined} disabled={isSending} />) : <div className="rwi-no-results">No Gallooners match your search.</div>}
            </div>
          </>}
        </section>

        <section className="rwi-section" aria-labelledby="rwi-message-heading">
          <div className="rwi-section-heading"><h3 id="rwi-message-heading">Message</h3><button className="rwi-reset" type="button" onClick={() => { setCustomMessage(null); setError(""); }} disabled={isSending}>Reset to default</button></div>
          <textarea aria-label="Invitation message" value={message} onChange={(event) => { setCustomMessage(event.target.value); setError(""); }} disabled={isSending} rows={4} />
          <div className="rwi-message-meta"><span>{message.length} characters</span><button type="button" aria-expanded={previewOpen} onClick={() => setPreviewOpen((open) => !open)} disabled={isSending}>{previewOpen ? "Hide preview" : "Preview"}</button></div>
          {previewOpen && <div className="rwi-preview"><span>Preview{firstSelected ? ` for ${firstSelected.name}` : ""}</span><p>{message}</p></div>}
        </section>

        <section className="rwi-section rwi-channel-section" aria-labelledby="rwi-channel-heading">
          <h3 id="rwi-channel-heading">Delivery channel <small>UI only · TODO: connect delivery channels</small></h3>
          <div className="rwi-channels">
            {[{ id: "in_app", label: "In-app notification" }, { id: "email", label: "Email" }, { id: "sms", label: "SMS" }].map((channel) => <label key={channel.id}><input type="checkbox" checked={channels.includes(channel.id)} onChange={() => toggleChannel(channel.id)} disabled={isSending} />{channel.label}</label>)}
          </div>
        </section>
        {deadlinePassed && <p className="rwi-deadline-note">RSVP deadline has passed</p>}
        {error && <div className="rwi-error" role="alert"><span>{error}</span><button type="button" onClick={submit} disabled={isSending}>Retry</button></div>}
      </div>

      <footer className="rwi-footer">
        <button type="button" className="rwi-cancel" ref={cancelButtonRef} onClick={requestClose} disabled={isSending}>Cancel</button>
        <button type="button" className="rwi-send" onClick={submit} disabled={!canSend}>{isSending ? "Sending..." : `Send invitation (${activeSelectedIds.length})`}</button>
      </footer>
    </section>
  </div>;
}
