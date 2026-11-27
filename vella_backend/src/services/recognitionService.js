// Gallooner recognition event: one current event, invitations, reminders and
// RSVP tracking (Web Rewards & Leaderboard guide §4.3). Delivery is in-app.

const { db, FieldValue } = require("../config/firebase");
const { buildFullName } = require("../helpers/nameHelpers");
const { titleCase, fillTemplate } = require("../helpers/rewardRules");
const { notifyUser } = require("./notificationService");
const { httpError, loadDonorDocs } = require("./rewardsService");

const events = () => db.collection("recognitionEvents");
const invitationsOf = (eventId) => events().doc(eventId).collection("invitations");

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/;

// Event times are entered as Philippine local time without an offset.
const manilaTime = (localDateTime) => new Date(`${localDateTime}+08:00`).getTime();
const deadlinePassed = (event) => manilaTime(`${event.rsvpDeadline}T23:59:59`) < Date.now();

const cleanEventFields = (input, { partial }) => {
    const out = {};
    const check = (key, test, message) => {
        if (input[key] === undefined) {
            if (!partial) throw httpError(400, message);
            return;
        }
        const value = typeof input[key] === "string" ? input[key].trim() : input[key];
        if (!test(value)) throw httpError(400, message);
        out[key] = value;
    };
    check("title", (v) => typeof v === "string" && v.length > 0 && v.length <= 80, "Enter an event title (80 characters max).");
    check("startsAt", (v) => typeof v === "string" && DATE_TIME.test(v), "Enter a valid event date and time.");
    check("venue", (v) => typeof v === "string" && v.length > 0 && v.length <= 120, "Enter a venue (120 characters max).");
    check("rsvpDeadline", (v) => typeof v === "string" && DATE.test(v), "Enter a valid RSVP deadline.");
    return out;
};

const validateSchedule = (event) => {
    if (manilaTime(event.startsAt) <= Date.now()) {
        throw httpError(400, "Event date and time must be in the future.");
    }
    if (manilaTime(`${event.rsvpDeadline}T23:59:59`) >= manilaTime(event.startsAt)) {
        throw httpError(400, "RSVP deadline must be before the event starts.");
    }
};

const cleanMessage = (message) => {
    if (typeof message !== "string" || !message.trim() || message.length > 1000) {
        throw httpError(400, "Enter a message (1,000 characters max).");
    }
    return message.trim();
};

const cleanUids = (uids) => {
    if (!Array.isArray(uids) || uids.length === 0 || uids.length > 500) {
        throw httpError(400, "Choose at least one recipient.");
    }
    return [...new Set(uids.map(String))];
};

const staffName = async (uid) => {
    const doc = await db.collection("users").doc(uid).get();
    return titleCase(buildFullName(doc.data()?.profile)) || "MBD Team";
};

// Latest event that has not started yet, or null.
const getCurrentEvent = async () => {
    const snapshot = await events().orderBy("createdAt", "desc").limit(1).get();
    if (snapshot.empty) return null;
    const doc = snapshot.docs[0];
    const event = { id: doc.id, ...doc.data() };
    if (manilaTime(event.startsAt) <= Date.now()) return null;
    return {
        id: event.id,
        title: event.title,
        startsAt: event.startsAt,
        venue: event.venue,
        rsvpDeadline: event.rsvpDeadline,
        updatedAt: event.updatedAt ?? null,
    };
};

const loadEvent = async (eventId) => {
    const doc = await events().doc(String(eventId)).get();
    if (!doc.exists) throw httpError(404, "Recognition event not found.");
    return { id: doc.id, ...doc.data() };
};

const templateValues = (donor, event) => {
    const [date, time = ""] = event.startsAt.split("T");
    return {
        firstName: titleCase(donor.profile?.firstName) || "there",
        eventTitle: event.title,
        eventDate: date,
        date,
        time: time.slice(0, 5),
        venue: event.venue,
        rsvpDeadline: event.rsvpDeadline,
    };
};

const notifyAll = (donors, event, message, type, title) => {
    donors.forEach((donor) => {
        void notifyUser(donor.uid, {
            type,
            title,
            message: fillTemplate(message, templateValues(donor, event)),
            refs: { eventId: event.id },
        }).catch(() => {});
    });
};

// Verified Gallooners merged with their invitation to the current event.
const getRecognition = async () => {
    const [event, donors] = await Promise.all([getCurrentEvent(), loadDonorDocs()]);
    const invitations = {};
    if (event) {
        const snapshot = await invitationsOf(event.id).get();
        snapshot.forEach((doc) => { invitations[doc.id] = doc.data(); });
    }

    const gallooners = donors
        .filter((d) => d.gallooner?.verifiedAt)
        .map((d) => {
            const invitation = invitations[d.uid];
            return {
                id: d.uid,
                name: titleCase(buildFullName(d.profile)),
                level: d.rewards?.level ?? 1,
                verifiedAt: d.gallooner.verifiedAt.slice(0, 10),
                invited: Boolean(invitation),
                invitedAt: invitation?.invitedAt ?? null,
                rsvpStatus: invitation?.rsvpStatus ?? "not_invited",
                respondedAt: invitation?.respondedAt ?? null,
                reminderCount: invitation?.reminderCount ?? 0,
                lastRemindedAt: invitation?.lastRemindedAt ?? null,
            };
        });

    return { event, gallooners };
};

