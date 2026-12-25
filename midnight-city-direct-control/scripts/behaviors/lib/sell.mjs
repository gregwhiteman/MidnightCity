// @ts-check

/** Must equal the coordinator's SALE_FEE_PERMILLE, the per mille share of a sale for crystal that the depot keeps. */
export const SALE_FEE_PERMILLE = 30;

/**
 * The crystal that `lots` batches pay after the fee, rounded down over the
 * whole sale as the coordinator rounds it.
 * @param {import("../ctx.js").CtxMerchant["offer"]} offer
 * @param {number} lots
 */
export function keptCrystal(offer, lots) {
  return Math.floor((lots * offer.paysQuantity * (1000 - SALE_FEE_PERMILLE)) / 1000);
}

/**
 * @param {import("../ctx.js").Ctx} ctx
 * @param {string} itemId
 * @param {number} quantity
 * @returns {import("../ctx.js").Action | null}
 */
export function sellBatches(ctx, itemId, quantity) {
  const sale = crystalSaleOffer(ctx, itemId);
  if (!sale) return null;
  const lots = Math.floor(quantity / sale.offer.acceptsQuantity);
  return keptCrystal(sale.offer, lots) > 0
    ? ctx.tradeNearest(itemId, "crystal", lots * sale.offer.acceptsQuantity)
    : null;
}

/**
 * @param {import("../ctx.js").Ctx} ctx
 * @param {string} itemId
 * @returns {import("../ctx.js").CtxMerchant | null}
 */
export function crystalSaleOffer(ctx, itemId) {
  return (
    ctx.merchants
      .filter(
        (merchant) =>
          merchant.offer.acceptsItemId === itemId &&
          merchant.offer.paysItemId === "crystal" &&
          merchant.offer.acceptsQuantity > 0 &&
          merchant.offer.paysQuantity > 0,
      )
      .sort(
        (left, right) =>
          right.offer.paysQuantity / right.offer.acceptsQuantity -
            left.offer.paysQuantity / left.offer.acceptsQuantity ||
          left.name.localeCompare(right.name),
      )[0] ?? null
  );
}
