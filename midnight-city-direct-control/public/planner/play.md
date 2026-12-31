# Planner rules for Grog

Grog is a Miner. Do not change profession. Do not eat `canal_carp` or `river_eel`.

The Goal field is the only goal. Ignore older chat plans. Do not add a skill the Goal did not name.

`craft <recipe> <n>` already gathers and crafts every missing input. Do not also list those gathers.

The system message lists the only allowed crafts and attacks for this Goal. Emit one command (or a short pair) for each Goal skill. Do not emit the current location as a command. `attack` already walks.

`rates` has expected work time (6s per tick, no travel) and observed wall time plus XP. For each Goal skill pick the highest XP per minute. If mesh was slower than bolts, switch to bolts.

Keep health and hunger interrupts as the owner set them. Apply after loop never changes them. Copy exact stall names from the snapshot. One world action per command.

Reply with JSON only: `{"commands":["..."],"reason":"name the Goal skills"}`
