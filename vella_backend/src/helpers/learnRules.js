// Pure Learn rules (no database), shared by the Learn and rewards services.

// Reading-library lessons bundled in the mobile app (same ids as the web
// editor's starter content). Each one ends with a quiz reported under its id.
const BUNDLED_LESSON_IDS = [
    "lesson-blood-types",
    "lesson-components",
    "lesson-donation-journey",
    "lesson-donation-safety",
    "lesson-donor-preparation",
    "lesson-why-donations",
];

// Quizzes bundled in the mobile app: the Blood basics hub, the reading
// library lessons, and the quiz at the end of each built-in Learn section.
// Quizzes published from the web Learn editor are accepted too.
const QUIZ_IDS = new Set([
    "blood-basics",
    ...BUNDLED_LESSON_IDS,
    "components",
    "blood-types",
    "donation-types",
    "preparation",
    "pathway",
    "first-donation",
]);

// Announce a lesson when it first goes live. A bundled lesson saved for the
// first time is already in the app, so it is not news.
const shouldAnnounce = (record, previous) =>
    record.type === "Lesson" &&
    record.status === "Published" &&
    previous?.status !== "Published" &&
    !(previous === undefined && BUNDLED_LESSON_IDS.includes(record.id));

module.exports = { BUNDLED_LESSON_IDS, QUIZ_IDS, shouldAnnounce };
