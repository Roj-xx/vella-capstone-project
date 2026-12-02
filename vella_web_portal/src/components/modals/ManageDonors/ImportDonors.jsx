import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { FiX, FiUpload, FiDownload, FiCheckCircle, FiAlertCircle, FiClock } from "react-icons/fi";
import api from "../../../services/api";
import { downloadExcel } from "../../../lib/exportUtils";
import {
  IMPORT_CHUNK,
  MAX_IMPORT_ROWS,
  checkDonations,
  checkRows,
  downloadTemplate,
  readImportFile,
} from "../../../lib/donorImport";

const PREVIEW_LIMIT = 300;
const button =
  "h-11 px-5 rounded-full text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";
const primary = `${button} text-white shadow-md hover:opacity-95`;
const primaryStyle = { background: "linear-gradient(to right, #C80017 0%, #870013 51%, #6B0101 100%)" };
const secondary = `${button} bg-slate-100 text-slate-700 hover:bg-slate-200`;

// Past donations attached to each donor row: { ready, total }.
const donationCounts = (donations) => {
  const counts = new Map();
  donations.forEach((item) => {
    const count = counts.get(item.donorRowNumber) || { ready: 0, total: 0 };
    count.total += 1;
    if (!item.errors.length) count.ready += 1;
    counts.set(item.donorRowNumber, count);
  });
  return counts;
};

// One card per import run: items sharing a groupId (donors + past donations)
// become one entry; older imports without a groupId stay one entry each.
const groupHistory = (items) => {
  const entries = [];
  const byGroup = new Map();
  items.forEach((item) => {
    let entry = item.groupId ? byGroup.get(item.groupId) : null;
    if (!entry) {
      entry = { key: item.groupId || item.batchId, grouped: Boolean(item.groupId), items: [] };
      entries.push(entry);
      if (item.groupId) byGroup.set(item.groupId, entry);
    }
    entry.items.push(item);
  });
  return entries.map((entry) => {
    const sum = (donations, field) =>
      entry.items.filter((i) => (i.kind === "donations") === donations).reduce((n, i) => n + (i[field] || 0), 0);
    const first = entry.items[0];
    return {
      ...entry,
      fileName: first.fileName, createdAt: first.createdAt, createdByName: first.createdByName,
      donors: sum(false, "importedCount"), donations: sum(true, "importedCount"),
      donorsLeft: sum(false, "remaining"), donationsLeft: sum(true, "remaining"),
      remaining: entry.items.reduce((n, i) => n + (i.remaining || 0), 0),
      undone: entry.items.every((i) => i.undoneAt),
      // Past donations are undone first, then the donors.
      batchIds: [...entry.items].sort((a, b) => (b.kind === "donations") - (a.kind === "donations")).map((i) => i.batchId),
    };
  });
};

const messageOf = (error, fallback) => error?.response?.data?.message || error?.message || fallback;

// Staff import of donors from an Excel/CSV file: template, preview, import, undo.
const whenText = (iso) =>
  iso
    ? new Date(iso).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" })
    : "Date not recorded";

