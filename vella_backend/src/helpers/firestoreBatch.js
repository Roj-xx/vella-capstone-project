const { db } = require("../config/firebase");

// Maliit na batch size para manatili sa loob ng Firestore request limits:
// - `in` queries: max 10 values per query.
// - `getAll` (BatchGetDocuments): chunked to be safe across SDK versions.
const BATCH_SIZE = 10;

const chunk = (items, size = BATCH_SIZE) => {
    const chunks = [];
    for (let i = 0; i < items.length; i += size) {
        chunks.push(items.slice(i, i + size));
    }
    return chunks;
};

// Kunin ang maraming documents nang sabay-sabay (mas kaunting round-trips
// kesa sunod-sunod na `.doc(id).get()`). Returns `{ docId: data }`.
const batchFetchDocs = async (collectionName, ids) => {
    const result = {};

    if (!ids || ids.length === 0) return result;

    const refChunks = chunk(ids).map((idChunk) =>
        idChunk.map((id) => db.collection(collectionName).doc(id))
    );

    const snapshots = await Promise.all(
        refChunks.map((refs) => db.getAll(...refs))
    );

    snapshots.forEach((snapshot) => {
        snapshot.forEach((doc) => {
            if (doc.exists) result[doc.id] = doc.data();
        });
    });

    return result;
};

// Query na "field in values" sa maliliit na chunks, pinatatakbo nang
// magkakasabay. Returns array of QueryDocumentSnapshot (walang partition).
const batchWhereIn = async (collectionName, field, values) => {
    const results = [];

    if (!values || values.length === 0) return results;

    const valueChunks = chunk(values);

    const snapshots = await Promise.all(
        valueChunks.map((valueChunk) =>
            db
                .collection(collectionName)
                .where(field, "in", valueChunk)
                .get()
        )
    );

    snapshots.forEach((snapshot) => {
        results.push(...snapshot.docs);
    });

    return results;
};

module.exports = {
    chunk,
    batchFetchDocs,
    batchWhereIn,
    BATCH_SIZE,
};