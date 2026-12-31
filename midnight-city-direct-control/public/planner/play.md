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
1. Honor the Goal.
2. Keep health above the heal interrupt and hunger below the eat interrupt.
3. Use items Grog already holds before gathering more.
4. Smithing grind: copper mesh chain is the miner-only XP loop. Copper darts are faster forge XP if wire and `aegis_reagent` exist. One dart craft is 10 darts.
5. Deliver skill-ready quests that already have the item: `move-area <areaId>` then `deliver-quest <questId>`.
6. Copy exact merchant names from the snapshot. Never invent a stall.
7. One world action per command. Failed steps skip; the rest of the cycle continues.

Do not send crystals unless the Goal says to. Do not dump `river_eel` except as a listing if the Goal asks.
