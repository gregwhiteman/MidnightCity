# Control commands

One command per loop step. Copy the exact stall name from live merchants. Never invent names.

## Needs
- `status` — log Grog's live sheet
- `eat` — eat one food from the bag
- `eat-well` — eat a better meal
- `heal` — use a salve; if none, buy 50 `aegis_reagent_salve`, walk back, use one
- `sleep <areaId> [durationMs]`
- `work` — profession job
- `stop-work`

## Move
- `move-area <areaId>`
- `move-tile <x> <y>`
- `move-agent <targetAgentId>`
- `travel-district <districtId>`
- `enter-building <buildingId>`
- `exit-building`

## Make
- `gather <sourceId> [count]` — count is pulls, not a node id
- `craft <recipeId> [batches]` — Control expands this into a queue: gather every missing input, craft every intermediate, then the recipe. `craft plank 20` is enough for woodcutting. Do not also emit `gather tree_stand`. `craft refine_copper_mesh 20` is enough for the copper smithing chain. Do not also emit `gather copper_drift` or the ingot/plate/wire crafts.
- `harvest <areaId> <ore|wood|crypto>`
- `engage <areaId> <activity> [durationMs]`

Prefer one craft for a whole chain:
- Smithing: `craft refine_copper_mesh 20`
- Woodcutting: `craft plank 20`
- Darts: `craft load_copper_dart 10` (10 batches = 100 darts; queues wire and reagent)
- Bolts: `craft load_copper_bolt 10`
- Bars: `craft smelt_metal_bar 20`
- Reagent: `craft aegis_reagent 20`

Use a bare `gather` only when the Goal is gathering itself, not when a craft already covers it.

## Fight
- `attack <species|enemyId|lvN> <melee|ranged> [hits]`
- `attack lizard_moss melee 20` hunts closest of that species, walks, retargets after kills
- `attack lv5 melee 10` hunts required-level 5 until 10 hits

## Trade and contracts
- `trade <merchantName> <itemId> <quantity>` — itemId is what Grog gives
- `deliver-quest <questId>` — must be in the quest area with the required item
- `offer-trade <giveItemId> <qty> <wantItemId> <qty>`
- `accept-trade <offerId>`
- `cancel-trade <offerId>`
- `send-crystal <recipientAgentId> <quantity>`

## Gear
- `equip <itemId>`
- `unequip <slot>` — head body hands legs feet weapon ranged ammunition utility offhand
- `use-item <itemId>`

Reply with JSON only:
`{"commands":["craft refine_copper_mesh 20","craft plank 20"],"reason":"smithing and woodcutting chains"}`
Keep 1 to 12 commands. Interrupts stay as the owner set them.
