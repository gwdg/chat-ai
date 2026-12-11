// Picks the model a chat should run with when its stored model is not in the
// server's list.
//
// A brand that pins a model must never be silently replaced by a different
// one: `models.fixed` may name several equivalent ids (a gateway can expose the
// same model under another name, e.g. `bridge/…`), so the first one the server
// actually offers wins. If none of them is offered, the caller shows an error
// instead of falling back to an arbitrary model.
//
// Without a brand pin, the user's default model is the fallback. The last
// resort is the first internal (non-external) model: choosing an external model
// on the user's behalf would send their data off-site without them deciding to.
import { brandModelPolicy } from "../config/brandPolicy";

export function resolveModelSelection({
  modelsData,
  currentModelId,
  defaultModelId,
  brand,
} = {}) {
  const models = Array.isArray(modelsData) ? modelsData : [];
  if (!currentModelId || models.length === 0) return { model: null, missing: false };

  const found = models.find((model) => model?.id === currentModelId);
  if (found) return { model: found, missing: false };

  const { candidates } = brandModelPolicy(brand);
  if (candidates?.length) {
    const preferred = candidates
      .map((id) => models.find((model) => model?.id === id))
      .find(Boolean);
    return preferred ? { model: preferred, missing: false } : { model: null, missing: true };
  }

  if (defaultModelId) {
    const fallback = models.find((model) => model?.id === defaultModelId);
    if (fallback) return { model: fallback, missing: false };
  }

  const internal = models.find((model) => model?.external !== true);
  return internal
    ? { model: internal, missing: false }
    : { model: null, missing: true };
}
