/* eslint-disable no-console */
// One-time recovery of donor ID numbers skipped by import undos made before
// undo started freeing them. It looks for numbers below each counter that no
// donor uses, and (with --apply) marks them free so the next import reuses them.
//
// Run from vella_backend/ (dry run by default; nothing is written):
//   node -r dotenv/config scripts/recoverFreedIds.js
// Then apply it:
//   node -r dotenv/config scripts/recoverFreedIds.js --apply
//
// To free only numbers you have checked, list them (they must be real gaps):
//   node -r dotenv/config scripts/recoverFreedIds.js --donor=34 --manual=12 --apply
//
// Safety: numbers that any drive/request participant or donation record still
// refers to are never freed. The gap count is also compared with the number of
// donors removed by undo; if they differ, some gaps come from other deletions
// and --apply refuses, so you can look at them first.

const { db, FieldValue } = require("../src/config/firebase");

const apply = process.argv.includes("--apply");
const listed = (name) => {
    const arg = process.argv.find((value) => value.startsWith(`--${name}=`));
    return arg ? arg.split("=")[1].split(",").map(Number).filter(Number.isInteger) : null;
};
const onlyDonor = listed("donor");
const onlyManual = listed("manual");
const chosen = onlyDonor !== null || onlyManual !== null;
const trailing = (value) => {
    const match = /(\d+)$/.exec(String(value ?? ""));
    return match ? Number(match[1]) : null;
};

const collect = async (collection, pick) => {
    const found = new Set();
    const snapshot = await db.collection(collection).get();
    snapshot.docs.forEach((doc) => {
        const number = trailing(pick(doc));
        if (number !== null) found.add(number);
    });
    return found;
};

const gapsOf = (counter, used, referenced, alreadyFree) => {
    const gaps = [];
    for (let n = 1; n <= counter; n += 1) {
        if (!used.has(n) && !referenced.has(n) && !alreadyFree.has(n)) gaps.push(n);
    }
    return gaps;
};

async function run() {
    const donorRef = db.collection("system").doc("donorCounter");
    const manualRef = db.collection("system").doc("manualUserCounter");
    const [donorDoc, manualDoc] = await Promise.all([donorRef.get(), manualRef.get()]);
    const donorCounter = donorDoc.data().donorCounter;
    const manualCounter = manualDoc.data().manualUserCounter;

    const usedDonor = await collect("donors", (doc) => doc.data().donorId);
    const usedManual = new Set();
    (await db.collection("users").get()).docs.forEach((doc) => {
        if (/^ML-\d{4}-\d+$/.test(doc.id)) usedManual.add(trailing(doc.id));
    });

    // Numbers still referred to by history: never free these.
    const referencedDonor = new Set();
    const referencedManual = new Set();
    for (const name of ["driveParticipants", "requestParticipants"]) {
        (await db.collection(name).get()).docs.forEach((doc) => {
            const { donorId, donorUid } = doc.data();
            if (donorId) referencedDonor.add(trailing(donorId));
            if (/^ML-/.test(donorUid || "")) referencedManual.add(trailing(donorUid));
        });
    }
    (await db.collection("donationRecords").get()).docs.forEach((doc) => {
        const { donorUid } = doc.data();
        if (/^ML-/.test(donorUid || "")) referencedManual.add(trailing(donorUid));
    });

    const gapsDonor = gapsOf(donorCounter, usedDonor, referencedDonor, new Set(donorDoc.data().releasedNumbers || []));
    const gapsManual = gapsOf(manualCounter, usedManual, referencedManual, new Set(manualDoc.data().releasedNumbers || []));

    let undone = 0;
    (await db.collection("donorImports").get()).docs.forEach((doc) => {
        undone += doc.data().undoneCount || 0;
    });
    const freedBefore = (donorDoc.data().releasedNumbers || []).length;

    console.log(`VL counter ${donorCounter}, ${usedDonor.size} in use. Free numbers: ${gapsDonor.join(", ") || "none"}`);
    console.log(`ML counter ${manualCounter}, ${usedManual.size} in use. Free numbers: ${gapsManual.join(", ") || "none"}`);
    console.log(`Donors removed by undo so far: ${undone} (${freedBefore} already freed automatically).`);

    if (chosen) {
        const notGaps = [
            ...(onlyDonor || []).filter((n) => !gapsDonor.includes(n)).map((n) => `VL ${n}`),
            ...(onlyManual || []).filter((n) => !gapsManual.includes(n)).map((n) => `ML ${n}`),
        ];
        if (notGaps.length) {
            console.log(`Not free gaps (in use, referenced or already free): ${notGaps.join(", ")}. Nothing changed.`);
            return;
        }
        console.log(`Chosen to free: VL ${(onlyDonor || []).join(", ") || "none"}; ML ${(onlyManual || []).join(", ") || "none"}.`);
        if (!apply) {
            console.log("Dry run only. Re-run with --apply to free them.");
            return;
        }
        if (onlyDonor?.length) await donorRef.update({ releasedNumbers: FieldValue.arrayUnion(...onlyDonor) });
        if (onlyManual?.length) await manualRef.update({ releasedNumbers: FieldValue.arrayUnion(...onlyManual) });
        console.log("Done. The next import will reuse these numbers.");
        return;
    }

    const expected = Math.max(0, undone - freedBefore);
    const matches = gapsDonor.length <= expected && gapsManual.length <= expected;
    if (!matches) {
        console.log(
            "The number of gaps is larger than the number of undone donors, so some gaps come from other deletions."
        );
    }

    if (!apply) {
        console.log("Dry run only. Review the numbers above, then re-run with --apply to free them.");
        return;
    }
    if (!matches) {
        console.log("Not applied: check the extra gaps first.");
        return;
    }
    if (gapsDonor.length) await donorRef.update({ releasedNumbers: FieldValue.arrayUnion(...gapsDonor) });
    if (gapsManual.length) await manualRef.update({ releasedNumbers: FieldValue.arrayUnion(...gapsManual) });
    console.log("Done. The next import will reuse these numbers.");
}

run()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("Failed:", error);
        process.exit(1);
    });
