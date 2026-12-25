// @ts-check

import { toolPurchase } from "./lib/tools.mjs";

/** @type {import("./ctx.js").BehaviorMeta} */
export const meta = {
  actionKinds: ["gather", "trade"],
  reads: ["context", "progression", "inventory", "merchants", "resources"],
  effects: [
    "Gathers sourceId, restricted to areaId when supplied. When every node there is busy, the agent queues at that site. The coordinator can move the agent to the source.",
    "May spend crystals to buy or replace a missing tool listed in toolItemIds before gathering. The trade can cause travel to the merchant; gathers without that tool when it cannot be bought.",
  ],
};

/** @param {import("./ctx.js").Ctx} ctx */
export function progressionQuery(ctx) {
  const id = ctx.params.sourceId;
  if (typeof id !== "string" || !id) return null;
  const needsNodes = !ctx.self.isPerformingJob && typeof ctx.params.areaId === "string" && ctx.params.areaId.length > 0;
  return needsNodes ? { view: "gather", id, nodes: true } : { view: "gather", id };
}

/**
 * @param {import("./ctx.js").Ctx} ctx
 * @returns {import("./ctx.js").Decision}
 */
export function decide(ctx) {
  return planGather(ctx);
}

/**
 * @typedef {"progression" | "inventory" | "merchants" | "resources"} GatherRead
 * @typedef {{kind: "read", read: GatherRead}} MissingRead
 */

/** @overload
 * @param {import("./ctx.js").Ctx} ctx
 * @returns {import("./ctx.js").Decision}
 */
/** @overload
 * @param {import("./ctx.js").Ctx} ctx
 * @param {(read: GatherRead) => boolean} missing
 * @returns {import("./ctx.js").Decision | MissingRead}
 */
/**
 * The runtime has a world snapshot. The skill supplies each missing read when the decision needs it.
 * @param {import("./ctx.js").Ctx} ctx
 * @param {(read: GatherRead) => boolean} [missing]
 * @returns {import("./ctx.js").Decision | MissingRead}
 */
export function planGather(ctx, missing) {
  const { sourceId, areaId, toolItemIds } = ctx.params;
  if (typeof sourceId !== "string" || sourceId.length === 0) {
    return { kind: "blocked", reason: "source_id_missing" };
  }
  if (missing?.("progression")) return { kind: "read", read: "progression" };
  const source = ctx.sources.find((candidate) => candidate.sourceId === sourceId);
  if (!source || source.failureReason) {
    return { kind: "blocked", reason: "gather_source_unavailable" };
  }
  if (ctx.self.isPerformingJob) return { kind: "idle" };
  const tools = typeof toolItemIds === "string" ? toolItemIds.split(",").filter(Boolean) : [];
  if (tools.length && missing?.("inventory")) return { kind: "read", read: "inventory" };
  for (const toolItemId of tools) {
    if ((ctx.self.inventory[toolItemId] ?? 0) > 0) continue;
    if (missing?.("merchants")) return { kind: "read", read: "merchants" };
    const purchase = toolPurchase(ctx, toolItemId);
    if (purchase.kind === "buy") return { kind: "act", action: purchase.action };
  }
  if (typeof areaId !== "string" || areaId.length === 0) {
    return { kind: "act", action: ctx.gather(sourceId) };
  }
  if (missing?.("resources")) return { kind: "read", read: "resources" };
  const inArea = (/** @type {string} */ id) =>
    ctx.resourceNodes.find((node) => node.id === id && node.areaId === areaId);
  const nodeId = source.availableNodeIds.find((id) => inArea(id)?.availableToAgent)
    ?? source.nodeIds.find(inArea);
  return nodeId ? { kind: "act", action: ctx.gather(sourceId, nodeId) } : { kind: "idle" };
}
