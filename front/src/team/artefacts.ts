import { extractMessageText } from "../utils/conversationSummary";

const FENCES = [
  { language: "html", extension: "html" },
  { language: "mermaid", extension: "mmd" },
  { language: "graphviz", extension: "dot" },
  { language: "dot", extension: "dot" },
  { language: "vega", extension: "vega.json" },
  { language: "vega-lite", extension: "vega.json" },
  { language: "chart", extension: "chart.js" },
];

/** The artifact a team message carries: its first diagram/document fence, or the text. */
export function extractArtefact(message: any) {
  const text = extractMessageText(message).trim();
  for (const fence of FENCES) {
    const match = text.match(
      new RegExp("```" + fence.language + "\\s*\\n([\\s\\S]*?)```", "i"),
    );
    if (match?.[1]?.trim()) {
      return { content: match[1].replace(/\n$/, ""), extension: fence.extension };
    }
  }
  return { content: text, extension: "md" };
}
