import type { Action, Ctx, CtxMerchant } from "../ctx.js";

export const SALE_FEE_PERMILLE: number;

export function keptCrystal(offer: CtxMerchant["offer"], lots: number): number;

export function sellBatches(ctx: Ctx, itemId: string, quantity: number): Action | null;

export function crystalSaleOffer(ctx: Ctx, itemId: string): CtxMerchant | null;
