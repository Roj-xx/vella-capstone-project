import { FiArrowRight, FiCheck, FiChevronDown, FiClipboard, FiFileText, FiGrid, FiInfo, FiSend, FiSmartphone } from "react-icons/fi";
import { AnimatePresence, motion as Motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import LearnDialog from "./LearnDialog";
import WebsiteImport from "./WebsiteImport";
import { learnImageSrc } from "./coverImage";
import { readPdf } from "./readPdf";
import { parseQuizPdf } from "./quizPdf";
import { fetchYouTubeMetadata, youtubeVideoId } from "./youtube";

const templates = {
  Lesson: [
    "Introduce a topic and explain its key ideas.",
    [
      "Introduction",
      "Learning objectives",
      "Main discussion",
      "Supporting information",
      "Key takeaways",
    ],
  ],
  "Step-by-step guide": [
    "Walk donors through a process.",
    ["Overview", "Preparation", "Steps", "Important reminders", "Summary"],
  ],
  "Myth vs. fact": [
    "Explain a misconception using a credited source.",
    ["Common misconception", "Factual explanation", "Supporting information"],
  ],
  FAQ: [
    "Answer a common donor question.",
    ["Question", "Answer", "Additional explanation"],
  ],
  "Visual comparison": [
    "Use a cover illustration and compare concepts.",
    ["Introduction", "Comparison", "Explanatory notes", "Summary"],
  ],
  "Knowledge check": [
    "Build a short multiple-choice activity.",
    [],
  ],
  Custom: ["Start with a single reading section.", ["Paragraph"]],
};
const categoryLayouts = {
  "Reading & stories": ["Lesson", ["Introduction", "Main reading", "Key takeaway"]],
  "Blood science": ["Lesson", ["What is it?", "How it works", "Key takeaway"]],
  "Donor preparation": ["Step-by-step guide", ["Before your visit", "During donation", "After donation"]],
  "Donation types": ["Visual comparison", ["Donation type", "What is collected", "What to expect"]],
};
const practiceFormats = ["Knowledge check", "FAQ", "Myth vs. fact"];
const preparationGuides = {
  "before your visit": {
    label: "What should donors check before leaving?",
    hint: "Use the donation center’s instructions to explain what to check or bring. Put each item on its own line if you have a list.",
    example: "Start with: “Before your visit, check …”",
  },
  "during donation": {
    label: "What happens at the center?",
    hint: "Describe the visit in order, from arrival onward. Explain any terms a first-time donor might see for the first time.",
    example: "Start with: “When you arrive, … Next, …”",
  },
  "after donation": {
    label: "What should donors know after the visit?",
    hint: "Summarize the aftercare guidance in your source. Include where donors can find the center’s instructions or ask a question.",
    example: "Start with: “After your donation, the center will explain …”",
  },
};
const scienceGuides = {
  "what is it?": {
    label: "Define the topic",
    hint: "Start with one plain-language definition. Spell out abbreviations the first time you use them.",
    example: "Start with: “In simple terms, [topic] means …”",
  },
  "how it works": {
    label: "Explain how it works",
    hint: "Explain one idea at a time. If you are describing several parts, name each part and say what it does.",
    example: "Try: “[Name of the part] has one main job: …”",
  },
  "key takeaway": {
    label: "What should donors remember?",
    hint: "Summarize the main idea in one or two sentences. Avoid introducing a new claim here.",
    example: "Start with: “The most important thing to remember is …”",
  },
};
const moduleExamples = {
  "Reading & stories": ["A Donor’s First Visit", "Read one donor’s story and reflect on what made their first visit memorable."],
  "Blood science": ["Blood Components Explained", "Learn what red cells, platelets, and plasma are and what each does."],
  "Donor preparation": ["What to Expect on Your First Donation Visit", "Walk through what to prepare, what happens at the center, and what to expect afterward."],
  "Donation types": ["Whole Blood and Platelet Donation", "Compare what each donation collects and what donors can expect during the visit."],
  "Practice & answers": ["Common Questions About Blood Donation", "Explore answers to questions donors often ask."],
};
const practiceExamples = {
  FAQ: ["First-Time Donation FAQs", "Find answers to common questions about preparing for a first donation visit."],
  "Knowledge check": ["Blood Donation Basics Quiz", "Check what you remember about the donation process."],
  "Myth vs. fact": ["Blood Donation: Myths and Facts", "Review common misconceptions and see what the source says about each one."],
};

const alternateExamples = {
  "Reading & stories": ["A Donor’s Story", "Follow a donor’s experience and explore the questions it brings up."],
  "Blood science": ["Understanding Blood Types", "Explore the terms used to describe blood types and how they relate to donation."],
  "Donor preparation": ["Planning Your Donation Visit", "Use this guide to organize what to check before, during, and after your visit."],
  "Donation types": ["A Guide to Donation Types", "Explore how donation types differ and what questions to ask your donation center."],
  "Practice & answers": ["Blood Donation Questions and Answers", "Get familiar with common topics donors ask about."],
  FAQ: ["Questions Before You Donate", "Browse quick answers to common questions about the donation visit."],
  "Knowledge check": ["What Do You Know About Blood Donation?", "Answer a few questions and review the explanation for each one."],
  "Myth vs. fact": ["Can You Spot the Donation Myth?", "Decide whether the statement is a myth or a fact, then read the explanation."],
};

const fieldGuides = {
  "Module title": ["", "Use one short title that tells donors what they will learn. Avoid internal labels such as Module 01."],
  "Learning category": ["", "Choose the main topic. Donor preparation is for the visit itself, while Blood science explains concepts. Choose Practice & answers to build a quiz, FAQ, or myth correction."],
  "Short description": ["", "Tell donors in one or two sentences what they will get from the module. Save the full explanation for the reading."],
  "Source title · optional": ["Name of the donation center or official guide", "Give the name of the organization and document so a reviewer can identify the material."],
  "Source URL · optional": ["https://example.org/donor-guide", "Paste the direct public link to the exact page that supports the reading."],
  "Section heading": ["Before your visit", "Use a heading that names one idea or one stage. Readers will also use it to jump to this section."],
  Question: ["Which step comes immediately after check-in?", "Ask one question about a fact covered in your reading. Avoid trick wording and double negatives."],
  "Correct answer": ["", "Select the option that your source and reading both support. Check this selection again if you reorder the choices."],
  "Answer feedback": ["The reading explains that this step follows check-in.", "Explain why the selected answer is correct in one or two sentences. Refer back to the reading rather than simply repeating the answer."],
  "Before your visit": ["Describe what to check before going to the center.", "Start with one practical sentence about preparing. Add a short list if useful, and refer to the source for center-specific instructions."],
  "During donation": ["Describe the visit from arrival to the donation itself.", "Write in the order events happen. Explain any unfamiliar terms in plain language and use your source to check the steps."],
  "After donation": ["Summarize the aftercare instructions in your source.", "Describe what happens after the visit. Use only reviewed aftercare guidance and distinguish general education from instructions specific to a center."],
  "What is it?": ["Define the concept in one plain-language sentence.", "Start with a definition, then give a donor-relevant example. Spell out unfamiliar abbreviations."],
  "How it works": ["Explain the idea one step at a time.", "Connect the parts in a logical order. Explain why the concept matters without adding medical claims that your source does not support."],
  "What is collected": ["Name the component and explain what is collected.", "Use your source to distinguish what is collected from what may be returned to the donor. Keep procedural details general."],
  "Common misconception": ["Write one common misconception.", "State the claim clearly and identify it as a myth. Put the correction in the next section."],
  "Factual explanation": ["State the correction and why it is accurate.", "Use one plain-language correction and explain it using your credited source."],
};
const tips = {
  Introduction: "Introduce the subject and why it matters to a donor.",
  "Learning objectives": "Describe what a donor will be able to explain.",
  Steps: "Write the actions in the order donors should follow.",
  "Key takeaways": "Summarize the idea a donor should remember.",
  Question: "Write a question in the donor’s own words.",
  Answer: "Give a clear answer supported by your source.",
  Comparison: "Describe each item using the same points of comparison.",
  Instructions: "Tell donors what knowledge the activity will check.",
};
const steps = ["Category", "Details", "Content", "Review", "Finish"];
const field =
  "w-full min-h-12 rounded-[14px] border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 placeholder:text-slate-400";
const secondary =
  "rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 shadow-xs hover:bg-slate-50 disabled:opacity-50";
const primary =
  "rounded-xl bg-[linear-gradient(to_right,#C80017_0%,#870013_51%,#6B0101_100%)] px-4 py-2.5 text-sm font-bold text-white shadow-xs hover:brightness-95 disabled:opacity-50";
const makeBlock = (label, text = "") => ({
  id: crypto.randomUUID(),
  label,
  text,
});
const newQuestion = () => ({
  prompt: "",
  options: [""],
  answer: -1,
  explanation: "",
});
const choiceLetter = (index) => index < 26 ? String.fromCharCode(65 + index) : String(index + 1);
function TextSuggestions({ label, options, onChoose }) {
  if (!options.length) return null;
  function close(menu) {
    menu.querySelector("summary")?.focus({ preventScroll: true });
    menu.open = false;
  }
  return (
    <details
      className="group relative open:z-20"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !event.currentTarget.open) return;
        event.preventDefault();
        event.stopPropagation();
        close(event.currentTarget);
      }}
    >
      <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-rose-50 [&::-webkit-details-marker]:hidden">
        {label}
        <FiChevronDown aria-hidden="true" className="shrink-0 text-[#870013] motion-safe:transition-transform group-open:rotate-180" />
      </summary>
      <div className="absolute inset-x-0 top-full mt-1.5 grid max-h-48 gap-0.5 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            className="rounded-lg px-3 py-2 text-left text-sm leading-relaxed text-slate-700 hover:bg-rose-50 hover:text-[#870013]"
            onClick={(event) => {
              const menu = event.currentTarget.closest("details");
              if (menu) close(menu);
              onChoose(option);
            }}
          >
            {option}
          </button>
        ))}
      </div>
    </details>
  );
}

