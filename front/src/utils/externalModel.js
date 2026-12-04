// One definition of "this model leaves the institution", shared by the routing,
// tool and warning code.
//
// The deployed /models response marks external models only in their display
// name ("OpenAI GPT-6 Astra (External)"); there is no `external` field. Some
// deployments do send the flag, so both are honoured. Callers that only keep an
// id (the Meta chat builds `{ id, name }` itself) fall back to the same id rule
// the backend uses: `openai-*` and `claude*`, except the local
// `openai-gpt-oss-*` engine.
const EXTERNAL_NAME = /\bexternal\b/i;

export function isExternalModel(model) {
  if (!model) return false;
  if (typeof model === "object" && model.external === true) return true;

  const name = typeof model === "object" ? model.name : undefined;
  if (typeof name === "string" && EXTERNAL_NAME.test(name)) return true;

  const id = typeof model === "string" ? model : model.id;
  if (typeof id !== "string" || !id) return false;
  const lower = id.toLowerCase();
  if (/^openai[-_]?gpt[-_]?oss/.test(lower)) return false;
  return lower.startsWith("openai") || lower.startsWith("claude");
}
