// @ts-check

/**
 * @param {Readonly<Record<string, number>>} inventory
 * @param {readonly string[]} foodItemIds
 * @returns {number}
 */
export function foodQuantity(inventory, foodItemIds) {
  return foodItemIds.reduce((total, itemId) => total + (inventory[itemId] ?? 0), 0);
}

/** The carried food above `minimumFood` meals, or all of any other item.
 * @param {Readonly<Record<string, number>>} inventory
 * @param {string} itemId
 * @param {number} minimumFood
 * @param {readonly string[]} foodItemIds
 * @returns {number}
 */
export function sellableQuantity(inventory, itemId, minimumFood, foodItemIds) {
  const owned = inventory[itemId] ?? 0;
  return foodItemIds.includes(itemId)
    ? Math.max(0, Math.min(owned, foodQuantity(inventory, foodItemIds) - minimumFood))
    : owned;
}

/** Fish have no carry weight. Save a market trip until ten surplus fish accumulate.
 * @param {Readonly<Record<string, number>>} inventory
 * @param {number} minimumFood
 * @param {boolean} working
 * @param {readonly string[]} foodItemIds
 */
export function fishForMarket(inventory, minimumFood, working, foodItemIds) {
  if (working) return 0;
  const surplus = sellableQuantity(inventory, "fish", Math.max(1, minimumFood), foodItemIds);
  return surplus >= 10 ? surplus : 0;
}
