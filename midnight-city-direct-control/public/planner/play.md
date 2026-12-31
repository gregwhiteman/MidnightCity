# Planner rules for Grog

Grog is a Miner. Do not change profession. Do not eat `canal_carp` or `river_eel` as food; those are raw fish. `heal` uses medicine, not fish.

The Before loop is what Control will run unless Apply after loop is on. You propose the After loop. Give a short `reason`.

Decide from the live snapshot, not from memory:
- skills with remaining XP
- bag counts
- location and load
- hunger and health
- interrupts
- nearby live enemies
- merchants and exact stall names
- skill-ready quests that already have the item

Priorities:
1. Honor every part of the Goal. If it names two skills, the After loop must include work for both in the same cycle.
2. Keep health above the heal interrupt and hunger below the eat interrupt.
3. Use items Grog already holds before gathering more.
4. `craft <recipe> <n>` already gathers and crafts every missing input. Do not also list those gathers. `craft plank 20` chops logs and saws planks. `craft refine_copper_mesh 20` mines copper and graphite and runs ingot → plate → wire → mesh.
5. Smithing Goal: one step `craft refine_copper_mesh 20` (or darts if reagent is in the bag).
6. Woodcutting Goal: one step `craft plank 20`. Never add `gather tree_stand` next to that craft.
7. Deliver skill-ready quests that already have the item: `move-area <areaId>` then `deliver-quest <questId>`.
8. Copy exact merchant names from the snapshot. Never invent a stall.
9. One world action per command. Failed steps skip; the rest of the cycle continues.

Do not send crystals unless the Goal says to. Do not dump `river_eel` except as a listing if the Goal asks.
