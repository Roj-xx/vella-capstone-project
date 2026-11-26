export function parseQuizPdf(pages) {
  const chunks = pages.join("\n").split(/^\s*(?:Question\s+)?\d+[.)\-:]\s+/gim);
  const questions = chunks.slice(1).map((chunk, index) => {
    const fields = [...chunk.matchAll(/^\s*([A-D][.)]|(?:Correct\s+)?Answer\s*:|Explanation\s*:)\s*/gim)];
    const prompt = chunk.slice(0, fields[0]?.index ?? 0).trim();
    const options = [];
    let answer = -1;
    let explanation = "";
    fields.forEach((match, i) => {
      const label = match[1].toUpperCase();
      const value = chunk.slice(match.index + match[0].length, fields[i + 1]?.index ?? chunk.length).trim().replace(/\s+/g, " ");
      if (/^[A-D][.)]$/.test(label)) options[label.charCodeAt(0) - 65] = value;
      else if (label.startsWith("EXPLANATION")) explanation = value;
      else if (/^[A-D][.)]?$/i.test(value)) answer = value.toUpperCase().charCodeAt(0) - 65;
    });
    const filled = options.filter(Boolean);
    if (!prompt || filled.length < 2 || new Set(filled.map((option) => option.toLowerCase())).size !== filled.length || !options[answer] || !explanation) {
      throw Error("Check question " + (index + 1) + ". Include a numbered prompt, distinct A–D choices, Answer: A, and Explanation: …");
    }
    return { prompt: prompt.replace(/\s+/g, " "), options: Array.from(options, (option) => option || ""), answer, explanation };
  });
  if (!questions.length) throw Error("No numbered questions found. Follow the sample quiz PDF format.");
  return questions;
}