export default function ImportDonorsModal({ isOpen, onClose, onImported, onDonorsChanged }) {
  const inputRef = useRef(null);
  const [step, setStep] = useState("choose"); // choose | preview | importing | done | history
  const [fileName, setFileName] = useState("");
  const [checked, setChecked] = useState([]);
  const [donationsChecked, setDonationsChecked] = useState([]); // past donations from the "Donations" sheet
  const [error, setError] = useState("");
  const [progress, setProgress] = useState(0);
  // { batchId, imported, skipped, donationBatchId, donationsImported, donationSkipped, failure }
  const [result, setResult] = useState(null);
  const [undo, setUndo] = useState({ asking: false, busy: false, outcome: null });
  const [preparing, setPreparing] = useState(false);
  const [authorized, setAuthorized] = useState(false); // staff confirmed they may import this data
  const [history, setHistory] = useState({ loading: false, error: "", items: [] });
  const [historyUndo, setHistoryUndo] = useState({ batchId: null, asking: false, busy: false, note: "" });
  const changedRef = useRef(false); // an earlier import was undone: the donor list needs a refresh

  if (!isOpen) return null;

  const ready = checked.filter((item) => !item.errors.length);
  const problems = checked.filter((item) => item.errors.length);
  const readyDonations = donationsChecked.filter((item) => !item.errors.length);
  const donationProblems = donationsChecked.filter((item) => item.errors.length);
  const importLabel = [
    ready.length && `${ready.length} donor${ready.length === 1 ? "" : "s"}`,
    readyDonations.length && `${readyDonations.length} past donation${readyDonations.length === 1 ? "" : "s"}`,
  ].filter(Boolean).join(" and ");

  const totalReady = ready.length + readyDonations.length;
  const counts = donationCounts(donationsChecked);

  const close = () => {
    if (step === "importing" || undo.busy) return;
    if (result?.imported) onImported?.(result.imported);
    else if (changedRef.current || result?.donationsImported) onDonorsChanged?.();
    onClose();
  };

  // Building the dropdown lists for the whole country takes a few seconds.
  const getTemplate = async () => {
    setPreparing(true);
    setError("");
    try {
      await downloadTemplate();
    } catch {
      setError("The template could not be created. Please try again.");
    } finally {
      setPreparing(false);
    }
  };

  const chooseFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    try {
      const { rows, donations } = await readImportFile(file);
      setFileName(file.name);
      const checkedDonors = checkRows(rows, donations);
      setChecked(checkedDonors);
      setDonationsChecked(checkDonations(donations, checkedDonors));
      setAuthorized(false);
      setStep("preview");
    } catch (readError) {
      setError(readError.message || "That file could not be read.");
    }
  };

  const runImport = async () => {
    const batchId = crypto.randomUUID();
    const donationBatchId = crypto.randomUUID();
    const groupId = crypto.randomUUID(); // ties the donors batch and the donations batch together
    const outcome = {
      batchId, imported: 0, skipped: [],
      donationBatchId, donationsImported: 0, donationSkipped: [],
      failure: "",
    };
    let done = 0;
    setStep("importing");
    setProgress(0);
    // Sends items in chunks; progress counts the donors and the donations together.
    const send = async (path, id, items, imported, skipped) => {
      for (let start = 0; start < items.length; start += IMPORT_CHUNK) {
        const chunk = items.slice(start, start + IMPORT_CHUNK);
        const response = await api.post(path, { batchId: id, groupId, fileName, rows: chunk.map((item) => item.row) });
        const data = response.data?.data || {};
        imported(data.imported?.length || 0);
        skipped.push(...(data.skipped || []));
        done += chunk.length;
        setProgress(done);
      }
    };
    try {
      await send("/donor-applications/import", batchId, ready, (n) => (outcome.imported += n), outcome.skipped);
    } catch (importError) {
      outcome.failure = messageOf(importError, "The import stopped unexpectedly.");
      if (readyDonations.length) outcome.failure += " The past donations were not imported.";
    }
    // Past donations point at donors, so they only go in after the donors part worked.
    if (!outcome.failure && readyDonations.length) {
      try {
        await send(
          "/donor-applications/import-donations", donationBatchId, readyDonations,
          (n) => (outcome.donationsImported += n), outcome.donationSkipped
        );
      } catch (importError) {
        outcome.failure = `Past donations: ${messageOf(importError, "The import stopped unexpectedly.")}`;
      }
    }
    setResult(outcome);
    setUndo({ asking: false, busy: false, outcome: null });
    setStep("done");
  };

  const runUndo = async () => {
    setUndo({ asking: false, busy: true, outcome: null });
    const out = { removed: 0, kept: 0, donationsRemoved: 0, donationsKept: 0 };
    try {
      // Donations first: donors that still have donation records are kept by the server.
      if (result.donationsImported > 0) {
        const response = await api.post("/donor-applications/import/undo", { batchId: result.donationBatchId });
        const data = response.data?.data || {};
        out.donationsRemoved = data.deleted || 0;
        out.donationsKept = data.kept?.length || 0;
        setResult((current) => ({ ...current, donationsImported: Math.max(0, current.donationsImported - out.donationsRemoved) }));
      }
      if (result.imported > 0) {
        const response = await api.post("/donor-applications/import/undo", { batchId: result.batchId });
        const data = response.data?.data || {};
        out.removed = data.deleted || 0;
        out.kept = data.kept?.length || 0;
        setResult((current) => ({ ...current, imported: Math.max(0, current.imported - out.removed) }));
      }
      setUndo({ asking: false, busy: false, outcome: out });
    } catch (undoError) {
      setUndo({ asking: false, busy: false, outcome: { error: messageOf(undoError, "Could not undo the import.") } });
    }
  };

  const openHistory = async () => {
    setStep("history");
    setHistoryUndo({ batchId: null, asking: false, busy: false, note: "" });
    setHistory({ loading: true, error: "", items: [] });
    try {
      const response = await api.get("/donor-applications/imports");
      setHistory({ loading: false, error: "", items: response.data?.data || [] });
    } catch (loadError) {
      setHistory({ loading: false, error: messageOf(loadError, "Could not load the import history."), items: [] });
    }
  };

  const undoFromHistory = async (entry) => {
    const batchId = entry.key;
    setHistoryUndo({ batchId, asking: false, busy: true, note: "" });
    try {
      let removed = 0;
      let kept = 0;
      for (const id of entry.batchIds) {
        const response = await api.post("/donor-applications/import/undo", { batchId: id });
        const data = response.data?.data || {};
        removed += data.deleted || 0;
        kept += data.kept?.length || 0;
      }
      changedRef.current = true;
      setHistoryUndo({
        batchId,
        asking: false,
        busy: false,
        note: `${removed} removed${kept ? `, ${kept} kept because they linked an app account or have activity` : ""}.`,
      });
      const refreshed = await api.get("/donor-applications/imports");
      setHistory({ loading: false, error: "", items: refreshed.data?.data || [] });
    } catch (undoError) {
      setHistoryUndo({ batchId, asking: false, busy: false, note: messageOf(undoError, "Could not undo the import.") });
    }
  };

  const downloadSkipped = () => {
    const rows = skippedRows.map((item) => [item.sheet, item.rowNumber, item.name, item.reason]);
    downloadExcel({
      fileName: "vella-donor-import-skipped.xlsx",
      sheetName: "Skipped",
      headers: ["Sheet", "Row", "Name", "Reason"],
      rows,
    });
  };

  // Rows with errors plus rows the server skipped, from both sheets.
  const skippedRows = [
    ...problems.map((item) => ({ sheet: "Donors", rowNumber: item.rowNumber, name: item.name, reason: item.errors.join(" ") })),
    ...(result?.skipped || []).map((item) => ({
      sheet: "Donors",
      rowNumber: item.rowNumber,
      name: checked.find((row) => row.rowNumber === item.rowNumber)?.name || "—",
      reason:
        item.reason === "Donor already exists." && donationCounts(donationsChecked).get(item.rowNumber)?.ready
          ? "Already in the system. Their past donations were still added."
          : item.reason,
    })),
    ...donationProblems.map((item) => ({ sheet: "Donations", rowNumber: item.rowNumber, name: item.label, reason: item.errors.join(" ") })),
    ...(result?.donationSkipped || []).map((item) => ({
      sheet: "Donations",
      rowNumber: item.rowNumber,
      name: donationsChecked.find((row) => row.rowNumber === item.rowNumber)?.label || "—",
      reason: item.reason,
    })),
  ].sort((a, b) => (a.sheet === b.sheet ? a.rowNumber - b.rowNumber : a.sheet < b.sheet ? -1 : 1));
  const skippedCount = skippedRows.length;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-800">Import donors</h2>
            <p className="text-xs text-slate-500 font-medium">Add many donors at once from an Excel or CSV file.</p>
          </div>
          <button onClick={close} aria-label="Close" className="p-2 rounded-full hover:bg-slate-100 cursor-pointer">
            <FiX />
          </button>
        </div>

        <div className="px-6 py-5 overflow-y-auto flex-1 text-sm text-slate-600">
          {step === "choose" && (
            <div className="space-y-4">
              <ol className="list-decimal pl-5 space-y-1.5">
                <li>Download the template and fill in one donor per row. Most columns are dropdowns, so you pick values instead of typing them.</li>
                <li>Optional: add a donor&apos;s past donations in the Donation date, Place and Note columns. Put extra donations on the rows right below the donor, leaving the donor columns blank.</li>
                <li>Upload the file (.xlsx, .xls or .csv, up to {MAX_IMPORT_ROWS} rows and 5 MB).</li>
                <li>Review the preview. Nothing is saved until you click Import.</li>
              </ol>
              <p className="text-xs text-slate-500">
                Donors already in the system are skipped. Imported donors can later link their app account
                with a code sent to their mobile number, and they get no event text messages until they do.
              </p>
              {error && (
                <p className="flex items-start gap-2 text-red-600 font-medium">
                  <FiAlertCircle className="mt-0.5 shrink-0" /> {error}
                </p>
              )}
              <div className="flex flex-wrap gap-3 pt-2">
                <button className={secondary} onClick={getTemplate} disabled={preparing}>
                  <FiDownload /> {preparing ? "Preparing template..." : "Download template"}
                </button>
                <button className={primary} style={primaryStyle} onClick={() => inputRef.current?.click()}>
                  <FiUpload /> Choose file
                </button>
                <button className={secondary} onClick={openHistory}>
                  <FiClock /> Import history
                </button>
                <input ref={inputRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={chooseFile} />
              </div>
            </div>
          )}

          {step === "history" && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">
                Earlier imports, newest first. Undo removes the donors from that import, except anyone who linked an
                app account or has joined a drive or request since.
              </p>
              {history.loading && <p className="py-6 text-center text-slate-500">Loading...</p>}
              {history.error && (
                <p className="flex items-start gap-2 text-red-600 font-medium">
                  <FiAlertCircle className="mt-0.5 shrink-0" /> {history.error}
                </p>
              )}
              {!history.loading && !history.error && history.items.length === 0 && (
                <p className="py-6 text-center text-slate-500">No imports yet.</p>
              )}
              {groupHistory(history.items).map((item) => {
                const mine = historyUndo.batchId === item.key;
                return (
                  <div key={item.key} className="border border-slate-200 rounded-2xl p-4 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-bold text-slate-800 break-all">
                          {item.fileName || "Untitled import"}
                          <span className="ml-2 align-middle rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                            {item.grouped ? "Donors and past donations" : item.items[0].kind === "donations" ? "Past donations" : "Donors"}
                          </span>
                        </p>
                        <p className="text-xs text-slate-500">
                          {whenText(item.createdAt)} · by {item.createdByName}
                        </p>
                        <p className="text-xs text-slate-600 mt-1">
                          {item.grouped
                            ? `${item.donors} donor${item.donors === 1 ? "" : "s"}, ${item.donations} past donation${item.donations === 1 ? "" : "s"} imported`
                            : `${item.donors + item.donations} imported`} ·{" "}
                          <span className={item.remaining ? "font-semibold" : "text-slate-400"}>
                            {item.remaining} still in the system
                          </span>
                          {item.undone && <span className="text-amber-600 font-semibold"> · undone</span>}
                        </p>
                      </div>
                      {item.remaining > 0 && !(mine && (historyUndo.asking || historyUndo.busy)) && (
                        <button
                          className={secondary}
                          disabled={historyUndo.busy}
                          onClick={() => setHistoryUndo({ batchId: item.key, asking: true, busy: false, note: "" })}
                        >
                          Undo
                        </button>
                      )}
                    </div>
                    {mine && historyUndo.asking && (
                      <div className="flex flex-wrap items-center justify-end gap-3 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                        <span className="text-xs text-amber-800 mr-auto">
                          {item.grouped
                            ? `Remove up to ${item.donorsLeft} donor${item.donorsLeft === 1 ? "" : "s"} and ${item.donationsLeft} past donation${item.donationsLeft === 1 ? "" : "s"} from this import?`
                            : `Remove up to ${item.remaining} ${item.items[0].kind === "donations" ? "past donation" : "donor"}${item.remaining === 1 ? "" : "s"} from this import?`}
                        </span>
                        <button
                          className={secondary}
                          onClick={() => setHistoryUndo({ batchId: null, asking: false, busy: false, note: "" })}
                        >
                          Keep them
                        </button>
                        <button className={primary} style={primaryStyle} onClick={() => undoFromHistory(item)}>
                          Yes, undo import
                        </button>
                      </div>
                    )}
                    {mine && historyUndo.busy && <p className="text-xs text-slate-500">Undoing...</p>}
                    {mine && historyUndo.note && <p className="text-xs text-slate-700 font-medium">{historyUndo.note}</p>}
                  </div>
                );
              })}
            </div>
          )}

          {step === "preview" && (
            <div className="space-y-4">
              <p>
                <span className="font-bold text-slate-800">{fileName}</span>
                {checked.length > 0 && (
                  <>
                    : {checked.length} {donationsChecked.length ? "donor rows" : "rows"}.{" "}
                    <span className="text-emerald-600 font-bold">{ready.length} ready</span>
                    {problems.length > 0 && <>, <span className="text-red-600 font-bold">{problems.length} with errors</span></>}.
                  </>
                )}
                {donationsChecked.length > 0 && (
                  <>
                    {checked.length > 0 ? " " : ": "}{donationsChecked.length} past donation rows.{" "}
                    <span className="text-emerald-600 font-bold">{readyDonations.length} ready</span>
                    {donationProblems.length > 0 && <>, <span className="text-red-600 font-bold">{donationProblems.length} with errors</span></>}.
                  </>
                )}
              </p>
              <p className="text-xs text-slate-500">
                Check the mobile numbers: they must be exact, because donors link their app account with them.
                A donor with only an age gets an unverified birthdate, which they confirm in the app. Dates like 03/05/1990 are read as month/day/year.
              </p>
              {problems.length + donationProblems.length > 0 && (
                <p className="text-xs text-slate-500">
                  Rows with errors are not imported. Fix them in your file and import them in a second run.
                </p>
              )}
              <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs text-slate-700 font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={authorized}
                  onChange={(event) => setAuthorized(event.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#870013] cursor-pointer"
                />
                <span>
                  I confirm I am authorized to import these donors&apos; details. They are personal information
                  protected by the Data Privacy Act.
                </span>
              </label>
              {checked.length > 0 && donationsChecked.length > 0 && <p className="font-bold text-slate-800">Donors</p>}
              {checked.length > 0 && (
              <div className="border border-slate-200 rounded-2xl overflow-hidden">
                <div className="max-h-80 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 sticky top-0">
                      <tr>
                        <th className="px-3 py-2 w-14">Row</th>
                        <th className="px-3 py-2">Name</th>
                        <th className="px-3 py-2">Birthdate</th>
                        <th className="px-3 py-2">Mobile</th>
                        <th className="px-3 py-2">Donations</th>
                        <th className="px-3 py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {checked.slice(0, PREVIEW_LIMIT).map((item) => (
                        <tr key={item.rowNumber} className="border-t border-slate-100 align-top">
                          <td className="px-3 py-2">{item.rowNumber}</td>
                          <td className="px-3 py-2 font-medium text-slate-700">{item.name}</td>
                          <td className="px-3 py-2 whitespace-nowrap">{item.row.dateOfBirth || (item.row.age ? `Age ${item.row.age} (~${item.row.placeholderDateOfBirth})` : "—")}</td>
                          <td className="px-3 py-2 whitespace-nowrap">{item.row.mobileNumber || "—"}</td>
                          <td className="px-3 py-2 whitespace-nowrap">
                            {counts.get(item.rowNumber) ? `${counts.get(item.rowNumber).ready}/${counts.get(item.rowNumber).total}` : "0"}
                          </td>
                          <td className="px-3 py-2">
                            {item.errors.length ? (
                              <span className="text-red-600">{item.errors.join(" ")}</span>
                            ) : (
                              <span className="text-emerald-600 font-semibold">Ready</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              )}
              {checked.length > PREVIEW_LIMIT && (
                <p className="text-xs text-slate-500">Showing the first {PREVIEW_LIMIT} rows. All rows are checked.</p>
              )}
              {donationsChecked.length > 0 && (
                <>
                  {checked.length > 0 && <p className="font-bold text-slate-800">Past donations</p>}
                  <div className="border border-slate-200 rounded-2xl overflow-hidden">
                    <div className="max-h-80 overflow-y-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-slate-500 sticky top-0">
                          <tr>
                            <th className="px-3 py-2 w-14">Row</th>
                            <th className="px-3 py-2">Donor</th>
                            <th className="px-3 py-2">Date</th>
                            <th className="px-3 py-2">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {donationsChecked.slice(0, PREVIEW_LIMIT).map((item) => (
                            <tr key={item.rowNumber} className="border-t border-slate-100 align-top">
                              <td className="px-3 py-2">{item.rowNumber}</td>
                              <td className="px-3 py-2 font-medium text-slate-700 whitespace-nowrap">{item.label}</td>
                              <td className="px-3 py-2 whitespace-nowrap">{item.date}</td>
                              <td className="px-3 py-2">
                                {item.errors.length ? (
                                  <span className="text-red-600">{item.errors.join(" ")}</span>
                                ) : (
                                  <span className="text-emerald-600 font-semibold">Ready</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                  {donationsChecked.length > PREVIEW_LIMIT && (
                    <p className="text-xs text-slate-500">Showing the first {PREVIEW_LIMIT} past donation rows. All rows are checked.</p>
                  )}
                </>
              )}
            </div>
          )}

          {step === "importing" && (
            <div className="py-10 text-center space-y-3">
              <p className="font-bold text-slate-800">Importing {importLabel.replace(/^\d+ /, "").replace(/ and \d+ /, " and ")}...</p>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden max-w-sm mx-auto">
                <div
                  className="h-full bg-[#870013] transition-all"
                  style={{ width: `${totalReady ? (progress / totalReady) * 100 : 0}%` }}
                />
              </div>
              <p className="text-xs text-slate-500">{progress} of {totalReady}. Keep this window open.</p>
            </div>
          )}

          {step === "done" && result && (
            <div className="space-y-4">
              <p className="flex items-start gap-2 text-base font-bold text-slate-800">
                <FiCheckCircle className="mt-1 text-emerald-600 shrink-0" />
                {result.imported} donor{result.imported === 1 ? "" : "s"} imported
                {donationsChecked.length > 0 && (
                  <>, {result.donationsImported} past donation{result.donationsImported === 1 ? "" : "s"} imported</>
                )}
                {skippedCount > 0 && <span className="text-slate-500 font-semibold">, {skippedCount} skipped</span>}
              </p>
              {result.failure && (
                <p className="flex items-start gap-2 text-red-600 font-medium">
                  <FiAlertCircle className="mt-0.5 shrink-0" />
                  The import stopped early: {result.failure} Rows imported before this are saved; you can undo
                  them below.
                </p>
              )}
              {skippedCount > 0 && (
                <div className="border border-slate-200 rounded-2xl max-h-56 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <tbody>
                      {skippedRows.map((item) => (
                        <tr key={`${item.sheet}-${item.rowNumber}-${item.reason}`} className="border-t first:border-t-0 border-slate-100">
                          <td className="px-3 py-2 w-14 whitespace-nowrap">
                            {item.sheet === "Donations" ? "Past donation, row" : "Row"} {item.rowNumber}
                          </td>
                          <td className="px-3 py-2 text-slate-600">{item.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {undo.outcome?.error && <p className="text-red-600 font-medium">{undo.outcome.error}</p>}
              {undo.outcome && !undo.outcome.error && (
                <p className="text-slate-700 font-medium">
                  Undo finished: {undo.outcome.removed} removed
                  {undo.outcome.kept > 0 && `, ${undo.outcome.kept} kept because they linked an app account or have activity`}
                  {donationsChecked.length > 0 &&
                    `; ${undo.outcome.donationsRemoved} past donation${undo.outcome.donationsRemoved === 1 ? "" : "s"} removed${
                      undo.outcome.donationsKept > 0 ? `, ${undo.outcome.donationsKept} kept` : ""
                    }`}.
                </p>
              )}
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-slate-100 flex flex-wrap items-center justify-end gap-3">
          {step === "choose" && <button className={secondary} onClick={close}>Cancel</button>}
          {step === "history" && (
            <>
              <button className={secondary} disabled={historyUndo.busy} onClick={() => setStep("choose")}>Back</button>
              <button className={secondary} disabled={historyUndo.busy} onClick={close}>Close</button>
            </>
          )}
          {step === "preview" && (
            <>
              <button className={secondary} onClick={() => { setStep("choose"); setChecked([]); setDonationsChecked([]); }}>Back</button>
              <button className={primary} style={primaryStyle} disabled={!totalReady || !authorized} onClick={runImport}>
                Import {importLabel}
              </button>
            </>
          )}
          {step === "done" && (
            <>
              {skippedCount > 0 && <button className={secondary} onClick={downloadSkipped}><FiDownload /> Skipped rows</button>}
              {(result.imported > 0 || result.donationsImported > 0) && !undo.asking && !undo.outcome && (
                <button className={secondary} disabled={undo.busy} onClick={() => setUndo({ ...undo, asking: true })}>
                  Undo this import
                </button>
              )}
              {undo.asking && (
                <>
                  <span className="text-xs text-slate-500 mr-auto">
                    Removes these {donationsChecked.length > 0 ? "past donations, then the donors" : "donors"}, except anyone who linked an app account or has activity.
                  </span>
                  <button className={secondary} onClick={() => setUndo({ ...undo, asking: false })}>Keep them</button>
                  <button className={primary} style={primaryStyle} onClick={runUndo}>Yes, undo import</button>
                </>
              )}
              {undo.busy && <span className="text-xs text-slate-500">Undoing...</span>}
              <button className={secondary} disabled={undo.busy} onClick={close}>Close</button>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}
