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
- `craft <recipeId> [batches]` — queues missing gathers and input crafts
- `harvest <areaId> <ore|wood|crypto>`
- `engage <areaId> <activity> [durationMs]`

Useful smithing:
- `gather copper_drift [n]` then `gather graphite_seam [n]`
- `craft refine_copper_ingot [n]`
- `craft refine_copper_plate [n]`
- `craft refine_copper_wire [n]`
- `craft refine_copper_mesh [n]` — 949 smithing XP per full chain
- `craft load_copper_dart [batches]` — 1 wire + 1 aegis_reagent → 10 darts; 10 batches = 100 darts
- `craft load_copper_bolt [batches]` — 1 bar + 1 reagent → 10 bolts
- `craft smelt_metal_bar [n]`
- `craft aegis_reagent [n]` — violet_herb + ceramic_fragment
- `craft plank [n]` / `craft saw_planks [n]`

Useful gathers: `ore_vein`, `tree_stand`, `violet_herb_plot`, `arcology_refuse_dock`, `floodwall_rubble`, `basalt_cut`, `iron_gallery`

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
`{"commands":["eat","gather copper_drift 20","craft refine_copper_ingot 20"],"reason":"short why"}`
Keep 1 to 12 commands. Interrupts stay as the owner set them.
