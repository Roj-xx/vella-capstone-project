import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FiCalendar, FiX } from "react-icons/fi";

const DEFAULT_NOTICE_TEMPLATE = "Hi {firstName}, the {eventTitle} has been updated. New schedule: {date} at {time}. Venue: {venue}. Please RSVP on or before {rsvpDeadline}. If you cannot attend, you will still receive your digital certificate.";

function formatDate(value) {
  if (!value) return "Not set";
  const date = new Date(`${value.slice(0, 10)}T12:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

function formatTime(value) {
  if (!value) return "Not set";
  const [hours, minutes] = value.split(":").map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

function dateString(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function getDraft(event) {
  return {
    title: event.title || "",
    date: event.startsAt?.slice(0, 10) || "",
    time: event.startsAt?.slice(11, 16) || "",
    venue: event.venue || "",
    rsvpDeadline: event.rsvpDeadline || "",
  };
}

function validateDraft(draft) {
  const errors = {};
  const title = draft.title.trim();
  const venue = draft.venue.trim();
  const eventStart = draft.date && draft.time ? new Date(`${draft.date}T${draft.time}:00`) : null;
  const deadlineStart = draft.rsvpDeadline ? new Date(`${draft.rsvpDeadline}T00:00:00`) : null;
  const deadlineEnd = draft.rsvpDeadline ? new Date(`${draft.rsvpDeadline}T23:59:59`) : null;
  const todayStart = new Date(`${dateString(new Date())}T00:00:00`);

  if (!title) errors.title = "Enter an event title.";
  else if (title.length > 80) errors.title = "Event title must be 80 characters or fewer.";
  if (!draft.date) errors.date = "Choose an event date.";
  if (!draft.time) errors.time = "Choose an event time.";
  if (eventStart && Number.isNaN(eventStart.getTime())) errors.time = "Enter a valid event date and time.";
  else if (eventStart && eventStart.getTime() <= Date.now()) errors.date = "Event date and time must be in the future.";
  if (!venue) errors.venue = "Enter a venue.";
  else if (venue.length > 120) errors.venue = "Venue must be 120 characters or fewer.";
  if (!draft.rsvpDeadline) errors.rsvpDeadline = "Choose an RSVP deadline.";
  else if (!deadlineStart || Number.isNaN(deadlineStart.getTime())) errors.rsvpDeadline = "Enter a valid RSVP deadline.";
  else if (deadlineStart < todayStart) errors.rsvpDeadline = "RSVP deadline cannot be in the past.";
  else if (eventStart && !Number.isNaN(eventStart.getTime()) && deadlineEnd >= eventStart) errors.rsvpDeadline = "RSVP deadline must be before the event starts.";

  return errors;
}

function FieldError({ id, children }) {
  return children ? <span className="rwee-field-error" id={id} aria-live="polite">{children}</span> : null;
}

export default function GalloonerEditEventModal({ event, recipients, returnFocusRef, onClose, onSave }) {
  const [draft, setDraft] = useState(() => getDraft(event));
  const [notifyInvited, setNotifyInvited] = useState(true);
  const [message, setMessage] = useState(DEFAULT_NOTICE_TEMPLATE);
  const [channels, setChannels] = useState(["in_app"]);
  const [askToReconfirm, setAskToReconfirm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const dialogRef = useRef(null);
  const titleInputRef = useRef(null);
  const closeRequestRef = useRef(onClose);
  const submittingRef = useRef(false);

  const original = useMemo(() => getDraft(event), [event]);
  const errors = useMemo(() => validateDraft(draft), [draft]);
  const [touched, setTouched] = useState(Boolean(event.id));
  // A new event starts blank: show field errors only after the first edit.
  const shownErrors = touched ? errors : {};
  const dateTimeChanged = draft.date !== original.date || draft.time !== original.time;
  const venueChanged = draft.venue.trim() !== original.venue.trim();
  const titleChanged = draft.title.trim() !== original.title.trim();
  const deadlineChanged = draft.rsvpDeadline !== original.rsvpDeadline;
  const hasChanges = titleChanged || dateTimeChanged || venueChanged || deadlineChanged;
  const showNotification = (dateTimeChanged || venueChanged) && recipients.length > 0;
  const valid = Object.keys(errors).length === 0;
  const canSave = hasChanges && valid && !isSaving;

  const changes = useMemo(() => {
    const next = {};
    if (titleChanged) next.title = draft.title.trim();
    if (dateTimeChanged) next.startsAt = `${draft.date}T${draft.time}:00`;
    if (venueChanged) next.venue = draft.venue.trim();
    if (deadlineChanged) next.rsvpDeadline = draft.rsvpDeadline;
    return next;
  }, [dateTimeChanged, deadlineChanged, draft.date, draft.time, draft.title, draft.venue, titleChanged, venueChanged]);

  const changeSummary = useMemo(() => {
    const summary = [];
    if (titleChanged) summary.push({ label: "Title", before: original.title, after: draft.title.trim() });
    if (draft.date !== original.date) summary.push({ label: "Date", before: formatDate(original.date), after: formatDate(draft.date) });
    if (draft.time !== original.time) summary.push({ label: "Time", before: formatTime(original.time), after: formatTime(draft.time) });
    if (venueChanged) summary.push({ label: "Venue", before: original.venue, after: draft.venue.trim() });
    if (deadlineChanged) summary.push({ label: "RSVP deadline", before: formatDate(original.rsvpDeadline), after: formatDate(draft.rsvpDeadline) });
    return summary;
  }, [deadlineChanged, draft.date, draft.rsvpDeadline, draft.time, draft.title, draft.venue, original, titleChanged, venueChanged]);

  const requestClose = useCallback(() => {
    if (submittingRef.current) return;
    if (hasChanges && !window.confirm("Discard changes?")) return;
    onClose();
  }, [hasChanges, onClose]);

  closeRequestRef.current = requestClose;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const returnTarget = returnFocusRef?.current;
    document.body.style.overflow = "hidden";
    titleInputRef.current?.focus();

    const handleKeyDown = (keyEvent) => {
      if (keyEvent.key === "Escape") {
        keyEvent.preventDefault();
        closeRequestRef.current();
        return;
      }
      if (keyEvent.key !== "Tab" || !dialogRef.current) return;
      const focusable = [...dialogRef.current.querySelectorAll(
        'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
      )];
      if (!focusable.length) {
        keyEvent.preventDefault();
        dialogRef.current.focus();
      } else if (!focusable.includes(document.activeElement)) {
        keyEvent.preventDefault();
        focusable[0].focus();
      } else if (keyEvent.shiftKey && document.activeElement === focusable[0]) {
        keyEvent.preventDefault();
        focusable[focusable.length - 1].focus();
      } else if (!keyEvent.shiftKey && document.activeElement === focusable[focusable.length - 1]) {
        keyEvent.preventDefault();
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

  const updateDraft = (field, value) => {
    setDraft((current) => ({ ...current, [field]: value }));
    setTouched(true);
    setSaveError("");
  };

  const toggleChannel = (channel) => {
    setChannels((current) => current.includes(channel) ? current.filter((item) => item !== channel) : [...current, channel]);
  };

  const submit = async () => {
    if (!canSave || submittingRef.current) return;
    submittingRef.current = true;
    setIsSaving(true);
    setSaveError("");
    try {
      await onSave(changes, {
        notify: showNotification && notifyInvited,
        recipientIds: showNotification && notifyInvited ? recipients.map((recipient) => recipient.id) : [],
        message,
        channels,
        askToReconfirm: showNotification && askToReconfirm,
      });
    } catch {
      setSaveError("We couldn't save the event changes. Please retry.");
      submittingRef.current = false;
      setIsSaving(false);
    }
  };

  return <div className="rwee-backdrop" onMouseDown={(mouseEvent) => {
    if (mouseEvent.target === mouseEvent.currentTarget) requestClose();
  }}>
    <section className="rwee-dialog" ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="rwee-title" aria-describedby="rwee-description" aria-busy={isSaving}>
      <header className="rwee-header">
        <span className="rwee-calendar-tile" aria-hidden="true"><FiCalendar /></span>
        <div><h2 id="rwee-title">{event.id ? "Edit event" : "Create event"}</h2><p id="rwee-description">{event.id ? event.title : "Gallooner recognition event"}</p></div>
        <button className="rwee-close" type="button" aria-label="Close edit event dialog" onClick={requestClose} disabled={isSaving}><FiX /></button>
      </header>

      <div className="rwee-body">
        <div className="rwee-form-grid">
          <label className="rwee-field rwee-field-full" htmlFor="rwee-event-title">
            <span>Event title</span>
            <input ref={titleInputRef} id="rwee-event-title" type="text" maxLength={80} required value={draft.title} onChange={(changeEvent) => updateDraft("title", changeEvent.target.value)} disabled={isSaving} aria-invalid={Boolean(shownErrors.title)} aria-describedby={shownErrors.title ? "rwee-title-error rwee-title-count" : "rwee-title-count"} />
            <span className="rwee-field-meta"><FieldError id="rwee-title-error">{shownErrors.title}</FieldError><small id="rwee-title-count">{draft.title.length}/80</small></span>
          </label>

          <label className="rwee-field" htmlFor="rwee-event-date">
            <span>Event date</span>
            <input id="rwee-event-date" type="date" required value={draft.date} onChange={(changeEvent) => updateDraft("date", changeEvent.target.value)} disabled={isSaving} aria-invalid={Boolean(shownErrors.date)} aria-describedby={shownErrors.date ? "rwee-date-error" : undefined} />
            <FieldError id="rwee-date-error">{shownErrors.date}</FieldError>
          </label>

          <label className="rwee-field" htmlFor="rwee-event-time">
            <span>Event time</span>
            <input id="rwee-event-time" type="time" required value={draft.time} onChange={(changeEvent) => updateDraft("time", changeEvent.target.value)} disabled={isSaving} aria-invalid={Boolean(shownErrors.time)} aria-describedby={shownErrors.time ? "rwee-time-error" : undefined} />
            <FieldError id="rwee-time-error">{shownErrors.time}</FieldError>
          </label>

          <label className="rwee-field rwee-field-full" htmlFor="rwee-venue">
            <span>Venue</span>
            <input id="rwee-venue" type="text" maxLength={120} required value={draft.venue} onChange={(changeEvent) => updateDraft("venue", changeEvent.target.value)} disabled={isSaving} aria-invalid={Boolean(shownErrors.venue)} aria-describedby={shownErrors.venue ? "rwee-venue-error rwee-venue-count" : "rwee-venue-count"} />
            <span className="rwee-field-meta"><FieldError id="rwee-venue-error">{shownErrors.venue}</FieldError><small id="rwee-venue-count">{draft.venue.length}/120</small></span>
          </label>

          <label className="rwee-field rwee-field-full" htmlFor="rwee-rsvp-deadline">
            <span>RSVP deadline</span>
            <input id="rwee-rsvp-deadline" type="date" required value={draft.rsvpDeadline} onChange={(changeEvent) => updateDraft("rsvpDeadline", changeEvent.target.value)} disabled={isSaving} aria-invalid={Boolean(shownErrors.rsvpDeadline)} aria-describedby={shownErrors.rsvpDeadline ? "rwee-deadline-error" : undefined} />
            <FieldError id="rwee-deadline-error">{shownErrors.rsvpDeadline}</FieldError>
          </label>
        </div>

        {changeSummary.length > 0 && <section className="rwee-changes" aria-label="Event changes">
          <strong>Changes</strong>
          <ul>{changeSummary.map((change) => <li key={change.label}><span>{change.label}:</span> {change.before} <b aria-hidden="true">-&gt;</b> {change.after}</li>)}</ul>
        </section>}

        {showNotification && <section className="rwee-notice" aria-labelledby="rwee-notice-title">
          <label className="rwee-check rwee-notify-toggle"><input type="checkbox" checked={notifyInvited} onChange={(changeEvent) => setNotifyInvited(changeEvent.target.checked)} disabled={isSaving} /><span id="rwee-notice-title">Notify {recipients.length} invited Gallooner{recipients.length === 1 ? "" : "s"} about this change</span></label>
          <label className="rwee-field rwee-message-field" htmlFor="rwee-notice-message"><span>Update message</span><textarea id="rwee-notice-message" rows={4} value={message} onChange={(changeEvent) => setMessage(changeEvent.target.value)} disabled={isSaving || !notifyInvited} /></label>
          <div className="rwee-message-actions"><small>Template supports event details and Gallooner name placeholders.</small><button type="button" onClick={() => setMessage(DEFAULT_NOTICE_TEMPLATE)} disabled={isSaving || !notifyInvited}>Reset to default</button></div>
          <fieldset className="rwee-channel-set" disabled={isSaving || !notifyInvited}>
            <legend>Delivery channel</legend>
            <div>{[
              { id: "in_app", label: "In-app notification" },
            ].map((channel) => <label className="rwee-check" key={channel.id}><input type="checkbox" checked={channels.includes(channel.id)} onChange={() => toggleChannel(channel.id)} />{channel.label}</label>)}</div>
          </fieldset>
          <label className="rwee-check rwee-reconfirm"><input type="checkbox" checked={askToReconfirm} onChange={(changeEvent) => setAskToReconfirm(changeEvent.target.checked)} disabled={isSaving} /><span>Ask accepted Gallooners to re-confirm</span></label>
          <p className="rwee-help">If selected, accepted RSVPs will return to “No response” and their response date will be cleared.</p>
        </section>}

        {saveError && <div className="rwee-error" role="alert" aria-live="assertive"><span>{saveError}</span><button type="button" onClick={submit} disabled={isSaving}>Retry</button></div>}
      </div>

      <footer className="rwee-footer">
        <button type="button" className="rwee-cancel" onClick={requestClose} disabled={isSaving}>Cancel</button>
        <button type="button" className="rwee-save" onClick={submit} disabled={!canSave}>{isSaving ? "Saving..." : event.id ? "Save changes" : "Create event"}</button>
      </footer>
    </section>
  </div>;
}
