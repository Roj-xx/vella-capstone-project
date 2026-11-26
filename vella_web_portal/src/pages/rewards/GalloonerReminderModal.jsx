import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FiCalendar, FiClock, FiMapPin, FiSearch, FiSend, FiX } from "react-icons/fi";

const reminderTemplate = "Hi {first_name}, this is a friendly reminder about the {event_title} on {event_date} at {venue}. Please let us know if you can attend by {rsvp_deadline}. Your digital certificate will be provided even if you cannot attend.";

function formatDate(value) {
  if (!value) return "Not available";
  const date = new Date(value.length === 10 ? `${value}T12:00:00` : value);
  return Number.isNaN(date.getTime()) ? "Not available" : date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatDateTime(value) {
  if (!value) return "Not available";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Not available" : date.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

function formatEventDateTime(value) {
  const date = new Date(value);
  const dateLabel = date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const timeLabel = date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return `${dateLabel} · ${timeLabel}`;
}

function firstName(value) {
  return value?.trim().split(/\s+/)[0] || "there";
}

function fillTemplate(template, recipient, event) {
  const values = {
    first_name: firstName(recipient?.name),
    event_title: event.title,
    event_date: formatEventDateTime(event.startsAt),
    venue: event.venue,
    rsvp_deadline: formatDate(event.rsvpDeadline),
  };
  return template.replace(/\{(first_name|event_title|event_date|venue|rsvp_deadline)\}/g, (match, key) => values[key] ?? match);
}

function wasRecentlyReminded(recipient, now = Date.now()) {
  if (!recipient.lastRemindedAt) return false;
  const remindedAt = new Date(recipient.lastRemindedAt).getTime();
  const age = now - remindedAt;
  return Number.isFinite(remindedAt) && age >= 0 && age < 24 * 60 * 60 * 1000;
}

function timeAgo(value) {
  const minutes = Math.max(1, Math.floor((Date.now() - new Date(value).getTime()) / 60_000));
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function deadlineState(deadline) {
  const end = new Date(`${deadline}T23:59:59`).getTime();
  const remaining = end - Date.now();
  return {
    passed: remaining < 0,
    days: Math.max(0, Math.ceil(remaining / (24 * 60 * 60 * 1000))),
  };
}

function RecipientRow({ recipient, checked, onToggle, checkboxRef, disabled }) {
  const initials = recipient.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();
  const remindedLabel = recipient.reminderCount > 0 && recipient.lastRemindedAt
    ? `Reminded ${timeAgo(recipient.lastRemindedAt)} · ${recipient.reminderCount} ${recipient.reminderCount === 1 ? "reminder" : "reminders"}`
    : "No reminders sent";
  return <label className="rwr-recipient-row">
    <input ref={checkboxRef} type="checkbox" checked={checked} onChange={() => onToggle(recipient.id)} disabled={disabled} />
    <span className="rwr-avatar" aria-hidden="true">{initials}</span>
    <span className="rwr-recipient-info">
      <strong>{recipient.name}</strong>
      <small>Level {recipient.level} · Verified {formatDate(recipient.verifiedAt)}</small>
      <small>Invited {formatDateTime(recipient.invitedAt)} · {remindedLabel}</small>
    </span>
  </label>;
}

export default function GalloonerReminderModal({ recipients, event, initialRecipientIds = null, returnFocusRef, onClose, onSend }) {
  const [selectedIds, setSelectedIds] = useState(() => {
    if (initialRecipientIds) return initialRecipientIds;
    return recipients.filter((recipient) => !wasRecentlyReminded(recipient)).map((recipient) => recipient.id);
  });
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState(reminderTemplate);
  const [channels, setChannels] = useState(["in_app"]);
  const [isSending, setIsSending] = useState(false);
  const [deadline, setDeadline] = useState(() => deadlineState(event.rsvpDeadline));
  const [error, setError] = useState("");
  const dialogRef = useRef(null);
  const firstCheckboxRef = useRef(null);
  const cancelButtonRef = useRef(null);
  const closeRequestRef = useRef(onClose);

  const validIds = useMemo(() => new Set(recipients.map((recipient) => recipient.id)), [recipients]);
  const activeSelectedIds = selectedIds.filter((id) => validIds.has(id));
  const selectedRecipients = recipients.filter((recipient) => activeSelectedIds.includes(recipient.id));
  const firstSelected = selectedRecipients[0];
  const previewMessage = firstSelected ? fillTemplate(message, firstSelected, event) : "Select a recipient to preview the personalized reminder.";
  const filteredRecipients = useMemo(() => {
    const query = search.trim().toLowerCase();
    return recipients.filter((recipient) => !query || recipient.name.toLowerCase().includes(query));
  }, [recipients, search]);
  const allVisibleSelected = filteredRecipients.length > 0 && filteredRecipients.every((recipient) => activeSelectedIds.includes(recipient.id));
  const canSend = activeSelectedIds.length > 0 && message.trim().length > 0 && channels.length > 0 && !deadline.passed && !isSending;

  useEffect(() => {
    const updateDeadline = () => setDeadline(deadlineState(event.rsvpDeadline));
    const interval = window.setInterval(updateDeadline, 60_000);
    return () => window.clearInterval(interval);
  }, [event.rsvpDeadline]);

  const requestClose = useCallback(() => {
    if (isSending) return;
    if (message !== reminderTemplate && !window.confirm("Discard changes?")) return;
    onClose();
  }, [isSending, message, onClose]);

  useEffect(() => {
    closeRequestRef.current = requestClose;
  }, [requestClose]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const returnTarget = returnFocusRef?.current;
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
        'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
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
      if (returnTarget instanceof HTMLElement && returnTarget.isConnected) returnTarget.focus();
    };
  }, [recipients.length, returnFocusRef]);

  const toggleRecipient = (id) => {
    setSelectedIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
    setError("");
  };

  const toggleAll = () => {
    const visibleIds = filteredRecipients.map((recipient) => recipient.id);
    setSelectedIds((current) => allVisibleSelected
      ? current.filter((id) => !visibleIds.includes(id))
      : [...new Set([...current, ...visibleIds])]);
  };

  const toggleChannel = (channel) => {
    setChannels((current) => current.includes(channel) ? current.filter((item) => item !== channel) : [...current, channel]);
  };

  const submit = async () => {
    if (!canSend) return;
    setIsSending(true);
    setError("");
    try {
      await onSend(activeSelectedIds, message, channels);
      onClose();
    } catch {
      setError("We couldn't send the reminders. Please check the recipients and retry.");
    } finally {
      setIsSending(false);
    }
  };

  return <div className="rwr-backdrop" onMouseDown={(event) => {
    if (event.target === event.currentTarget) closeRequestRef.current();
  }}>
    <section className="rwr-dialog" ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="rwr-title" aria-describedby="rwr-description">
      <header className="rwr-header">
        <span className="rwr-calendar-tile" aria-hidden="true"><FiSend /></span>
        <div><h2 id="rwr-title">Send reminder</h2><p id="rwr-description">Follow up with invited Gallooners who have not responded.</p></div>
        <button className="rwr-close" type="button" aria-label="Close reminder dialog" disabled={isSending} onClick={requestClose}><FiX /></button>
      </header>

      <div className="rwr-scroll-area">
        <section className={`rwr-deadline${deadline.passed ? " is-passed" : deadline.days <= 3 ? " is-soon" : ""}`} aria-live="polite">
          <FiClock aria-hidden="true" />
          <span><strong>{deadline.passed ? "RSVP deadline has passed" : `RSVP deadline: ${formatDate(event.rsvpDeadline)}`}</strong><small>{deadline.passed ? "Reminders are disabled after the deadline." : `${deadline.days} ${deadline.days === 1 ? "day" : "days"} remaining`}</small></span>
        </section>

        <section className="rwr-event-summary" aria-label="Event details">
          <strong>{event.title}</strong>
          <p><FiCalendar aria-hidden="true" />{formatEventDateTime(event.startsAt)}</p>
          <p><FiMapPin aria-hidden="true" />{event.venue}</p>
        </section>

        <section className="rwr-section" aria-labelledby="rwr-recipients-heading">
          <div className="rwr-section-heading">
            <h3 id="rwr-recipients-heading">Pending responses <span>{activeSelectedIds.length} of {recipients.length} selected</span></h3>
            {recipients.length > 0 && <label className="rwr-select-all"><input type="checkbox" checked={allVisibleSelected} onChange={toggleAll} disabled={isSending} />Select all</label>}
          </div>
          {recipients.length === 0 ? <div className="rwr-empty-state">There are no pending invited Gallooners to remind.</div> : <>
            {recipients.length > 5 && <label className="rwr-search"><FiSearch aria-hidden="true" /><input type="search" placeholder="Search Gallooner" value={search} onChange={(event) => setSearch(event.target.value)} disabled={isSending} /></label>}
            <div className="rwr-recipient-list">
              {filteredRecipients.length ? filteredRecipients.map((recipient, index) => <RecipientRow
                key={recipient.id}
                recipient={recipient}
                checked={activeSelectedIds.includes(recipient.id)}
                onToggle={toggleRecipient}
                checkboxRef={index === 0 ? firstCheckboxRef : undefined}
                disabled={isSending}
              />) : <div className="rwr-no-results">No Gallooners match your search.</div>}
            </div>
          </>}
        </section>

        <section className="rwr-section" aria-labelledby="rwr-message-heading">
          <div className="rwr-section-heading"><h3 id="rwr-message-heading">Reminder message</h3><button className="rwr-reset" type="button" onClick={() => { setMessage(reminderTemplate); setError(""); }} disabled={isSending}>Reset template</button></div>
          <textarea aria-label="Reminder message" value={message} onChange={(event) => { setMessage(event.target.value); setError(""); }} disabled={isSending} rows={4} />
          <div className="rwr-message-meta"><span>{message.length} characters</span><span>Personalized for the first selected recipient</span></div>
          <div className="rwr-preview"><span>Preview{firstSelected ? ` for ${firstSelected.name}` : ""}</span><p>{previewMessage}</p></div>
        </section>

        <section className="rwr-section" aria-labelledby="rwr-channel-heading">
          <h3 id="rwr-channel-heading">Delivery channels <small>Selections are for this local preview only.</small></h3>
          <div className="rwr-channels">{[
            { id: "in_app", label: "In-app notification" },
            { id: "email", label: "Email" },
            { id: "sms", label: "SMS" },
          ].map((channel) => <label key={channel.id}><input type="checkbox" checked={channels.includes(channel.id)} onChange={() => toggleChannel(channel.id)} disabled={isSending} />{channel.label}</label>)}</div>
        </section>

        {deadline.passed && <p className="rwr-deadline-note">Reminders cannot be sent after the RSVP deadline.</p>}
        {error && <div className="rwr-error" role="alert"><span>{error}</span><button type="button" onClick={submit} disabled={isSending}>Retry</button></div>}
      </div>

      <footer className="rwr-footer">
        <button type="button" className="rwr-cancel" ref={cancelButtonRef} onClick={requestClose} disabled={isSending}>Cancel</button>
        <button type="button" className="rwr-send" onClick={submit} disabled={!canSend}>{isSending ? "Sending..." : `Send reminder (${activeSelectedIds.length})`}</button>
      </footer>
    </section>
  </div>;
}
