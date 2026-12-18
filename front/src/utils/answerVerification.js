// LLM-as-judge verification of a chat answer against the Arcana excerpts the
// turn cited. Sentences are labelled entailed / partial / contradicted /
// unsupported / no_claim; a quoted evidence passage must really appear in its
// excerpt or the label is voided to unsupported.
import { createBackendClient } from "../apis/openaiClient";
import { judgeModel } from "./openAnswerJudge";

const BATCH_SIZE = 15;
const MAX_SENTENCES = 80;
const MAX_QUOTE_CHARS = 600;

const LABELS = new Set([
  "entailed",
  "partial",
  "contradicted",
  "unsupported",
  "no_claim",
]);
const QUOTED = new Set(["entailed", "partial", "contradicted"]);

const JUDGE_INSTRUCTIONS = `Du prüfst die Sätze einer Tutor-Antwort gegen die bereitgestellten Kursauszüge. Für jeden nummerierten Satz schreibe zuerst einen kurzen Grund und vergib dann genau ein Label:
- entailed: ein Auszug gibt den Satz wieder
- partial: ein Auszug stützt einen Teil, der Rest geht darüber hinaus
- contradicted: ein Auszug sagt ausdrücklich das Gegenteil über denselben Sachverhalt
- unsupported: eine inhaltliche Aussage, die kein Auszug stützt
- no_claim: keine prüfbare Aussage, z. B. Begrüßung, Rückfrage an die lernende Person oder Hinweis, dass das Material etwas nicht abdeckt

Jede inhaltliche Aussage zählt, auch wenn sie keinen Auszug zitiert; wenn kein Auszug sie stützt, ist sie unsupported, selbst wenn sie wahr ist. Fehlende Belege sind kein Widerspruch: Ein Auszug über etwas anderes widerspricht nicht automatisch. Sei nachsichtig bei Einleitungen, Zusammenfassungen und Übergängen, die den Inhalt der Auszüge nur verkürzt wiedergeben.

Bei entailed, partial und contradicted nenne die Nummer des Auszugs und kopiere die entscheidende Passage wörtlich aus diesem Auszug. Sonst sind source und quote null. Urteile ausschließlich anhand der Auszüge, nicht aus eigenem Wissen.

Antworte ausschließlich mit einem JSON-Objekt exakt in dieser Form, ohne Markdown-Codeblock:
{
  "verdicts": [
    {"id": 1, "reason": "...", "label": "entailed|partial|contradicted|unsupported|no_claim", "source": 1|null, "quote": "..."|null}
  ]
}`;

const _FENCE = /^\s*(```|~~~)/;
const _MATH = /^\s*\$\$/;
const _SENTENCE_END = /[.!?](?:\s*\[\^\d+(?:\s*,\s*\^\d+)*\])*(?=\s|$)/g;
const _ABBREVIATION =
  /\b(?:[zdu]|z\. ?B|d\. ?h|u\. ?a|bzw|ca|vgl|usw|etc|ggf|bspw|Nr|e\.g|i\.e)\.$/i;
const _LETTER = /[^\W\d_]/;

const text = (value) => String(value ?? "").trim();

/**
 * Sentences of a Markdown answer with offsets into the original text. Code
 * and display math are skipped; list items and headings stand alone.
 */
export function splitAnswerSentences(input) {
  const source = String(input ?? "");
  const sentences = [];
  let inBlock = false;
  let offset = 0;
  const lines = source.match(/[^\n]*\n|[^\n]+$/g) || [];
  for (const lineWithBreak of lines) {
    const line = lineWithBreak.replace(/\r?\n$/, "");
    const start = offset;
    offset += lineWithBreak.length;
    if (_FENCE.test(line) || (_MATH.test(line) && line.split("$$").length % 2 === 0)) {
      inBlock = !inBlock;
      continue;
    }
    if (_MATH.test(line) || inBlock) continue;
    const body = line;
    let cut = 0;
    _SENTENCE_END.lastIndex = 0;
    const ends = [];
    let match;
    while ((match = _SENTENCE_END.exec(body)) !== null) {
      if (_ABBREVIATION.test(body.slice(0, match.index + match[0].length))) {
        continue;
      }
      ends.push(match.index + match[0].length);
    }
    ends.push(body.length);
    for (const end of ends) {
      const raw = body.slice(cut, end);
      const trimmedStartIndex = raw.length - raw.trimStart().length;
      const begin = start + cut + trimmedStartIndex;
      const piece = raw.trim();
      const sentenceEnd = start + end;
      cut = end;
      if (!_LETTER.test(piece)) continue;
      if (piece.endsWith(":")) continue;
      const cleaned = piece.replace(/^(?:[-*+]|\d+\.|#+)\s+/, "");
      sentences.push({
        text: cleaned,
        start: begin,
        end: sentenceEnd,
      });
    }
  }
  return sentences.slice(0, MAX_SENTENCES);
}

function normalizeForQuote(value) {
  return String(value ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[„“”«»″]/g, '"')
    .replace(/[‚‘’‹›′]/g, "'")
    .replace(/[‐‑‒–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

/** Whether `quote` really appears in excerpt `source` (1-based). */
export function quoteInExcerpt(source, quote, excerpts) {
  const excerpt =
    Number.isInteger(source) && source >= 1 && source <= excerpts.length
      ? excerpts[source - 1]
      : "";
  const q = normalizeForQuote(quote);
  return Boolean(excerpt && q && normalizeForQuote(excerpt).includes(q));
}

export function normalizeVerdicts(raw, sentences, excerpts) {
  const data = typeof raw === "string" ? parseJson(raw) : raw;
  const rows = Array.isArray(data?.verdicts) ? data.verdicts : [];
  const result = [];
  for (const row of rows) {
    const id = Number(row?.id);
    if (!Number.isInteger(id) || id < 1 || id > sentences.length) continue;
    const sentence = sentences[id - 1];
    let label = text(row?.label).toLowerCase();
    if (!LABELS.has(label)) continue;
    let source = Number.isInteger(Number(row?.source))
      ? Number(row.source)
      : null;
    let quote =
      typeof row?.quote === "string"
        ? row.quote.trim().slice(0, MAX_QUOTE_CHARS)
        : null;
    if (source === null || source < 1 || source > excerpts.length) {
      source = null;
    }
    if (QUOTED.has(label) && !quoteInExcerpt(source, quote, excerpts)) {
      label = "unsupported";
      source = null;
      quote = null;
    }
    result.push({
      start: sentence.start,
      end: sentence.end,
      label,
      source,
      quote,
    });
  }
  return result;
}

function parseJson(raw) {
  let cleaned = String(raw ?? "").trim();
  if (cleaned.startsWith("```")) {
    const lines = cleaned.split("\n");
    if (["```", "```json"].includes(lines[0]?.trim().toLowerCase())) {
      lines.shift();
    }
    if (lines[lines.length - 1]?.trim() === "```") lines.pop();
    cleaned = lines.join("\n").trim();
  }
  if (!cleaned.startsWith("{")) {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) cleaned = cleaned.slice(start, end + 1);
  }
  return JSON.parse(cleaned);
}

