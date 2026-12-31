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
- `craft <recipeId> [batches]` — Control expands this into a queue: gather every missing input, craft every intermediate, then the recipe. Do not also emit those gathers.
- `harvest <areaId> <ore|wood|crypto>`
- `engage <areaId> <activity> [durationMs]`

Use a bare `gather` only when the Goal is gathering itself, not when a craft already covers it. Pick crafts from the Goal skills, not from examples.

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

Reply with JSON only: `{"commands":["..."],"reason":"name the Goal skills"}`
Keep 1 to 12 commands. Interrupts stay as the owner set them. Do not emit `status`, `move-area`, or the live location unless the Goal asks to travel. `attack` already walks to the enemy.
