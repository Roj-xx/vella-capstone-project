const { db, FieldValue } = require("../config/firebase");
const { DRIVE_STATUS } = require("../constants/enums");
const { computeEffectiveStatus, todayManila } = require("../helpers/eventStatus");

const fail = (message) =>
    Object.assign(new Error(message), { statusCode: 400 });

// Effective (time-derived) status of a drive/request document's data.
const effectiveStatusOf = (data, dateField, now = new Date()) =>
    computeEffectiveStatus(
        {
            status: data.status,
            date: data[dateField],
            startTime: data.startTime,
            endTime: data.endTime,
        },
        now
    );

const AUTO = [DRIVE_STATUS.UPCOMING, DRIVE_STATUS.RESCHEDULED, DRIVE_STATUS.ONGOING];

// Lazy sync: persists the effective status only when it differs from stored.
// The write re-reads in a transaction so a concurrent cancel/complete is never
// overwritten by a stale auto-computed status.
const syncEventStatus = async (docRef, data, dateField, now = new Date()) => {
    if (effectiveStatusOf(data, dateField, now) === data.status) return data;
    return db.runTransaction(async (tx) => {
        const snap = await tx.get(docRef);
        const fresh = snap.data();
        if (!AUTO.includes(fresh.status)) return fresh;
        const status = effectiveStatusOf(fresh, dateField, now);
        if (status === fresh.status) return fresh;
        tx.update(docRef, { status, updatedAt: FieldValue.serverTimestamp() });
        return { ...fresh, status };
    });
};

const assertAttendanceAllowed = (status) => {
    if (![DRIVE_STATUS.ONGOING, DRIVE_STATUS.PROCESSING].includes(status)) {
        throw fail("Attendance can only be recorded while the event is ongoing or processing.");
    }
};

const assertCanPostpone = (status) => {
    if (
        [DRIVE_STATUS.COMPLETED, DRIVE_STATUS.CANCELLED, DRIVE_STATUS.PROCESSING].includes(status)
    ) {
        throw fail(`A ${status} event cannot be rescheduled.`);
    }
};

const assertDateNotPast = (dateStr, now = new Date()) => {
    if (dateStr < todayManila(now)) throw fail("The date cannot be in the past.");
};

module.exports = {
    effectiveStatusOf,
    syncEventStatus,
    assertAttendanceAllowed,
    assertCanPostpone,
    assertDateNotPast,
};
