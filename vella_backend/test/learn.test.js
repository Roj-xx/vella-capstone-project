const test = require("node:test");
const assert = require("node:assert");
const { QUIZ_IDS, shouldAnnounce } = require("../src/helpers/learnRules");

const lesson = (id, status = "Published") => ({ id, type: "Lesson", status });

test("first save of a bundled lesson is not announced", () => {
    assert.strictEqual(shouldAnnounce(lesson("lesson-components"), undefined), false);
});

test("a new lesson going live is announced once", () => {
    assert.strictEqual(shouldAnnounce(lesson("new-lesson"), undefined), true);
    assert.strictEqual(shouldAnnounce(lesson("new-lesson"), lesson("new-lesson", "Draft")), true);
    assert.strictEqual(shouldAnnounce(lesson("new-lesson"), lesson("new-lesson")), false);
});

test("drafts, modules and quizzes are not announced", () => {
    assert.strictEqual(shouldAnnounce(lesson("new-lesson", "Draft"), undefined), false);
    assert.strictEqual(shouldAnnounce({ id: "m0", type: "Module", status: "Published" }, undefined), false);
    assert.strictEqual(shouldAnnounce({ id: "q", type: "Quiz", status: "Published" }, undefined), false);
});

test("built-in section quizzes earn XP", () => {
    for (const id of ["components", "blood-types", "donation-types", "preparation", "pathway", "first-donation"]) {
        assert.ok(QUIZ_IDS.has(id), id);
    }
    assert.ok(!QUIZ_IDS.has("eligibility"));
});
