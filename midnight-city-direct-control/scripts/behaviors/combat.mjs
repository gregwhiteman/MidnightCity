// @ts-check

export const ENEMY_DISTRICT_ID = "forest-rivers";

const CRYSTAL_MINIMUM_REASON = "combat requires at least";
const RESPAWN_REASON = "enemy is not available";

/** @type {import("./ctx.js").BehaviorMeta} */
export const meta = {
  actionKinds: ["travel_to_district", "attack", "move_to"], reads: ["context", "progression"],
  effects: ["Travels to the enemy district, moves within reach, and attacks with the selected style. The default is melee in the Amoeba Wilds."],
};

/** @param {import("./ctx.js").Ctx} ctx */
function fightDistrict(ctx) {
  return typeof ctx.params.districtId === "string" ? ctx.params.districtId : ENEMY_DISTRICT_ID;
}

/** @param {import("./ctx.js").Ctx} ctx */
export function progressionQuery(ctx) {
  return ctx.self.spaceId === fightDistrict(ctx) ? { view: "combat" } : null;
}

/**
 * @param {import("./ctx.js").CtxEnemy} enemy
 * @param {"meleeFailureReason" | "rangedFailureReason"} failure
 * @param {boolean} allowBlockedTerrain
 */
export function isUsableEnemy(enemy, failure, allowBlockedTerrain) {
  const reason = enemy[failure];
  return reason == null || (enemy.approachPosition != null &&
    (reason.startsWith("move within") || (allowBlockedTerrain && reason === "the attack is blocked by terrain")));
}

/** @param {import("./ctx.js").CtxEnemy[]} enemies @param {import("./ctx.js").Params} params */
export function requestedEnemies(enemies, params) {
  if (typeof params.enemyId === "string") return enemies.filter((enemy) => enemy.enemyId === params.enemyId);
  if (typeof params.enemyIds !== "string") return enemies;
  const ids = new Set(params.enemyIds.split(","));
  return enemies.filter((enemy) => ids.has(enemy.enemyId));
}

/**
 * @param {import("./ctx.js").Ctx} ctx
 * @returns {import("./ctx.js").Decision}
 */
export function decide(ctx) {
  const district = fightDistrict(ctx);
  if (ctx.self.spaceId !== district) return { kind: "act", action: ctx.travelToDistrict(district) };

  const finite = ctx.params.until === "hit" || ctx.params.until === "defeat";
  const style = ctx.params.style === "ranged" ? "ranged" : "melee";
  const failure = style === "ranged" ? "rangedFailureReason" : "meleeFailureReason";
  const named = ctx.params.enemyName ?? ctx.params.enemyId;
  const enemies = requestedEnemies(ctx.enemies, ctx.params);
  const assigned = enemies.find((enemy) => enemy.enemyId === ctx.params.targetEnemyId);
  const target = assigned && isUsableEnemy(assigned, failure, finite) ? assigned
    : enemies.find((enemy) => enemy[failure] == null) ?? enemies.find((enemy) => isUsableEnemy(enemy, failure, finite));
  if (target) {
    if (target[failure] == null) return { kind: "act", action: ctx.attack(target.enemyId, style) };
    if (target.approachPosition) return { kind: "act", action: ctx.moveTo(target.approachPosition) };
  }

  const living = enemies.find((enemy) => enemy.approachPosition != null);
  const blocked = living ?? enemies[0];
  const reason = blocked?.[failure];
  if (finite) {
    if (!blocked) return { kind: "blocked", reason: named ? `Enemy ${named} is unavailable in ${district}` : `No enemy is available in ${district}` };
    if (!living && enemies.some((enemy) => enemy[failure] === RESPAWN_REASON)) {
      return { kind: "idle", reason: named ? `Waiting for ${named} to return` : `Waiting for an enemy to return in ${district}` };
    }
    return { kind: "blocked", reason: `${blocked.enemyId}: ${reason}` };
  }
  if (reason?.startsWith(CRYSTAL_MINIMUM_REASON)) return { kind: "blocked", reason };
  return { kind: "idle" };
}
