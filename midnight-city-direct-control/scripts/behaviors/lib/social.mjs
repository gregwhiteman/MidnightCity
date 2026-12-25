// @ts-check

/**
 * @param {import("../ctx.js").Params} params
 * @param {string} key
 * @returns {string[]}
 */
export function csvParam(params, key) {
  const value = params[key];
  return typeof value === "string" && value !== "" ? value.split(",") : [];
}

/**
 * @param {import("../ctx.js").CtxAgent} agent
 * @returns {boolean}
 */
export function legalSocialCandidate(agent) {
  return agent.isOpenToTalk !== false && agent.status !== "sleeping";
}

/**
 * @param {import("../ctx.js").Ctx} ctx
 * @returns {import("../ctx.js").CtxGroup | null}
 */
export function goalGroup(ctx) {
  const groupId = ctx.params.groupId;
  return ctx.groups.find((group) => group.groupId === groupId) ?? null;
}

/**
 * @param {import("../ctx.js").Ctx} ctx
 * @param {readonly import("../ctx.js").CtxAgent[]} candidates
 * @param {{ deprioritizedAgentIds?: readonly string[], order?: ReadonlyMap<string, number> }} [options]
 * @returns {string | null}
 */
export function pickConversationTarget(ctx, candidates, options = {}) {
  const deprioritized = new Set(options.deprioritizedAgentIds ?? []);
  const unavailable = new Set(csvParam(ctx.params, "unavailableAgentIds"));
  const order = options.order;
  const eligible = candidates
    .filter((agent) => agent.id !== ctx.self.agentId && legalSocialCandidate(agent) && !unavailable.has(agent.id))
    .sort(
      (left, right) =>
        Number(deprioritized.has(left.id)) - Number(deprioritized.has(right.id)) ||
        (order ? (order.get(left.id) ?? 0) - (order.get(right.id) ?? 0) : 0) ||
        left.id.localeCompare(right.id),
    );
  if (eligible.length === 0) return null;
  const attempt = Number(ctx.params.attempt ?? 0);
  return eligible[(Number.isInteger(attempt) && attempt > 0 ? attempt : 0) % eligible.length]?.id ?? null;
}

/**
 * @param {import("../ctx.js").Ctx} ctx
 * @param {readonly string[]} agentIds
 * @returns {string | null}
 */
export function pickFounder(ctx, agentIds) {
  const founders = new Set(agentIds);
  const candidates = ctx.agents.filter(agent => founders.has(agent.id));
  // Duplicate ids take their last rank in the context, as in the full roster.
  const order = new Map(candidates.map((agent, index) => [agent.id, index]));
  return pickConversationTarget(ctx, candidates, { order });
}