function buildPrompt(sentences, excerpts) {
  const sourceLines = excerpts
    .map((excerpt, index) => `[${index + 1}]: ${excerpt}`)
    .join("\n\n");
  const sentenceLines = sentences
    .map((sentence, index) => `${index + 1}. ${sentence.text}`)
    .join("\n");
  return `Auszüge:\n${sourceLines}\n\nSätze:\n${sentenceLines}`;
}

export async function verifyAnswer({
  answer,
  documents = [],
  model,
  timeout = 60000,
  clientFactory,
}) {
  const value = String(answer ?? "");
  if (!value.trim()) return null;
  const excerpts = (documents || [])
    .map((document) => text(document?.excerpt))
    .filter(Boolean);
  if (excerpts.length === 0) return null;
  const sentences = splitAnswerSentences(value);
  if (sentences.length === 0) return null;
  const modelId = text(model) || judgeModel();
  if (!modelId) return null;
  const client = clientFactory
    ? clientFactory(timeout)
    : createBackendClient(timeout);
  const batches = [];
  for (let index = 0; index < sentences.length; index += BATCH_SIZE) {
    batches.push(sentences.slice(index, index + BATCH_SIZE));
  }
  const results = await Promise.all(
    batches.map(async (batch) => {
      const response = await client.chat.completions.create({
        model: modelId,
        messages: [
          { role: "system", content: JUDGE_INSTRUCTIONS },
          { role: "user", content: buildPrompt(batch, excerpts) },
        ],
        temperature: 0,
        top_p: 1,
        stream: false,
      });
      const content = response?.choices?.[0]?.message?.content;
      const raw = Array.isArray(content)
        ? content.map((part) => part?.text || "").join("")
        : content;
      return normalizeVerdicts(raw, batch, excerpts);
    }),
  );
  const verdicts = results.flat();
  return verdicts.length ? verdicts : null;
}

/** Insert inline marker links after flagged sentences, back to front. */
export function markAnswerVerdicts(markdown, verdicts = []) {
  const flagged = (verdicts || [])
    .map((verdict, index) => ({ ...verdict, index }))
    .filter((verdict) => ["partial", "contradicted", "unsupported"].includes(verdict.label))
    .sort((a, b) => b.end - a.end);
  let output = String(markdown ?? "");
  for (const verdict of flagged) {
    const offset = Number(verdict.end);
    if (!Number.isFinite(offset) || offset < 0 || offset > output.length) {
      continue;
    }
    const token = `[⟦${verdict.index}⟧](#chatai-verdict:${verdict.index})`;
    output = output.slice(0, offset) + token + output.slice(offset);
  }
  return output;
}
