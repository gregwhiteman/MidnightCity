export function foodQuantity(
  inventory: Readonly<Record<string, number>>,
  foodItemIds: readonly string[],
): number;
export function sellableQuantity(
  inventory: Readonly<Record<string, number>>,
  itemId: string,
  minimumFood: number,
  foodItemIds: readonly string[],
): number;
export function fishForMarket(
  inventory: Readonly<Record<string, number>>,
  minimumFood: number,
  working: boolean,
  foodItemIds: readonly string[],
): number;
