import { useRef, useState } from "react";
import LearnDialog from "./LearnDialog";

const topics = [
  ["Blood science", /\bblood types?\b|\b(?:abo|rh factor|antigens?|red blood cells?)\b/gi],
  ["Donor preparation", /\b(?:eligibility|eligible|prepar\w+|before donating|after donation|recovery|screening)\b/gi],
  ["Donation types", /\b(?:apheresis|plasma donation|platelet donation|whole blood)\b/gi],
  ["Practice & answers", /\b(?:myths?|misconceptions?|frequently asked|faq|common questions)\b/gi],
];

function draftFromText(url, title, rawText) {
  const paragraphs = rawText.split(/\n+/).map(line => line.replace(/\s+/g, " ").trim()).filter(Boolean);
  const text = paragraphs.join(" ");
  if (text.length < 100) throw Error("Include at least 100 characters of article text.");
  const ranked = topics.map(([category, pattern]) => ({
    category,
    score: (title.match(pattern)?.length || 0) * 3 + (text.match(pattern)?.length || 0),
  })).sort((a, b) => b.score - a.score);
  const category = ranked[0].score ? ranked[0].category : "Reading & stories";
  const template = /\bmyths?\b|\bmisconceptions?\b/i.test(title) ? "Myth vs. fact"
    : /\bfaq\b|frequently asked|common questions/i.test(title) ? "FAQ"
    : /\bsteps?\b|\bhow to\b|\bprepar\w+\b/i.test(title) ? "Step-by-step guide" : "Lesson";
  const candidates = text.match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)/g)?.map(s => s.trim()).filter(Boolean) || [];
  // Keep the starter draft brief and retain the source wording.
  const sections = [];
  let budget = 85;
  for (const sentence of candidates) {
    const words = sentence.split(/\s+/).length;
    if (words < 8 || words > budget) continue;
    sections.push(sentence);
    budget -= words;
    if (sections.length === 3) break;
  }
  if (!sections.length) throw Error("Use article text with complete sentences so the importer can create a reading draft.");
  return { title, category, builderTemplate: template, sections,
    sectionNames: sections.map((_, i) => ["Overview", "Supporting information", "Additional context"][i]),
    summary: "", source: new URL(url).hostname, url, minutes: 1 };
}

async function readArticle(url, signal) {
  const response = await fetch(url, { credentials: "omit", referrerPolicy: "no-referrer", signal });
  const mime = response.headers.get("content-type") || "";
  if (!response.ok || !mime.includes("text/html")) throw Error("Article unavailable");
  const reader = response.body?.getReader();
  if (!reader) throw Error("Article unavailable");
  const decoder = new TextDecoder();
  let html = "", bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 2_000_000) throw Error("Article too large");
      html += decoder.decode(value, { stream: true });
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  const template = document.createElement("template");
  template.innerHTML = html + decoder.decode();
  const root = template.content;
  const article = root.querySelector("article, main, [role=main]");
  if (!article) throw Error("Article text not found");
  const title = article.querySelector("h1")?.textContent.trim() || root.querySelector("title")?.textContent.trim();
  article.querySelectorAll("aside, nav, footer, script, style, [hidden]").forEach(node => node.remove());
  const text = [...article.querySelectorAll("h2, p, li")].map(node => node.textContent.trim()).join("\n");
  return { title, text };
}

export default function WebsiteImport({ close, createDraft }) {
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [article, setArticle] = useState("");
  const [manual, setManual] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const request = useRef(null);
  const dismiss = () => { request.current?.abort(); close(); };
  async function submit(event) {
    event.preventDefault();
    if (request.current) return;
    setError("");
    let source;
    try {
      source = new URL(url.trim());
      if (!["http:", "https:"].includes(source.protocol) || source.username || source.password) throw Error();
    } catch {
      setError("Enter a complete website link beginning with https:// or http://.");
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    if (!manual) setBusy(true);
    try {
      const data = manual ? { title: title.trim(), text: article }
        : await readArticle(source.href, AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]));
      if (!data.title) throw Error("Enter the article title.");
      createDraft(draftFromText(source.href, data.title, data.text));
    } catch (err) {
      if (controller.signal.aborted) return;
      if (!manual) {
        setManual(true);
        setError("The browser could not read this article directly. Open the link in another tab and paste its article text below.");
      } else setError(err.message);
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  const field = "w-full rounded-xl border border-slate-200 px-4 py-3 text-sm";
  return <LearnDialog title="Import from website" close={dismiss}>
    <form className="space-y-4" onSubmit={submit}>
      <p className="text-sm text-slate-600">Use a public article to suggest a category and template. Review the selected excerpts, add a short description, and edit the draft in Module Builder.</p>
      <label className="grid gap-1 text-sm font-semibold">Article URL <input className={field} type="url" required placeholder="https://example.org/article" value={url} disabled={busy} onChange={e => setUrl(e.target.value)} /></label>
      {manual && <>
        <label className="grid gap-1 text-sm font-semibold">Article title <input className={field} value={title} required maxLength={200} onChange={e => setTitle(e.target.value)} /></label>
        <label className="grid gap-1 text-sm font-semibold">Article text <textarea className={field} rows={7} required maxLength={40000} value={article} onChange={e => setArticle(e.target.value)} /></label>
      </>}
      {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-900">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button disabled={busy} className="rounded-xl bg-[linear-gradient(to_right,#C80017_0%,#870013_51%,#6B0101_100%)] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{busy ? "Reading article…" : manual ? "Generate draft" : "Read website"}</button>
        {!manual && <button type="button" disabled={busy} onClick={() => setManual(true)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700">Paste article text</button>}
      </div>
    </form>
  </LearnDialog>;
}
