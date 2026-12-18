// The deployment's own model rows, fetched once and shared. A brand pins *equivalent*
// ids (`deepseek-v4.1-flash-1017` and `bridge/deepseek-v4.1-flash-1017`) because a
// gateway may expose the same model under either name, so a feature that has to send
// one id (the course tutor, a brand-locked chat) has to pick the one this deployment
// lists. Sending the preferred pin blindly fails with the gateway's
// `404 Unknown model/service` when the deployment only offers the other spelling.
import { getModelsData } from "./getModelsData";

const CACHE_TTL_MS = 5 * 60 * 1000;

/** @type {{ at: number; models: Array<{ id?: string }> } | null} */
let cache = null;

/** Test seam: forget the cached model list. */
export function resetModelIdCache() {
  cache = null;
}

/**
 * The model rows this deployment lists, or `null` when the lookup failed. A failed
 * lookup is not cached, so the next caller asks again instead of treating the
 * deployment as empty.
 *
 * @returns {Promise<Array<{ id?: string }> | null>}
 */
export async function getModelsSnapshot() {
  if (!cache || Date.now() - cache.at > CACHE_TTL_MS) {
    let models = null;
    try {
      models = await getModelsData();
    } catch {
      models = null;
    }
    if (!Array.isArray(models) || models.length === 0) return null;
    cache = { at: Date.now(), models };
  }
  return cache.models;
}

/**
 * The ids this deployment lists, or `null` when the lookup failed.
 *
 * @returns {Promise<Set<string> | null>}
 */
export async function getModelIds() {
  const models = await getModelsSnapshot();
  if (!models) return null;
  return new Set(
    models.map((model) => model?.id).filter((id) => typeof id === "string" && id),
  );
}

/**
 * The first of `candidates` this deployment offers, as the full `/models` row, or
 * `null`. The order is the brand's preference order.
 *
 * @param {string[]} candidates
 * @returns {Promise<Record<string, unknown> | null>}
 */
export async function pickOfferedModel(candidates) {
  const models = await getModelsSnapshot();
  return pickFrom(models, candidates);
}

/**
 * Same as `pickOfferedModel`, but reads only the cache and never fetches. For
 * synchronous defaults (a new conversation's settings) that must not wait on a
 * network request; callers fall back to the preferred pin while it is empty.
 *
 * @param {string[]} candidates
 * @returns {Record<string, unknown> | null}
 */
export function peekOfferedModel(candidates) {
  return pickFrom(cache?.models, candidates);
}

function pickFrom(models, candidates) {
  if (!Array.isArray(models) || !Array.isArray(candidates)) return null;
  for (const id of candidates) {
    const row = models.find((model) => model?.id === id);
    if (row) return row;
  }
  return null;
}