function WritingField({ label, hint, children, required, guideKey = label, exampleText, suggestions }) {
  const example = fieldGuides[guideKey];
  const sample = exampleText ?? example?.[0];
  return (
    <div className="relative space-y-1">
      <label className="grid gap-1 text-sm">
        <strong className="pr-8 text-xs font-bold tracking-wide text-slate-600 uppercase">
          {label}{required && <span className="ml-1 text-red-600" aria-hidden="true">*</span>}
        </strong>
        {children}
        <small className="text-slate-600">{hint}</small>
      </label>
      {suggestions}
      <details className="text-xs text-slate-600">
        <summary aria-label={"Guide for " + label} className="absolute right-0 top-0 inline-flex size-6 cursor-pointer list-none items-center justify-center rounded-full border border-slate-300 font-bold text-[#870013]">?</summary>
        <div className="mt-1 rounded-lg bg-rose-50 p-3">
          {example?.[1] || hint}
          {sample && <p className="mt-1"><strong>Example:</strong> {sample}</p>}
        </div>
      </details>
    </div>
  );
}
export default function ModuleBuilder({
  initial,
  records,
  categories,
  contextual = false,
  save,
  close,
  renderPreview,
}) {
  const standaloneQuiz = initial.type === "Quiz";
  const standaloneMyth = initial.type === "Myth or fact";
  const [mythIsFact, setMythIsFact] = useState(initial.mythIsFact ?? /^Fact[.:]/i.test(initial.summary || ""));
  const quizParents = standaloneQuiz
    ? records.filter((item) => !item.locked && ["Module", "Lesson"].includes(item.type))
    : [];
  const [record, setRecord] = useState({
    ...initial,
    title: initial.builderTitleMissing ? "" : initial.title,
    category:
      standaloneQuiz ? (initial.category === "Learn" ? "Practice & answers" : initial.category || "Practice & answers")
      : initial.category === "Learn" && !records.some((r) => r.id === initial.id)
        ? ""
        : initial.category,
  });
  const [coverError, setCoverError] = useState("");
  const [coverLoading, setCoverLoading] = useState(false);
  const [template, setTemplate] = useState(
    standaloneQuiz ? "Knowledge check" : standaloneMyth ? "Myth vs. fact" : initial.builderTemplate || (initial.sections?.length ? "Custom" : categoryLayouts[initial.category]?.[0] || "Lesson"),
  );
  const [blocks, setBlocks] = useState(() =>
    standaloneQuiz ? [] : standaloneMyth ? templates["Myth vs. fact"][1].map((label, index) => {
      const savedIndex = initial.sectionRoles?.indexOf(label);
      const text = savedIndex >= 0
        ? initial.sections?.[savedIndex]
        : [initial.title, (initial.summary || "").replace(/^(Myth|Fact)[.:]\s*/i, ""), ""][index];
      return { ...makeBlock(initial.sectionNames?.[savedIndex] || label, text || ""), role: label };
    }).concat((initial.sections || []).flatMap((text, index) => initial.sectionRoles?.[index] ? [] : [makeBlock(initial.sectionNames?.[index] || "Additional section", text)]))
    : initial.sections?.length
      ? initial.sections.map((s, i) =>
          makeBlock(initial.sectionNames?.[i] || "Reading " + (i + 1), s),
        )
      : initial.watchLesson || records.some((r) => r.id === initial.id)
        ? []
        : (categoryLayouts[initial.category]?.[1] || templates.Lesson[1]).map((label) => makeBlock(label)),
  );
  const [questionCount, setQuestionCount] = useState(null);
  const [quizCountError, setQuizCountError] = useState("");
  const [quizImporting, setQuizImporting] = useState(false);
  const [quizImportMessage, setQuizImportMessage] = useState(null);
  const [websiteOpen, setWebsiteOpen] = useState(false);
  const [readingImporting, setReadingImporting] = useState(false);
  const [readingImportMessage, setReadingImportMessage] = useState(null);
  const quizId = initial.id + "-builder-quiz",
    previousQuiz = records.find((r) => r.id === quizId);
  const [questions, setQuestions] = useState(() => {
    const existing = standaloneQuiz ? initial.questions : previousQuiz?.questions;
    return existing ? structuredClone(existing).map((question) => ({
      ...question,
      options: question.options.some((option) => option.trim()) ? question.options : [""],
    })) : standaloneQuiz ? Array.from({ length: 3 }, newQuestion) : [];
  });
  const firstStep = initial.watchLesson ? 1 : contextual || standaloneMyth ? 2 : standaloneQuiz ? 1 : 0;
  const videoOnly = initial.watchLesson && !previousQuiz?.questions?.length
    && !initial.sections?.some((section) => section.trim());
  const visibleSteps = videoOnly ? [1, 3, 4] : steps.map((_, index) => index).slice(firstStep);
  const detailsStep = firstStep === 2 ? 2 : 1;
  const [step, go] = useState(() => {
    const savedStep = initial.builderResume?.step ?? (records.some(r=>r.id===initial.id) ? 2 : firstStep);
    return visibleSteps.includes(savedStep) ? savedStep : firstStep;
  }),
    [at, select] = useState(initial.builderResume?.section ?? 0),
    [questionIndex, setQuestionIndex] = useState(initial.builderResume?.question ?? 0),
    [dirty, mark] = useState(false),
    [confirm, ask] = useState(null),
    [expanded, expand] = useState(false),
    [errors, validate] = useState(false);
  const reduced = useReducedMotion();
  const stepIndex = visibleSteps.indexOf(step);
  const [videoLookup, setVideoLookup] = useState(null);
  const videoId = record.type === "Module" ? youtubeVideoId(record.videoUrl || "") : null;
  const initialVideoId = youtubeVideoId(initial.videoUrl || "");
  const autoFilledVideo = useRef({});
  useEffect(() => {
    if (!videoId || videoId === initialVideoId) return;

    const controller = new AbortController();
    let active = true;
    let timeout;
    const debounce = setTimeout(async () => {
      setVideoLookup({ id: videoId, message: "Getting video details from YouTube…" });
      timeout = setTimeout(() => controller.abort(), 8000);
      try {
        const metadata = await fetchYouTubeMetadata(videoId, controller.signal);
        if (!active) return;
        const previous = autoFilledVideo.current;
        setRecord((current) => {
          if (youtubeVideoId(current.videoUrl || "") !== videoId) return current;
          return {
            ...current,
            title: !current.title?.trim() || current.title === previous.title ? metadata.title : current.title,
            summary: !current.summary?.trim() || current.summary === previous.summary ? metadata.summary : current.summary,
          };
        });
        autoFilledVideo.current = metadata;
        setVideoLookup({ id: videoId, message: "Video details loaded. You can edit the title and short description." });
      } catch {
        if (active) setVideoLookup({ id: videoId, message: "Couldn’t load video details. You can enter the title and description manually." });
      } finally {
        clearTimeout(timeout);
      }
    }, 400);

    return () => {
      active = false;
      clearTimeout(debounce);
      clearTimeout(timeout);
      controller.abort();
    };
  }, [videoId, initialVideoId]);
  const submitted = useRef(false),
    area = useRef(null);
  const quizOnly = template === "Knowledge check" && blocks.length === 0;
  const block = blocks[at],
    quizSelected = quizOnly || (at === blocks.length && questions.length > 0);
  const isBloodScience = record.category === "Blood science";
  const isDonorPreparation = record.category === "Donor preparation";
  const preparationGuide = isDonorPreparation && block
    ? preparationGuides[block.label.trim().toLowerCase()] || {
      label: "What should donors know at this stage?",
      hint: "Explain what to expect at this point in the visit. Use the donation center’s guidance as your source.",
      example: "Start with: “At this stage, donors can expect …”",
    }
    : null;
  const scienceGuide = isBloodScience && block
    ? scienceGuides[block.label.trim().toLowerCase()] || {
      label: "Explain one idea",
      hint: "Tell donors what this part means and why it matters to the topic. Use a reliable source for factual claims.",
      example: "Try: “This part matters because …”",
    }
    : null;
  const readingGuide = preparationGuide || scienceGuide;
  const update = (key, value) => {
    mark(true);
    setRecord((r) => ({ ...r, [key]: value }));
  };
  async function uploadCover(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || coverLoading) return;
    setCoverError("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setCoverError("Choose a JPG, PNG, or WebP image up to 5 MB.");
      return;
    }
    setCoverLoading(true);
    const settle = new Promise((resolve) => setTimeout(resolve, 200));
    try {
      const source = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error("The image could not be opened."));
        reader.onload = () => resolve(reader.result);
        reader.readAsDataURL(file);
      });
      const image = new Image();
      image.src = source;
      await image.decode();
      await settle;
      update("image", source);
    } catch {
      await settle;
      setCoverError("The image could not be opened. Try another file.");
    } finally {
      setCoverLoading(false);
    }
  }
  const goto = (n) => {
    go(n);
    validate(false);
    requestAnimationFrame(() =>
      area.current?.scrollIntoView({ block: "nearest" }),
    );
  };
  useEffect(() => {
    if (!dirty) return;
    const handler = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);
  const issues = [];
  const hasVideo = Boolean(youtubeVideoId(record.videoUrl || ""));
  if (record.type === "Module" && (record.watchLesson || record.videoUrl?.trim()) && !hasVideo) {
    issues.push([record.videoUrl?.trim() ? "Enter a valid HTTPS YouTube video link." : "Add a YouTube link for this video lesson.", detailsStep, "videoUrl"]);
  }
  if (!standaloneMyth && !record.title?.trim()) issues.push([standaloneQuiz ? "Give your quiz a title." : "Give your module a title.", detailsStep, "title"]);
  if (standaloneQuiz && !quizParents.some((item) => item.id === record.parent))
    issues.push(["Choose the module or lesson for this quiz.", detailsStep, "parent"]);
  if (!record.category?.trim()) issues.push(["Choose a learning category.", 0]);
  if (!standaloneQuiz && !standaloneMyth && !record.summary?.trim())
    issues.push(["Describe what donors will learn.", detailsStep, "summary"]);
  if (record.url && !/^https?:\/\/[^\s/]+(?:\/[^\s]*)?$/i.test(record.url))
    issues.push([
      "Use a complete source URL beginning with https:// or http://.",
      detailsStep, "url",
    ]);
  const children = records.filter(
    (r) => r.parent === record.id && r.id !== quizId,
  );
  if (quizOnly && !questions.length) {
    issues.push(["Add at least one quiz question.", 2]);
  } else if (
    !blocks.length &&
    !questions.length &&
    !children.length &&
    !hasVideo &&
    !record.body?.trim()
  )
    issues.push(["Add a reading section, YouTube video, or knowledge check.", 2]);
  if (!videoOnly) blocks.forEach((b, i) => {
    if ((!b.text.trim() && !hasVideo && !(standaloneMyth && b.role === "Supporting information")) || !b.label.trim())
      issues.push([
        "Complete or remove “" + (b.label || "Untitled section") + "”.",
        2,
        i,
      ]);
  });
  questions.forEach((q, i) => {
    const filledChoices = q.options.map((option) => option.trim()).filter(Boolean);
    if (
      !q.prompt.trim() ||
      filledChoices.length < 2 ||
      new Set(filledChoices.map((option) => option.toLowerCase())).size !== filledChoices.length ||
      !q.options[q.answer]?.trim() ||
      !q.explanation.trim()
    )
      issues.push([
        "Complete question " +
          (i + 1) +
          " with distinct choices, an answer and feedback.",
        2,
        blocks.length,
        i,
      ]);
  });
  function data(status) {
    const savedQuestions = status === "Published" ? questions.map((question) => ({
      ...question,
      options: question.options.map((option) => option.trim()).filter(Boolean),
      answer: question.options[question.answer]?.trim()
        ? question.options.slice(0, question.answer).filter((option) => option.trim()).length
        : -1,
    })) : questions;
    const module = {
      ...record,
      title: record.title.trim() || (standaloneQuiz ? "Untitled quiz" : "Untitled module"),
      status,
      sections: blocks.map((b) => b.text),
      sectionNames: blocks.map((b) => b.label),
      builderTemplate: template,
      categorySuggested: false,
      builderTitleMissing: !record.title.trim(),
      builderResume: {step, section: at, question: questionIndex},
      builderNextTask: issues[0]?.[0] || "Ready for review",
      date: new Date().toLocaleDateString("en-CA"),
    };
    if (standaloneQuiz) return { module: { ...module, questions: savedQuestions }, quiz: null };
    if (standaloneMyth) {
      const statement = blocks.find((item) => item.role === "Common misconception")?.text.trim();
      const explanation = blocks.find((item) => item.role === "Factual explanation")?.text.trim();
      return {
        module: {
          ...module,
          title: statement || "Untitled myth or fact",
          summary: explanation ? (mythIsFact ? "Fact. " : "Myth. ") + explanation : "",
          sectionRoles: blocks.map((item) => item.role || null),
          mythIsFact,
          builderTitleMissing: !statement,
        },
        quiz: null,
      };
    }
    const quiz = questions.length
      ? {
          ...previousQuiz,
          id: quizId,
          parent: record.id,
          type: "Quiz",
          category: record.category,
          title: module.title + " quiz",
          questions: savedQuestions,
          status,
          order: previousQuiz?.order || children.length + 1,
          date: module.date,
        }
      : null;
    if (quiz) module.quiz = quizId;
    else if (module.quiz === quizId) delete module.quiz;
    return { module, quiz };
  }
  function commit(status) {
    if (submitted.current || coverLoading || quizImporting || readingImporting) return;
    if (status === "Published" && issues.length) {
      ask(null);
      goto(3);
      return;
    }
    submitted.current = true;
    const { module, quiz } = data(status);
    save(module, quiz, standaloneQuiz || standaloneMyth ? undefined : quizId);
  }
  function applyOutline(labels) {
    setBlocks(previous => {
      const used = new Set();
      const next = labels.map(label => {
        const match = previous.find(block => block.label === label && !used.has(block.id));
        if (!match) return makeBlock(label);
        used.add(match.id);
        return match;
      });
      return [...next, ...previous.filter(block => block.text.trim() && !used.has(block.id))];
    });
    select(0);
  }
  function discardBlankQuestions() {
    setQuestions(current => current.filter(q => q.prompt.trim() || q.explanation.trim() || q.options.some(choice => choice.trim())));
    setQuestionIndex(0);
  }
  function chooseCategory(category) {
    update("category",category);
    update("categorySuggested",false);
    const layout = categoryLayouts[category];
    if (layout) {
      discardBlankQuestions();
      setTemplate(layout[0]);
      applyOutline(layout[1]);
    } else if (category === "Practice & answers") {
      changeTemplate("Knowledge check");
    }
  }
  function changeTemplate(name) {
    mark(true);
    setTemplate(name);
    applyOutline(templates[name][1]);
    if (name !== "Knowledge check") discardBlankQuestions();
    if (name === "Knowledge check" && !questions.length)
      setQuestions(Array.from({length:3},newQuestion));
    select(name === "Knowledge check" ? blocks.filter(b=>b.text.trim()).length : 0);
    ask(null);
  }
  function patchBlock(key, value) {
    mark(true);
    setBlocks((old) =>
      old.map((b, i) => (i === at ? { ...b, [key]: value } : b)),
    );
  }
  function move(from, to) {
    if (from < 0 || to < 0 || to >= blocks.length || from >= blocks.length)
      return;
    const next = [...blocks];
    next.splice(to, 0, next.splice(from, 1)[0]);
    mark(true);
    setBlocks(next);
    select(to);
  }
  function patchQuestion(index, key, value) {
    mark(true);
    setQuestions((old) =>
      old.map((q, i) => (i === index ? { ...q, [key]: value } : q)),
    );
  }
  async function importQuiz(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || quizImporting) return;
    setQuizImporting(true);
    setQuizImportMessage(null);
    try {
      const imported = parseQuizPdf(await readPdf(file));
      if (imported.length > 30) throw Error("Import up to 30 questions per PDF.");
      setQuestions((current) => {
        const filled = current.filter((question) =>
          question.prompt.trim() || question.explanation.trim() || question.options.some((option) => option.trim()),
        );
        return [...filled, ...imported];
      });
      setQuestionCount(null);
      setQuestionIndex(0);
      mark(true);
      setQuizImportMessage({ text: `Imported ${imported.length} ${imported.length === 1 ? "question" : "questions"}. Review the answers before publishing.` });
    } catch (error) {
      setQuizImportMessage({ error: true, text: error.name === "PasswordException" ? "Choose an unlocked PDF." : error.message || "Could not read the quiz PDF." });
    } finally {
      setQuizImporting(false);
    }
  }
  function addImportedReading({ title, sections, sectionNames, source, url }) {
    const extraSource = record.url && url && record.url !== url ? "\n\nSource: " + url
      : record.source && source && record.source !== source ? "\n\nSource: " + (url || source) : "";
    const imported = sections.map((text, i) =>
      makeBlock(
        sectionNames?.[i] || "Page " + (i + 1),
        text + (i === sections.length - 1 ? extraSource : ""),
      ),
    );
    setBlocks((current) => [
      ...(current.some((block) => block.text.trim()) ? current : []),
      ...imported,
    ]);
    select(0);
    setRecord((current) => ({
      ...current,
      title: current.title.trim() || title,
      source: current.source || source,
      url: current.url || url,
    }));
    mark(true);
    setReadingImportMessage({ text: "Reading added. Check the imported text and its source before publishing." });
  }

  async function importReadingPdf(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || readingImporting) return;
    setReadingImporting(true);
    setReadingImportMessage(null);
    try {
      const sections = await readPdf(file);
      addImportedReading({ title: file.name.replace(/\.pdf$/i, ""), source: file.name, sections });
    } catch (error) {
      setReadingImportMessage({ error: true, text: error.name === "PasswordException" ? "Choose an unlocked PDF." : error.message || "Could not read the PDF." });
    } finally {
      setReadingImporting(false);
    }
  }
  const draft = data("Published");
  const previewRecords = [
    ...records.filter((r) => r.id !== record.id && r.id !== quizId),
    standaloneQuiz || standaloneMyth ? { ...draft.module, parent: "" } : draft.module,
    ...(draft.quiz ? [draft.quiz] : []),
  ];
  const requestClose = () => (dirty ? ask({ kind: "discard" }) : close());
  const practiceFormat = (standaloneQuiz || record.category === "Practice & answers") && practiceExamples[template] ? template : null;
  const examples =
    (practiceFormat && practiceExamples[practiceFormat]) ||
    moduleExamples[record.category] ||
    ["Give your module a short, descriptive title", "Say what donors will learn from this module."];
  const alternate = alternateExamples[practiceFormat || record.category];
  const headingSuggestions = [...new Set([
    ...(categoryLayouts[record.category]?.[1] || []),
    ...(templates[template]?.[1] || []),
  ])];
  const input = (key, label, hint, placeholder) => (
    <WritingField label={label} hint={hint} required={key === "title" || (key === "summary" && !standaloneQuiz) || (key === "videoUrl" && record.watchLesson)} exampleText={placeholder}
      suggestions={alternate && (key === "title" || key === "summary") && (
        <TextSuggestions
          label={key === "title" ? "Use a suggested title" : "Use a suggested description"}
          options={[placeholder, alternate[key === "title" ? 0 : 1]]}
          onChoose={(value) => update(key, value)}
        />
      )}>
      <input
        className={field}
        aria-required={key === "title" || (key === "summary" && !standaloneQuiz) || (key === "videoUrl" && record.watchLesson) || undefined}
        value={record[key] || ""}
        placeholder={placeholder}
        name={key} onChange={(e) => update(key, e.target.value)}
      />
    </WritingField>
  );
  const videoField = record.type === "Module" && (
    <div className="space-y-2">
      {input(
        "videoUrl",
        record.watchLesson ? "YouTube video" : "YouTube video · optional",
        "Paste a YouTube link to fill in the title and short description.",
        "https://www.youtube.com/watch?v=…",
      )}
      <p role="status" className="text-sm text-slate-600">
        {videoId && videoLookup?.id === videoId ? videoLookup.message : ""}
      </p>
    </div>
  );
  return (
    <>
      <LearnDialog wide title={record.watchLesson ? "Video lesson builder" : standaloneQuiz ? "Quiz builder" : "Module builder"} subtitle={`Step ${stepIndex + 1} of ${visibleSteps.length} — ${steps[step]}`} close={requestClose} footer={(
        <footer className="flex flex-wrap items-center justify-between gap-3 sticky bottom-0 z-10 border-t border-slate-100 bg-white px-5 py-4 sm:px-7">
          <div className="flex flex-wrap gap-2"><button className={secondary} onClick={requestClose}>Cancel</button>{step < 4 && <button className={secondary} disabled={coverLoading || quizImporting || readingImporting} onClick={() => ask({ kind: "draft" })}>
            Save as draft
          </button>}</div>
          <div className="flex flex-wrap gap-2">
            {step > firstStep && (
              <button className={secondary} onClick={() => goto(visibleSteps[stepIndex - 1])}>
                Back
              </button>
            )}
            {step < 4 && (
              <button
                className={primary}
                disabled={coverLoading || quizImporting || readingImporting}
                onClick={() =>
                  (step === 0 && !record.category) || (step === 1 && issues.some((x) => x[1] === 1))
                    ? validate(true)
                    : goto(visibleSteps[stepIndex + 1])
                }
              >
                Next <FiArrowRight aria-hidden="true" className="ml-1 inline" />
              </button>
            )}
          </div>
        </footer>
      )}>
        <nav aria-label="Builder steps" className={"grid gap-1 " + (visibleSteps.length === 3 ? "grid-cols-3" : visibleSteps.length === 4 ? "grid-cols-4" : "grid-cols-5")}>
          {visibleSteps.map((i) => {
            const label = steps[i];
            const Icon = i < step ? FiCheck : [FiInfo, FiGrid, FiFileText, FiClipboard, FiSend][i];
            return <div key={label} className="relative min-w-0">
              {i > firstStep && <span aria-hidden="true" className={"absolute right-[75%] top-5 h-0.5 w-1/2 "+(i<=step?"bg-red-200":"bg-slate-100")}/>}
              <button type="button" aria-current={step===i?"step":undefined} onClick={()=>goto(i)} className={"relative flex w-full flex-col items-center gap-2 text-center text-xs font-bold "+(i<=step?"text-[#870013]":"text-slate-500")}>
                <span className={"grid size-10 place-items-center rounded-full "+(i===step?"bg-[#C80017] text-white":i<step?"bg-red-50":"bg-slate-100")}><Icon aria-hidden="true" size={18}/></span>
                {label}
              </button>
            </div>;
          })}
        </nav>
        <div ref={area} className="lh-enter space-y-4" key={step}>
          {step > 0 && <p className="text-sm font-semibold text-slate-600">{record.watchLesson ? "Watch & Learn" : `${record.category || "Choose a category"} · ${template === "Knowledge check" ? "Quiz" : template}`} · {initial.status}</p>}
          {step === 0 && <><h3 className="text-xl font-bold">What will donors learn?</h3><p className="text-sm text-slate-600">{record.categorySuggested ? "Check the suggested category below. You can change it before reviewing the imported text." : "Choose a subject to see the suggested outline."}</p><div className="grid gap-3 sm:grid-cols-2">{[...new Set([...categories, record.category].filter(Boolean))].map(category => <button key={category} aria-pressed={record.category === category} className={"rounded-xl border p-4 text-left "+(record.category===category?"border-rose-700 bg-rose-50":"border-slate-200")} onClick={()=>{if(record.category===category)return;if(blocks.some(b=>b.text.trim()))ask({kind:"category",category});else chooseCategory(category)}}><strong>{category}</strong><span className="mt-1 block text-sm text-slate-600">{categoryLayouts[category]?.[1].join(" → ") || (category==="Practice & answers"?"Quiz, FAQ, or Myth vs. Fact":"Use the current reading outline")}</span></button>)}</div>{record.category==="Practice & answers" && <WritingField label="Format" hint="Choose how donors will practice or find answers."><select className={field} value={template} onChange={e=>{const name=e.target.value;if(blocks.some(b=>b.text.trim()))ask({kind:"template",name});else changeTemplate(name)}}>{practiceFormats.map(name=><option key={name} value={name}>{name==="Knowledge check"?"Quiz":name}</option>)}</select></WritingField>}{errors && !record.category && <p role="alert">Choose a learning category to continue.</p>}</>}
          {step === 1 && (
            <>
              {videoField}
              {standaloneQuiz && (
                <WritingField label="Module or lesson" required hint="This is where donors will find the quiz.">
                  <select name="parent" aria-required="true" className={field} value={record.parent || ""} onChange={(event) => {
                    const parent = quizParents.find((item) => item.id === event.target.value);
                    update("parent", event.target.value);
                    if (parent?.category) update("category", parent.category);
                  }}>
                    <option value="">Choose a module or lesson</option>
                    {quizParents.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
                  </select>
                </WritingField>
              )}
              <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
              {input(
                "title",
                standaloneQuiz ? "Quiz title" : "Module title",
                "Use a short title donors will recognize.",
                examples[0],
              )}
              {input(
                "summary",
                standaloneQuiz ? "Short description · optional" : "Short description",
                "Explain the purpose in one or two sentences.",
                examples[1],
              )}
              <WritingField
                label="Cover illustration · optional"
                hint="Upload a JPG, PNG, or WebP image up to 5 MB. It appears above the donor reading."
              >
                <input type="file" accept="image/jpeg,image/png,image/webp" className={field} onChange={uploadCover} disabled={coverLoading} />
              </WritingField>
              {coverError && <p role="alert" className="text-sm text-rose-800">{coverError}</p>}
              <div className="space-y-2">
                <div aria-busy={coverLoading} className="relative grid h-32 place-items-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                  {record.image ? (
                    <Motion.img
                      key={record.image}
                      src={learnImageSrc(record.image)}
                      alt="Current module cover"
                      initial={{ opacity: reduced ? 1 : 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: reduced ? 0 : 0.22 }}
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  ) : <span className="text-sm text-slate-500">Cover preview</span>}
                  {coverLoading && (
                    <div role="status" className="absolute inset-0 grid place-items-center bg-white/80">
                      <span className="flex items-center gap-2 text-sm font-semibold text-rose-900">
                        <span aria-hidden="true" className="size-4 rounded-full border-2 border-rose-200 border-t-rose-700 motion-safe:animate-spin" />
                        Loading cover…
                      </span>
                    </div>
                  )}
                </div>
                <div className="min-h-10">
                  {record.image && <button type="button" className={secondary} disabled={coverLoading} onClick={() => update("image", "")}>Remove cover</button>}
                </div>
              </div>
              </div><details className="rounded-lg bg-slate-50 p-3">
                <summary className="learn-disclosure">Attribution and display settings</summary>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {input(
                    "source",
                    "Source title · optional",
                    "Credit the author or organization.",
                    "Source organization",
                  )}
                  {input(
                    "url",
                    "Source URL · optional",
                    "Link to the original educational material.",
                    "https://…",
                  )}
                  {input(
                    "body",
                    "Additional description · optional",
                    "Give donors more context.",
                    "About this module",
                  )}
                  {["minutes", "order"].map((key) => (
                    <WritingField
                      key={key}
                      label={
                        key === "minutes"
                          ? "Estimated minutes · optional"
                          : "Display order"
                      }
                      hint={
                        key === "minutes"
                          ? "Approximate reading time."
                          : "Position among other modules."
                      }
                    >
                      <input
                        type="number"
                        min={key === "minutes" ? 0 : 1}
                        className={field}
                        value={record[key] ?? ""}
                        onChange={(e) =>
                          update(
                            key,
                            Math.max(
                              key === "minutes" ? 0 : 1,
                              Math.floor(Number(e.target.value)),
                            ),
                          )
                        }
                      />
                    </WritingField>
                  ))}
                  <label>
                    <input
                      type="checkbox"
                      checked={!!record.featured}
                      onChange={(e) => update("featured", e.target.checked)}
                    />{" "}
                    Feature this module
                  </label>
                  <WritingField
                    label="Editorial review"
                    hint="Record the review status of this content."
                  >
                    <select
                      className={field}
                      value={record.review || ""}
                      onChange={(e) => update("review", e.target.value)}
                    >
                      <option value="">Awaiting review</option>
                      <option>Reviewed</option>
                    </select>
                  </WritingField>
                </div>
              </details>
              {errors && (
                <ul role="alert" className="text-sm text-rose-800">
                  {issues
                    .filter((x) => x[1] === 1)
                    .map(([msg]) => (
                      <li key={msg}>{msg}</li>
                    ))}
                </ul>
              )}
            </>
          )}
          {step === 2 && !quizOnly && !standaloneMyth && (
            <details className="rounded-xl border border-slate-200 p-3">
              <summary className="learn-disclosure">Change layout</summary>
              <div className="grid gap-3 sm:grid-cols-2">
                {Object.entries(templates).map(([name, [desc, parts]]) => (
                  <button
                    key={name}
                    aria-pressed={template === name}
                    className={
                      "rounded-xl border p-4 text-left " +
                      (template === name
                        ? "border-rose-700 bg-rose-50"
                        : "border-slate-200")
                    }
                    onClick={() => {
                      if (name !== template) {
                        if (blocks.some((b) => b.text.trim()))
                          ask({ kind: "template", name });
                        else changeTemplate(name);
                      }
                    }}
                  >
                    <strong>{name}</strong>
                    <p className="my-1 text-sm">{desc}</p>
                    <small className="text-slate-600">
                      {parts.join(" → ")}
                    </small>
                  </button>
                ))}
              </div>
            </details>
          )}
          {step === 2 && (
            <>
              <h3 className="text-xl font-bold">{quizOnly ? "Build your quiz" : isDonorPreparation ? "Guide donors through their visit" : isBloodScience ? "Explain a blood science topic" : "Build your reading"}</h3>
              <p className="text-sm text-slate-600">{record.category}{contextual && standaloneQuiz ? " / " + (quizParents.find((item) => item.id === record.parent)?.title || "Choose a module or lesson") : " / " + (record.title || "Untitled module")}</p>
              {contextual && !standaloneMyth && (
                <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
                  {input("title", standaloneQuiz ? "Quiz title" : "Module title", "Use a short title donors will recognize.", examples[0])}
                  {!standaloneQuiz && input("summary", "Short description", "Say what donors will learn in one or two sentences.", examples[1])}
                </div>
              )}
              {contextual && videoField}
              {(isBloodScience || isDonorPreparation) && !quizOnly && (
                <div className="flex items-start gap-3 rounded-xl border border-rose-100 bg-rose-50/60 p-4 text-sm text-slate-700">
                  <FiInfo aria-hidden="true" className="mt-0.5 shrink-0 text-[#870013]" />
                  <p>{isDonorPreparation
                    ? "Choose a stage in the outline. Start with what to prepare, explain what happens at the center, then summarize the center’s aftercare guidance."
                    : "Pick a section on the left, then write what donors will read on the right. Start with a definition, explain how it works, and end with one idea to remember."}</p>
                </div>
              )}
              {record.category === "Reading & stories" && !quizOnly && (
                <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className={secondary} disabled={readingImporting} onClick={() => setWebsiteOpen(true)}>Import from Website</button>
                    <label className={secondary + " cursor-pointer focus-within:ring-2 focus-within:ring-rose-700"}>
                      {readingImporting ? "Reading PDF…" : "Import PDF"}
                      <input type="file" accept=".pdf,application/pdf" className="sr-only" disabled={readingImporting} onChange={importReadingPdf} />
                    </label>
                  </div>
                  <p className="text-xs text-slate-600">Add excerpts from a public article or import selectable text from a PDF. Written sections are kept.</p>
                  {readingImportMessage && <p role={readingImportMessage.error ? "alert" : "status"} className={"text-sm " + (readingImportMessage.error ? "text-rose-800" : "text-emerald-800")}>{readingImportMessage.text}</p>}
                </div>
              )}
              <div className={quizOnly ? "" : "grid gap-4 md:grid-cols-[minmax(160px,1fr)_2fr]"}>
                {!quizOnly && <aside className="space-y-3">
                  <details open>
                    <summary className="learn-disclosure">Section outline</summary>
                    {blocks.map((b, i) => (
                      <button
                        key={b.id}
                        draggable
                        onDragStart={(e) =>
                          e.dataTransfer.setData(
                            "application/x-learn-block",
                            String(i),
                          )
                        }
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault();
                          const n = e.dataTransfer.getData(
                            "application/x-learn-block",
                          );
                          if (n !== "") move(Number(n), i);
                        }}
                        onClick={() => select(i)}
                        aria-pressed={at === i}
                        className={
                          "block w-full rounded p-2 text-left text-sm " +
                          (at === i ? "bg-rose-50 font-bold" : "")
                        }
                      >
                        {i + 1}. {b.label || "Untitled section"}
                      </button>
                    ))}
                    {!!questions.length && (
                      <button
                        type="button"
                        className={secondary}
                        onClick={() => select(blocks.length)}
                      >
                        Knowledge check
                      </button>
                    )}
                  </details>
                  <select
                    aria-label="Add content block"
                    className={field}
                    value=""
                    onChange={(e) => {
                      const name = e.target.value;
                      mark(true);
                      if (name === "Knowledge check") {
                        if (!questions.length) setQuestions([newQuestion()]);
                        select(blocks.length);
                      } else {
                        setBlocks([...blocks, makeBlock(name)]);
                        select(blocks.length);
                      }
                    }}
                  >
                    <option value="">＋ Add content block</option>
                    {[
                      "Paragraph",
                      "Steps",
                      "Question",
                      "Answer",
                      "Key takeaways",
                      "Definition",
                      "Knowledge check",
                    ].filter((x) => !standaloneMyth || x !== "Knowledge check").map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </aside>}
                <div className="min-w-0 space-y-3">
                  {block ? (
                    <>
                      <WritingField
                        label="Section heading"
                        hint="Use a heading that describes this part of the module."
                        suggestions={<TextSuggestions label="Use a suggested heading" options={headingSuggestions} onChoose={(value) => patchBlock("label", value)} />}
                      >
                        <input
                          className={field}
                          placeholder={fieldGuides["Section heading"][0]} value={block.label}
                          onChange={(e) => patchBlock("label", e.target.value)}
                        />
                      </WritingField>
                      <WritingField
                        label={readingGuide?.label || "Donor reading text"} guideKey={block.role || block.label} required={!(standaloneMyth && block.role === "Supporting information")}
                        exampleText={readingGuide?.example}
                        hint={
                          readingGuide?.hint || tips[block.label] ||
                          "Explain this part in clear language using your reviewed source."
                        }
                      >
                        <textarea
                          className={field}
                          rows={7}
                          data-reading-text value={block.text}
                          placeholder={
                            readingGuide?.example || (standaloneMyth && fieldGuides[block.role]?.[0]) || tips[block.label] ||
                            "Write the explanation donors will read."
                          }
                          onChange={(e) => patchBlock("text", e.target.value)}
                        />
                      </WritingField>
                        <div className="flex justify-end">
                          <button
                            type="button"
                            className={secondary + " inline-flex items-center gap-2"}
                            onClick={() => {
                              if (at + 1 < blocks.length || questions.length) {
                                select(at + 1);
                                requestAnimationFrame(() => area.current?.querySelector("[data-reading-text]")?.focus());
                              } else {
                                goto(3);
                              }
                            }}
                          >
                            {at + 1 < blocks.length ? "Next section" : questions.length ? "Go to quiz" : "Review module"}
                            <FiArrowRight aria-hidden="true" />
                          </button>
                        </div>
                      <details>
                        <summary className="learn-disclosure">Section actions</summary>
                        {standaloneMyth && block.role === "Common misconception" && (
                          <WritingField label="Correct classification" hint="Choose which answer counts as correct on the donor card.">
                            <select className={field} value={mythIsFact ? "fact" : "myth"} onChange={(event) => {
                              setMythIsFact(event.target.value === "fact");
                              mark(true);
                            }}>
                              <option value="myth">Myth</option>
                              <option value="fact">Fact</option>
                            </select>
                          </WritingField>
                        )}
                        <div className="flex flex-wrap gap-2 py-2">
                          <button
                            className={secondary}
                            onClick={() => {
                              const copy = [...blocks];
                              copy.splice(
                                at + 1,
                                0,
                                makeBlock(block.label, block.text),
                              );
                              setBlocks(copy);
                              select(at + 1);
                              mark(true);
                            }}
                          >
                            Duplicate
                          </button>
                          {(!standaloneMyth || !block.role || block.role === "Supporting information") && <button
                            className={secondary}
                            onClick={() => ask({ kind: "remove" })}
                          >
                            Remove section
                          </button>}
                        </div>
                      </details>
                    </>
                  ) : quizSelected ? (
                    <>
                      <WritingField label="How many questions?" hint="Choose 1–30 questions. Reducing the count removes questions at the end after you confirm.">
                        <input className={field} type="number" min={1} max={30} value={questionCount ?? questions.length} onChange={e=>setQuestionCount(e.target.value)} />
                        <button type="button" className={secondary} onClick={()=>{
                          const count=Number(questionCount);
                          if(!Number.isInteger(count)||count<1||count>30){setQuizCountError("Enter a whole number between 1 and 30.");return;}
                          setQuizCountError("");
                          if(count===questions.length)return;
                          setQuestionCount(null);
                          if(count<questions.length){ask({kind:"quiz-count",count});return}
                          mark(true);
                          setQuestions([...questions,...Array.from({length:count-questions.length},newQuestion)]);
                        }}>Set question count</button>
                        {quizCountError && <span role="alert" className="text-sm text-rose-800">{quizCountError}</span>}
                      </WritingField>
                      <div className="flex flex-wrap gap-2">{questions.map((_,i)=><button key={i} className={i===questionIndex?primary:secondary} aria-pressed={i===questionIndex} onClick={()=>setQuestionIndex(i)}>{i+1}</button>)}</div>
                      {questions.map((q, i) => (

                        <fieldset hidden={i !== questionIndex}
                          key={i}
                          className="space-y-2 rounded-lg border p-3"
                        >
                          <legend>Question {i + 1}</legend>
                          {[
                            ["prompt", "Question"],
                            ["explanation", "Answer feedback"],
                          ].map(([key, label]) => (
                            <WritingField
                              key={key}
                              label={label} required
                              hint={
                                key === "prompt"
                                  ? "Ask about one idea in the reading."
                                  : "Explain why the answer is correct."
                              }
                            >
                              <textarea
                                className={field}
                                placeholder={fieldGuides[label]?.[0]} value={q[key]}
                                onChange={(e) =>
                                  patchQuestion(i, key, e.target.value)
                                }
                              />
                            </WritingField>
                          ))}
                          <fieldset className="space-y-2">
                            <legend className="text-xs font-bold uppercase tracking-wide text-slate-600">Choices <span className="text-red-600">*</span></legend>
                            {Array.from({ length: Math.max(4, q.options.length) }, (_, j) => (
                              <label key={j} className="flex items-center gap-2">
                                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-rose-50 text-sm font-bold text-rose-900">{choiceLetter(j)}</span>
                                <input
                                  className={field}
                                  aria-label={"Choice " + choiceLetter(j)}
                                  placeholder={["First answer choice", "Second answer choice", "Third answer choice", "Fourth answer choice"][j] || "Additional answer choice"}
                                  value={q.options[j] ?? ""}
                                  onChange={(event) => {
                                    const options = Array.from({ length: Math.max(j + 1, q.options.length) }, (_, k) => q.options[k] ?? "");
                                    options[j] = event.target.value;
                                    patchQuestion(i, "options", options);
                                  }}
                                />
                              </label>
                            ))}
                            <p className="text-xs text-slate-600">Enter at least two different answers. Empty choices are skipped.</p>
                          </fieldset>
                          <WritingField
                            label="Correct answer" required
                            hint="Choose the answer supported by the reading."
                          >
                            <select
                              className={field}
                              value={q.options[q.answer]?.trim() ? q.answer : ""}
                              onChange={(e) =>
                                patchQuestion(
                                  i,
                                  "answer",
                                  Number(e.target.value),
                                )
                              }
                            >
                              <option value="" disabled>Choose the correct answer</option>
                              {q.options.map((o, j) => o.trim() && (
                                <option key={j} value={j}>
                                  {choiceLetter(j)}. {o}
                                </option>
                              ))}
                            </select>
                          </WritingField>
                          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
                            <button
                              type="button"
                              className="rounded-lg px-3 py-2 text-sm font-semibold text-rose-800 hover:bg-rose-50"
                              onClick={() => ask({ kind: "question", index: i })}
                            >
                              Delete question
                            </button>
                            <div aria-label="Question navigation" className="flex gap-2">
                              <button type="button" aria-label="Back to previous question" className={secondary} disabled={i === 0} onClick={() => setQuestionIndex(i - 1)}>Back</button>
                              <button type="button" aria-label="Next question" className={secondary} disabled={i === questions.length - 1} onClick={() => setQuestionIndex(i + 1)}>Next</button>
                            </div>
                          </div>
                        </fieldset>
                      ))}
                      <div className="flex items-center gap-2 overflow-x-auto pb-2">
                      <button
                        type="button"
                        className={secondary + " shrink-0 whitespace-nowrap"}
                        onClick={() => {
                          mark(true);
                          setQuestions([...questions, newQuestion()]);
                          setQuestionIndex(questions.length);
                        }}
                      >
                        Add question
                      </button>
                      <label className={secondary + " shrink-0 cursor-pointer whitespace-nowrap focus-within:ring-2 focus-within:ring-rose-700"}>
                        {quizImporting ? "Reading quiz PDF…" : "Import quiz PDF"}
                        <input type="file" accept=".pdf,application/pdf" className="sr-only" disabled={quizImporting} onChange={importQuiz} />
                      </label>
                      </div>
                      {quizImportMessage && <p role={quizImportMessage.error ? "alert" : "status"} className={"text-sm " + (quizImportMessage.error ? "text-rose-800" : "text-emerald-800")}>{quizImportMessage.text}</p>}
                    </>
                  ) : (
                    <p>Add a reading section or a knowledge check to begin.</p>
                  )}
                </div>
              </div>

              {!quizOnly && <details>
                <summary className="learn-disclosure">Live donor reading</summary>
                <div className="learn-phone !h-auto max-h-96 overflow-y-auto">
                  <article className="space-y-3 bg-white p-5">
                    {record.image && <img src={learnImageSrc(record.image)} alt="" />}
                    <h3 className="text-xl font-bold">{record.title}</h3>
                    <p>{record.summary}</p>
                    {blocks.filter((b) => b.text).map((b) => (
                      <section key={b.id}><strong>{b.label}</strong><p className="whitespace-pre-line">{b.text}</p></section>
                    ))}
                  </article>
                </div>
              </details>}
              <div className="flex justify-end border-t border-slate-200 pt-4">
                <button
                  type="button"
                  className={primary + " inline-flex items-center gap-2"}
                  disabled={coverLoading || quizImporting || readingImporting}
                  onClick={() => expand(true)}
                >
                  <FiSmartphone aria-hidden="true" /> Open donor preview
                </button>
              </div>
            </>
          )}
          {step === 3 && (
            <>
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="border-b border-slate-200 bg-slate-50 px-5 py-3">
                  <h3 className="font-bold">{record.watchLesson ? "Review your video lesson" : standaloneQuiz ? "Review your quiz" : "Review your module"}</h3>
                </div>
                <div className="border-b border-slate-200 px-5 py-4">
                  <p className="text-xl font-bold">{draft.module.title}</p>
                </div>
                {!videoOnly && <dl className="grid grid-cols-3 divide-x divide-slate-200">
                  {[[blocks.length, "Reading sections"], [questions.length, "Quiz questions"], [children.length, "Linked items"]].map(([count, label]) => (
                    <div key={label} className="min-w-0 px-3 py-3 sm:px-5">
                      <dt className="text-xs font-medium text-slate-600">{label}</dt>
                      <dd className="mt-1 text-xl font-bold">{count}</dd>
                    </div>
                  ))}
                </dl>}
              </section>
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <h4 className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3 font-bold">
                  <FiClipboard aria-hidden="true" className="text-[#870013]" />
                  Publishing checklist
                </h4>
                <div className="divide-y divide-slate-200">
              {issues.length ? (
                issues.map(([msg, n, i, q], k) => (
                  <button
                    className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left text-sm font-semibold text-rose-800 hover:bg-rose-50"
                    key={k}
                    onClick={() => {
                      goto(n);
                      if (typeof i === "number") {
                        select(i);
                        if(typeof q === "number") setQuestionIndex(q);
                        requestAnimationFrame(()=>area.current?.querySelector(i===blocks.length?"fieldset:not([hidden]) textarea":"[data-reading-text]")?.focus());
                      }
                      if (typeof i === "string") requestAnimationFrame(() => {
                        const target = area.current?.querySelector(`[name="${i}"]`);
                        const details = target?.closest("details");
                        if (details) details.open = true;
                        target?.focus();
                      });
                    }}
                  >
                    {msg} <FiArrowRight aria-hidden="true" className="shrink-0" />
                  </button>
                ))
              ) : (
                <p role="status" className="flex items-center gap-2 px-5 py-3 text-sm font-semibold text-emerald-800">
                  <FiCheck aria-hidden="true" className="shrink-0" />
                  Required information and content are ready.
                </p>
              )}
              {!record.source && (
                <p className="flex items-center gap-2 px-5 py-3 text-sm text-slate-600">
                  <FiInfo aria-hidden="true" className="shrink-0" />
                  <span><strong>Optional</strong> · Credit your educational source.</span>
                </p>
              )}
                </div>
                <div className="flex justify-end border-t border-slate-200 px-5 py-3">
                  <button className={secondary} onClick={() => expand(true)}>
                    Preview as Donor
                  </button>
                </div>
              </section>
            </>
          )}
          {step === 4 && (
            <>
              <h3 className="text-xl font-bold">{standaloneQuiz ? "Save your quiz" : "Save your module"}</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <section className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  <div className="flex flex-1 items-start gap-3 p-5">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-700"><FiFileText aria-hidden="true" /></span>
                    <div>
                      <h4 className="font-bold">Keep as a draft</h4>
                      <p className="mt-1 text-sm text-slate-600">Save your progress and continue editing from Manage content.</p>
                    </div>
                  </div>
                  <div className="border-t border-slate-200 px-5 py-3">
                    <button type="button" className={secondary} disabled={coverLoading || quizImporting || readingImporting} onClick={() => ask({ kind: "draft" })}>Save as draft</button>
                  </div>
                </section>
                <section className="flex flex-col overflow-hidden rounded-2xl border border-rose-200 bg-rose-50/40">
                  <div className="flex flex-1 items-start gap-3 p-5">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-rose-100 text-[#870013]"><FiSend aria-hidden="true" /></span>
                    <div>
                      <h4 className="font-bold">Publish to Donor Preview</h4>
                      <p className="mt-1 text-sm text-slate-600">{issues.length ? "Complete the required items in your checklist before publishing." : standaloneQuiz ? "Make this quiz visible in the local donor preview." : "Make this module visible in the local donor preview."}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 border-t border-rose-200 px-5 py-3">
                    <button type="button" className={primary} disabled={!!issues.length || coverLoading || quizImporting || readingImporting} onClick={() => ask({ kind: "publish" })}>{standaloneQuiz ? "Publish quiz" : standaloneMyth ? "Publish card" : "Publish module"}</button>
                    {issues.length > 0 && <button type="button" className={secondary} onClick={() => goto(3)}>Review {issues.length} {issues.length === 1 ? "required fix" : "required fixes"}</button>}
                  </div>
                </section>
              </div>
            </>
          )}
        </div>
        <p className="text-xs text-slate-500">
          Prototype workspace · Saved content lasts for this browser session.
        </p>
      </LearnDialog>
      <AnimatePresence>{expanded && <Motion.div key="reader" exit={{opacity:0}} transition={{duration:reduced?0:.18}}>{renderPreview(previewRecords, record.id, () => expand(false))}</Motion.div>}</AnimatePresence>
      <AnimatePresence>
        {websiteOpen && (
          <Motion.div key="website-import" exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.18 }}>
            <WebsiteImport close={() => setWebsiteOpen(false)} createDraft={(reading) => {
              addImportedReading(reading);
              setWebsiteOpen(false);
            }} />
          </Motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>{confirm && (<Motion.div key={confirm.kind} exit={{opacity:0}} transition={{duration:reduced?0:.18}}>
        <LearnDialog
          title={
            {
              publish: standaloneQuiz ? "Publish this quiz?" : "Publish this module?",
              draft: "Save as draft?",
              template: "Replace the reading outline?",
              discard: "Discard unsaved changes?",
              remove: "Remove this section?",
              question: "Remove this question?",
            "quiz-count": "Reduce the question count?",
            category: "Change learning category?",
            }[confirm.kind]
          }
          narrow
          close={() => ask(null)}
        >
          <p className="p-2">
            {
              {
                publish:
                  standaloneQuiz ? "The quiz will appear in this session’s donor preview when its parent module or lesson is published." : "Donors can explore the module in this session’s preview.",
                draft:
                  "A draft stays in the management library and is hidden from donor view.",
                template:
                  "The new suggested sections appear first. Existing text with a different heading is kept below so you can move it.",
                discard: "Your edits since opening the builder will be lost.",
                remove:
                  "This section and its text will be removed from your outline.",
                question:
                  "This question and its answer choices will be removed.",
              }[confirm.kind]
            }
          </p>
          {confirm.kind === "quiz-count" && <p>Questions after the selected count and their answers will be removed.</p>}
          {(confirm.kind === "template" || confirm.kind === "category") && <div className="rounded-lg bg-slate-50 p-3 text-sm">
            <strong>New outline</strong>
            <p>{(confirm.kind === "template" ? templates[confirm.name][1] : categoryLayouts[confirm.category]?.[1])?.join(" → ") || "Knowledge check"}</p>
            <p>Text with a matching heading stays in place. Other written sections are kept below the suggested sections.</p>
          </div>}
          <div className="flex gap-2 p-2">
            <button className={secondary} onClick={() => ask(null)}>
              Keep editing
            </button>
            <button
              className={primary}
              onClick={() => {
                if (confirm.kind === "publish" || confirm.kind === "draft")
                  return commit(
                    confirm.kind === "publish" ? "Published" : "Draft",
                  );
                if (confirm.kind === "discard") return close();
                if (confirm.kind === "category") {chooseCategory(confirm.category);ask(null);return;}
                if (confirm.kind === "quiz-count") {setQuestions(questions.slice(0,confirm.count));setQuestionIndex(Math.min(questionIndex,confirm.count-1));mark(true);ask(null);return;}
                if (confirm.kind === "template")
                  return changeTemplate(confirm.name);
                if (confirm.kind === "remove") {
                  setBlocks(blocks.filter((_, i) => i !== at));
                  select(Math.max(0, at - 1));
                } else
                  {setQuestions(questions.filter((_, i) => i !== confirm.index));setQuestionIndex(Math.max(0,Math.min(questionIndex,questions.length-2)));}
                mark(true);
                ask(null);
              }}
            >
              Confirm{" "}
              {confirm.kind === "template" || confirm.kind === "category"
                ? "replacement"
                : confirm.kind === "question"
                  ? "removal"
                  : confirm.kind}
            </button>
          </div>
        </LearnDialog>
      </Motion.div>)}</AnimatePresence>
    </>
  );
}
