// Educational content (SRS Module 11). The web Learn editor saves its
// records here; the mobile app reads the published ones. Records keep the
// editor's own shape; a removed record is kept as a tombstone so bundled
// content the staff deleted stays deleted.

const { db, FieldValue } = require("../config/firebase");
const { notifyAllMobileUsers } = require("./notificationService");

const collection = () => db.collection("learnContent");

const ID = /^[A-Za-z0-9_-]{1,100}$/;
const STATUSES = ["Draft", "Published", "Unpublished"];
const MAX_RECORD_CHARS = 900000; // Firestore documents are capped at 1 MiB.
// Newly published items of these types are announced to donors.
const ANNOUNCED_TYPES = ["Lesson", "Module"];

const httpError = (status, message) => Object.assign(new Error(message), { status });

const cleanRecord = (record) => {
    if (!record || typeof record !== "object" || Array.isArray(record)) {
        throw httpError(400, "Invalid content record.");
    }
    if (!ID.test(String(record.id || ""))) throw httpError(400, "Invalid content id.");
    if (typeof record.title !== "string" || record.title.length > 300) {
        throw httpError(400, "Each item needs a title (300 characters max).");
    }
    if (!STATUSES.includes(record.status)) throw httpError(400, "Invalid content status.");
    if (JSON.stringify(record).length > MAX_RECORD_CHARS) {
        throw httpError(413, `"${record.title}" is too large. Use a smaller cover image.`);
    }
    return record;
};

const listAll = async () => {
    const snapshot = await collection().get();
    return snapshot.docs.map((doc) => {
        const data = doc.data();
        return data.deleted
            ? { id: doc.id, deleted: true }
            : { ...data.record, updatedAt: data.updatedAt?.toDate?.().toISOString() ?? null };
    });
};

// Published items for donors, plus ids that are saved but not live (drafts,
// unpublished, deleted) so the app can hide its bundled copies of them.
const listPublished = async () => {
    const all = await listAll();
    const isLive = (record) => !record.deleted && record.status === "Published";
    return {
        records: all.filter(isLive),
        hiddenIds: all.filter((record) => !isLive(record)).map((record) => record.id),
    };
};

const saveChanges = async (staffUid, { upserts = [], removals = [] } = {}) => {
    if (!Array.isArray(upserts) || !Array.isArray(removals) || upserts.length + removals.length > 400) {
        throw httpError(400, "Send at most 400 changes at a time.");
    }
    const records = upserts.map(cleanRecord);
    const removed = removals.map(String);
    if (removed.some((id) => !ID.test(id))) throw httpError(400, "Invalid content id.");

    const refs = records.map((record) => collection().doc(record.id));
    const previous = refs.length ? await db.getAll(...refs) : [];

    const batch = db.batch();
    records.forEach((record, index) =>
        batch.set(refs[index], {
            record,
            deleted: false,
            updatedAt: FieldValue.serverTimestamp(),
            updatedBy: staffUid,
        })
    );
    removed.forEach((id) =>
        batch.set(collection().doc(id), {
            record: null,
            deleted: true,
            updatedAt: FieldValue.serverTimestamp(),
            updatedBy: staffUid,
        })
    );
    await batch.commit();

    const newlyPublished = records.filter((record, index) => {
        const before = previous[index]?.data()?.record;
        return (
            record.status === "Published" &&
            before?.status !== "Published" &&
            ANNOUNCED_TYPES.includes(record.type)
        );
    });
    if (newlyPublished.length) {
        void notifyAllMobileUsers({
            type: "learn_content_published",
            title: "New in Learn",
            message:
                newlyPublished.length === 1
                    ? `"${newlyPublished[0].title}" is now available in Learn.`
                    : `${newlyPublished.length} new topics are now available in Learn.`,
            refs: { contentId: newlyPublished[0].id },
        }).catch(() => {});
    }

    return { saved: records.length, removed: removed.length };
};

// A quiz may earn XP when it is published: either a quiz record, or a
// lesson whose quiz the mobile app reports under the lesson's id.
const isPublishedQuiz = async (quizId) => {
    if (!ID.test(String(quizId))) return false;
    const doc = await collection().doc(quizId).get();
    const record = doc.exists && !doc.data().deleted ? doc.data().record : null;
    return Boolean(
        record &&
            record.status === "Published" &&
            (record.type === "Quiz" || (record.type === "Lesson" && record.quiz))
    );
};

module.exports = { listAll, listPublished, saveChanges, isPublishedQuiz };
