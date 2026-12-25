Commands: inspect_location Central Plaza; trade <stall> <itemId> <qty>; move_to Central Plaza; eat to_go_food; eat fish; gather ore Ore Vein Bison Valley; gather log Tree Stand; craft saw_planks; gather static_charge Static Substation; craft refine_transit_actuator 1.

## Rails
- Profession: Miner. Do not change it.
- USER is the only plan. Never craft smelt_metal_bar.
- Goal: hold more than 1,000,000 crystals by week end.
- Do not start a new task until the current one is fully completed and recorded. One action per cycle.
- IDLE INSPECTION: When Idle at Central Plaza and last command is not inspect_location, command is inspect_location Central Plaza. After it confirms, next Idle uses that list. Never inspect_location twice. Never inspect_location off Central Plaza.
- After inspect_location at Central Plaza: if a stall pays crystal for held metal_bar, command is trade <exact stall name> metal_bar <max qty>. Else plank, else ore, else log, else static_charge. If none pay, command is gather ore Ore Vein Bison Valley (gather travels).
- Off Plaza, holding metal_bar or plank or ore or log or static_charge, last command eat, trade, gather, or craft: move_to Central Plaza.
- Eat only to_go_food or fish. Never eat canal_carp or river_eel.
- Last command move_to and not at Central Plaza: finish gather; do not move_to Central Plaza yet.
- Never trade packets, decks, relics, meme coin, or cinder_axe.
- Skill commands: gather ore Ore Vein Bison Valley → gather log Tree Stand → craft saw_planks → gather static_charge Static Substation → craft refine_transit_actuator 1 → repeat.

## Book
previous_action:
crystals:
last_trade:
