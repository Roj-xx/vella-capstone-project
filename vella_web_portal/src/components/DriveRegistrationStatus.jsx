import React from "react";
import { FiCheckCircle, FiAlertCircle, FiInfo, FiXCircle } from "react-icons/fi";

// --- BRAND GRADIENT (same as the admin Donation Drives page) ---
const RED_GRADIENT = "linear-gradient(135deg, #FF233D 0%, #CB001D 47%, #750000 100%)";

/**
 * Full donor-facing state matrix for a drive a person is looking at / has registered
 * for. Each key is a `state` value this component accepts.
 *
 *   join                      Upcoming, not registered            -> "Join"
 *   registered_upcoming       Upcoming, registered                -> "Joined" + Cancel
 *   registered_ongoing        Ongoing, registered                 -> "Joined" (no cancel)
 *   completed_verified        Completed, donation verified        -> "Completed" + success card
 *   completed_not_collected   Completed, blood not collected      -> "Completed" + neutral card
 *   completed_deferred        Completed, deferred after screening -> "Completed" + neutral card
 *   event_missed              Completed, user did not attend      -> "Event Missed" + attention card
 *   cancelled                 Drive was cancelled                 -> "Cancelled" + attention card
 *   postponed                 Drive was rescheduled               -> "Rescheduled" + attention card
 *   full                      Registration at capacity            -> "Slots Full" + attention card
 */
const STATE_CONFIG = {
  join: {
    button: { label: "Join", tone: "active" },
  },
  registered_upcoming: {
    button: { label: "Joined • Successfully Registered", tone: "success" },
    secondaryButton: { label: "Cancel", tone: "muted" },
  },
  registered_ongoing: {
    button: { label: "Joined • Successfully Registered", tone: "success" },
  },
  completed_verified: {
    button: { label: "Completed", tone: "success" },
    card: {
      tone: "success",
      title: "Donation Verified",
      message: "Your donation has been recorded. Total donations updated and rewards unlocked!",
    },
  },
  completed_not_collected: {
    button: { label: "Completed", tone: "success" },
    card: {
      tone: "neutral",
      title: "Blood Not Collected",
      message: "You attended the drive, but blood was not collected during this visit.",
    },
  },
  completed_deferred: {
    button: { label: "Completed", tone: "success" },
    card: {
      tone: "neutral",
      title: "Donation Deferred",
      message: "Your blood was collected but later deferred after screening.",
    },
  },
  event_missed: {
    button: { label: "Event Missed", tone: "muted" },
    card: {
      tone: "attention",
      title: "Event Missed",
      message: "You did not attend this event. Please join future drives to continue helping!",
    },
  },
  cancelled: {
    button: { label: "Cancelled", tone: "muted" },
    card: {
      tone: "attention",
      title: "Event Cancelled",
      message: "This donation drive registration was cancelled and no participation was recorded.",
    },
  },
  postponed: {
    button: { label: "Rescheduled", tone: "muted" },
    card: {
      tone: "attention",
      title: "Event Rescheduled",
      message: "This donation drive has been rescheduled to a new schedule.",
    },
  },
  full: {
    button: { label: "Slots Full", tone: "muted" },
    card: {
      tone: "attention",
      title: "Slots Full",
      message: "This donation drive has reached its maximum number of participants and is no longer accepting registrations.",
    },
  },
};

// --- BUTTON TONE STYLES ---
const BUTTON_TONES = {
  active: {
    className: "text-white font-bold shadow-md hover:opacity-95 cursor-pointer",
    style: { background: RED_GRADIENT },
  },
  success: {
    className: "bg-emerald-50 text-emerald-600 border border-emerald-100 font-bold cursor-default",
    style: undefined,
  },
  muted: {
    className: "bg-slate-100 text-slate-400 font-bold cursor-not-allowed",
    style: undefined,
  },
};

// --- INFO CARD TONE STYLES ---
const CARD_TONES = {
  success: {
    className: "bg-emerald-50 border-emerald-100 text-emerald-700",
    iconClassName: "text-emerald-500",
    Icon: FiCheckCircle,
  },
  neutral: {
    className: "bg-amber-50 border-amber-100 text-amber-700",
    iconClassName: "text-amber-500",
    Icon: FiInfo,
  },
  attention: {
    className: "bg-rose-50 border-rose-100 text-rose-600",
    iconClassName: "text-rose-500",
    Icon: FiAlertCircle,
  },
};

/**
 * Renders the Join/registration button (plus an optional secondary Cancel button and/or
 * info card) for a single drive, based on where the donor currently stands with it.
 *
 * Usage:
 *   <DriveRegistrationStatus state="join" onJoin={() => ...} />
 *   <DriveRegistrationStatus state="registered_upcoming" onCancel={() => ...} />
 *   <DriveRegistrationStatus state="completed_verified" />
 */
export default function DriveRegistrationStatus({ state, onJoin, onCancel }) {
  const config = STATE_CONFIG[state];

  if (!config) {
    return null;
  }

  const { button, secondaryButton, card } = config;
  const buttonTone = BUTTON_TONES[button.tone];
  const isActive = button.tone === "active";

  return (
    <div className="flex flex-col gap-2 w-full max-w-sm">
      <button
        type="button"
        disabled={!isActive}
        onClick={isActive ? onJoin : undefined}
        style={buttonTone.style}
        className={`w-full px-5 py-2.5 rounded-full text-sm text-center transition-all ${buttonTone.className}`}
      >
        {button.label}
      </button>

      {secondaryButton && (
        <button
          type="button"
          onClick={onCancel}
          className={`w-full px-5 py-2 rounded-full text-sm text-center transition-all ${BUTTON_TONES[secondaryButton.tone].className} hover:bg-slate-200/60 cursor-pointer`}
        >
          {secondaryButton.label}
        </button>
      )}

      {card && (
        <div className={`flex gap-2.5 px-4 py-3 rounded-xl border ${CARD_TONES[card.tone].className}`}>
          {React.createElement(CARD_TONES[card.tone].Icon, {
            className: `w-4 h-4 shrink-0 mt-0.5 ${CARD_TONES[card.tone].iconClassName}`,
          })}
          <div>
            <p className="text-xs font-bold">{card.title}</p>
            <p className="text-xs font-medium mt-0.5 leading-relaxed opacity-90">{card.message}</p>
          </div>
        </div>
      )}
    </div>
  );
}