const createEvent = async (staffUid, input) => {
    if (await getCurrentEvent()) {
        throw httpError(409, "An upcoming recognition event already exists.");
    }
    const fields = cleanEventFields(input || {}, { partial: false });
    validateSchedule(fields);
    const ref = events().doc();
    await ref.set({
        ...fields,
        createdBy: staffUid,
        createdByName: await staffName(staffUid),
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: null,
    });
    return getCurrentEvent();
};

const updateEvent = async (staffUid, eventId, changes, notice = {}) => {
    const event = await loadEvent(eventId);
    const fields = cleanEventFields(changes || {}, { partial: true });
    if (!Object.keys(fields).length) throw httpError(400, "Nothing to update.");
    const next = { ...event, ...fields };
    validateSchedule(next);

    const batch = db.batch();
    batch.update(events().doc(event.id), {
        ...fields,
        updatedAt: new Date().toISOString(),
        updatedBy: staffUid,
        updatedByName: await staffName(staffUid),
    });

    if (notice.askToReconfirm === true) {
        const accepted = await invitationsOf(event.id).where("rsvpStatus", "==", "accepted").get();
        accepted.forEach((doc) => batch.update(doc.ref, { rsvpStatus: "no_response", respondedAt: null }));
    }
    await batch.commit();

    if (notice.notify === true) {
        const message = cleanMessage(notice.message);
        const uids = cleanUids(notice.recipientIds);
        const invited = await invitationsOf(event.id).get();
        const invitedIds = new Set(invited.docs.map((doc) => doc.id));
        const donors = (await loadDonorDocs()).filter((d) => uids.includes(d.uid) && invitedIds.has(d.uid));
        notifyAll(donors, next, message, "recognition_event_updated", "Recognition event updated");
    }

    return getCurrentEvent();
};

const sendInvitations = async (staffUid, eventId, uids, message) => {
    const event = await loadEvent(eventId);
    if (deadlinePassed(event)) throw httpError(400, "The RSVP deadline has passed.");
    const ids = cleanUids(uids);
    const text = cleanMessage(message);

    const donors = (await loadDonorDocs()).filter((d) => ids.includes(d.uid));
    if (donors.length !== ids.length || donors.some((d) => !d.gallooner?.verifiedAt)) {
        throw httpError(400, "Only verified Gallooners can be invited.");
    }

    const sentByName = await staffName(staffUid);
    await db.runTransaction(async (transaction) => {
        const refs = ids.map((uid) => invitationsOf(event.id).doc(uid));
        const existing = await Promise.all(refs.map((ref) => transaction.get(ref)));
        if (existing.some((doc) => doc.exists)) {
            throw httpError(409, "The recipient list changed. Please review your selections and retry.");
        }
        const invitedAt = new Date().toISOString();
        refs.forEach((ref) =>
            transaction.set(ref, {
                rsvpStatus: "no_response",
                invitedAt,
                invitedBy: staffUid,
                invitedByName: sentByName,
                respondedAt: null,
                reminderCount: 0,
                lastRemindedAt: null,
            })
        );
    });

    notifyAll(donors, event, text, "recognition_invitation", "You're invited: Gallooner recognition");
    return { sent: ids.length };
};

const sendReminders = async (staffUid, eventId, uids, message) => {
    const event = await loadEvent(eventId);
    if (deadlinePassed(event)) throw httpError(400, "The RSVP deadline has passed.");
    const ids = cleanUids(uids);
    const text = cleanMessage(message);
    const sentByName = await staffName(staffUid);

    await db.runTransaction(async (transaction) => {
        const refs = ids.map((uid) => invitationsOf(event.id).doc(uid));
        const docs = await Promise.all(refs.map((ref) => transaction.get(ref)));
        if (docs.some((doc) => !doc.exists || doc.data().rsvpStatus !== "no_response")) {
            throw httpError(409, "One or more recipients have already responded. Refresh the recipient list and retry.");
        }
        const sentAt = new Date().toISOString();
        refs.forEach((ref) =>
            transaction.update(ref, {
                reminderCount: FieldValue.increment(1),
                lastRemindedAt: sentAt,
                lastRemindedByName: sentByName,
            })
        );
    });

    const donors = (await loadDonorDocs()).filter((d) => ids.includes(d.uid));
    notifyAll(donors, event, text, "recognition_reminder", "Reminder: Gallooner recognition RSVP");
    return { sent: ids.length };
};

// Donor side: the signed-in donor's invitation to the current event.
const getMyInvitation = async (uid) => {
    const event = await getCurrentEvent();
    if (!event) return null;
    const doc = await invitationsOf(event.id).doc(uid).get();
    if (!doc.exists) return null;
    return {
        event,
        rsvpStatus: doc.data().rsvpStatus,
        respondedAt: doc.data().respondedAt ?? null,
        deadlinePassed: deadlinePassed(event),
    };
};

const respondToInvitation = async (uid, eventId, response) => {
    if (!["accepted", "declined"].includes(response)) {
        throw httpError(400, "Response must be accepted or declined.");
    }
    const event = await loadEvent(eventId);
    if (deadlinePassed(event)) throw httpError(400, "The RSVP deadline has passed.");
    const ref = invitationsOf(event.id).doc(uid);
    await db.runTransaction(async (transaction) => {
        const doc = await transaction.get(ref);
        if (!doc.exists) throw httpError(404, "You were not invited to this event.");
        transaction.update(ref, { rsvpStatus: response, respondedAt: new Date().toISOString() });
    });
    return getMyInvitation(uid);
};

module.exports = {
    getMyInvitation,
    respondToInvitation,
    getRecognition,
    createEvent,
    updateEvent,
    sendInvitations,
    sendReminders,
};
