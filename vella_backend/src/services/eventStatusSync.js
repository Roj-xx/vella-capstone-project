const { FieldValue } = require("../config/firebase");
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

// Lazy sync: persists the effective status only when it differs from stored.
const syncEventStatus = async (docRef, data, dateField, now = new Date()) => {
    const status = effectiveStatusOf(data, dateField, now);
    if (status === data.status) return data;
    await docRef.update({ status, updatedAt: FieldValue.serverTimestamp() });
    return { ...data, status };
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
