// @ts-check

import { fishForMarket, sellableQuantity } from "./lib/food.mjs";
import { crystalSaleOffer, keptCrystal, sellBatches } from "./lib/sell.mjs";

/** @type {import("./ctx.js").BehaviorMeta} */
export const meta = {
  actionKinds: ["trade"], reads: ["inventory", "merchants"],
  effects: [
    "May sell whole batches of carried items for crystal when loaded or overburdened, including food above the configured food reserve and inventory unrelated to the gathered resource. Checks the heaviest carried item first, then other items if it cannot sell that item.",
    "Outside an active job, may sell ten or more surplus fish in a space with a fish buyer, keeping at least one meal and the configured food reserve.",
    "With crystalTarget, may sell the fewest whole batches of a carried non-food item before loaded whose crystal after the depot's sale fee covers the remaining target. The coordinator picks the nearest merchant that buys the item, and the trade can cause travel there.",
  ],
};

/**
 * @param {import("./ctx.js").Ctx} ctx
 * @returns {import("./ctx.js").Decision}
 */
export function decide(ctx) {
  const { load, inventory, spaceId } = ctx.self;
  const minimumFood = typeof ctx.params.minimumFood === "number" ? ctx.params.minimumFood : 0;
  if (load.state !== "normal") {
    const itemIds = new Set([...(load.heaviestItem ? [load.heaviestItem] : []), ...Object.keys(inventory).sort()]);
    for (const itemId of itemIds) {
      const action = sellBatches(ctx, itemId, sellableQuantity(inventory, itemId, minimumFood, ctx.foodItemIds));
      if (action) return { kind: "act", action };
    }
  }
  const fish = load.state === "normal"
    ? fishForMarket(inventory, minimumFood, ctx.self.isPerformingJob, ctx.foodItemIds)
    : 0;
  if (fish > 0 && ctx.merchants.some((m) =>
    m.spaceId === spaceId && m.offer.acceptsItemId === "fish" && m.offer.paysItemId === "crystal")) {
    const action = sellBatches(ctx, "fish", fish);
    if (action) return { kind: "act", action };
  }
  const target = ctx.params.crystalTarget;
  if (typeof target !== "number" || !Number.isFinite(target)) return { kind: "idle" };
  const gap = target - (inventory.crystal ?? 0);
  if (gap <= 0) return { kind: "idle" };
  const itemIds = Object.keys(inventory)
    .filter((itemId) => itemId !== "crystal" && !ctx.foodItemIds.includes(itemId))
    .sort();
  for (const itemId of itemIds) {
    const sale = crystalSaleOffer(ctx, itemId);
    if (!sale) continue;
    let lots = Math.ceil(gap / sale.offer.paysQuantity);
    while (keptCrystal(sale.offer, lots) < gap) lots += 1;
    const quantity = lots * sale.offer.acceptsQuantity;
    if ((inventory[itemId] ?? 0) < quantity) continue;
    const action = sellBatches(ctx, itemId, quantity);
    if (action) return { kind: "act", action };
  }
  return { kind: "idle" };
}
