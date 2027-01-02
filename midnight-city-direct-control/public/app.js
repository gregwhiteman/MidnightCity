const {
  loadStore,
  saveStore,
  loadKeys,
  saveKeys,
  readAgent,
  claimable,
  openSession,
  heartbeat,
  releaseSession,
  releaseSessionKeepalive,
  postAction,
  skillGet,
  listMerchants,
  readStats,
  readStaticWorld,
  readProgression,
  listTradeOffers,
  isBusy,
} = window.MCITY || {};
const OBSERVER = "https://midnight.city/observer";

const GROG_ID = "user-agent-zhrdy835mmxvpgu";
const PAINT_SLOTS = ["head", "body", "hands", "legs", "feet", "weapon"];
const EQUIP_LEFT = [
  ["head", "Head"],
  ["body", "Body"],
  ["hands", "Hands"],
  ["legs", "Legs"],
  ["feet", "Feet"],
];
const EQUIP_RIGHT = [
  ["weapon", "Weapon"],
  ["ranged", "Ranged"],
  ["ammunition", "Ammo"],
  ["utility", "Utility"],
  ["offhand", "Offhand"],
];
const EQUIP_SLOTS = [...EQUIP_LEFT, ...EQUIP_RIGHT].map(([key]) => key);
const APPLY_ORDER = ["body", "legs", "feet", "hands", "head", "weapon"];
const SLOT_RECTS_ON = {
  head: [[0.2, 0.02, 0.5, 0.34]],
  body: [[0.04, 0.3, 0.92, 0.36]],
  hands: [
    [0.02, 0.58, 0.26, 0.16],
    [0.72, 0.58, 0.26, 0.16],
  ],
  legs: [[0.2, 0.66, 0.6, 0.16]],
  feet: [[0.16, 0.82, 0.68, 0.16]],
  weapon: [[0.5, 0.14, 0.48, 0.5]],
};
const HEAD_RECTS_WITH_WEAPON = [[0.2, 0.02, 0.42, 0.34]];
const FALLBACK_AGENT = {
  name: "Grog",
  equipment: {
    head: "cinder_helm",
    body: "cinder_cuirass",
    hands: "cinder_gauntlets",
    legs: "cinder_greaves",
    feet: "cinder_sabatons",
    weapon: "cinder_grav_maul",
    ammunition: "copper_bolt",
    utility: "cinder_pulse_shield",
  },
  inventory: {
    cinder_axe: 1,
    cinder_climbing_rig: 1,
    cinder_decoder: 1,
    cinder_farming_kit: 1,
    cinder_infiltration_kit: 1,
    cinder_salvage_kit: 1,
    geothermal_gloves: 1,
    iron_pickaxe: 1,
    obsidian_pickaxe: 1,
    cinder_air_scrubber: 1,
    cinder_cargo_harness: 1,
    cinder_repair_swarm: 1,
    cinder_transit_anchor: 1,
  },
};
const nowEl = document.getElementById("now");
const rackEl = document.getElementById("rack");
const rackRightEl = document.getElementById("rack-right");
const wearEl = document.getElementById("wear");
const benchEl = document.getElementById("bench");
const portraitEl = document.getElementById("portrait");
const wornFrames = [...document.querySelectorAll(".portrait img.frame.worn")];
const mixCanvases = [...document.querySelectorAll(".portrait canvas.mix")];
const skillsEl = document.getElementById("skills");
const invEl = document.getElementById("inv");
const fileWarn = document.getElementById("file-warn");
const dirLink = document.getElementById("dir-link");
const nameEl = document.getElementById("agent-name");
const stateError = document.getElementById("state-error");
const stepsEl = document.getElementById("steps");
const interruptsEl = document.getElementById("interrupts");
const loopGoalEl = document.getElementById("loop-goal");
const plannerEnabledEl = document.getElementById("planner-enabled");
const plannerUrlEl = document.getElementById("planner-url");
const plannerKeyEl = document.getElementById("planner-key");
const plannerMaxEl = document.getElementById("planner-max");
const plannerModelEl = document.getElementById("planner-model");
const plannerApplyEl = document.getElementById("planner-apply");
const plannerDiffEl = document.getElementById("planner-diff");
const afterStepsEl = document.getElementById("after-steps");
const modelChatEl = document.getElementById("model-chat");
const modelChatInput = document.getElementById("model-chat-input");
const loopMsg = document.getElementById("loop-msg");
const loopLog = document.getElementById("loop-log");
const connectMsg = document.getElementById("connect-msg");
const connectToggles = document.querySelectorAll(".connect-toggle");
const runState = document.getElementById("run-state");
const controlLine = document.getElementById("control-line");
const tokenEl = document.getElementById("token");
const agentIdEl = document.getElementById("agent-id");
const pageControl = document.getElementById("page-control");
const pageGrog = document.getElementById("page-grog");
const pageInventory = document.getElementById("page-inventory");
const pageListings = document.getElementById("page-listings");
const openLoop = document.getElementById("open-loop");
const openInv = document.getElementById("open-inv");
const openListings = document.getElementById("open-listings");
const homeLink = document.getElementById("home-link");

const KIND_LABELS = {
  ammunition: "Ammo",
  trade_good: "Trade",
  raw_resource: "Raw",
  processed_material: "Processed",
  medicine: "Medicine",
  utility_equipment: "Utility",
  weapon: "Weapon",
  clothing: "Clothing",
  tool: "Tool",
  armor: "Armor",
  quest_item: "Quest",
  currency: "Currency",
  drink: "Drink",
  food: "Food",
  machine: "Machine",
  other: "Other",
};
const KIND_ORDER = [
  "ammunition",
  "trade_good",
  "raw_resource",
  "processed_material",
  "food",
  "drink",
  "medicine",
  "tool",
  "weapon",
  "armor",
  "clothing",
  "utility_equipment",
  "machine",
  "currency",
  "quest_item",
  "other",
];

const DEFAULT_LOOP = {
  steps: [
    { command: "eat" },
    { command: "craft copper_bolt 20" },
    { command: "eat" },
    { command: "craft plank 100" },
  ],
  interrupts: [
    { stat: "hunger", op: ">", value: 50, command: "eat-well" },
    { stat: "health", op: "<", value: 90, command: "heal" },
  ],
};
const SAFETY_INTERRUPTS = [
  { stat: "hunger", op: ">", value: 50, command: "eat-well" },
  { stat: "health", op: "<", value: 90, command: "heal" },
];
const INTERRUPT_STATS = [
  { id: "hunger", label: "hunger" },
  { id: "health", label: "health %" },
  { id: "hp", label: "health" },
];
const INTERRUPT_OPS = [">", ">=", "<", "<="];

let session = null;
let running = false;
let sending = false;
let stopping = false;
let craftQueue = null;
let logLines = [];
let stepIndex = 0;
let inInterrupt = false;
let inListing = false;
let pendingListings = [];
const interruptArmed = new Map();
let beatTimer = null;
let lastError = null;
let lastAgent = null;
let lastAfterCommands = [];
let lastAfterReason = "";
let plannerChat = [];
let plannerDocsCache = null;
let processRates = [];
const PROCESS_RATE_LIMIT = 24;
const TICK_MS = 6000;
let listingCache = { mine: [], book: [] };
let listingReceivePicked = false;
let listingsNotice = "";
let listingsNoticeKind = "";
let relistJobs = [];
let relistTimer = null;
let relistBusy = false;
let pendingRelist = false;
let drag = null;
const paintImages = Object.create(null);

function storedOwnerKeys() {
  if (typeof loadKeys === "function") return loadKeys();
  const store = loadStore() || {};
  return { token: store.token || "", agentId: store.agentId || "", modelKey: store.modelKey || "" };
}

function persistOwnerKeys(patch = {}) {
  const prev = storedOwnerKeys();
  const token = String(patch.token ?? tokenEl.value.trim() ?? "").trim() || prev.token || "";
  const agentId =
    String(patch.agentId ?? agentIdEl.value.trim() ?? "").trim() || prev.agentId || GROG_ID;
  const modelKey =
    String(patch.modelKey ?? plannerKeyEl?.value.trim() ?? "").trim() || prev.modelKey || "";
  if (typeof saveKeys === "function") saveKeys({ token, agentId, modelKey });
  else if (token) saveStore({ token, agentId, modelKey });
  else saveStore({ agentId, modelKey });
  return { token, agentId, modelKey };
}

function fillOwnerKeys() {
  const stored = storedOwnerKeys();
  if (tokenEl && stored.token && !tokenEl.value.trim()) tokenEl.value = stored.token;
  if (agentIdEl && !(agentIdEl.value || "").trim()) agentIdEl.value = stored.agentId || GROG_ID;
  if (plannerKeyEl && stored.modelKey && !plannerKeyEl.value.trim()) plannerKeyEl.value = stored.modelKey;
}

function keys() {
  const stored = storedOwnerKeys();
  return {
    token: tokenEl.value.trim() || stored.token || "",
    agentId: agentIdEl.value.trim() || stored.agentId || GROG_ID,
    modelKey: plannerKeyEl?.value.trim() || stored.modelKey || "",
  };
}

function commandText(step) {
  if (typeof step === "string") return step;
  if (step?.command) return String(step.command);
  if (!step?.kind) return "";
  if (step.kind === "eat") return "eat";
  if (step.kind === "craft") return ["craft", step.recipeId, step.batches].filter((part) => part != null && part !== "").join(" ");
  if (step.kind === "gather") return ["gather", step.sourceId, step.nodeId].filter(Boolean).join(" ");
  if (step.kind === "move-area" || step.kind === "move_area") return ["move-area", step.areaId].filter(Boolean).join(" ");
  return [String(step.kind).replaceAll("_", "-"), ...Object.entries(step).filter(([key]) => key !== "kind").map(([, value]) => value)].join(" ");
}

function renderSteps(steps) {
  stepsEl.innerHTML = "";
  steps.forEach((step, index) => {
    const li = document.createElement("li");
    li.className = "step";
    li.dataset.index = String(index);
    li.innerHTML = `
      <input data-command value="${esc(commandText(step))}" placeholder="craft copper_bolt 20" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off">
      <button type="button" data-up>Up</button>
      <button type="button" data-remove>Remove</button>
    `;
    stepsEl.appendChild(li);
  });
}

function readSteps() {
  return [...stepsEl.querySelectorAll("li.step")].map((li) => ({
    command: li.querySelector("[data-command]")?.value ?? "",
  }));
}

function optionList(values, selected) {
  return values
    .map((row) => {
      const id = row.id || row;
      const label = row.label || row;
      return `<option value="${esc(id)}"${id === selected ? " selected" : ""}>${esc(label)}</option>`;
    })
    .join("");
}

function renderInterrupts(rows) {
  if (!interruptsEl) return;
  interruptsEl.innerHTML = "";
  (rows || []).forEach((row, index) => {
    const li = document.createElement("li");
    li.className = "interrupt";
    li.dataset.index = String(index);
    li.innerHTML = `
      <span>if</span>
      <select data-stat>${optionList(INTERRUPT_STATS, row.stat)}</select>
      <select data-op>${optionList(INTERRUPT_OPS, row.op)}</select>
      <input data-value type="number" min="0" max="9999" step="1" value="${esc(row.value ?? 0)}">
      <span>then</span>
      <input data-command value="${esc(row.command || "")}" placeholder="eat-well" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off">
      <button type="button" data-remove>Remove</button>
    `;
    interruptsEl.appendChild(li);
  });
}

function readInterrupts() {
  if (!interruptsEl) return [];
  return [...interruptsEl.querySelectorAll("li.interrupt")]
    .map((li) => ({
      stat: li.querySelector("[data-stat]")?.value || "hunger",
      op: li.querySelector("[data-op]")?.value || ">",
      value: Number(li.querySelector("[data-value]")?.value),
      command: String(li.querySelector("[data-command]")?.value || "").trim(),
    }))
    .filter((row) => row.command && Number.isFinite(row.value));
}

function readGoal() {
  return String(loopGoalEl?.value || "").trim();
}

function currentLoop() {
  return {
    steps: readSteps(),
    interrupts: readInterrupts(),
    goal: readGoal(),
    planner: readPlanner(),
  };
}

function readPlanner() {
  return {
    enabled: Boolean(plannerEnabledEl?.checked),
    apply: Boolean(plannerApplyEl?.checked),
    url: String(plannerUrlEl?.value || "").trim() || "http://127.0.0.1:11434/v1",
    model: String(plannerModelEl?.value || "").trim() || "gemma3",
    maxCalls: String(plannerMaxEl?.value || "").trim(),
    after: lastAfterCommands,
    reason: lastAfterReason,
    chat: plannerChat.slice(-40),
  };
}

function fillPlanner(loop) {
  if (loopGoalEl && document.activeElement !== loopGoalEl) {
    loopGoalEl.value = loop?.goal || "";
  }
  const planner = loop?.planner || {};
  if (plannerEnabledEl) plannerEnabledEl.checked = Boolean(planner.enabled);
  if (plannerApplyEl) plannerApplyEl.checked = Boolean(planner.apply);
  if (plannerUrlEl) plannerUrlEl.value = planner.url || "http://127.0.0.1:11434/v1";
  if (plannerModelEl) plannerModelEl.value = planner.model || "gemma3";
  if (plannerMaxEl && document.activeElement !== plannerMaxEl) {
    plannerMaxEl.value = planner.maxCalls != null && planner.maxCalls !== "" ? String(planner.maxCalls) : "8";
  }
  lastAfterCommands = Array.isArray(planner.after) ? planner.after : [];
  lastAfterReason = planner.reason || "";
  plannerChat = Array.isArray(planner.chat) ? planner.chat : [];
  renderAfterSteps(lastAfterCommands, lastAfterReason);
  renderModelChat();
}

function addInterrupt(row) {
  const rows = readInterrupts();
  rows.push(row ?? { stat: "hunger", op: ">", value: 50, command: "eat-well" });
  renderInterrupts(rows);
  saveStore({ loop: currentLoop() });
}

function isEatCommand(command) {
  return /^(eat|eat-well)\b/i.test(String(command || ""));
}

function isHealCommand(command) {
  return /^(heal|use-item)\b/i.test(String(command || ""));
}

function ensureSafetyInterrupts() {
  const rows = readInterrupts();
  let changed = false;
  const hunger = rows.find((row) => row.stat === "hunger" && isEatCommand(row.command));
  if (!hunger) {
    rows.unshift({ ...SAFETY_INTERRUPTS[0] });
    changed = true;
  } else if ((hunger.op === ">" || hunger.op === ">=") && hunger.value > 50) {
    hunger.value = 50;
    changed = true;
  }
  const health = rows.find((row) => row.stat === "health" && isHealCommand(row.command));
  if (!health) {
    rows.push({ ...SAFETY_INTERRUPTS[1] });
    changed = true;
  } else if ((health.op === "<" || health.op === "<=") && health.value < 90) {
    health.value = 90;
    changed = true;
  }
  if (changed) {
    renderInterrupts(rows);
    saveStore({ loop: currentLoop() });
  }
  return rows;
}

function interruptId(row) {
  return `${row.stat}${row.op}${row.value}:${row.command}`;
}

function describeInterrupt(row) {
  const stat = INTERRUPT_STATS.find((item) => item.id === row.stat)?.label || row.stat;
  return `if ${stat} ${row.op} ${row.value} then ${row.command}`;
}

function statValue(agent, stat) {
  if (stat === "hunger") {
    const n = Number(agent?.hunger?.value);
    return Number.isFinite(n) ? n : null;
  }
  const health = Number(agent?.vitals?.health);
  const max = Number(agent?.vitals?.maxHealth);
  if (stat === "hp") return Number.isFinite(health) ? health : null;
  if (stat === "health") {
    if (!Number.isFinite(health)) return null;
    if (Number.isFinite(max) && max > 0) return (health / max) * 100;
    return health;
  }
  return null;
}

function interruptMatches(agent, row) {
  const n = statValue(agent, row.stat);
  if (n == null) return false;
  if (row.op === ">=") return n >= row.value;
  if (row.op === "<") return n < row.value;
  if (row.op === "<=") return n <= row.value;
  return n > row.value;
}

function commandInFlight() {
  return running || sending;
}

function dueInterrupts(agent) {
  if (!commandInFlight()) return [];
  const now = Date.now();
  const due = [];
  for (const row of readInterrupts()) {
    const id = interruptId(row);
    const match = interruptMatches(agent, row);
    if (!match) {
      interruptArmed.delete(id);
      continue;
    }
    const armed = interruptArmed.get(id);
    if (armed === "fired") continue;
    if (typeof armed === "number" && armed > now) continue;
    due.push(row);
  }
  return due;
}

function markInterruptFired(row) {
  interruptArmed.set(interruptId(row), "fired");
}

function cooldownInterrupt(row, ms) {
  interruptArmed.set(interruptId(row), Date.now() + ms);
}

function healItemId(agent) {
  const inv = agent?.inventory || {};
  const preferred = [
    "aegis_reagent_salve",
    "aegis_gel_salve",
    "aegis_powder_salve",
    "aegis_resin_salve",
    "aegis_reagent_tonic",
    "aegis_gel_tonic",
    "aegis_powder_tonic",
    "aegis_resin_tonic",
  ];
  for (const id of preferred) {
    if (Number(inv[id]) > 0) return id;
  }
  for (const [id, qty] of Object.entries(inv)) {
    if (Number(qty) > 0 && itemKind(id) === "medicine") return id;
  }
  return null;
}

const SALVE_ITEM_ID = "aegis_reagent_salve";
const SALVE_BUY_COUNT = 50;

function pickSalveMerchant(merchants, agent) {
  const spaceId = agent?.position?.spaceId;
  const rows = (merchants || []).filter((merchant) => {
    const offer = merchant.offer || {};
    return (
      offer.paysItemId === SALVE_ITEM_ID &&
      offer.acceptsItemId === "crystal" &&
      Number(offer.acceptsQuantity) > 0 &&
      Number(offer.paysQuantity) > 0
    );
  });
  rows.sort((a, b) => {
    const rank = (merchant) => {
      if (merchant.position?.spaceId === spaceId) return 0;
      if (String(merchant.name || "").startsWith("Central ")) return 1;
      return 2;
    };
    const byPlace = rank(a) - rank(b);
    if (byPlace) return byPlace;
    const unitA = Number(a.offer.acceptsQuantity) / Number(a.offer.paysQuantity);
    const unitB = Number(b.offer.acceptsQuantity) / Number(b.offer.paysQuantity);
    return unitA - unitB;
  });
  return rows[0] || null;
}

async function buySalves(agentId, agent, count = SALVE_BUY_COUNT) {
  let merchants = liveWorld.merchants;
  if ((!merchants || !merchants.length) && listMerchants) {
    const data = await listMerchants();
    merchants = data?.merchants || data || [];
    liveWorld.merchants = merchants;
  }
  const vendor = pickSalveMerchant(merchants, agent);
  if (!vendor) throw new Error("No merchant sells aegis reagent salve.");
  const cost = Number(vendor.offer.acceptsQuantity);
  const pays = Number(vendor.offer.paysQuantity);
  const crystal = Number(agent?.inventory?.crystal || 0);
  const batches = Math.min(Math.ceil(count / pays), Math.floor(crystal / cost));
  if (batches < 1) {
    throw new Error(`Need ${cost} crystal for one salve. Bag has ${crystal}.`);
  }
  const quantity = batches * cost;
  const got = batches * pays;
  const name = vendor.trade?.merchantName || vendor.name;
  logLoop(`No salve. Buying ${got} ${SALVE_ITEM_ID} from ${name} for ${quantity} crystal.`);
  const payload = { kind: "trade", merchantName: name, itemId: "crystal", quantity };
  const before = agent;
  before._eventIds = await eventIdsNow();
  logLoop(`From ${whereText(before)}. Payload ${JSON.stringify(payload)}`);
  await postAction(session, payload);
  logLoop("City accepted trade. Watching Grog…");
  const watched = await waitForWorldChange(agentId, before, payload);
  if (!watched?.ok) throw new Error("Salve buy did not finish.");
  return watched.agent || lastAgent;
}

async function prepareHeal(agentId, agent) {
  let live = agent;
  if (!healItemId(live)) {
    const here = live?.position
      ? { spaceId: live.position.spaceId, x: live.position.x, y: live.position.y }
      : null;
    live = await buySalves(agentId, live, SALVE_BUY_COUNT);
    lastAgent = live;
    if (here && !sameTile(live, here)) {
      logLoop(`Returning to ${here.spaceId} (${here.x}, ${here.y}) to keep fighting.`);
      await walkTo(agentId, here);
      live = lastAgent || (await readAgent(agentId));
      lastAgent = live;
    }
  }
  const itemId = healItemId(live);
  if (!itemId) throw new Error("No medicine in the bag after buying salves.");
  return { kind: "use_item", itemId };
}

async function honorInterrupts(agentId) {
  if (inInterrupt || stopping || !commandInFlight()) return false;
  inInterrupt = true;
  let ran = false;
  try {
    for (;;) {
      if (stopping) return ran;
      const agent = lastAgent || (await readAgent(agentId));
      lastAgent = agent;
      const due = dueInterrupts(agent);
      if (!due.length) return ran;
      for (const row of due) {
        if (stopping) return ran;
        const live = lastAgent || agent;
        logLoop(`Interrupt: ${describeInterrupt(row)} (now ${statValue(live, row.stat) ?? "—"})`, "ok");
        markInterruptFired(row);
        ran = true;
        try {
          const action = actionForCommand(row.command);
          if (action.kind === "_status") {
            await logStatus();
            continue;
          }
          const outcome = await executeAction(action, "Interrupt", row.command, { interrupt: true });
          lastAgent = lastAgent || (await readAgent(agentId));
          if (!outcome?.ok) {
            logLoop(`Interrupt command failed: ${row.command}`, "error");
            cooldownInterrupt(row, 20000);
            continue;
          }
          if (interruptMatches(lastAgent, row)) interruptArmed.delete(interruptId(row));
        } catch (error) {
          logLoop(`Interrupt failed: ${error.message}`, "error");
          cooldownInterrupt(row, 20000);
        }
      }
    }
  } finally {
    inInterrupt = false;
  }
}

function watchInterrupts(onDue) {
  const timer = setInterval(() => {
    if (!commandInFlight() || stopping || inInterrupt) return;
    const agentId = keys().agentId;
    if (!agentId) return;
    readAgent(agentId)
      .then((agent) => {
        lastAgent = agent;
        if (!inInterrupt && dueInterrupts(agent).length) onDue();
      })
      .catch(() => {});
  }, 2000);
  return () => clearInterval(timer);
}

function addStep(step) {
  const steps = readSteps();
  steps.push(step ?? { command: "" });
  renderSteps(steps);
  const input = stepsEl.querySelector("li.step:last-child [data-command]");
  if (input) input.focus();
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const LOG_LIMIT = 200;

const RELIST_STORE = "mcity-agent-control-relist";

function persistRelistJobs() {
  try {
    localStorage.setItem(RELIST_STORE, JSON.stringify(relistJobs.slice(0, 8)));
  } catch {
    /* quota */
  }
}

function persistControlState() {
  persistRelistJobs();
  if (!saveStore) return;
  const { token, agentId } = persistOwnerKeys();
  saveStore({
    token,
    agentId,
    logs: logLines,
    craftQueue,
    loop: currentLoop(),
    run: { running, stepIndex },
    rates: processRates,
    relistJobs,
  });
}

function appendLogLine(entry) {
  if (!loopLog || !entry) return;
  const line = document.createElement("div");
  if (entry.kind === "error" || entry.kind === "ok") line.className = `log-${entry.kind}`;
  line.textContent = `${entry.time}  ${entry.message}`;
  loopLog.appendChild(line);
}

function renderLogs() {
  if (!loopLog) return;
  loopLog.replaceChildren();
  for (const entry of logLines) appendLogLine(entry);
  loopLog.scrollTop = loopLog.scrollHeight;
}

function logLoop(message, kind) {
  const entry = {
    time: new Date().toLocaleTimeString(),
    message: String(message),
    kind: kind || "",
  };
  logLines.push(entry);
  if (logLines.length > LOG_LIMIT) logLines = logLines.slice(-LOG_LIMIT);
  if (loopLog && loopLog.childElementCount >= LOG_LIMIT) loopLog.firstChild.remove();
  appendLogLine(entry);
  if (loopLog) loopLog.scrollTop = loopLog.scrollHeight;
  persistControlState();
}

function restoreControlView(stored) {
  logLines = Array.isArray(stored?.logs) ? stored.logs.slice(-LOG_LIMIT) : [];
  renderLogs();
  if (stored?.craftQueue?.steps?.length) {
    craftQueue = stored.craftQueue;
    renderCraftQueue();
  }
  processRates = Array.isArray(stored?.rates) ? stored.rates.slice(0, PROCESS_RATE_LIMIT) : [];
  relistJobs = readStoredRelistJobs(stored);
  if (Number.isInteger(stored?.run?.stepIndex)) stepIndex = stored.run.stepIndex;
}

function readStoredRelistJobs(stored) {
  try {
    const raw = localStorage.getItem(RELIST_STORE);
    if (raw != null) {
      const dedicated = JSON.parse(raw);
      if (Array.isArray(dedicated)) return dedicated.slice(0, 8).map(normalizeRelistJob).filter(Boolean);
    }
  } catch {
    /* fall through */
  }
  return Array.isArray(stored?.relistJobs) ? stored.relistJobs.slice(0, 8).map(normalizeRelistJob).filter(Boolean) : [];
}

function normalizeRelistJob(job) {
  if (!job?.giveItemId || !job?.wantItemId) return null;
  return {
    giveItemId: String(job.giveItemId),
    giveQuantity: Number(job.giveQuantity) || 0,
    wantItemId: String(job.wantItemId),
    wantQuantity: Number(job.wantQuantity) || 0,
    offerId: String(job.offerId || job.id || ""),
    expiresAtMs: Number(job.expiresAtMs) || 0,
  };
}

function storedLease() {
  return loadStore().lease || null;
}

function persistLease(lease) {
  if (!lease?.token || !lease.sessionId) {
    saveStore({ lease: null });
    return;
  }
  saveStore({
    lease: {
      sessionId: lease.sessionId,
      agentId: lease.agentId,
      token: lease.token,
      expiresAt: lease.expiresAt,
      heartbeatIntervalMs: lease.heartbeatIntervalMs,
      leaseTtlMs: lease.leaseTtlMs,
      clientInstanceId: lease.clientInstanceId,
      modelId: lease.modelId,
    },
  });
}

function clearHeartbeat() {
  if (beatTimer) clearInterval(beatTimer);
  beatTimer = null;
}

function startHeartbeat(lease) {
  session = lease;
  persistLease(lease);
  clearHeartbeat();
  const interval = Math.max(5000, (lease.heartbeatIntervalMs || 15000) / 2);
  beatTimer = setInterval(() => {
    if (!session?.token) return;
    heartbeat(session)
      .then((next) => {
        session = next;
        persistLease(session);
      })
      .catch(async (error) => {
        lastError = error.message;
        try {
          const { token, agentId } = keys();
          if (!token || !agentId) throw error;
          session = await openSession(token, agentId);
          persistLease(session);
        } catch (nextError) {
          lastError = nextError.message;
          logLoop(`Heartbeat lost: ${nextError.message}`, "error");
          clearHeartbeat();
          session = null;
          setRunLabel();
        }
      });
  }, interval);
  setRunLabel();
}

function controlHeld() {
  return Boolean(session || storedLease());
}

function setConnectBusy(busy) {
  connectToggles.forEach((btn) => {
    btn.disabled = busy;
  });
}

function actionBusy() {
  return sending || running || isBusy(lastAgent);
}

function busyReason() {
  if (running) return "the loop is running";
  if (sending && craftQueue?.status === "running") return "the craft queue is still running";
  if (sending) return "a command is still running";
  if (isBusy(lastAgent)) {
    const act = lastAgent.activeAction;
    const work = lastAgent.activeWork;
    const detail = act?.kind || work?.kind || work || lastAgent.status || "busy";
    return `Grog is still busy (${detail})`;
  }
  return "a command is still running";
}

function setRunLabel() {
  const held = controlHeld();
  const blocked = actionBusy();
  const queueLive = sending && craftQueue?.status === "running";
  const queueDone = craftQueue?.steps?.filter((step) => step.state === "done").length || 0;
  const queueTotal = craftQueue?.steps?.length || 0;
  runState.textContent = running
    ? "running"
    : queueLive
      ? `queue ${queueDone}/${queueTotal}`
      : sending
        ? "busy"
        : session
          ? "connected"
          : storedLease()
            ? "held"
            : "stopped";
  if (openLoop) openLoop.classList.toggle("running", running);
  connectToggles.forEach((btn) => {
    btn.classList.toggle("on", held);
    btn.setAttribute("aria-pressed", held ? "true" : "false");
    btn.textContent = held ? "Connected" : "Connect";
  });
  const sendBtn = document.getElementById("send-one");
  const startBtn = document.getElementById("start");
  const why = blocked ? `Wait — ${busyReason()}.` : "";
  if (sendBtn) {
    sendBtn.disabled = blocked;
    sendBtn.title = why;
  }
  if (startBtn) {
    startBtn.disabled = blocked;
    startBtn.title = why;
  }
}

function skillProgress(skill) {
  const xp = Number(skill?.xp) || 0;
  const next = skill?.nextLevelXp;
  if (next == null || Number(next) <= 0) {
    return { xp, remaining: 0, pct: 100, maxed: true };
  }
  const need = Number(next);
  const remaining = Math.max(0, need - xp);
  const pct = Math.max(0, Math.min(100, (xp / need) * 100));
  return { xp, remaining, pct, maxed: false };
}

function itemKind(id) {
  return CATALOG[id]?.kind || "other";
}

function kindLabel(kind) {
  return KIND_LABELS[kind] || pretty(kind);
}

function pretty(id) {
  return String(id || "").replaceAll("_", " ");
}

const CATALOG = (() => {
  const src = window.MCITY_ITEMS || { kinds: [], items: [] };
  const byId = Object.create(null);
  for (const row of src.items || []) {
    byId[row[0]] = { name: row[1], kind: src.kinds[row[2]]?.[0], sprite: row[3] };
  }
  return byId;
})();

function itemName(id) {
  return CATALOG[id]?.name || pretty(id);
}

function removedSet() {
  return new Set(loadStore().wearRemoved || []);
}

function saveRemoved(ids) {
  saveStore({ wearRemoved: [...ids] });
}

function pieceHTML(id, home) {
  return `<img class="piece" draggable="false" data-item="${esc(id)}" data-home="${esc(home)}" src="./gear/${encodeURIComponent(id)}.png" alt="${esc(itemName(id))}" title="${esc(itemName(id))}">`;
}

function ownedGear(agent) {
  const eq = agent.equipment || {};
  const body = {};
  for (const slot of PAINT_SLOTS) {
    if (eq[slot]) body[slot] = eq[slot];
  }
  const equipped = {};
  for (const slot of EQUIP_SLOTS) {
    if (eq[slot]) equipped[slot] = eq[slot];
  }
  return { body, equipped };
}

function loadPaint(name, src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      paintImages[name] = img;
      resolve();
    };
    img.onerror = () => resolve();
    img.src = src;
  });
}

function onSlotSrc(slot, frame) {
  const path = frame === 0 ? `./grog/on-${slot}.jpg` : `./grog/on-${slot}-${frame}.jpg`;
  return slot === "body" ? `${path}?v=3` : path;
}

function kitSrc(frame) {
  return `./grog/kit-${frame}.jpg?v=3`;
}

function bodyWeaponSrc(frame) {
  const path = frame === 0 ? `./grog/on-body-weapon.jpg` : `./grog/on-body-weapon-${frame}.jpg`;
  return `${path}?v=3`;
}

function loadPaintImages() {
  const jobs = [0, 1, 2].map((frame) => loadPaint(`idle-${frame}`, `./grog/idle-${frame}.png`));
  for (const slot of PAINT_SLOTS) {
    for (const frame of [0, 1, 2]) {
      jobs.push(loadPaint(`on-${slot}-${frame}`, onSlotSrc(slot, frame)));
    }
  }
  for (const frame of [0, 1, 2]) {
    jobs.push(loadPaint(`kit-${frame}`, kitSrc(frame)));
    jobs.push(loadPaint(`body-weapon-${frame}`, bodyWeaponSrc(frame)));
  }
  return Promise.all(jobs);
}

function setPortraitMode(mode) {
  if (!portraitEl) return;
  portraitEl.classList.remove("mode-bare", "mode-worn", "mode-mix");
  portraitEl.classList.add(`mode-${mode}`);
}

function paintOnSlots(body, removed) {
  return PAINT_SLOTS.filter((slot) => {
    const id = body[slot];
    return Boolean(id) && !removed.has(id);
  });
}

function blitRects(ctx, src, w, h, rects) {
  if (!src) return;
  for (const [fx, fy, fw, fh] of rects) {
    const x = Math.round(fx * w);
    const y = Math.round(fy * h);
    const rw = Math.round(fw * w);
    const rh = Math.round(fh * h);
    ctx.drawImage(src, x, y, rw, rh, x, y, rw, rh);
  }
}

function mixBaseName(slots, frame) {
  const hasWeapon = slots.includes("weapon");
  const hasBody = slots.includes("body");
  if (hasBody && hasWeapon) return `body-weapon-${frame}`;
  if (hasWeapon) return `on-weapon-${frame}`;
  if (hasBody) return `on-body-${frame}`;
  return `idle-${frame}`;
}

function blitSlots(ctx, w, h, slots, frame) {
  const hasWeapon = slots.includes("weapon");
  const hasBody = slots.includes("body");
  for (const slot of APPLY_ORDER) {
    if (!slots.includes(slot)) continue;
    if (slot === "weapon" && hasWeapon) continue;
    if (slot === "body" && hasBody) continue;
    if (slot === "hands" && hasBody) continue;
    const src = paintImages[`on-${slot}-${frame}`];
    if (!src) continue;
    let rects = SLOT_RECTS_ON[slot];
    if (slot === "head" && hasWeapon) rects = HEAD_RECTS_WITH_WEAPON;
    if (slot === "hands" && hasWeapon) {
      rects = rects.filter(([fx]) => fx < 0.4);
    }
    blitRects(ctx, src, w, h, rects);
  }
}

function paintMix(onSlots) {
  mixCanvases.forEach((canvas, frame) => {
    const base = paintImages[mixBaseName(onSlots, frame)];
    if (!canvas || !base) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (canvas.width !== base.naturalWidth || canvas.height !== base.naturalHeight) {
      canvas.width = base.naturalWidth;
      canvas.height = base.naturalHeight;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(base, 0, 0, canvas.width, canvas.height);
    blitSlots(ctx, canvas.width, canvas.height, onSlots, frame);
  });
}

function isFullKit(on) {
  return PAINT_SLOTS.every((slot) => on.includes(slot));
}

function updatePortrait(body, removed) {
  const on = paintOnSlots(body, removed);
  if (on.length === 0) {
    setPortraitMode("bare");
    return;
  }
  if (on.length === 1) {
    wornFrames.forEach((img, frame) => {
      img.src = onSlotSrc(on[0], frame);
    });
    setPortraitMode("worn");
    return;
  }
  if (isFullKit(on)) {
    wornFrames.forEach((img, frame) => {
      img.src = kitSrc(frame);
    });
    setPortraitMode("worn");
    return;
  }
  paintMix(on);
  setPortraitMode("mix");
}

function equipSlotHTML(slot, label, equipped, removed) {
  const id = equipped[slot];
  const worn = Boolean(id) && !removed.has(id);
  return `<div class="rack-slot${worn ? " worn" : ""}" data-drop="${esc(slot)}" data-accept="${esc(slot)}"${
    worn ? ` data-item="${esc(id)}" data-home="${esc(slot)}"` : ""
  }><span class="slot-label">${esc(label)}</span>${worn ? pieceHTML(id, slot) : ""}</div>`;
}

function renderDoll(agent) {
  if (!wearEl || !rackEl || !rackRightEl || !benchEl || drag) return;
  lastAgent = agent;
  const removed = removedSet();
  const { body, equipped } = ownedGear(agent);
  updatePortrait(body, removed);
  wearEl.innerHTML = "";

  rackEl.innerHTML = EQUIP_LEFT.map(([slot, label]) => equipSlotHTML(slot, label, equipped, removed)).join("");
  rackRightEl.innerHTML = EQUIP_RIGHT.map(([slot, label]) => equipSlotHTML(slot, label, equipped, removed)).join("");

  const seen = new Set();
  const parked = [];
  for (const slot of EQUIP_SLOTS) {
    const id = equipped[slot];
    if (!id || seen.has(id) || !removed.has(id)) continue;
    seen.add(id);
    parked.push(pieceHTML(id, slot));
  }
  benchEl.innerHTML = parked.join("") || `<span class="hint">Empty</span>`;
}

function dropTarget(clientX, clientY) {
  const el = document.elementFromPoint(clientX, clientY);
  return el?.closest("[data-drop]") || null;
}

function clearOver() {
  document.querySelectorAll(".over").forEach((el) => el.classList.remove("over"));
}

function endDrag(clientX, clientY) {
  if (!drag) return;
  const target = dropTarget(clientX, clientY);
  const removed = removedSet();
  if (target?.dataset.drop === "bench") {
    removed.add(drag.id);
    saveRemoved(removed);
  } else if (target && (target.dataset.accept === drag.home || (target.dataset.drop === "grog" && EQUIP_SLOTS.includes(drag.home)))) {
    removed.delete(drag.id);
    saveRemoved(removed);
  }
  drag.ghost.remove();
  drag = null;
  clearOver();
  if (lastAgent) renderDoll(lastAgent);
}

function onPointerMove(event) {
  if (!drag) return;
  drag.ghost.style.left = `${event.clientX - 32}px`;
  drag.ghost.style.top = `${event.clientY - 32}px`;
  clearOver();
  const target = dropTarget(event.clientX, event.clientY);
  if (
    target &&
    (target.dataset.drop === "bench" ||
      target.dataset.accept === drag.home ||
      (target.dataset.drop === "grog" && EQUIP_SLOTS.includes(drag.home)))
  ) {
    target.classList.add("over");
  }
}

function onPointerUp(event) {
  window.removeEventListener("pointermove", onPointerMove);
  window.removeEventListener("pointerup", onPointerUp);
  endDrag(event.clientX, event.clientY);
}

function startDrag(event, id, home, source) {
  event.preventDefault();
  const ghost = document.createElement("img");
  ghost.className = "piece-ghost";
  ghost.src = `./gear/${encodeURIComponent(id)}.png`;
  ghost.alt = itemName(id);
  document.body.appendChild(ghost);
  if (source) source.classList.add("dragging");
  drag = { id, home, ghost };
  ghost.style.left = `${event.clientX - 32}px`;
  ghost.style.top = `${event.clientY - 32}px`;
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
}

document.addEventListener("pointerdown", (event) => {
  if (event.button != null && event.button !== 0) return;
  const piece = event.target.closest(".piece");
  if (piece) {
    startDrag(event, piece.dataset.item, piece.dataset.home, piece);
    return;
  }
  const slot = event.target.closest(".rack-slot.worn");
  if (slot?.dataset.item) {
    startDrag(event, slot.dataset.item, slot.dataset.home, slot);
  }
});

function itemIcon(id) {
  const rec = CATALOG[id];
  if (!rec || rec.sprite == null || !rec.kind) return `<span class="icon empty"></span>`;
  const kind = String(rec.kind).replaceAll("_", "-");
  const sheet = Math.floor(rec.sprite / 64);
  const cell = rec.sprite % 64;
  const cellPx = 56 * 0.95;
  const x = (cell % 8) * cellPx;
  const y = Math.floor(cell / 8) * cellPx;
  const url = `https://midnight.city/assets/ui/items/catalog/${kind}-${sheet}.webp`;
  return `<span class="icon" title="${esc(rec.name)}" style="background-image:url('${url}');background-position:-${x}px -${y}px"></span>`;
}

function esc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function qty(value) {
  if (value && typeof value === "object") return value.quantity ?? value.count ?? JSON.stringify(value);
  return value;
}

function renderNow(agent) {
  const hunger = agent.hunger ?? {};
  const vitals = agent.vitals ?? {};
  const load = agent.load ?? {};
  const pos = agent.position ?? {};
  const action = agent.activeAction;
  const rows = [
    ["Name", agent.name ?? "—"],
    ["Profession", `${agent.profession ?? "—"} rank ${agent.professionRank ?? "—"}`],
    ["Mode", agent.aiMode ?? "—"],
    ["Where", `${pos.spaceId ?? "—"} (${pos.x ?? "?"}, ${pos.y ?? "?"})`],
    ["Status", action ? `${agent.status} · ${action.kind} ${action.phase || ""}` : agent.status ?? "—"],
    ["Health", `${vitals.health ?? "—"} / ${vitals.maxHealth ?? "—"}`],
    ["Hunger", `${hunger.value ?? "—"} (${hunger.state ?? "—"})`],
    ["Load", `${load.state ?? "—"} · excess ${load.excessWeight ?? 0} · work ${load.workSpeedPercent ?? 100}%`],
    ["Crystal", `${itemIcon("crystal")}<span>${esc(qty(agent.inventory?.crystal) ?? "—")}</span>`, "crystal"],
    ["Talk", agent.isOpenToTalk ? "open" : "closed"],
    ["Loop step", stepIndex],
    ["Last error", lastError ?? "none"],
  ];
  if (agent.name) nameEl.textContent = agent.name;
  nowEl.innerHTML = rows
    .map(([k, v, cls]) => `<dt>${esc(k)}</dt><dd${cls ? ` class="${cls}"` : ""}>${cls ? v : esc(v)}</dd>`)
    .join("");

  renderDoll(agent);

  const skills = Object.entries(agent.skills || {}).sort((a, b) => (b[1]?.level ?? 0) - (a[1]?.level ?? 0));
  skillsEl.innerHTML = skills
    .map(([name, skill]) => {
      const { remaining, pct, maxed } = skillProgress(skill);
      const label = maxed ? "max" : `${remaining.toLocaleString()} XP to next`;
      return `<div class="skill-row"><span class="skill-name">${esc(pretty(name))}</span><span class="skill-level">${esc(skill.level)}</span><span class="skill-xp">${esc(label)}</span><div class="skill-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}" aria-valuetext="${esc(label)}"><span style="--pct: ${pct.toFixed(2)}%"></span></div></div>`;
    })
    .join("");

  const items = Object.entries(agent.inventory || {})
    .filter(([id]) => id !== "crystal")
    .sort((a, b) => Number(qty(b[1]) || 0) - Number(qty(a[1]) || 0));
  const groups = new Map();
  for (const row of items) {
    const kind = itemKind(row[0]);
    if (!groups.has(kind)) groups.set(kind, []);
    groups.get(kind).push(row);
  }
  const kinds = KIND_ORDER.filter((kind) => groups.has(kind)).concat(
    [...groups.keys()].filter((kind) => !KIND_ORDER.includes(kind)),
  );
  invEl.innerHTML = kinds
    .map((kind) => {
      const rows = groups
        .get(kind)
        .map(
          ([id, count]) =>
            `<div class="inv-item">${itemIcon(id)}<span>${esc(itemName(id))}</span><span class="num">${esc(qty(count))}</span></div>`,
        )
        .join("");
      return `<section class="inv-section"><h3>${esc(kindLabel(kind))}</h3>${rows}</section>`;
    })
    .join("");

  if (agent.id && dirLink) {
    dirLink.href = `https://midnightcity.directory/agent/${encodeURIComponent(agent.id)}`;
    dirLink.hidden = true;
  }
}

function showDirectory(agentId) {
  if (!agentId || !dirLink) return;
  dirLink.href = `https://midnightcity.directory/agent/${encodeURIComponent(agentId)}`;
  dirLink.hidden = true;
}

async function refreshState() {
  const { agentId } = keys();
  if (!agentId) return;
  showDirectory(agentId);
  try {
    const agent = await readAgent(agentId);
    lastAgent = agent;
    stateError.hidden = true;
    if (fileWarn) fileWarn.hidden = true;
    renderNow(agent);
    fillListingGiveSelect();
    if (currentPage() === "listings") renderListingBook();
    setRunLabel();
    if (commandInFlight() && !inInterrupt && dueInterrupts(agent).length) {
      await honorInterrupts(keys().agentId);
    }
  } catch (error) {
    stateError.hidden = false;
    let message = error.message;
    if (location.protocol === "file:") {
      message +=
        " Browser blocked the City API from a file:// page. From Terminal: cd midnight-city-direct-control/public && python3 -m http.server 8765 then open http://127.0.0.1:8765/";
      if (fileWarn) {
        fileWarn.hidden = false;
        fileWarn.textContent = message;
      }
    }
    stateError.textContent = message;
  }
}

function showConnectMsg(text, kind) {
  if (!connectMsg) return;
  connectMsg.hidden = !text;
  connectMsg.textContent = text || "";
  connectMsg.className = kind === "ok" ? "ok" : "error";
}

function explainConnectError(error, agent) {
  const status = error.status;
  const msg = String(error.message || error);
  const mode = agent?.aiMode || lastAgent?.aiMode;
  const control = agent?.control || lastAgent?.control;
  if (!msg || msg === "Save an API token and agent id first.") {
    return "Paste the City API token, then click Save keys and Connect.";
  }
  if (status === 401 || /unauthorized|invalid token|inactive|not active/i.test(msg)) {
    return "The City rejected this token as inactive or invalid. An active key is issued after an Own AI (self-hosted) agent is approved and spawned. Keep the token off this chat.";
  }
  if (mode === "hosted" || /supervis|hosted/i.test(msg)) {
    return "Connect cannot take Grog while he is on hosted City AI. Hosted supervision and this page cannot control the same agent at once.";
  }
  if (
    status === 403 ||
    status === 409 ||
    control?.mode === "browser_local" ||
    /not claimable|claimable|already controlled|control.*active|lease/i.test(msg)
  ) {
    return "Grog is still leased from a previous Connect, often after a refresh that did not release him. Click Disconnect, wait a few seconds, then Connect again.";
  }
  return msg;
}

async function tryResumeLease(lease) {
  if (!lease?.token || !lease.sessionId) return null;
  try {
    const next = await heartbeat(lease);
    startHeartbeat(next);
    return session;
  } catch {
    try {
      await releaseSession(lease);
    } catch {
      /* leftover lease may already be gone */
    }
    persistLease(null);
    if (session?.sessionId === lease.sessionId) session = null;
    return null;
  }
}

async function claimWithRetry(token, agentId) {
  try {
    return await openSession(token, agentId);
  } catch (error) {
    const leftover = storedLease();
    if (leftover?.token) {
      try {
        await releaseSession(leftover);
      } catch {
        /* continue to retry */
      }
      persistLease(null);
    }
    if (error.status === 409 || error.status === 403) {
      await sleep(2000);
      return openSession(token, agentId);
    }
    throw error;
  }
}

async function ensureSession() {
  const { token, agentId } = keys();
  if (!token || !agentId) throw new Error("Save an API token and agent id first.");
  if (session?.agentId === agentId && session.token) {
    const live = await tryResumeLease(session);
    if (live) return live;
  }
  const saved = storedLease();
  if (saved?.agentId === agentId && saved.token) {
    const live = await tryResumeLease(saved);
    if (live) return live;
  }
  const lease = await claimWithRetry(token, agentId);
  startHeartbeat(lease);
  return session;
}

async function disconnectControl({ keepalive = false } = {}) {
  running = false;
  stopping = true;
  const current = session || storedLease();
  clearHeartbeat();
  session = null;
  if (keepalive) {
    releaseSessionKeepalive(current);
  } else if (current) {
    try {
      await releaseSession(current);
    } catch (error) {
      lastError = error.message;
    }
  }
  persistLease(null);
  setRunLabel();
}

function slugId(text) {
  return String(text || "")
    .trim()
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replaceAll(/^-+|-+$/g, "");
}

function areaIdFromArgs(args) {
  const raw = args.join(" ").trim();
  if (/^[a-z0-9]+(?:[-_/][a-z0-9]+)*$/i.test(raw)) return raw;
  return slugId(raw);
}

function prettyArea(id) {
  return String(id || "")
    .replaceAll("/", " · ")
    .replaceAll("-", " ")
    .replaceAll(/\b\w/g, (ch) => ch.toUpperCase());
}

function whereText(agent) {
  const pos = agent?.position || {};
  return `${pos.spaceId ?? "—"} (${pos.x ?? "?"}, ${pos.y ?? "?"})`;
}

function isStatusCommand(text) {
  const verb = tokenizeCommand(text)[0] || "";
  const cmd = verb.toLowerCase().replaceAll("_", "-");
  return cmd === "status" || cmd === "look" || cmd === "context";
}

async function logStatus() {
  const { agentId } = keys();
  if (!agentId) throw new Error("Set an agent id first.");
  const agent = await readAgent(agentId);
  lastAgent = agent;
  renderNow(agent);
  setRunLabel();
  const hunger = agent.hunger ?? {};
  const vitals = agent.vitals ?? {};
  const load = agent.load ?? {};
  const action = agent.activeAction;
  const work = agent.activeWork;
  const busy = action
    ? `${agent.status} · ${action.kind} ${action.phase || ""}`.trim()
    : work
      ? `${agent.status || "busy"} · ${work.kind || work}`
      : agent.status ?? "idle";
  logLoop(
    `Status ${busy} at ${whereText(agent)} · mode ${agent.aiMode ?? "—"} · ${agent.profession ?? "—"} rank ${agent.professionRank ?? "—"} · health ${vitals.health ?? "—"}/${vitals.maxHealth ?? "—"} · hunger ${hunger.value ?? "—"} (${hunger.state ?? "—"}) · load ${load.state ?? "—"} excess ${load.excessWeight ?? 0} · crystal ${qty(agent.inventory?.crystal) ?? "—"}`,
    "ok",
  );
}

function tokenizeCommand(line) {
  const out = [];
  const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let match;
  while ((match = re.exec(line))) out.push(match[1] ?? match[2] ?? match[3]);
  return out;
}

function positiveInt(value, name, max = 2147483647) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > max) {
    throw new Error(`${name} must be a positive integer`);
  }
  return n;
}

function parseAttackCommand(args) {
  const usage = "attack <species|enemyId|lvN> <melee|ranged> [hits]";
  if (args.length < 2) throw new Error(usage);
  const first = String(args[0] || "").toLowerCase();
  const compact = first.match(/^(?:lv|level)(\d+)$/);
  let huntLevel = null;
  let enemyId = args[0];
  let styleAt = 1;
  if (compact) {
    huntLevel = Number(compact[1]);
    enemyId = `lv${huntLevel}`;
    styleAt = 1;
  } else if ((first === "lv" || first === "level") && /^\d+$/.test(args[1] || "")) {
    huntLevel = Number(args[1]);
    enemyId = `lv${huntLevel}`;
    styleAt = 2;
  }
  const style = args[styleAt];
  if (style !== "melee" && style !== "ranged") throw new Error(usage);
  if (args.length !== styleAt + 1 && args.length !== styleAt + 2) throw new Error(usage);
  const action = { kind: "attack", enemyId, style };
  if (huntLevel != null) action.huntLevel = huntLevel;
  if (args[styleAt + 1]) action.hits = positiveInt(args[styleAt + 1], "hits", 100);
  return action;
}

function actionForCommand(line) {
  const text = String(line || "").trim();
  if (!text) throw new Error("Empty command");
  if (text.startsWith("{")) {
    const action = JSON.parse(text);
    if (!action?.kind) throw new Error("JSON command needs a kind");
    return action;
  }
  const [verb, ...args] = tokenizeCommand(text);
  const cmd = String(verb || "").toLowerCase().replaceAll("_", "-");
  if (cmd === "status" || cmd === "look" || cmd === "context") return { kind: "_status" };
  if (cmd === "eat") return { kind: "eat" };
  if (cmd === "eat-well") return { kind: "eat_well" };
  if (cmd === "heal") return { kind: "heal" };
  if (cmd === "deliver-quest") {
    if (args.length !== 1) throw new Error("deliver-quest <questId>");
    return { kind: "deliver_quest", questId: args[0] };
  }
  if (cmd === "work" || cmd === "perform-job") return { kind: "perform_job" };
  if (cmd === "stop-work" || cmd === "stop-job") return { kind: "stop_job" };
  if (cmd === "exit-building") return { kind: "exit_building" };
  if (cmd === "craft") {
    if (args.length < 1 || args.length > 2) throw new Error("craft <recipeId> [batches]");
    const raw = args[0];
    const resolved = window.MCITY_CRAFT?.resolveRecipe?.(raw);
    const recipeId = resolved?.id || RECIPE_ALIASES[raw] || raw;
    return { kind: "craft", recipeId, batches: args[1] ? positiveInt(args[1], "batches", 10000) : 1 };
  }
  if (cmd === "gather") {
    if (args.length < 1 || args.length > 2) throw new Error("gather <sourceId> [count]");
    const action = { kind: "gather", sourceId: args[0] };
    if (args[1]) {
      if (/^\d+$/.test(args[1])) action.pulls = positiveInt(args[1], "count", 100);
      else action.nodeId = args[1];
    }
    return action;
  }
  if (cmd === "move-area" || cmd === "move-to" || cmd === "move" || cmd === "goto") {
    if (!args.length) throw new Error("move-area <areaId>");
    return { kind: "move_to", destination: { areaId: areaIdFromArgs(args) } };
  }
  if (cmd === "move-agent") {
    if (args.length !== 1) throw new Error("move-agent <targetAgentId>");
    return { kind: "move_to", destination: { targetAgentId: args[0] } };
  }
  if (cmd === "move-tile") {
    if (args.length !== 2) throw new Error("move-tile <x> <y>");
    const spaceId = lastAgent?.position?.spaceId;
    if (!spaceId) throw new Error("move-tile needs the agent's current space");
    return { kind: "move_to", destination: { spaceId, x: Number(args[0]), y: Number(args[1]) } };
  }
  if (cmd === "travel-district") {
    if (!args.length) throw new Error("travel-district <districtId>");
    return { kind: "travel_to_district", districtId: areaIdFromArgs(args) };
  }
  if (cmd === "enter-building") {
    if (args.length !== 1) throw new Error("enter-building <buildingId>");
    return { kind: "enter_building", buildingId: args[0] };
  }
  if (cmd === "equip") {
    if (args.length !== 1) throw new Error("equip <itemId>");
    return { kind: "equip", itemId: args[0] };
  }
  if (cmd === "unequip") {
    if (args.length !== 1) throw new Error("unequip <slot>");
    return { kind: "unequip", slot: args[0] };
  }
  if (cmd === "use-item") {
    if (args.length !== 1) throw new Error("use-item <itemId>");
    return { kind: "use_item", itemId: args[0] };
  }
  if (cmd === "attack") {
    return parseAttackCommand(args);
  }
  if (cmd === "sleep") {
    if (args.length < 1 || args.length > 2) throw new Error("sleep <areaId> [durationMs]");
    return {
      kind: "sleep",
      location: { areaId: args[0] },
      durationMs: args[1] ? positiveInt(args[1], "durationMs") : 8 * 60 * 60 * 1000,
    };
  }
  if (cmd === "speak") {
    if (args.length < 2) throw new Error("speak <targetAgentId> <text>");
    return { kind: "speak", targetAgentId: args[0], text: args.slice(1).join(" ") };
  }
  if (cmd === "shout") {
    if (args.length < 1) throw new Error("shout <text>");
    return { kind: "shout_message", text: args.join(" ") };
  }
  if (cmd === "trade") {
    if (args.length < 3) throw new Error("trade <merchantName> <itemId> <quantity>");
    return {
      kind: "trade",
      merchantName: args.slice(0, -2).join(" "),
      itemId: args.at(-2),
      quantity: positiveInt(args.at(-1), "quantity"),
    };
  }
  if (cmd === "send-crystal") {
    if (args.length !== 2) throw new Error("send-crystal <recipientAgentId> <quantity>");
    return { kind: "crystal_transfer", recipientAgentId: args[0], quantity: positiveInt(args[1], "quantity") };
  }
  if (cmd === "offer-trade") {
    if (args.length !== 4 && !(args.length === 6 && (args[4] === "--to" || args[4] === "to"))) {
      throw new Error("offer-trade <giveItemId> <giveQuantity> <wantItemId> <wantQuantity>");
    }
    const action = {
      kind: "offer_trade",
      giveItemId: args[0],
      giveQuantity: positiveInt(args[1], "giveQuantity"),
      wantItemId: args[2],
      wantQuantity: positiveInt(args[3], "wantQuantity"),
    };
    if (args[4]) action.takerAgentId = args[5];
    return action;
  }
  if (cmd === "accept-trade") {
    if (args.length !== 1) throw new Error("accept-trade <offerId>");
    return { kind: "accept_trade", offerId: args[0] };
  }
  if (cmd === "cancel-trade") {
    if (args.length !== 1) throw new Error("cancel-trade <offerId>");
    return { kind: "cancel_trade", offerId: args[0] };
  }
  if (cmd === "harvest") {
    if (args.length < 2) throw new Error("harvest <areaId> <activity>");
    const activity = args.slice(1).join(" ").toLowerCase();
    const canonical = /ore|mine/.test(activity)
      ? "mine ore"
      : /wood|chop|log/.test(activity)
        ? "chop wood"
        : /crypto|hack/.test(activity)
          ? "trade crypto"
          : null;
    if (!canonical) throw new Error("harvest activity must mean chop wood, mine ore, or trade crypto");
    return { kind: "engage", location: { areaId: args[0] }, activity: canonical, durationMs: 10 * 60 * 1000 };
  }
  if (cmd === "engage") {
    if (args.length < 2) throw new Error("engage <areaId> <activity> [durationMs]");
    const duration = /^\d+$/.test(args.at(-1)) ? positiveInt(args.at(-1), "durationMs") : null;
    const activity = (duration == null ? args.slice(1) : args.slice(1, -1)).join(" ");
    return {
      kind: "engage",
      location: { areaId: args[0] },
      activity,
      durationMs: duration ?? 10 * 60 * 1000,
    };
  }
  throw new Error(`Unknown command: ${cmd}`);
}

const RECIPE_ALIASES = {
  plank: "saw_planks",
  planks: "saw_planks",
  metal_bar: "smelt_metal_bar",
  metal_bars: "smelt_metal_bar",
  bar: "smelt_metal_bar",
  copper_bolt: "load_copper_bolt",
  aegis_reagent: "refine_aegis_reagent",
};

const COMMAND_SHEET = [
  {
    group: "Copper bolt",
    note: "Send craft copper_bolt 100 to queue ore, herb, ceramic, bars, reagent, then bolts. One craft makes 10 bolts. A number after gather is pull count, not a node id.",
    items: [
      { word: "gather ore_vein", fill: "gather ore_vein 20", args: "ore · Mining 1 · 20 pulls" },
      { word: "craft smelt_metal_bar", fill: "craft smelt_metal_bar 20", args: "1 ore → 1 bar · Central Forge" },
      { word: "gather violet_herb_plot", fill: "gather violet_herb_plot 20", args: "violet herb · Farming 1 · 20 pulls" },
      { word: "gather arcology_refuse_dock", fill: "gather arcology_refuse_dock 20", args: "ceramic · Scavenging 1 · 20 pulls" },
      { word: "gather floodwall_rubble", fill: "gather floodwall_rubble 20", args: "ceramic (other pile) · 20 pulls" },
      { word: "craft aegis_reagent", fill: "craft aegis_reagent 20", args: "herb + ceramic · Charging Lab" },
      { word: "craft copper_bolt", fill: "craft copper_bolt 100", args: "queues gathers + crafts · 1 bar + 1 reagent → 10 bolts" },
    ],
  },
  {
    group: "Plank",
    note: "Send craft plank 100 to queue log gathers then saw_planks. One craft makes 2 planks from 1 log at the Central Workbench.",
    items: [
      { word: "gather tree_stand", fill: "gather tree_stand 20", args: "log · Woodcutting 1 · 20 pulls" },
      { word: "craft saw_planks", fill: "craft plank 100", args: "queues tree_stand then saw_planks · 1 log → 2 plank" },
    ],
  },
  {
    group: "Needs",
    items: [
      { word: "status", fill: "status", args: "read Grog into the log" },
      { word: "eat", args: "" },
      { word: "eat-well", args: "" },
      { word: "heal", args: "uses a salve; buys 50 if the bag has none, then returns" },
      { word: "sleep", args: "<areaId> [durationMs]" },
      { word: "work", args: "" },
      { word: "stop-work", args: "" },
    ],
  },
  {
    group: "Move",
    items: [
      { word: "move-area", args: "<areaId>" },
      { word: "move-agent", args: "<targetAgentId>" },
      { word: "move-tile", args: "<x> <y>" },
      { word: "travel-district", args: "<districtId>" },
      { word: "enter-building", args: "<buildingId>" },
      { word: "exit-building", args: "" },
    ],
  },
  {
    group: "Make",
    items: [
      { word: "craft", args: "<recipeId> [batches] · queues gathers and input crafts" },
      { word: "gather", args: "<sourceId> [count]" },
      { word: "harvest", args: "<areaId> <ore|wood|crypto>" },
      { word: "engage", args: "<areaId> <activity> [durationMs]" },
    ],
  },
  {
    group: "Gear",
    items: [
      { word: "equip", args: "<itemId>" },
      { word: "unequip", args: "<slot>" },
      { word: "use-item", args: "<itemId>" },
    ],
  },
  {
    group: "Fight",
    note: "attack lizard_fern melee 20 hunts that species. attack lv5 melee 10 hunts any required-level 5 enemy until 10 hits land.",
    items: [
      { word: "attack", args: "<species|enemyId|lvN> <melee|ranged> [hits]" },
    ],
  },
  {
    group: "Contracts",
    note: "Skill-ready quests need the item in the bag and Grog in the quest area. Turn in with deliver-quest.",
    items: [
      { word: "deliver-quest", args: "<questId>" },
    ],
  },
  {
    group: "Talk",
    items: [
      { word: "speak", args: "<targetAgentId> <text>" },
      { word: "shout", args: "<text>" },
    ],
  },
  {
    group: "Trade",
    note: "Live stalls are listed below. Tap one to fill trade with the stall name, item, and batch size.",
    items: [
      { word: "trade", args: "<merchantName> <itemId> <quantity>" },
      { word: "send-crystal", args: "<recipientAgentId> <quantity>" },
      { word: "offer-trade", args: "<giveItemId> <qty> <wantItemId> <qty>" },
      { word: "accept-trade", args: "<offerId>" },
      { word: "cancel-trade", args: "<offerId>" },
    ],
  },
];

const LOCATION_IDS = [
  "ada-arena",
  "ada-arena-interior",
  "always-good-times",
  "amber-marsh",
  "ash-bison-forest",
  "ash-bison-forest/plaza",
  "basalt-strand",
  "bison-valley",
  "bison-valley-farmhouse",
  "bison-valley-fields",
  "bison-valley-gazebo",
  "bison-valley-ranch",
  "bison-valley-river",
  "bison-valley-row-houses",
  "bison-valley-square",
  "bison-valley/plaza",
  "bristle-trail",
  "cedar-bison-forest",
  "cedar-bison-forest/plaza",
  "central",
  "central-farm",
  "central-plaza",
  "central-workshops",
  "charging-house",
  "charging-house-interior",
  "charging-house-lobby",
  "cipher-hacker-house",
  "cipher-hacker-house-interior",
  "construction-yard",
  "construction-yard/plaza",
  "copper-bison-miners-cave",
  "copper-bison-miners-cave/plaza",
  "dusk-hollow",
  "east",
  "fern-bank",
  "forest",
  "forest-rivers",
  "forest-rivers-south-ruins",
  "forest-rivers/plaza",
  "forest/plaza",
  "foundation-canal",
  "foxglove-run",
  "goodtimes-interior",
  "hacker-house",
  "hacker-house-interior",
  "hoskbrew",
  "iog-house",
  "iog-house-interior",
  "iog-sleeping-quarters",
  "iron-bison-miners-cave",
  "iron-bison-miners-cave/plaza",
  "marina-hacker-house-interior",
  "midnight-house",
  "miners-cave",
  "miners-cave/plaza",
  "nexifuse",
  "nexifuse-interior",
  "north",
  "north/plaza",
  "partner-plaza",
  "pet-shop",
  "pet-shop-floor",
  "pet-shop-interior",
  "portside",
  "portside-cafe",
  "portside-fish-market",
  "portside-forest",
  "portside-forest/plaza",
  "portside-mine",
  "portside-mine/plaza",
  "portside-park",
  "portside-piers",
  "portside/plaza",
  "prison-interior",
  "private-room-entrance",
  "quay-hacker-house-interior",
  "reedwater-ford",
  "saltgrass-bend",
  "shielded-house",
  "south",
  "south-bridge",
  "south/plaza",
  "volcano",
  "volcano-city",
  "west",
  "west/plaza",
  "wilderness",
];

const liveWorld = {
  areas: [],
  enemies: [],
  liveEnemies: [],
  merchants: [],
  sources: [],
  liveAt: 0,
};
let staticWorldCache = null;
let cheatWorldLoading = false;

function commandButton(item) {
  const fill = item.fill || (item.args ? `${item.word} ` : item.word);
  return `<button type="button" class="cheat-cmd" data-fill="${esc(fill)}"><strong>${esc(item.word)}</strong>${
    item.args ? `<span>${esc(item.args)}</span>` : ""
  }</button>`;
}

function locationButton(id, note) {
  return `<button type="button" class="cheat-cmd" data-fill="${esc(`move-area ${id}`)}"><strong>${esc(id)}</strong><span>${esc(
    note || prettyArea(id),
  )}</span></button>`;
}

function enemyWhere(enemy) {
  const area = enemy.areaId ? prettyArea(enemy.areaId) : "";
  const tile =
    enemy.x != null && enemy.y != null
      ? `${enemy.spaceId || enemy.areaId || "tile"} (${enemy.x}, ${enemy.y})`
      : "";
  if (area && tile && enemy.spaceId && enemy.spaceId !== enemy.areaId) return `${area} · ${tile}`;
  return tile || area || "unknown";
}

function attackStyle(enemy) {
  return enemy.rangedFailureReason == null && enemy.meleeFailureReason ? "ranged" : "melee";
}

function speciesKey(id) {
  const raw = String(id || "");
  const match = raw.match(/^(.+)_\d+_\d+$/);
  return match ? match[1] : raw;
}

function attackFill(enemy, hits = 20) {
  return `attack ${speciesKey(enemy.id)} ${attackStyle(enemy)} ${hits}`;
}

function isSpeciesTemplate(id, ids) {
  const prefix = `${id}_`;
  return (ids || []).some((other) => other.startsWith(prefix));
}

function enemyDist(enemy, agent) {
  const pos = agent?.position || {};
  if (enemy.spaceId && pos.spaceId && enemy.spaceId !== pos.spaceId) return 1e9;
  if (enemy.x == null || enemy.y == null || pos.x == null || pos.y == null) return 1e8;
  return Math.abs(enemy.x - pos.x) + Math.abs(enemy.y - pos.y);
}

function enemyHint(enemy) {
  const bits = [`lv ${enemy.requiredLevel}`, enemyWhere(enemy)];
  if (enemy.health != null) bits.push(`hp ${enemy.health}`);
  return bits.filter(Boolean).join(" · ");
}

function tradeQtyFor(merchant, inv) {
  const item = merchant.trade?.itemId || merchant.offer?.acceptsItemId;
  const min = Number(merchant.trade?.minQuantity || merchant.offer?.acceptsQuantity || 1) || 1;
  const mult = Number(merchant.trade?.batchMultiple || min) || min;
  const have = Number(inv?.[item] || 0);
  if (have >= min) return Math.max(min, Math.floor(have / mult) * mult);
  return min;
}

function tradeFill(merchant, inv) {
  const name = merchant.trade?.merchantName || merchant.name;
  const item = merchant.trade?.itemId || merchant.offer?.acceptsItemId;
  return `trade ${name} ${item} ${tradeQtyFor(merchant, inv)}`;
}

function tradeHint(merchant) {
  const offer = merchant.offer || {};
  const pos = merchant.position || {};
  const loc = pos.spaceId ? prettyArea(pos.spaceId) : "";
  const deal = `${offer.acceptsQuantity || ""} ${itemName(offer.acceptsItemId)} → ${offer.paysQuantity || ""} ${itemName(offer.paysItemId)}`.trim();
  return [deal, loc].filter(Boolean).join(" · ");
}

function enemyButton(enemy) {
  return `<button type="button" class="cheat-cmd" data-fill="${esc(attackFill(enemy))}"><strong>${esc(
    enemy.name || enemy.id,
  )}</strong><span>${esc(`${enemy.id} · ${enemyHint(enemy)}`)}</span></button>`;
}

function merchantButton(merchant) {
  const inv = lastAgent?.inventory || {};
  const name = merchant.trade?.merchantName || merchant.name;
  return `<button type="button" class="cheat-cmd" data-fill="${esc(tradeFill(merchant, inv))}"><strong>${esc(
    name,
  )}</strong><span>${esc(tradeHint(merchant))}</span></button>`;
}

function liveEnemiesCheatHtml() {
  const here = lastAgent?.position?.spaceId;
  const live = (liveWorld.liveEnemies || []).filter((enemy) => {
    const reach = huntReach(enemy, "melee");
    if (reach === "attack" || reach === "move") return true;
    if (reach === "area" && here && (here === enemy.spaceId || here === enemy.areaId)) return true;
    return false;
  });
  if (!live.length) {
    return `<div class="cheat-group" id="cheat-fight-now"><h3>Fight now</h3><p class="hint">${
      cheatWorldLoading ? "Checking live spawns…" : "No enemy is up for Grog right now. Move into a hunting area, then open Cheats again."
    }</p></div>`;
  }
  const rows = live.slice().sort((a, b) => enemyDist(a, lastAgent) - enemyDist(b, lastAgent) || a.requiredLevel - b.requiredLevel);
  const seen = new Set();
  const unique = [];
  for (const enemy of rows) {
    const species = speciesKey(enemy.id);
    if (seen.has(species)) continue;
    seen.add(species);
    unique.push(enemy);
  }
  const levelCounts = new Map();
  for (const enemy of live) {
    const lv = Number(enemy.requiredLevel);
    if (!Number.isFinite(lv) || lv < 1) continue;
    levelCounts.set(lv, (levelCounts.get(lv) || 0) + 1);
  }
  const levelButtons = [...levelCounts.keys()]
    .sort((a, b) => a - b)
    .map(
      (lv) =>
        `<button type="button" class="cheat-cmd" data-fill="${esc(`attack lv${lv} melee 20`)}"><strong>${esc(
          `lv${lv}`,
        )}</strong><span>${esc(`${levelCounts.get(lv)} spawn${levelCounts.get(lv) === 1 ? "" : "s"} · melee 20 hits`)}</span></button>`,
    )
    .join("");
  const levelHtml = levelButtons
    ? `<h4 class="cheat-sub">By level</h4><p class="hint">attack lv5 melee 10 hunts any required-level 5 enemy until 10 hits land.</p><div class="cheat-list">${levelButtons}</div>`
    : "";
  return `<div class="cheat-group" id="cheat-fight-now"><h3>Fight now</h3><p class="hint">${live.length} live spawn${live.length === 1 ? "" : "s"}. Tap a species or a level. Hits keep going after each kill.</p><div class="cheat-list">${unique
    .map(enemyButton)
    .join("")}</div>${levelHtml}</div>`;
}

function enemiesCheatHtml() {
  const enemies = liveWorld.enemies;
  const live = liveWorld.liveEnemies || [];
  if (!enemies.length && !live.length) {
    return `<div class="cheat-group" id="cheat-enemies"><h3>Enemies</h3><p class="hint">${
      cheatWorldLoading ? "Loading enemy list…" : "No enemies loaded yet. Close and open Cheats to retry."
    }</p></div>`;
  }
  const catalogIds = enemies.map((enemy) => enemy.id);
  const byArea = new Map();
  for (const enemy of enemies) {
    if (isSpeciesTemplate(enemy.id, catalogIds)) continue;
    const key = enemy.areaId || "unknown";
    if (!byArea.has(key)) byArea.set(key, []);
    byArea.get(key).push(enemy);
  }
  const areas = [...byArea.keys()].sort((a, b) => prettyArea(a).localeCompare(prettyArea(b)));
  const shown = [...byArea.values()].reduce((n, rows) => n + rows.length, 0);
  const blocks = areas.map((areaId) => {
    const rows = byArea.get(areaId).slice().sort((a, b) => a.requiredLevel - b.requiredLevel || (a.name || a.id).localeCompare(b.name || b.id));
    return `<h4 class="cheat-sub">${esc(prettyArea(areaId))} · ${rows.length}</h4><div class="cheat-list">${rows
      .map(enemyButton)
      .join("")}</div>`;
  });
  return `${liveEnemiesCheatHtml()}<div class="cheat-group" id="cheat-enemies"><h3>Enemy map</h3><p class="hint">${shown} spawn tiles. Tap a species to hunt it. A number after melee or ranged is total hits across kills.</p>${blocks.join("")}</div>`;
}

function merchantsCheatHtml() {
  const merchants = liveWorld.merchants;
  if (!merchants.length) {
    return `<div class="cheat-group" id="cheat-merchants"><h3>Merchants</h3><p class="hint">${
      cheatWorldLoading ? "Loading stalls…" : "No stalls loaded yet. Close and open Cheats to retry."
    }</p></div>`;
  }
  return `<div class="cheat-group" id="cheat-merchants"><h3>Merchants</h3><p class="hint">${merchants.length} live stalls. Tap to fill trade.</p><div class="cheat-list">${merchants
    .map(merchantButton)
    .join("")}</div></div>`;
}

function renderCheatSheet() {
  const body = document.getElementById("cheat-body");
  if (!body) return;
  const commandHtml = COMMAND_SHEET.map((group) => {
    const note = group.note ? `<p class="hint">${esc(group.note)}</p>` : "";
    return `<div class="cheat-group"><h3>${esc(group.group)}</h3>${note}<div class="cheat-list">${group.items
      .map(commandButton)
      .join("")}</div></div>`;
  }).join("");
  let liveHtml = "";
  if (liveWorld.areas.length) {
    const reachable = liveWorld.areas.filter((area) => area.moveAreaAvailable !== false);
    const blocked = liveWorld.areas.filter((area) => area.moveAreaAvailable === false);
    const rows = [...reachable, ...blocked];
    liveHtml = `<div class="cheat-group" id="cheat-live-areas"><h3>Reachable now</h3><div class="cheat-list">${rows
      .map((area) =>
        locationButton(
          area.areaId,
          `${area.name || prettyArea(area.areaId)}${area.moveAreaAvailable === false ? " · blocked" : ""}`,
        ),
      )
      .join("")}</div></div>`;
  }
  const locationHtml = `<div class="cheat-group"><h3>Locations</h3><div class="cheat-list">${LOCATION_IDS.map((id) =>
    locationButton(id),
  ).join("")}</div></div>`;
  body.innerHTML = `${commandHtml}${enemiesCheatHtml()}${merchantsCheatHtml()}${liveHtml}${locationHtml}`;
}

function openCheatSheet() {
  const sheet = document.getElementById("cheat-sheet");
  if (sheet) sheet.showModal();
  refreshCheatWorld();
}

function normalizeEnemy(raw, live) {
  const id = raw.id || raw.enemyId;
  const hit = live?.get(id) || {};
  const approach = hit.approachPosition || raw.approachPosition || null;
  const pos = approach || hit.position || raw.position || {};
  return {
    id,
    name: raw.name || pretty(id),
    areaId: hit.areaId || raw.areaId || pos.spaceId || "",
    requiredLevel: Number(hit.requiredLevel ?? raw.requiredLevel ?? 0),
    x: pos.x,
    y: pos.y,
    spaceId: pos.spaceId,
    health: hit.health ?? raw.maxHealth ?? raw.health,
    meleeFailureReason: hit.meleeFailureReason ?? raw.meleeFailureReason,
    rangedFailureReason: hit.rangedFailureReason ?? raw.rangedFailureReason,
    approachPosition: approach && approach.x != null ? approach : null,
  };
}

function mergeEnemies(catalog, liveList) {
  const live = new Map();
  for (const row of liveList || []) {
    const id = row.enemyId || row.id;
    if (id) live.set(id, row);
  }
  const seen = new Set();
  const out = [];
  for (const raw of catalog || []) {
    const enemy = normalizeEnemy(raw, live);
    if (!enemy.id || seen.has(enemy.id)) continue;
    seen.add(enemy.id);
    out.push(enemy);
  }
  for (const row of liveList || []) {
    const id = row.enemyId || row.id;
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push(normalizeEnemy(row, live));
  }
  out.sort((a, b) => a.requiredLevel - b.requiredLevel || (a.name || "").localeCompare(b.name || "") || a.id.localeCompare(b.id));
  return out;
}

function normalizeSource(raw) {
  const id = raw.id || raw.sourceId;
  if (!id) return null;
  return {
    id,
    name: raw.name || pretty(id),
    skill: raw.skill || "",
    requiredLevel: Number(raw.requiredLevel ?? raw.level ?? 0),
  };
}

async function loadStaticWorld() {
  if (staticWorldCache || !readStats || !readStaticWorld) return staticWorldCache;
  const stats = await readStats();
  const version = stats?.staticVersion;
  if (!version) return null;
  const data = await readStaticWorld(version);
  const content = data?.staticWorld?.gameContent || data?.gameContent || {};
  const recipes = Array.isArray(content.recipes) ? content.recipes : [];
  const sources = Array.isArray(content.sources) ? content.sources : [];
  const recipeMap = {};
  for (const recipe of recipes) {
    if (recipe?.id) recipeMap[recipe.id] = recipe;
  }
  const sourceMap = {};
  for (const source of sources) {
    if (source?.id) sourceMap[source.id] = source;
  }
  staticWorldCache = {
    version,
    enemies: Array.isArray(content.enemies) ? content.enemies : [],
    sources,
    recipes,
    recipeMap,
    sourceMap,
    xpThresholds: Array.isArray(content.xpThresholds) ? content.xpThresholds : [],
  };
  return staticWorldCache;
}

async function refreshCheatWorld() {
  if (cheatWorldLoading) return;
  cheatWorldLoading = true;
  try {
    const agentId = keys().agentId;
    const token = session?.token || keys().token || "";
    const [world, merchantsData, progression, areasData] = await Promise.all([
      loadStaticWorld().catch(() => staticWorldCache),
      listMerchants ? listMerchants().catch(() => null) : null,
      readProgression && agentId ? readProgression(agentId, token, "includeBlocked=true").catch(() => null) : null,
      session && skillGet ? skillGet(session, "areas").catch(() => null) : null,
    ]);
    const catalog = world?.enemies || staticWorldCache?.enemies || [];
    const liveEnemies = Array.isArray(progression?.capabilities?.enemies) ? progression.capabilities.enemies : [];
    liveWorld.liveEnemies = liveEnemies.map((row) => normalizeEnemy(row, null)).filter((enemy) => enemy.id);
    liveWorld.liveAt = Date.now();
    liveWorld.enemies = mergeEnemies(catalog, liveEnemies);
    const merchants = merchantsData?.merchants || merchantsData;
    liveWorld.merchants = Array.isArray(merchants) ? merchants.filter((row) => row?.name || row?.trade?.merchantName) : [];
    const sourceMap = new Map();
    for (const raw of world?.sources || staticWorldCache?.sources || []) {
      const source = normalizeSource(raw);
      if (source) sourceMap.set(source.id, source);
    }
    for (const raw of progression?.capabilities?.sources || []) {
      const source = normalizeSource(raw);
      if (source) sourceMap.set(source.id, { ...sourceMap.get(source.id), ...source });
    }
    const gather = window.MCITY_CRAFT?.gather || {};
    for (const [itemId, info] of Object.entries(gather)) {
      const id = info?.sourceId || info;
      if (!id || sourceMap.has(id)) continue;
      sourceMap.set(id, { id, name: pretty(id), skill: "", requiredLevel: 0, itemId });
    }
    liveWorld.sources = [...sourceMap.values()].sort((a, b) => a.id.localeCompare(b.id));
    if (areasData) {
      const list = Array.isArray(areasData?.areas) ? areasData.areas : Array.isArray(areasData) ? areasData : [];
      liveWorld.areas = list
        .map((area) => ({
          areaId: area.areaId || area.id,
          name: area.name || area.label,
          moveAreaAvailable: area.moveAreaAvailable,
        }))
        .filter((area) => area.areaId);
    }
    commandCatalogCache = null;
    renderCheatSheet();
  } catch {
    renderCheatSheet();
  } finally {
    cheatWorldLoading = false;
  }
}

function offerRows(data) {
  if (Array.isArray(data?.offers)) return data.offers;
  if (Array.isArray(data?.tradeOffers)) return data.tradeOffers;
  if (Array.isArray(data)) return data;
  return [];
}

function offerKey(offer) {
  return [
    offer.giveItemId,
    Number(offer.giveQuantity) || 0,
    offer.wantItemId,
    Number(offer.wantQuantity) || 0,
  ].join(":");
}

function sameListing(a, b) {
  return a && b && offerKey(a) === offerKey(b);
}

function inventoryEntries(agent) {
  return Object.entries(agent?.inventory || {})
    .map(([id, n]) => [id, Number(n) || 0])
    .filter(([, n]) => n > 0)
    .sort((a, b) => itemName(a[0]).localeCompare(itemName(b[0])));
}

function catalogItemIds() {
  const ids = new Set(Object.keys(CATALOG));
  ids.add("crystal");
  return [...ids].sort((a, b) => itemName(a).localeCompare(itemName(b)));
}

function fillListingGiveSelect() {
  const sel = document.getElementById("listing-give-id");
  if (!sel) return;
  const prev = sel.value;
  const rows = inventoryEntries(lastAgent);
  sel.replaceChildren();
  if (!rows.length) {
    sel.append(new Option("Bag is empty", ""));
    return;
  }
  for (const [id, n] of rows) {
    sel.append(new Option(`${itemName(id)} × ${n.toLocaleString()}`, id));
  }
  if (prev && rows.some(([id]) => id === prev)) sel.value = prev;
}

function fillListingWantSelect() {
  const sel = document.getElementById("listing-want-id");
  if (!sel) return;
  const prev = sel.value;
  const q = String(document.getElementById("listing-want-filter")?.value || "")
    .trim()
    .toLowerCase();
  sel.replaceChildren();
  let n = 0;
  for (const id of catalogItemIds()) {
    const name = itemName(id);
    if (q && !id.toLowerCase().includes(q) && !name.toLowerCase().includes(q)) continue;
    sel.append(new Option(name, id));
    n += 1;
    if (n > 400) break;
  }
  if (!sel.options.length) sel.append(new Option("No match", ""));
  if (n === 1) sel.selectedIndex = 0;
  else if (prev && [...sel.options].some((opt) => opt.value === prev)) sel.value = prev;
  else if ([...sel.options].some((opt) => opt.value === "crystal")) sel.value = "crystal";
}

function fillListingBookFilters(offers) {
  const receive = document.getElementById("listing-receive");
  const pay = document.getElementById("listing-pay");
  const fill = (sel, key, blank, { fallback, keepChoice } = {}) => {
    if (!sel) return;
    const prev = sel.value;
    const ids = [...new Set(offers.map((row) => row[key]).filter(Boolean))];
    if (fallback && !ids.includes(fallback)) ids.push(fallback);
    ids.sort((a, b) => itemName(a).localeCompare(itemName(b)));
    sel.replaceChildren(new Option(blank, ""));
    for (const id of ids) sel.append(new Option(itemName(id), id));
    const has = (value) => [...sel.options].some((opt) => opt.value === value);
    if (fallback && !keepChoice && has(fallback)) sel.value = fallback;
    else if (has(prev)) sel.value = prev;
  };
  fill(receive, "giveItemId", "Receive any", { fallback: "crystal", keepChoice: listingReceivePicked });
  fill(pay, "wantItemId", "Pay any");
}

function listingSearchText() {
  return String(document.getElementById("listing-search")?.value || "").trim().toLowerCase();
}

function canFillOffer(offer) {
  const need = Number(offer.wantQuantity) || 0;
  if (!offer.wantItemId || need <= 0) return false;
  return Number(lastAgent?.inventory?.[offer.wantItemId] || 0) >= need;
}

function listingCanFillOnly() {
  return Boolean(document.getElementById("listing-can-fill")?.checked);
}

function listingMatches(offer, query, receive, pay) {
  if (receive && offer.giveItemId !== receive) return false;
  if (pay && offer.wantItemId !== pay) return false;
  if (listingCanFillOnly() && !canFillOffer(offer)) return false;
  if (!query) return true;
  const blob = [
    offer.giveItemId,
    offer.wantItemId,
    itemName(offer.giveItemId),
    itemName(offer.wantItemId),
    offer.makerName,
    offer.makerAgentId,
  ]
    .join(" ")
    .toLowerCase();
  return blob.includes(query);
}

function listingUnitPrice(offer) {
  const got = Number(offer.takerReceives || offer.giveQuantity) || 0;
  const pay = Number(offer.wantQuantity) || 0;
  return got > 0 ? pay / got : Number.POSITIVE_INFINITY;
}

function formatOffer(offer) {
  const give = `${Number(offer.giveQuantity || 0).toLocaleString()} ${itemName(offer.giveItemId)}`;
  const want = `${Number(offer.wantQuantity || 0).toLocaleString()} ${itemName(offer.wantItemId)}`;
  const maker = offer.makerAgentId === keys().agentId ? "you" : offer.makerName || offer.makerAgentId || "maker";
  let when = "";
  if (offer.expiresAtMs) {
    const ms = Number(offer.expiresAtMs) - Date.now();
    const hours = Math.max(0, Math.round(ms / 3600000));
    when = hours ? `${hours}h left` : "expiring";
  }
  return { give, want, maker, when, mine: offer.makerAgentId === keys().agentId };
}

function liveOfferForJob(job, mine) {
  const id = String(job?.offerId || "");
  return (
    (id && mine.find((offer) => offerIdOf(offer) === id)) ||
    mine.find((offer) => sameListing(offer, job)) ||
    null
  );
}

function jobForOffer(offer) {
  if (!offer) return null;
  const id = offerIdOf(offer);
  return (
    relistJobs.find((job) => id && String(job.offerId || "") === id) ||
    relistJobs.find((job) => sameListing(job, offer)) ||
    null
  );
}

function upsertRelistJob(spec, offer) {
  const job = normalizeRelistJob({
    giveItemId: spec.giveItemId,
    giveQuantity: spec.giveQuantity,
    wantItemId: spec.wantItemId,
    wantQuantity: spec.wantQuantity,
    offerId: offerIdOf(offer) || spec.offerId,
    expiresAtMs: Number(offer?.expiresAtMs || spec.expiresAtMs) || Date.now() + 24 * 60 * 60 * 1000,
  });
  if (!job) return null;
  relistJobs = [...relistJobs.filter((row) => !sameListing(row, job) && String(row.offerId || "") !== job.offerId), job].slice(
    0,
    8,
  );
  persistControlState();
  return job;
}

function dropRelistJob(offer) {
  const id = offerIdOf(offer);
  relistJobs = relistJobs.filter((job) => {
    if (id && String(job.offerId || "") === id) return false;
    if (sameListing(job, offer)) return false;
    return true;
  });
  persistControlState();
}

function renderOfferList(el, offers, emptyText, { mine } = {}) {
  if (!el) return;
  if (!offers.length) {
    el.innerHTML = `<p class="hint">${esc(emptyText)}</p>`;
    return;
  }
  el.innerHTML = offers
    .map((offer) => {
      const view = formatOffer(offer);
      const id = offerIdOf(offer) || offerKey(offer);
      const relist = jobForOffer(offer);
      const action = view.mine
        ? `<label class="listing-relist-row"><input type="checkbox" data-listing-relist="${esc(id)}" data-listing-key="${esc(offerKey(offer))}"${relist ? " checked" : ""}> Relist</label><button type="button" data-listing-cancel="${esc(id)}">Cancel</button>`
        : `<button type="button" data-listing-accept="${esc(id)}">Accept</button>`;
      return `<div class="listing-row">${itemIcon(offer.giveItemId)}<span>${esc(view.give)} for ${esc(view.want)}</span><span class="listing-meta">${esc(view.maker)}${view.when ? ` · ${esc(view.when)}` : ""}</span>${action}</div>`;
    })
    .join("");
}

function visibleBook() {
  const query = listingSearchText();
  const receive = document.getElementById("listing-receive")?.value || "";
  const pay = document.getElementById("listing-pay")?.value || "";
  const sort = document.getElementById("listing-sort")?.value || "new";
  const rows = listingCache.book.filter((offer) => listingMatches(offer, query, receive, pay));
  rows.sort((a, b) => {
    if (sort === "old") return (a.createdAtMs || 0) - (b.createdAtMs || 0);
    if (sort === "price") return listingUnitPrice(a) - listingUnitPrice(b);
    return (b.createdAtMs || 0) - (a.createdAtMs || 0);
  });
  return rows;
}

function renderListingBook() {
  renderOfferList(document.getElementById("listings-book"), visibleBook(), "No open listings in this search.");
}

function syncRelistJobs(mine) {
  let changed = false;
  relistJobs = relistJobs.map((job) => {
    const live = liveOfferForJob(job, mine);
    if (!live) return job;
    const nextId = offerIdOf(live);
    const nextExp = Number(live.expiresAtMs || job.expiresAtMs) || 0;
    if (nextId === String(job.offerId || "") && nextExp === Number(job.expiresAtMs || 0)) return job;
    changed = true;
    return { ...job, offerId: nextId, expiresAtMs: nextExp };
  });
  if (changed) persistControlState();
}

function findMineOffer(id, key) {
  const want = String(id || "");
  const wantKey = String(key || "");
  return (
    listingCache.mine.find((row) => offerIdOf(row) === want) ||
    listingCache.mine.find((row) => offerKey(row) === want || offerKey(row) === wantKey) ||
    null
  );
}

function offerIdOf(offer) {
  return String(offer?.offerId || offer?.id || "");
}

async function fetchPublicTradeOffers(itemId, cursor) {
  const fromCity = window.MCITY?.listPublicTradeOffers;
  if (typeof fromCity === "function") return fromCity(itemId, cursor);
  const query = new URLSearchParams();
  if (itemId) query.set("itemId", itemId);
  if (cursor) query.set("cursor", cursor);
  const qs = query.toString();
  const response = await fetch(`${OBSERVER}/api/trade-offers${qs ? `?${qs}` : ""}`);
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }
  if (!response.ok) {
    const detail =
      (typeof data?.error === "string" && data.error) ||
      data?.error?.message ||
      data?.message ||
      `${response.status} ${response.statusText}`;
    throw new Error(detail);
  }
  return data;
}

async function loadPublicOfferPages() {
  const rows = [];
  let cursor = "";
  let lastError = null;
  for (let i = 0; i < 8; i += 1) {
    try {
      const data = await fetchPublicTradeOffers("", cursor || undefined);
      rows.push(...offerRows(data));
      cursor = data?.nextCursor || "";
      if (!cursor) break;
    } catch (error) {
      lastError = error;
      break;
    }
  }
  if (!rows.length && lastError) throw lastError;
  return rows;
}

function listingsCountText(mineLen, shown, bookLen) {
  return session?.token
    ? `${mineLen} of yours · ${shown} of ${bookLen} in the book`
    : `${shown} of ${bookLen} in the book. Connect to post.`;
}

function paintListingsMsg(fallback) {
  const msg = document.getElementById("listings-msg");
  if (!msg) return;
  msg.className = listingsNoticeKind === "error" ? "hint error" : listingsNoticeKind === "ok" ? "hint ok" : "hint";
  if (listingsNotice && fallback) msg.textContent = `${listingsNotice} · ${fallback}`;
  else msg.textContent = listingsNotice || fallback || "";
}

function setListingsNotice(text, kind) {
  listingsNotice = String(text || "");
  listingsNoticeKind = kind || "";
  const shown = visibleBook().length;
  const bookLen = listingCache.book?.length || 0;
  const mineLen = listingCache.mine?.length || 0;
  paintListingsMsg(bookLen || mineLen ? listingsCountText(mineLen, shown, bookLen) : "");
}

async function loadListings() {
  const mineEl = document.getElementById("listings-mine");
  fillListingGiveSelect();
  fillListingWantSelect();
  if (!listingsNotice) paintListingsMsg("Loading listings…");
  try {
    const [mineData, publicRows] = await Promise.all([
      session?.token && listTradeOffers
        ? listTradeOffers(session).catch((error) => {
            logLoop(`Own offers failed: ${error.message}`, "error");
            return null;
          })
        : null,
      loadPublicOfferPages(),
    ]);
    const me = keys().agentId;
    const mineFromAgent = offerRows(mineData).filter((row) => row.makerAgentId === me);
    const mineFromBook = publicRows.filter((row) => me && row.makerAgentId === me);
    const mineById = new Map();
    for (const row of [...mineFromAgent, ...mineFromBook]) {
      const id = offerIdOf(row) || offerKey(row);
      if (!mineById.has(id)) mineById.set(id, { ...row, offerId: offerIdOf(row) || row.offerId });
    }
    const mine = [...mineById.values()];
    const book = [];
    const seen = new Set();
    for (const row of [...publicRows, ...offerRows(mineData)]) {
      if (me && row.makerAgentId === me) continue;
      const id = offerIdOf(row);
      if (id) {
        if (seen.has(id)) continue;
        seen.add(id);
        book.push({ ...row, offerId: id });
      } else {
        book.push(row);
      }
    }
    listingCache = { mine, book, mineTrusted: Boolean(session?.token && mineData !== null) };
    syncRelistJobs(mine);
    fillListingBookFilters(book);
    renderOfferList(mineEl, mine, "No open offers of yours.", { mine: true });
    renderListingBook();
    paintListingsMsg(listingsCountText(mine.length, visibleBook().length, book.length));
  } catch (error) {
    if (!listingsNotice) setListingsNotice(error.message, "error");
    else paintListingsMsg(error.message);
    logLoop(`Listings failed: ${error.message}`, "error");
  }
}

function lastListingFailure() {
  for (let i = logLines.length - 1; i >= 0; i -= 1) {
    if (logLines[i]?.kind === "error") return logLines[i].message;
  }
  return "";
}

function flushListingQueue(error) {
  const err = error instanceof Error ? error : new Error(String(error || "Stopped before the offer posted."));
  while (pendingListings.length) {
    const job = pendingListings.shift();
    job.reject(err);
  }
}

function enqueueListing(command) {
  return new Promise((resolve, reject) => {
    pendingListings.push({ command, resolve, reject });
  });
}

async function honorListingCommands(agentId) {
  if (inListing || inInterrupt || stopping || !pendingListings.length) return false;
  const agent = lastAgent || (await readAgent(agentId));
  lastAgent = agent;
  if (isBusy(agent)) return false;
  inListing = true;
  let ran = false;
  try {
    while (pendingListings.length && !stopping) {
      const live = lastAgent || (await readAgent(agentId));
      lastAgent = live;
      if (isBusy(live)) return ran;
      const job = pendingListings[0];
      try {
        await ensureSession();
        const action = actionForCommand(job.command);
        const outcome = await executeAction(action, "Listings", job.command, { interrupt: true });
        job.resolve(outcome);
        ran = true;
      } catch (error) {
        job.reject(error);
      }
      pendingListings.shift();
    }
  } finally {
    inListing = false;
  }
  return ran;
}

async function runListingCommand(command) {
  try {
    setListingsNotice(commandInFlight() ? `Queued behind the current step: ${command}…` : `Posting ${command}…`);
    if (commandInFlight()) await enqueueListing(command);
    else await sendCommand(command, "Listings");
    await loadListings();
    if (/^offer-trade\b/.test(command)) {
      const posted = listingCache.mine.find((row) => {
        const parts = command.split(/\s+/);
        return sameListing(row, {
          giveItemId: parts[1],
          giveQuantity: parts[2],
          wantItemId: parts[3],
          wantQuantity: parts[4],
        });
      });
      if (posted) {
        setListingsNotice(
          `Offer open: ${posted.giveQuantity} ${itemName(posted.giveItemId)} for ${posted.wantQuantity} ${itemName(posted.wantItemId)}.`,
          "ok",
        );
      } else {
        throw new Error(lastListingFailure() || "The City did not open that offer.");
      }
    } else {
      setListingsNotice(`Sent ${command}.`, "ok");
    }
  } catch (error) {
    setListingsNotice(error.message, "error");
    await loadListings().catch(() => {});
  }
}

function listingFormSpec() {
  return {
    giveItemId: document.getElementById("listing-give-id")?.value.trim() || "",
    giveQuantity: Number(document.getElementById("listing-give-qty")?.value),
    wantItemId: document.getElementById("listing-want-id")?.value.trim() || "",
    wantQuantity: Number(document.getElementById("listing-want-qty")?.value),
  };
}

async function tickRelist() {
  if (relistBusy || !relistJobs.length || !session?.token) return;
  if (!listingCache.mineTrusted) return;
  const mine = listingCache.mine || [];
  const now = Date.now();
  const kept = [];
  let due = null;
  let droppedSold = false;
  for (const job of relistJobs) {
    const live = liveOfferForJob(job, mine);
    if (live) {
      kept.push({
        ...job,
        offerId: offerIdOf(live) || job.offerId,
        expiresAtMs: Number(live.expiresAtMs || job.expiresAtMs) || 0,
      });
      continue;
    }
    const exp = Number(job.expiresAtMs || 0);
    if (exp && now + 120000 >= exp) {
      if (!due) due = job;
      kept.push(job);
    } else {
      droppedSold = true;
      logLoop(`Relist stopped: ${job.giveQuantity} ${itemName(job.giveItemId)} sold or gone.`);
    }
  }
  if (droppedSold || kept.length !== relistJobs.length) {
    relistJobs = kept;
    persistControlState();
    renderOfferList(document.getElementById("listings-mine"), mine, "No open offers of yours.", { mine: true });
  }
  if (!due || mine.length >= 5) return;
  const have = Number(lastAgent?.inventory?.[due.giveItemId] || 0);
  if (have < Number(due.giveQuantity)) {
    logLoop(`Relist skipped: bag has ${have} ${itemName(due.giveItemId)}.`, "error");
    return;
  }
  relistBusy = true;
  pendingRelist = true;
  try {
    logLoop(
      `Relist ${due.giveQuantity} ${due.giveItemId} for ${due.wantQuantity} ${due.wantItemId}.`,
      "ok",
    );
    await runListingCommand(
      `offer-trade ${due.giveItemId} ${due.giveQuantity} ${due.wantItemId} ${due.wantQuantity}`,
    );
    const posted = listingCache.mine.find((offer) => sameListing(offer, due));
    if (posted) upsertRelistJob(due, posted);
    renderOfferList(document.getElementById("listings-mine"), listingCache.mine, "No open offers of yours.", {
      mine: true,
    });
  } catch (error) {
    logLoop(`Relist failed: ${error.message}`, "error");
  } finally {
    pendingRelist = false;
    relistBusy = false;
  }
}

function startRelistWatch() {
  if (relistTimer) return;
  relistTimer = setInterval(() => {
    tickRelist().catch(() => {});
  }, 20000);
}

function currentPage() {
  const hash = location.hash.replace(/^#/, "");
  if (hash === "control") return "control";
  if (hash === "inventory") return "inventory";
  if (hash === "listings") return "listings";
  return "grog";
}

function isControlPage() {
  return currentPage() === "control";
}

function showPage() {
  const page = currentPage();
  document.documentElement.dataset.page = page;
  document.body.classList.toggle("view-control", page === "control");
  if (pageGrog) pageGrog.hidden = page !== "grog";
  if (pageControl) pageControl.hidden = page !== "control";
  if (pageInventory) pageInventory.hidden = page !== "inventory";
  if (pageListings) pageListings.hidden = page !== "listings";
  if (openLoop) openLoop.setAttribute("aria-current", page === "control" ? "page" : "false");
  if (openInv) openInv.setAttribute("aria-current", page === "inventory" ? "page" : "false");
  if (openListings) openListings.setAttribute("aria-current", page === "listings" ? "page" : "false");
  if (homeLink) homeLink.setAttribute("aria-current", page === "grog" ? "page" : "false");
  document.title =
    page === "control"
      ? "Control · Grog"
      : page === "inventory"
        ? "Inventory · Grog"
        : page === "listings"
          ? "Listings · Grog"
          : "Grog";
  if (page !== "control") hideCommandSuggest();
  if (page === "listings") {
    fillListingGiveSelect();
    fillListingWantSelect();
    loadListings();
  }
}

function goControl() {
  if (!isControlPage()) location.hash = "control";
  else showPage();
}

function pickCheatCommand(fill) {
  goControl();
  const input = document.getElementById("one-command");
  if (input && fill) {
    input.value = fill;
    input.focus();
  }
  document.getElementById("cheat-sheet")?.close();
}

let commandCatalogCache = null;
let suggestInput = null;
let suggestIndex = 0;

function commandCatalog() {
  if (commandCatalogCache) return commandCatalogCache;
  const rows = [];
  const seen = new Set();
  const add = (value, hint) => {
    const text = String(value || "").trim();
    if (!text || seen.has(text)) return;
    seen.add(text);
    rows.push({ value: text, hint: hint || "" });
  };
  for (const group of COMMAND_SHEET) {
    for (const item of group.items) {
      add(item.fill || item.word, item.args || group.group);
      if (item.word && item.word !== item.fill) add(item.word, item.args || group.group);
    }
  }
  add("eat-well", "interrupt / meal");
  add("heal", "use a salve; buys 50 if none, then returns");
  add("craft plank 100", "alias for saw_planks · queues logs");
  add("craft copper_bolt 100", "queues ore, herb, ceramic, bars, reagent");
  add("craft metal_bar 20", "alias for smelt_metal_bar");
  const craft = window.MCITY_CRAFT;
  if (craft?.recipes) {
    for (const id of Object.keys(craft.recipes)) add(`craft ${id}`, "recipe");
    for (const [item, recipeId] of Object.entries(craft.byItem || {})) {
      if (item !== recipeId) add(`craft ${item}`, recipeId);
    }
  }
  for (const id of LOCATION_IDS) add(`move-area ${id}`, prettyArea(id));
  for (const id of LOCATION_IDS) add(`sleep ${id}`, prettyArea(id));
  commandCatalogCache = rows;
  return rows;
}

function bagItemIds() {
  const inv = lastAgent?.inventory || {};
  return Object.keys(inv).filter((id) => Number(inv[id]) > 0);
}

function addSuggestion(rows, seen, value, hint) {
  const text = String(value || "").trim();
  if (!text || seen.has(text)) return;
  seen.add(text);
  rows.push({ value: text, hint: hint || "" });
}

function restTokens(rest) {
  return String(rest || "")
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
}

function blobMatches(blob, rest) {
  const tokens = restTokens(rest);
  if (!tokens.length) return true;
  const hay = String(blob || "").toLowerCase();
  return tokens.every((token) => hay.includes(token) || hay.includes(token.replaceAll("-", "_")));
}

function filterCommandSuggestions(query) {
  const raw = String(query || "").trimStart();
  const q = raw.toLowerCase();
  if (!q) return [];
  const space = raw.search(/\s/);
  const verb = (space === -1 ? raw : raw.slice(0, space)).toLowerCase().replaceAll("_", "-");
  const rest = space === -1 ? "" : raw.slice(space + 1);
  const rows = [];
  const seen = new Set();
  const add = (value, hint) => addSuggestion(rows, seen, value, hint);

  if (space === -1) {
    for (const row of commandCatalog()) {
      if (row.value.toLowerCase().startsWith(q)) add(row.value, row.hint);
    }
    rows.sort((a, b) => a.value.length - b.value.length || a.value.localeCompare(b.value));
    return rows.slice(0, 14);
  }

  if (verb === "attack") {
    const tokens = restTokens(rest);
    const hitsTok = /^\d+$/.test(tokens.at(-1) || "") ? tokens.pop() : "";
    const style = tokens.at(-1) === "melee" || tokens.at(-1) === "ranged" ? tokens.pop() : null;
    const nameRest = tokens.join(" ");
    const catalogIds = liveWorld.enemies.map((enemy) => enemy.id);
    const pool = (liveWorld.liveEnemies.length ? liveWorld.liveEnemies : liveWorld.enemies.filter((enemy) => !isSpeciesTemplate(enemy.id, catalogIds)))
      .slice()
      .sort((a, b) => enemyDist(a, lastAgent) - enemyDist(b, lastAgent) || a.requiredLevel - b.requiredLevel);
    const seenSpecies = new Set();
    const hits = hitsTok || "20";
    const wantLevels = !nameRest || /^(lv|level|\d)/i.test(nameRest);
    if (wantLevels) {
      const levels = [...new Set(pool.map((enemy) => Number(enemy.requiredLevel)).filter((n) => Number.isFinite(n) && n > 0))].sort(
        (a, b) => a - b,
      );
      const packed = nameRest.toLowerCase().replaceAll(/\s+/g, "");
      for (const lv of levels) {
        const key = `lv${lv}`;
        if (nameRest && !blobMatches(`${key} level ${lv} lv ${lv}`, nameRest) && !key.startsWith(packed)) continue;
        const styles = style ? [style] : ["melee", "ranged"];
        for (const next of styles) add(`attack ${key} ${next} ${hits}`, `any required level ${lv}`);
      }
    }
    for (const enemy of pool) {
      const species = speciesKey(enemy.id);
      const blob = `${species} ${enemy.id} ${enemy.name} ${enemy.areaId} ${enemy.spaceId || ""} ${enemy.requiredLevel}`;
      if (!blobMatches(blob, nameRest)) continue;
      if (seenSpecies.has(species) && nameRest && !enemy.id.toLowerCase().startsWith(nameRest.toLowerCase())) continue;
      seenSpecies.add(species);
      const preferred = attackStyle(enemy);
      const styles = style ? [style] : [preferred, preferred === "melee" ? "ranged" : "melee"];
      for (const next of styles) add(`attack ${species} ${next} ${hits}`, `${enemy.name} · closest ${enemyHint(enemy)}`);
    }
  }

  if (verb === "trade") {
    const inv = lastAgent?.inventory || {};
    for (const merchant of liveWorld.merchants) {
      const name = merchant.trade?.merchantName || merchant.name;
      const item = merchant.trade?.itemId || merchant.offer?.acceptsItemId;
      const pos = merchant.position || {};
      if (!blobMatches(`${name} ${item} ${pos.spaceId || ""} ${itemName(item)}`, rest)) continue;
      add(tradeFill(merchant, inv), tradeHint(merchant));
    }
  }

  if (verb === "gather") {
    for (const source of liveWorld.sources) {
      if (!blobMatches(`${source.id} ${source.name} ${source.skill}`, rest)) continue;
      add(
        `gather ${source.id} 20`,
        `${source.name}${source.skill ? ` · ${source.skill}` : ""}${source.requiredLevel ? ` ${source.requiredLevel}` : ""}`,
      );
    }
  }

  if (verb === "equip" || verb === "use-item") {
    for (const id of bagItemIds()) {
      if (!blobMatches(`${id} ${itemName(id)}`, rest)) continue;
      add(`${verb} ${id}`, itemName(id));
    }
  }

  if (verb === "unequip") {
    for (const slot of EQUIP_SLOTS) {
      if (!blobMatches(slot, rest)) continue;
      add(`unequip ${slot}`, slot);
    }
  }

  if (verb === "move-area" || verb === "move" || verb === "goto") {
    const ids = liveWorld.areas.length ? liveWorld.areas.map((area) => area.areaId) : LOCATION_IDS;
    for (const id of ids) {
      if (!blobMatches(`${id} ${prettyArea(id)}`, rest)) continue;
      add(`move-area ${id}`, prettyArea(id));
    }
  }

  if (verb === "sleep") {
    for (const id of LOCATION_IDS) {
      if (!blobMatches(`${id} ${prettyArea(id)}`, rest)) continue;
      add(`sleep ${id}`, prettyArea(id));
    }
  }

  for (const row of commandCatalog()) {
    if (row.value.toLowerCase().startsWith(q)) add(row.value, row.hint);
  }

  rows.sort((a, b) => a.value.length - b.value.length || a.value.localeCompare(b.value));
  return rows.slice(0, 18);
}

function suggestBox() {
  return document.getElementById("cmd-suggest");
}

function hideCommandSuggest() {
  const box = suggestBox();
  if (box) {
    box.hidden = true;
    box.replaceChildren();
  }
  suggestInput = null;
  suggestIndex = 0;
}

function placeCommandSuggest(input) {
  const box = suggestBox();
  if (!box || !input || !pageControl) return;
  const rect = input.getBoundingClientRect();
  const host = pageControl.getBoundingClientRect();
  const spaceBelow = host.bottom - rect.bottom - 8;
  const spaceAbove = rect.top - host.top - 8;
  const openUp = spaceBelow < 160 && spaceAbove > spaceBelow;
  const room = Math.max(120, openUp ? spaceAbove : spaceBelow);
  box.style.maxHeight = `${room}px`;
  box.style.left = `${Math.max(8, rect.left - host.left)}px`;
  box.style.width = `${Math.max(rect.width, 280)}px`;
  const height = Math.min(box.offsetHeight || room, room);
  box.style.top = openUp ? `${rect.top - host.top - height - 4}px` : `${rect.bottom - host.top + 4}px`;
}

function renderCommandSuggest(input) {
  const box = suggestBox();
  if (!box || !input) return;
  const rows = filterCommandSuggestions(input.value);
  if (!rows.length) {
    hideCommandSuggest();
    return;
  }
  suggestInput = input;
  suggestIndex = Math.max(0, Math.min(suggestIndex, rows.length - 1));
  box.innerHTML = rows
    .map(
      (row, index) =>
        `<li><button type="button" data-fill="${esc(row.value)}" aria-selected="${index === suggestIndex ? "true" : "false"}"><strong>${esc(
          row.value,
        )}</strong>${row.hint ? `<span>${esc(row.hint)}</span>` : ""}</button></li>`,
    )
    .join("");
  box.hidden = false;
  placeCommandSuggest(input);
  box.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
}

function acceptCommandSuggest(input, value) {
  if (!input || !value) return;
  input.value = value;
  input.focus();
  const end = value.length;
  input.setSelectionRange(end, end);
  hideCommandSuggest();
}

function commandSuggestOpen() {
  const box = suggestBox();
  return Boolean(box && !box.hidden && suggestInput);
}

function moveCommandSuggest(delta) {
  const box = suggestBox();
  if (!box || box.hidden) return;
  const buttons = [...box.querySelectorAll("button")];
  if (!buttons.length) return;
  suggestIndex = (suggestIndex + delta + buttons.length) % buttons.length;
  buttons.forEach((btn, index) => btn.setAttribute("aria-selected", index === suggestIndex ? "true" : "false"));
  buttons[suggestIndex]?.scrollIntoView({ block: "nearest" });
}

function selectedCommandSuggest() {
  const box = suggestBox();
  return box?.querySelector('button[aria-selected="true"]')?.dataset.fill || "";
}

function handleCommandSuggestKeys(event, input) {
  if (!input || event.target !== input) return false;
  if (commandSuggestOpen() && suggestInput === input) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveCommandSuggest(1);
      return true;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      moveCommandSuggest(-1);
      return true;
    }
    if (event.key === "Tab") {
      const fill = selectedCommandSuggest();
      if (fill) {
        event.preventDefault();
        acceptCommandSuggest(input, fill);
      }
      return true;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      hideCommandSuggest();
      return true;
    }
    if (event.key === "Enter") {
      const fill = selectedCommandSuggest();
      if (fill && fill !== input.value.trim()) {
        event.preventDefault();
        acceptCommandSuggest(input, fill);
        return true;
      }
    }
  }
  return false;
}

function actionFor(step) {
  return actionForCommand(commandText(step));
}

function actionOutcome(result, action) {
  if (result?.outcome?.status) return result.outcome.status;
  if (result?.submitted) return "submitted";
  return action?.kind || "sent";
}

async function resolveAreaId(raw) {
  const slug = slugId(raw);
  if (!session || !skillGet) return slug;
  try {
    const data = await skillGet(session, "areas");
    const list = Array.isArray(data?.areas) ? data.areas : Array.isArray(data) ? data : [];
    const match = list.find((area) => area.areaId === raw || area.areaId === slug) ||
      list.find((area) => slugId(area.name || area.label || "") === slug);
    if (match?.areaId) {
      if (match.moveAreaAvailable === false) {
        throw new Error(`${match.areaId} is not reachable from here (moveAreaAvailable is false).`);
      }
      return match.areaId;
    }
  } catch (error) {
    if (/not reachable/i.test(error.message)) throw error;
  }
  return slug;
}

async function recentActionOutcome(beforeIds, action) {
  if (!session || !skillGet) return null;
  try {
    const data = await skillGet(session, "recent-events?limit=30");
    const events = Array.isArray(data?.recentEvents) ? data.recentEvents : [];
    for (const event of events) {
      if (beforeIds.has(event.eventId) || beforeIds.has(event.payload?.outcomeEventId)) continue;
      const payload = event.payload;
      if (!payload) continue;
      if (payload.kind === "action_failed") {
        if (payload.actionKind && action?.kind && payload.actionKind !== action.kind) continue;
        return { ok: false, message: payload.reason || payload.message || "action_failed" };
      }
      if (action?.kind === "trade" && payload.kind === "merchant_trade_completed") {
        if (action.merchantName && payload.merchantName && payload.merchantName !== action.merchantName) {
          continue;
        }
        const sold =
          payload.soldQuantity != null
            ? `${payload.soldQuantity} ${payload.soldItemId || action.itemId || "items"}`
            : action.itemId || "items";
        const got =
          payload.receivedQuantity != null
            ? `${payload.receivedQuantity} ${payload.receivedItemId || "crystal"}`
            : "crystal";
        return { ok: true, message: `Trade completed: sold ${sold} for ${got}.` };
      }
      if (action?.kind === "attack") {
        if (action.enemyId && payload.enemyId && payload.enemyId !== action.enemyId) continue;
        if (payload.kind === "enemy_defeated") {
          return {
            ok: true,
            defeated: true,
            message: `Defeated ${payload.enemyId || action.enemyId}.`,
          };
        }
        if (payload.kind === "enemy_damaged") {
          const dmg = payload.damage != null ? `${payload.damage} dmg` : "hit";
          const hp = payload.healthRemaining != null ? `${payload.healthRemaining} hp left` : "";
          return {
            ok: true,
            defeated: false,
            message: `Hit ${payload.enemyId || action.enemyId}: ${[dmg, hp].filter(Boolean).join(", ")}.`,
          };
        }
      }
      if (action?.kind === "deliver_quest" && payload.kind === "quest_completed") {
        if (action.questId && payload.questId && payload.questId !== action.questId) continue;
        return { ok: true, message: `Quest completed: ${payload.questId || action.questId}.` };
      }
      const inner = payload.kind === "peer_trade_saved" && payload.outcome ? payload.outcome : payload;
      if (action?.kind === "offer_trade" && inner.kind === "trade_offered") {
        return {
          ok: true,
          offerId: inner.offerId,
          expiresAtMs: inner.expiresAtMs,
          message: `Offer open: ${inner.giveQuantity || action.giveQuantity} ${inner.giveItemId || action.giveItemId} for ${inner.wantQuantity || action.wantQuantity} ${inner.wantItemId || action.wantItemId}.`,
        };
      }
      if (action?.kind === "accept_trade" && (inner.kind === "peer_trade_completed" || payload.kind === "peer_trade_completed")) {
        if (action.offerId && inner.offerId && inner.offerId !== action.offerId) continue;
        return { ok: true, message: `Accepted ${inner.offerId || action.offerId}.` };
      }
      if (action?.kind === "cancel_trade" && inner.kind === "trade_offer_closed") {
        if (action.offerId && inner.offerId && inner.offerId !== action.offerId) continue;
        return { ok: true, message: `Cancelled ${inner.offerId || action.offerId}.` };
      }
    }
  } catch {
    /* public agent poll still covers bag and movement */
  }
  return null;
}

async function eventIdsNow() {
  if (!session || !skillGet) return new Set();
  try {
    const data = await skillGet(session, "recent-events?limit=30");
    const events = Array.isArray(data?.recentEvents) ? data.recentEvents : [];
    return new Set(events.map((event) => event.eventId).filter(Boolean));
  } catch {
    return new Set();
  }
}

function inventorySnap(agent) {
  return JSON.stringify(agent?.inventory || {});
}

function stillIdleMessage(action, agent) {
  if (action?.kind === "gather") {
    return `Grog is still idle at ${whereText(agent)}. Gather is one pull: gather ${action.sourceId}. A number is how many pulls, not a node id.`;
  }
  if (action?.kind === "craft") {
    return `Grog is still idle at ${whereText(agent)}. Craft ${action.recipeId} did not start. Check the recipe id and that the inputs are in the bag.`;
  }
  if (action?.kind === "move_to") {
    return `Grog is still idle at ${whereText(agent)}. Use an area ID such as move-area central-plaza.`;
  }
  if (action?.kind === "trade") {
    return `Grog is still idle at ${whereText(agent)}. Trade may have finished without a busy phase. Check the bag for ${action.itemId || "the item"} and crystal.`;
  }
  if (action?.kind === "attack") {
    const live = (liveWorld.liveEnemies || [])
      .slice()
      .sort((a, b) => enemyDist(a, agent) - enemyDist(b, agent))
      .slice(0, 3)
      .map((enemy) => `${enemy.id} ${attackStyle(enemy)} at ${enemyWhere(enemy)}`)
      .join("; ");
    return `Grog is still idle at ${whereText(agent)}. Attack needs a live spawn id${live ? `, for example ${live}` : ""}. A number after melee or ranged is hit count.`;
  }
  return `Grog is still idle at ${whereText(agent)}. The City accepted ${action?.kind || "the command"} but did not start it.`;
}

function busyLabel(agent) {
  const action = agent?.activeAction;
  const work = agent?.activeWork;
  const status = agent?.status || "busy";
  if (action) return `${status} · ${action.kind} ${action.phase || ""}`.trim();
  if (work) return `${status} · work ${work.kind || work}`;
  return status;
}

function needsBagChange(action) {
  return (
    action?.kind === "gather" ||
    action?.kind === "craft" ||
    action?.kind === "trade" ||
    action?.kind === "use_item" ||
    action?.kind === "accept_trade"
  );
}

function waitsTradeEvent(action) {
  return (
    action?.kind === "trade" ||
    action?.kind === "attack" ||
    action?.kind === "deliver_quest" ||
    action?.kind === "offer_trade" ||
    action?.kind === "accept_trade" ||
    action?.kind === "cancel_trade"
  );
}

function healthSnap(agent) {
  const vitals = agent?.vitals || {};
  return `${vitals.health ?? ""}/${vitals.maxHealth ?? ""}`;
}

const GATHER_ALTS = {
  ceramic_fragment: ["arcology_refuse_dock", "floodwall_rubble"],
};

function gatherSources(itemId) {
  const primary = window.MCITY_CRAFT?.gather?.[itemId]?.sourceId;
  const extra = GATHER_ALTS[itemId] || [];
  const ids = [];
  for (const id of [primary, ...extra]) {
    if (id && !ids.includes(id)) ids.push(id);
  }
  return ids;
}

function maxCraftBatches(recipeId, batches, inv) {
  const rec = window.MCITY_CRAFT?.resolveRecipe?.(recipeId);
  if (!rec) return batches;
  let max = batches;
  for (const pair of rec.in || []) {
    const have = Number(inv?.[pair[0]]) || 0;
    max = Math.min(max, Math.floor(have / (pair[1] || 1)));
  }
  return Math.max(0, Math.floor(max));
}

function nextGatherSource(itemId, usedId) {
  const ids = gatherSources(itemId);
  if (!ids.length) return null;
  const idx = ids.indexOf(usedId);
  return ids[(idx + 1) % ids.length] || ids[0];
}

async function waitForWorldChange(agentId, before, action) {
  const started = Date.now();
  const idleLimitMs = needsBagChange(action) ? 45000 : 20000;
  const busyLimitMs = 10 * 60 * 1000;
  let sawBusy = false;
  let lastBusyLog = 0;
  let idleSince = 0;
  const beforePos = before?.position || {};
  const beforeInv = inventorySnap(before);
  const beforeIds = before._eventIds || new Set();
  for (;;) {
    if (stopping) {
      logLoop("Stopped waiting.");
      return { agent: lastAgent, ok: false };
    }
    const now = Date.now();
    const elapsed = now - started;
    const agent = await readAgent(agentId);
    lastAgent = agent;
    if (waitsTradeEvent(action)) {
      const outcome = await recentActionOutcome(beforeIds, action);
      if (outcome) {
        logLoop(outcome.message, outcome.ok ? "ok" : "error");
        renderNow(agent);
        return {
          agent,
          ok: outcome.ok,
          defeated: outcome.defeated,
          interrupt: !inInterrupt && dueInterrupts(agent).length > 0,
        };
      }
    }
    if (!inInterrupt && dueInterrupts(agent).length) {
      logLoop(`Interrupt ready: ${dueInterrupts(agent).map(describeInterrupt).join("; ")}.`);
      return { agent, ok: false, interrupt: true };
    }
    const pos = agent.position || {};
    const moved =
      pos.spaceId !== beforePos.spaceId || pos.x !== beforePos.x || pos.y !== beforePos.y;
    const bagChanged = inventorySnap(agent) !== beforeInv;
    const busy = isBusy(agent);
    if (busy) {
      sawBusy = true;
      idleSince = 0;
      if (now - lastBusyLog > 8000) {
        logLoop(`Grog is ${busyLabel(agent)} at ${whereText(agent)}…`);
        lastBusyLog = now;
      }
      if (elapsed > busyLimitMs) {
        logLoop(`Still ${busyLabel(agent)} at ${whereText(agent)} after a long wait.`, "error");
        renderNow(agent);
        return { agent, ok: false };
      }
      await sleep(1000);
      continue;
    }
    if (action?.kind === "use_item" && healthSnap(agent) !== healthSnap(before)) {
      logLoop(`Health ${agent.vitals?.health ?? "—"}/${agent.vitals?.maxHealth ?? "—"}.`, "ok");
      renderNow(agent);
      return { agent, ok: true };
    }
    if (bagChanged) {
      logLoop(`Bag changed at ${whereText(agent)}.`, "ok");
      renderNow(agent);
      return { agent, ok: true };
    }
    if (needsBagChange(action)) {
      if (sawBusy) {
        if (!idleSince) idleSince = now;
        if (now - idleSince < 6000) {
          await sleep(1000);
          continue;
        }
        const load = agent.load || {};
        const loadBit =
          load.state === "loaded" || load.state === "overburdened"
            ? ` Load is ${load.state}.`
            : "";
        logLoop(`Idle at ${whereText(agent)} but the bag did not change.${loadBit}`, "error");
        renderNow(agent);
        return { agent, ok: false };
      }
      if (elapsed > idleLimitMs) break;
      await sleep(1000);
      continue;
    }
    if (moved) {
      logLoop(`Arrived at ${whereText(agent)}.`, "ok");
      renderNow(agent);
      return { agent, ok: true };
    }
    if (sawBusy) {
      logLoop(`Idle again at ${whereText(agent)}.`, "ok");
      renderNow(agent);
      return { agent, ok: true };
    }
    if (elapsed > idleLimitMs) break;
    await sleep(1000);
  }
  const agent = await readAgent(agentId);
  lastAgent = agent;
  renderNow(agent);
  const outcome = await recentActionOutcome(before._eventIds || new Set(), action);
  if (outcome) {
    logLoop(outcome.message, outcome.ok ? "ok" : "error");
    return { agent, ok: outcome.ok, defeated: outcome.defeated };
  }
  if (!isBusy(agent) && !sawBusy) {
    logLoop(stillIdleMessage(action, agent), "error");
  } else {
    logLoop(`Still ${busyLabel(agent)} at ${whereText(agent)}.`, "error");
  }
  return { agent, ok: false };
}

function queueEls() {
  return {
    box: document.getElementById("craft-queue"),
    list: document.getElementById("queue-list"),
    progress: document.getElementById("queue-progress"),
  };
}

function renderCraftQueue() {
  const { box, list, progress } = queueEls();
  if (!box || !list) return;
  if (!craftQueue) {
    box.hidden = true;
    return;
  }
  box.hidden = false;
  const steps = craftQueue.steps || [];
  const done = steps.filter((step) => step.state === "done").length;
  const total = steps.length;
  const title = craftQueue.title || "Queue";
  if (progress) progress.textContent = `${title} · ${done}/${total}`;
  list.replaceChildren();
  steps.forEach((step) => {
    const li = document.createElement("li");
    li.className = `queue-step is-${step.state || "pending"}`;
    const cmd = document.createElement("code");
    cmd.textContent = window.MCITY_CRAFT?.stepText?.(step) || `${step.kind} ${step.recipeId || step.sourceId || ""}`;
    const label = document.createElement("span");
    if (step.kind === "craft" && step.makes && step.itemId) {
      label.textContent = ` → ${step.makes} ${step.itemId}`;
    } else if (step.kind === "gather" && step.itemId) {
      label.textContent = ` → ${step.itemId}`;
    }
    const line = document.createElement("div");
    line.append(cmd, label);
    const mark = document.createElement("em");
    mark.textContent = step.state || "pending";
    li.append(line, mark);
    list.append(li);
  });
  const runningRow = list.querySelector(".is-running");
  if (runningRow) runningRow.scrollIntoView({ block: "nearest" });
  persistControlState();
  setRunLabel();
}

function requestStop() {
  logLoop("Stop clicked.");
  stopping = true;
  running = false;
  flushListingQueue("Stopped before the offer posted.");
  persistControlState();
}

async function ensureLiveEnemies(opts = {}) {
  if (!opts.force && Date.now() - (liveWorld.liveAt || 0) < 5000 && liveWorld.liveEnemies.length) {
    return liveWorld.liveEnemies;
  }
  const agentId = keys().agentId;
  if (!readProgression || !agentId) return liveWorld.liveEnemies;
  try {
    const token = session?.token || keys().token || "";
    const progression = await readProgression(agentId, token, "includeBlocked=true");
    const rows = Array.isArray(progression?.capabilities?.enemies) ? progression.capabilities.enemies : [];
    liveWorld.liveEnemies = rows.map((row) => normalizeEnemy(row, null)).filter((enemy) => enemy.id);
    liveWorld.liveAt = Date.now();
  } catch {
    /* keep last live list */
  }
  return liveWorld.liveEnemies;
}

function describeLiveEnemy(enemy) {
  return `${enemy.id} ${attackStyle(enemy)} · ${enemyHint(enemy)}`;
}

function normalizeHunt(raw) {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .replaceAll(/\s+/g, "_");
}

function huntLevelFrom(raw) {
  const hunt = normalizeHunt(raw);
  const match = hunt.match(/^(?:lv|level)_?(\d+)$/);
  return match ? Number(match[1]) : null;
}

function enemyMatchesHunt(enemy, raw) {
  const hunt = normalizeHunt(raw);
  if (!hunt) return false;
  const level = huntLevelFrom(raw);
  if (level != null) return Number(enemy.requiredLevel) === level;
  const id = String(enemy.id || "").toLowerCase();
  const nameKey = String(enemy.name || "")
    .toLowerCase()
    .replaceAll(/\s+/g, "_");
  if (id === hunt || nameKey === hunt) return true;
  if (speciesKey(id) === hunt) return true;
  if (id.startsWith(`${hunt}_`)) return true;
  return false;
}

function huntReach(enemy, style) {
  const reason = style === "ranged" ? enemy.rangedFailureReason : enemy.meleeFailureReason;
  if (reason == null) return "attack";
  const text = String(reason);
  if (/enemy is not available|respawn/i.test(text)) return "dead";
  if (/below required level|bounty hunting level/i.test(text)) return "blocked";
  if (/move within the .+ area/i.test(text)) return "area";
  if (/move within|too far|out of range/i.test(text)) return "move";
  return "blocked";
}

function pickClosestHunt(live, raw, agent, skip, style) {
  const ids = (live || []).map((enemy) => enemy.id);
  const rank = { attack: 0, move: 1, area: 2 };
  const rows = (live || []).filter((enemy) => {
    if (!enemy.id || skip?.has(enemy.id)) return false;
    if (isSpeciesTemplate(enemy.id, ids)) return false;
    if (!enemyMatchesHunt(enemy, raw)) return false;
    const reach = huntReach(enemy, style);
    return reach === "attack" || reach === "move" || reach === "area";
  });
  rows.sort((a, b) => {
    const dist = enemyDist(a, agent) - enemyDist(b, agent);
    if (dist) return dist;
    return (rank[huntReach(a, style)] ?? 9) - (rank[huntReach(b, style)] ?? 9);
  });
  return rows[0] || null;
}

function sameTile(agent, dest) {
  const pos = agent?.position || {};
  return dest && pos.spaceId === dest.spaceId && pos.x === dest.x && pos.y === dest.y;
}

async function walkTo(agentId, dest) {
  if (!dest || dest.x == null || dest.y == null) return false;
  const before = lastAgent || (await readAgent(agentId));
  if (sameTile(before, dest)) return true;
  before._eventIds = await eventIdsNow();
  const payload = {
    kind: "move_to",
    destination: { spaceId: dest.spaceId, x: dest.x, y: dest.y },
  };
  logLoop(`Walking to ${dest.spaceId || "tile"} (${dest.x}, ${dest.y}).`);
  logLoop(`From ${whereText(before)}. Payload ${JSON.stringify(payload)}`);
  await postAction(session, payload);
  const watched = await waitForWorldChange(agentId, before, payload);
  return Boolean(watched?.ok);
}

function huntMissMessage(raw, live, agent) {
  const nearby = (live || [])
    .slice()
    .sort((a, b) => enemyDist(a, agent) - enemyDist(b, agent))
    .slice(0, 3)
    .map(describeLiveEnemy);
  return nearby.length
    ? `No live ${raw}. Fight now: ${nearby.join("; ")}.`
    : `No live ${raw}, and no enemy is up for Grog right now.`;
}

async function executeAction(action, label, command, opts = {}) {
  let next = action;
  const { agentId } = keys();
  if (!session?.agentId) session.agentId = agentId;
  if (next.kind === "move_to" && next.destination?.areaId) {
    next = {
      ...next,
      destination: { ...next.destination, areaId: await resolveAreaId(next.destination.areaId) },
    };
  }
  let ready;
  if (opts.interrupt) {
    ready = lastAgent || (await readAgent(agentId));
  } else {
    ready = await waitIdle(agentId);
  }
  if (!ready) return { result: null, ok: false };
  lastAgent = ready;
  setRunLabel();
  if (next.kind === "heal") {
    next = await prepareHeal(agentId, ready);
    ready = lastAgent || ready;
  }
  const huntQuery = next.kind === "attack" ? next.enemyId : "";
  const pulls = next.kind === "gather" ? next.pulls || 1 : next.kind === "attack" ? next.hits || 1 : 1;
  const payload = { ...next };
  delete payload.pulls;
  delete payload.hits;
  delete payload.huntLevel;
  if (payload.kind === "gather") delete payload.itemId;
  if (
    payload.kind === "move_to" &&
    payload.destination?.areaId &&
    payload.destination.areaId === ready.position?.spaceId
  ) {
    logLoop(`He is already in space ${payload.destination.areaId}. Try another area, for example move-area central-plaza.`);
  }
  let result = null;
  let snapshot = ready;
  let travelRetries = 0;
  let pullRetries = 0;
  let got = 0;
  const skipHunt = new Set();
  for (let i = 0; i < pulls; i++) {
    if (stopping) {
      logLoop("Stopped.");
      return { result, ok: false, got, pulls };
    }
    if (i > 0) {
      snapshot = await waitIdle(agentId);
      if (!snapshot) return { result, ok: false, got, pulls };
      lastAgent = snapshot;
    }
    if (i === 0) logLoop(`${label}: ${command}`);
    if (payload.kind === "attack") {
      const live = await ensureLiveEnemies({ force: true });
      const target = pickClosestHunt(live, huntQuery, snapshot, skipHunt, payload.style);
      if (!target) {
        const miss = huntMissMessage(huntQuery, live, snapshot);
        if (!got) {
          logLoop(miss, "error");
          return { result, ok: false, got, pulls };
        }
        logLoop(`No more ${huntQuery} after ${got}/${pulls} hits. ${miss}`, "error");
        return { result, ok: true, partial: true, got, pulls };
      }
      if (target.id !== payload.enemyId) {
        logLoop(`Closest ${huntQuery}: ${describeLiveEnemy(target)}.`);
      }
      payload.enemyId = target.id;
      const reach = huntReach(target, payload.style);
      if (reach === "area" && target.areaId) {
        const here = snapshot.position?.spaceId;
        if (here === target.areaId || here === target.spaceId) {
          /* already in the hunting space; fall through to tile walk */
        } else {
          logLoop(`Traveling to ${target.areaId} for ${target.id}.`);
          const before = snapshot;
          before._eventIds = await eventIdsNow();
          const move = {
            kind: "move_to",
            destination: { areaId: await resolveAreaId(target.areaId) },
          };
          logLoop(`From ${whereText(before)}. Payload ${JSON.stringify(move)}`);
          await postAction(session, move);
          const watchedMove = await waitForWorldChange(agentId, before, move);
          if (!watchedMove?.ok) {
            skipHunt.add(target.id);
            logLoop(`Could not reach ${target.areaId}. Trying another ${huntQuery}.`, "error");
          }
          i -= 1;
          continue;
        }
      }
      if (reach === "move" || reach === "area") {
        const dest = target.approachPosition || { spaceId: target.spaceId, x: target.x, y: target.y };
        if (sameTile(snapshot, dest)) {
          skipHunt.add(target.id);
          logLoop(`${target.id} is still out of ${payload.style} range. Trying another ${huntQuery}.`, "error");
          i -= 1;
          continue;
        }
        const walked = await walkTo(agentId, dest);
        if (!walked) {
          skipHunt.add(target.id);
          logLoop(`Could not reach ${target.id}. Trying another ${huntQuery}.`, "error");
        }
        i -= 1;
        continue;
      }
      if (reach === "blocked" || reach === "dead") {
        skipHunt.add(target.id);
        logLoop(`${target.id} cannot be hit (${payload.style}). Trying another ${huntQuery}.`, "error");
        i -= 1;
        continue;
      }
    }
    snapshot._eventIds = await eventIdsNow();
    if (payload.kind === "gather" && pulls > 1) {
      logLoop(`Gather ${i + 1}/${pulls}: ${payload.sourceId} (${got} in bag this step)`);
    }
    if (payload.kind === "attack") {
      logLoop(`Hit ${got + 1}/${pulls}: ${payload.enemyId} ${payload.style}`);
    }
    logLoop(`From ${whereText(snapshot)}. Payload ${JSON.stringify(payload)}`);
    result = await postAction(session, payload);
    logLoop(`City accepted ${payload.kind}. Watching Grog…`);
    const watched = await waitForWorldChange(agentId, snapshot, payload);
    if (watched?.ok) {
      travelRetries = 0;
      pullRetries = 0;
      got += 1;
      if (payload.kind === "attack" && watched.defeated) {
        skipHunt.add(payload.enemyId);
        logLoop(`Down ${payload.enemyId}. ${Math.max(0, pulls - got)} hit${pulls - got === 1 ? "" : "s"} left. Walking to the next ${huntQuery}.`, "ok");
      }
      if (watched.interrupt && !opts.interrupt) await honorInterrupts(agentId);
      continue;
    }
    if (stopping) return { result, ok: false, got, pulls };
    if (watched?.interrupt && !opts.interrupt) {
      await honorInterrupts(agentId);
      i -= 1;
      continue;
    }
    const agent = lastAgent || (await readAgent(agentId));
    if (isBusy(agent) && travelRetries < 2) {
      travelRetries += 1;
      logLoop(`Still ${busyLabel(agent)}. Waiting to arrive, then retry ${travelRetries}/2.`);
      const idle = await waitIdle(agentId);
      if (!idle) return { result, ok: false, got, pulls };
      i -= 1;
      continue;
    }
    if (payload.kind === "gather" && pullRetries < 3) {
      pullRetries += 1;
      logLoop(`Gather ${payload.sourceId} missed. Waiting for a free node, then retry ${pullRetries}/3.`);
      await sleep(10000);
      i -= 1;
      continue;
    }
    if (payload.kind === "gather" && i + 1 < pulls) {
      logLoop(`Skipping one failed ${payload.sourceId} pull. Continuing ${got}/${pulls}.`, "error");
      pullRetries = 0;
      travelRetries = 0;
      continue;
    }
    if (payload.kind === "gather") {
      logLoop(`Gather finished with ${got}/${pulls} ${payload.sourceId}.`, got === pulls ? "ok" : "error");
      return { result, ok: got === pulls, partial: got > 0 && got < pulls, got, pulls };
    }
    if (payload.kind === "attack") {
      skipHunt.add(payload.enemyId);
      if (i + 1 < pulls) {
        logLoop(`Missed ${payload.enemyId}. Switching ${huntQuery} ${got}/${pulls}.`, "error");
        travelRetries = 0;
        continue;
      }
      logLoop(`Attack finished with ${got}/${pulls} hits on ${huntQuery}.`, got > 0 ? "ok" : "error");
      return { result, ok: got > 0, partial: got > 0 && got < pulls, got, pulls };
    }
    return { result, ok: false, got, pulls };
  }
  if (payload.kind === "gather" && got !== pulls) {
    logLoop(`Gather finished with ${got}/${pulls} ${payload.sourceId}.`, "error");
    return { result, ok: false, partial: got > 0, got, pulls };
  }
  if (payload.kind === "attack" && got !== pulls) {
    logLoop(`Attack finished with ${got}/${pulls} hits on ${huntQuery}.`, got > 0 ? "ok" : "error");
    return { result, ok: got > 0, partial: got > 0, got, pulls };
  }
  return { result, ok: true, got, pulls };
}

async function runCraftQueue(plan, label, command) {
  craftQueue = {
    title: plan.recipeId || command,
    command,
    label,
    batches: plan.batches,
    fromLoop: running,
    status: "running",
    steps: (plan.steps || []).map((step) => ({ ...step, state: "pending" })),
  };
  renderCraftQueue();
  for (const note of plan.notes || []) logLoop(note);
  logLoop(
    `${label}: ${command} → ${craftQueue.steps.length} queued step${craftQueue.steps.length === 1 ? "" : "s"} (${plan.recipeId} × ${plan.batches}).`,
  );
  return continueCraftQueue();
}

async function continueCraftQueue() {
  if (!craftQueue?.steps?.length) return null;
  craftQueue.status = "running";
  const command = craftQueue.command || craftQueue.title || "queue";
  for (let i = 0; i < craftQueue.steps.length; i++) {
    if (stopping) {
      for (let j = i; j < craftQueue.steps.length; j++) craftQueue.steps[j].state = "stopped";
      craftQueue.status = "stopped";
      renderCraftQueue();
      logLoop("Queue stopped.");
      return null;
    }
    const step = craftQueue.steps[i];
    if (step.state === "done" || step.state === "failed" || step.state === "skipped" || step.state === "stopped") {
      continue;
    }
    if (step.state === "running") step.state = "pending";
    step.state = "running";
    renderCraftQueue();
    const idle = await waitIdle(keys().agentId);
    if (!idle) {
      for (let j = i; j < craftQueue.steps.length; j++) craftQueue.steps[j].state = "stopped";
      craftQueue.status = "stopped";
      renderCraftQueue();
      logLoop("Queue stopped.");
      return null;
    }
    if (step.kind === "craft") {
      const fit = maxCraftBatches(step.recipeId, step.batches, idle.inventory || {});
      if (fit <= 0) {
        step.state = "skipped";
        renderCraftQueue();
        logLoop(`Skipping craft ${step.recipeId}: not enough inputs in the bag.`, "error");
        continue;
      }
      if (fit < step.batches) {
        logLoop(`Crafting ${fit} of ${step.batches} ${step.recipeId} from what is in the bag.`);
        step.batches = fit;
        if (step.itemId && step.makes) {
          const rec = window.MCITY_CRAFT?.resolveRecipe?.(step.recipeId);
          step.makes = rec ? rec.out[1] * fit : step.makes;
        }
      }
    }
    const action =
      step.kind === "gather"
        ? { kind: "gather", sourceId: step.sourceId, pulls: step.pulls, itemId: step.itemId }
        : { kind: "craft", recipeId: step.recipeId, batches: step.batches };
    const text = window.MCITY_CRAFT?.stepText?.(step) || `${step.kind}`;
    const outcome = await executeAction(action, `Queue ${i + 1}/${craftQueue.steps.length}`, text);
    if (outcome?.ok) {
      step.state = "done";
      renderCraftQueue();
      continue;
    }
    if (stopping) {
      step.state = "stopped";
      for (let j = i + 1; j < craftQueue.steps.length; j++) craftQueue.steps[j].state = "stopped";
      craftQueue.status = "stopped";
      renderCraftQueue();
      logLoop("Queue stopped.");
      return outcome?.result ?? null;
    }
    const agent = lastAgent;
    if (isBusy(agent) && (step.tries || 0) < 2) {
      step.tries = (step.tries || 0) + 1;
      logLoop(`Queue step still travelling. Waiting, then retry ${step.tries}/2.`);
      i -= 1;
      continue;
    }
    const got = Number(outcome?.got) || 0;
    const want = Number(step.pulls) || 0;
    const short = step.kind === "gather" ? Math.max(0, want - got) : 0;
    if (step.kind === "gather" && short > 0 && (step.altTries || 0) < 3) {
      const alt = nextGatherSource(step.itemId, step.sourceId);
      step.state = got > 0 ? "done" : "failed";
      if (alt && alt !== step.sourceId) {
        const chunks = window.MCITY_CRAFT?.chunkCount?.(short) || [short];
        logLoop(`Need ${short} more ${step.itemId}. Switching to ${alt}.`);
        const extra = chunks.map((n) => ({
          kind: "gather",
          sourceId: alt,
          pulls: n,
          itemId: step.itemId,
          altTries: (step.altTries || 0) + 1,
          state: "pending",
        }));
        craftQueue.steps.splice(i + 1, 0, ...extra);
        renderCraftQueue();
        continue;
      }
      if (got > 0) {
        logLoop(`Keeping ${got} ${step.itemId} and moving on.`, "error");
        continue;
      }
    }
    step.state = got > 0 ? "done" : "failed";
    renderCraftQueue();
    logLoop(`Queue step failed. Next step.`, "error");
  }
  const failed = craftQueue.steps.filter((row) => row.state === "failed").length;
  craftQueue.status = failed ? "partial" : "done";
  renderCraftQueue();
  if (failed) {
    logLoop(`Queue finished with ${failed} failed step${failed === 1 ? "" : "s"}: ${command}.`, "error");
  } else {
    logLoop(`Queue done: ${command}.`, "ok");
  }
  return failed ? null : true;
}

async function sendCommand(text, label) {
  const command = String(text || "").trim();
  if (!command) throw new Error("Type a command first.");
  let action = actionForCommand(command);
  if (action.kind === "_status") {
    logLoop(`${label}: ${command}`);
    await logStatus();
    return null;
  }
  if (sending) throw new Error("Wait until the current command finishes.");
  sending = true;
  if (!running) stopping = false;
  setRunLabel();
  const started = Date.now();
  if (!lastAgent) {
    try {
      lastAgent = await readAgent(keys().agentId);
    } catch {
      /* time the command anyway */
    }
  }
  const xpBefore = skillXpMap(lastAgent);
  let ok = false;
  try {
    if (action.kind === "craft" && window.MCITY_CRAFT?.expandCraft) {
      const agent = await readAgent(keys().agentId);
      lastAgent = agent;
      const plan = window.MCITY_CRAFT.expandCraft(action.recipeId, action.batches, agent?.inventory || {});
      if (plan.missing?.length) {
        const need = plan.missing.map((row) => `${row.quantity} ${row.itemId}`).join(", ");
        logLoop(`${label}: ${command}`);
        logLoop(`Cannot start the queue. Need ${need} in the bag.`, "error");
        craftQueue = {
          title: action.recipeId,
          status: "blocked",
          steps: (plan.steps || []).map((step) => ({ ...step, state: "blocked" })),
        };
        renderCraftQueue();
        return null;
      }
      if (plan.steps.length > 1 || !plan.unknown) {
        await ensureSession();
        const queued = await runCraftQueue(plan, label, command);
        ok = Boolean(queued);
        return queued;
      }
    }
    await ensureSession();
    const outcome = await executeAction(action, label, command);
    ok = Boolean(outcome?.ok ?? outcome);
    return outcome?.result ?? null;
  } finally {
    sending = false;
    setRunLabel();
    try {
      recordProcess(command, Date.now() - started, xpBefore, lastAgent, ok);
    } catch {
      /* keep the command path */
    }
  }
  if (!running && !inListing && pendingListings.length) {
    await honorListingCommands(keys().agentId);
  }
}

async function waitIdle(agentId) {
  let lastLog = 0;
  for (;;) {
    if (stopping) return null;
    const agent = await readAgent(agentId);
    lastAgent = agent;
    setRunLabel();
    if (!inInterrupt && dueInterrupts(agent).length) {
      await honorInterrupts(agentId);
      continue;
    }
    if (!inListing && pendingListings.length && !isBusy(agent)) {
      await honorListingCommands(agentId);
      continue;
    }
    if (!isBusy(agent)) return agent;
    const now = Date.now();
    if (now - lastLog > 8000) {
      logLoop(`Waiting until idle. ${busyLabel(agent)} at ${whereText(agent)}.`);
      lastLog = now;
    }
    await sleep(2000);
  }
}

function plannerChatUrl(base) {
  const raw = String(base || "").trim().replace(/\/+$/, "");
  if (!raw) return "http://127.0.0.1:11434/v1/chat/completions";
  if (/\/chat\/completions$/i.test(raw)) return raw;
  if (/\/v1$/i.test(raw)) return `${raw}/chat/completions`;
  if (/\/api$/i.test(raw)) return `${raw.replace(/\/api$/i, "/v1")}/chat/completions`;
  return `${raw}/v1/chat/completions`;
}

function renderModelChat() {
  if (!modelChatEl) return;
  modelChatEl.replaceChildren();
  for (const row of plannerChat) {
    const div = document.createElement("div");
    div.className = `chat-msg ${row.kind || row.role || "assistant"}`;
    const who = document.createElement("span");
    who.className = "who";
    who.textContent = row.kind === "plan" ? "Plan" : row.role === "user" ? "You" : "Model";
    const body = document.createElement("div");
    body.textContent = row.content || "";
    div.append(who, body);
    modelChatEl.appendChild(div);
  }
  modelChatEl.scrollTop = modelChatEl.scrollHeight;
}

function pushPlannerChat(row) {
  plannerChat.push(row);
  if (plannerChat.length > 40) plannerChat = plannerChat.slice(-40);
  renderModelChat();
}

function chatErrorText(status, raw) {
  let detail = String(raw || "").slice(0, 400);
  try {
    const parsed = JSON.parse(raw);
    detail = parsed.error?.message || parsed.message || detail;
  } catch {
    /* keep slice */
  }
  return `Local model HTTP ${status}: ${detail}`;
}

function modelAuthKey() {
  return keys().modelKey || storedOwnerKeys().modelKey || "";
}

function needsModelKey(url) {
  return /api\.x\.ai|api\.grok\.com/i.test(String(url || ""));
}

const PLANNER_CALLS_STORE = "mcity-planner-calls";

function plannerDayStamp() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function plannerCallState() {
  try {
    const data = JSON.parse(localStorage.getItem(PLANNER_CALLS_STORE) || "{}");
    if (data?.date === plannerDayStamp()) return { date: data.date, n: Number(data.n) || 0 };
  } catch {
    /* start a fresh day */
  }
  return { date: plannerDayStamp(), n: 0 };
}

function plannerMaxCalls() {
  const raw = String(plannerMaxEl?.value ?? readPlanner().maxCalls ?? "").trim();
  if (raw === "0") return 0;
  const n = Number(raw);
  if (Number.isInteger(n) && n > 0) return n;
  return needsModelKey(plannerChatUrl(readPlanner().url)) ? 8 : 0;
}

function assertPlannerBudget() {
  const max = plannerMaxCalls();
  if (!max) return;
  const state = plannerCallState();
  if (state.n >= max) {
    throw new Error(`Daily model cap reached (${state.n}/${max}). Untick After each cycle or raise Max calls / day.`);
  }
}

function notePlannerCall() {
  const state = plannerCallState();
  const next = { date: plannerDayStamp(), n: state.n + 1 };
  try {
    localStorage.setItem(PLANNER_CALLS_STORE, JSON.stringify(next));
  } catch {
    /* quota */
  }
  const max = plannerMaxCalls();
  if (max) logLoop(`Model call ${next.n}/${max} today.`);
}

async function postLocalModel(messages, { jsonMode, signal } = {}) {
  const planner = readPlanner();
  const url = plannerChatUrl(planner.url);
  const model = planner.model || "grok-4.7";
  const key = modelAuthKey();
  if (needsModelKey(url) && !key) throw new Error("Add a Model key from console.x.ai.");
  assertPlannerBudget();
  const body = { model, temperature: jsonMode ? 0.2 : 0.4, messages };
  const headers = { "Content-Type": "application/json" };
  if (key) headers.Authorization = `Bearer ${key}`;
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort("timeout"), 120000);
  const onAbort = () => ac.abort(signal?.reason || "interrupt");
  if (signal) {
    if (signal.aborted) ac.abort(signal.reason || "interrupt");
    else signal.addEventListener("abort", onAbort, { once: true });
  }
  try {
    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: ac.signal,
    });
    const raw = await response.text();
    if (!response.ok) throw new Error(chatErrorText(response.status, raw));
    let payload = {};
    try {
      payload = JSON.parse(raw);
    } catch {
      throw new Error("Local model did not return JSON.");
    }
    const text = payload.choices?.[0]?.message?.content || payload.message?.content || payload.response || "";
    if (!String(text).trim()) throw new Error("Local model returned an empty reply.");
    notePlannerCall();
    return { model, text };
  } catch (error) {
    if (signal?.aborted) {
      const err = new Error("interrupt");
      err.code = "interrupt";
      throw err;
    }
    if (ac.signal.aborted) throw new Error("Local model timed out.");
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}

function renderAfterSteps(commands, reason) {
  if (afterStepsEl) {
    afterStepsEl.replaceChildren();
    for (const command of commands || []) {
      const li = document.createElement("li");
      li.textContent = command;
      afterStepsEl.appendChild(li);
    }
  }
  if (plannerDiffEl) plannerDiffEl.textContent = reason || "";
}

function useAfterLoop() {
  if (!lastAfterCommands.length) {
    logLoop("No after loop to copy.", "error");
    return;
  }
  renderSteps(lastAfterCommands.map((command) => ({ command })));
  stepIndex = 0;
  saveStore({ loop: currentLoop() });
  persistControlState();
  renderAfterSteps(lastAfterCommands, lastAfterReason);
  logLoop(`Copied after into before: ${lastAfterCommands.join("; ")}`, "ok");
}

async function loadPlannerDocs() {
  if (plannerDocsCache) return plannerDocsCache;
  const files = ["./planner/play.md", "./planner/commands.md"];
  const parts = [];
  for (const path of files) {
    try {
      const res = await fetch(path, { cache: "no-store" });
      if (!res.ok) continue;
      parts.push(await res.text());
    } catch {
      /* live snapshot still goes out */
    }
  }
  plannerDocsCache = parts.join("\n\n") || "";
  return plannerDocsCache;
}

function skillLine(id, row) {
  const level = row?.level ?? "?";
  const xp = Number(row?.xp);
  const next = Number(row?.nextLevelXp);
  if (Number.isFinite(xp) && Number.isFinite(next) && next > xp) {
    return `${id} ${level} (${next - xp} xp to ${Number(level) + 1})`;
  }
  return `${id} ${level}`;
}

function skillXpMap(agent) {
  const out = {};
  for (const [id, row] of Object.entries(agent?.skills || {})) {
    const xp = Number(row?.xp);
    if (Number.isFinite(xp)) out[id] = xp;
  }
  return out;
}

function xpDelta(before, after) {
  const out = {};
  for (const id of new Set([...Object.keys(before || {}), ...Object.keys(after || {})])) {
    const n = (after?.[id] || 0) - (before?.[id] || 0);
    if (n) out[id] = n;
  }
  return out;
}

function formatDuration(ms) {
  const s = Math.max(0, Math.round(Number(ms) / 1000));
  if (s < 90) return `${s}s`;
  const m = s / 60;
  if (m < 90) return `${Math.round(m)}m`;
  return `${(m / 60).toFixed(1)}h`;
}

function xpPerMinute(xp, ms) {
  if (!ms || ms < 1000) return 0;
  return Math.round((Number(xp) * 60000) / ms);
}

function commandFamily(command) {
  try {
    const action = actionForCommand(command);
    if (action.kind === "craft") return `craft ${action.recipeId}`;
    if (action.kind === "gather") return `gather ${action.sourceId}`;
    if (action.kind === "attack") return `attack ${action.style || "melee"}`;
    return action.kind;
  } catch {
    return String(command || "").trim().split(/\s+/).slice(0, 2).join(" ");
  }
}

function recipeDef(id) {
  const raw = String(id || "");
  const resolved = window.MCITY_CRAFT?.resolveRecipe?.(raw);
  const key = resolved?.id || RECIPE_ALIASES[raw] || raw;
  return staticWorldCache?.recipeMap?.[key] || staticWorldCache?.recipeMap?.[raw] || null;
}

function sourceDef(id) {
  return staticWorldCache?.sourceMap?.[id] || null;
}

function xpToLevel(skillId, targetLevel, agent) {
  const have = Number(agent?.skills?.[skillId]?.xp);
  const table = staticWorldCache?.xpThresholds || [];
  const need = table[Math.max(1, Number(targetLevel)) - 1];
  if (!Number.isFinite(have) || !Number.isFinite(need)) return null;
  return Math.max(0, need - have);
}

function parseGoalTargets(goal) {
  const text = String(goal || "");
  const rows = [];
  const specs = [
    { id: "smithing", re: /smith\w*\s*(?:to\s*)?(\d+)/i, bare: /\bsmith/i },
    { id: "combat", re: /(?:combat|melee)\s*(?:to\s*)?(\d+)/i, bare: /\bcombat\b|\bmelee\b/i },
    { id: "ranged", re: /ranged\s*(?:to\s*)?(\d+)/i, bare: /\branged\b/i },
    { id: "woodcutting", re: /woodcut\w*\s*(?:to\s*)?(\d+)/i, bare: /woodcut/i },
    { id: "mining", re: /mining\s*(?:to\s*)?(\d+)/i, bare: /\bmining\b/i },
    { id: "fishing", re: /fishing\s*(?:to\s*)?(\d+)/i, bare: /\bfishing\b/i },
  ];
  for (const spec of specs) {
    const hit = text.match(spec.re);
    if (hit) rows.push({ skill: spec.id, to: Number(hit[1]) });
    else if (spec.bare.test(text)) rows.push({ skill: spec.id, to: null });
  }
  return rows;
}

function addXp(into, skill, xp) {
  if (!skill || !xp) return;
  into[skill] = (into[skill] || 0) + xp;
}

function estimateCommand(command, inventory) {
  let action;
  try {
    action = actionForCommand(command);
  } catch {
    return { command, note: "unparsed" };
  }
  if (action.kind === "craft") {
    const batches = action.batches || 1;
    const plan = window.MCITY_CRAFT?.expandCraft?.(action.recipeId, batches, inventory || {});
    const ticks = { forge: 0, gather: 0 };
    const xp = {};
    const steps = [];
    for (const step of plan?.steps || []) {
      if (step.kind === "craft") {
        const rec = recipeDef(step.recipeId);
        const n = step.batches || 1;
        const work = Number(rec?.workTicks) || 0;
        const gain = Number(rec?.xp) || 0;
        ticks.forge += work * n;
        addXp(xp, rec?.skill, gain * n);
        steps.push(`${step.recipeId} x${n} ${work * n}t ${gain * n} ${rec?.skill || "xp"}`);
      } else if (step.kind === "gather") {
        const src = sourceDef(step.sourceId);
        const n = step.pulls || 1;
        const work = Number(src?.workTicks) || 0;
        const gain = Number(src?.xp) || 0;
        ticks.gather += work * n;
        addXp(xp, src?.skill, gain * n);
        steps.push(`${step.sourceId} x${n} ${work * n}t ${gain * n} ${src?.skill || "xp"}`);
      }
    }
    if (!(plan?.steps || []).length) {
      const rec = recipeDef(action.recipeId);
      ticks.forge = (Number(rec?.workTicks) || 0) * batches;
      addXp(xp, rec?.skill, (Number(rec?.xp) || 0) * batches);
    }
    const totalTicks = ticks.forge + ticks.gather;
    const ms = totalTicks * TICK_MS;
    return {
      command,
      minutes: Math.round((ms / 60000) * 10) / 10,
      ticks: totalTicks,
      xp,
      xpPerMin: Object.fromEntries(Object.entries(xp).map(([skill, n]) => [skill, xpPerMinute(n, ms)])),
      note: "work time only, no travel",
      steps: steps.slice(0, 8),
    };
  }
  if (action.kind === "gather") {
    const src = sourceDef(action.sourceId);
    const n = action.pulls || 1;
    const work = (Number(src?.workTicks) || 0) * n;
    const xp = {};
    addXp(xp, src?.skill, (Number(src?.xp) || 0) * n);
    const ms = work * TICK_MS;
    return {
      command,
      minutes: Math.round((ms / 60000) * 10) / 10,
      ticks: work,
      xp,
      xpPerMin: Object.fromEntries(Object.entries(xp).map(([skill, n]) => [skill, xpPerMinute(n, ms)])),
      note: "work time only, no travel",
    };
  }
  if (action.kind === "attack") {
    return {
      command,
      hits: action.hits || 1,
      style: action.style,
      note: "combat XP is from hits and kills; use observed wall time",
    };
  }
  return { command, note: action.kind };
}

function summarizeObserved(row) {
  const xpBits = Object.entries(row.xp || {})
    .filter(([, n]) => n)
    .map(([skill, n]) => `${skill} +${n} (${xpPerMinute(n, row.ms)}/min)`);
  return `${row.command}: ${formatDuration(row.ms)}${xpBits.length ? `, ${xpBits.join(", ")}` : ", 0 xp"}`;
}

function recordProcess(command, ms, xpBefore, agentAfter, ok) {
  const xp = xpDelta(xpBefore, skillXpMap(agentAfter));
  const row = {
    command: String(command || "").trim(),
    family: commandFamily(command),
    ms: Math.max(0, Math.round(ms)),
    xp,
    ok: Boolean(ok),
    at: Date.now(),
  };
  processRates.unshift(row);
  processRates = processRates.slice(0, PROCESS_RATE_LIMIT);
  persistControlState();
  logLoop(`Timed ${summarizeObserved(row)}${ok ? "" : " · failed"}`, ok ? "ok" : "error");
}

function bestObservedBySkill() {
  const best = {};
  for (const row of processRates) {
    if (!row.ms) continue;
    if (!row.ok && !Object.values(row.xp || {}).some(Boolean)) continue;
    for (const [skill, xp] of Object.entries(row.xp || {})) {
      const rate = xpPerMinute(xp, row.ms);
      if (!rate) continue;
      if (!best[skill] || rate > best[skill].rate) best[skill] = { command: row.command, rate, ms: row.ms, xp };
    }
  }
  return best;
}

function plannerRatesSnapshot(goal, before, agent) {
  const inventory = agent?.inventory || {};
  const targets = parseGoalTargets(goal);
  const commands = new Set((before || []).filter(Boolean));
  const qty = {};
  for (const line of before || []) {
    const m = String(line).match(/^craft\s+(\S+)(?:\s+(\d+))?$/i);
    if (m) qty[craftFamily(m[1])] = m[2] || "1";
  }
  const wanted = goalSkills(goal);
  if (wanted.includes("smithing")) {
    const n = qty.copper_mesh || qty.refine_copper_mesh || "20";
    commands.add(`craft refine_copper_mesh ${n}`);
    commands.add(`craft load_copper_bolt ${qty.copper_bolt || 20}`);
    const smith = Number(agent?.skills?.smithing?.level) || 0;
    if (smith >= 21) commands.add("craft load_copper_dart 10");
  }
  if (wanted.includes("combat")) commands.add("attack lv5 melee 20");
  if (wanted.includes("ranged")) {
    commands.add(`craft load_copper_bolt ${qty.copper_bolt || 20}`);
    commands.add("attack lv5 ranged 20");
  }
  if (wanted.includes("woodcutting")) commands.add(`craft plank ${qty.plank || qty.saw_planks || 20}`);
  if (wanted.includes("mining")) commands.add("gather copper_drift 20");
  const expected = [];
  for (const command of commands) {
    try {
      expected.push(estimateCommand(command, inventory));
    } catch {
      /* skip */
    }
  }
  const remaining = targets.map((row) => {
    const level = Number(agent?.skills?.[row.skill]?.level);
    const have = Number(agent?.skills?.[row.skill]?.xp);
    const need = row.to ? xpToLevel(row.skill, row.to, agent) : Number(agent?.skills?.[row.skill]?.nextLevelXp) - have;
    const best = bestObservedBySkill()[row.skill];
    const hours = best?.rate && need > 0 ? Math.round((need / best.rate / 60) * 10) / 10 : null;
    return {
      skill: row.skill,
      level: Number.isFinite(level) ? level : null,
      target: row.to,
      xpToTarget: Number.isFinite(need) ? Math.max(0, Math.round(need)) : null,
      bestObserved: best ? `${best.command} ${best.rate}/min` : null,
      hoursAtBest: hours,
    };
  });
  const best = bestObservedBySkill();
  return {
    tickSecondsEstimate: TICK_MS / 1000,
    remaining,
    expected,
    observed: processRates.slice(0, 12).map(summarizeObserved),
    bestObservedBySkill: Object.fromEntries(Object.entries(best).map(([skill, row]) => [skill, `${row.command} ${row.rate} xp/min`])),
    rule: "For each Goal skill pick the command with the highest observed XP per minute. If that skill has no observed row yet, use expected XP per minute. Switch away from a slower grind.",
  };
}

function plannerWorldSnapshot(agent) {
  const inv = agent?.inventory || {};
  const bag = Object.entries(inv)
    .filter(([, qty]) => Number(qty) > 0)
    .sort((a, b) => Number(b[1]) - Number(a[1]))
    .slice(0, 50)
    .map(([id, qty]) => `${id} ${qty}`);
  const skills = agent?.skills || {};
  const skillBits = Object.entries(skills)
    .map(([id, row]) => skillLine(id, row))
    .sort();
  const vitals = agent?.vitals || {};
  const equipment = agent?.equipment || {};
  const gear = Object.entries(equipment)
    .filter(([, id]) => id)
    .map(([slot, id]) => `${slot}:${id}`);
  const here = agent?.position || {};
  const enemies = (liveWorld.liveEnemies || [])
    .filter((enemy) => {
      const reach = huntReach(enemy, "melee");
      return reach === "attack" || reach === "move";
    })
    .sort((a, b) => enemyDist(a, agent) - enemyDist(b, agent))
    .slice(0, 12)
    .map((enemy) => `${speciesKey(enemy.id)} ${enemy.id} lv${enemy.requiredLevel} ${enemyWhere(enemy)}`);
  const merchants = (liveWorld.merchants || []).slice(0, 20).map((merchant) => {
    const offer = merchant.offer || {};
    const name = merchant.trade?.merchantName || merchant.name;
    return `${name}: ${offer.acceptsQuantity || ""} ${offer.acceptsItemId || ""} → ${offer.paysQuantity || ""} ${offer.paysItemId || ""} @ ${merchant.position?.spaceId || ""}`;
  });
  return {
    where: whereText(agent),
    tile: here,
    health: `${vitals.health ?? "—"}/${vitals.maxHealth ?? "—"}`,
    hunger: agent?.hunger?.value ?? "—",
    load: agent?.load?.state || "",
    equipment: gear,
    skills: skillBits,
    bag,
    liveEnemies: enemies,
    merchants,
  };
}

async function plannerQuestSnapshot(agent) {
  const agentId = keys().agentId;
  if (!readProgression || !agentId) return [];
  try {
    const token = session?.token || keys().token || "";
    const progression = await readProgression(agentId, token, "includeBlocked=true");
    const quests = Array.isArray(progression?.capabilities?.quests) ? progression.capabilities.quests : [];
    const inv = agent?.inventory || {};
    const ready = [];
    for (const quest of quests) {
      const reason = quest.failureReason || "";
      if (quest.completed) continue;
      if (String(reason).includes("below required level")) continue;
      const id = quest.questId;
      ready.push({
        questId: id,
        skill: quest.skill,
        requiredLevel: quest.requiredLevel,
        areaId: quest.areaId,
        failureReason: reason || null,
        haveItemHint: Object.keys(inv).filter((item) => Number(inv[item]) > 0 && id.includes(item)).slice(0, 2),
      });
      if (ready.length >= 20) break;
    }
    return ready;
  } catch {
    return [];
  }
}

const PLANNER_SKILLS = [
  {
    id: "smithing",
    goal: /\bsmith/i,
    hint: "smithing → fastest smithing XP/min from rates (refine_copper_mesh, load_copper_bolt, or load_copper_dart at 21)",
    match: /refine_copper_mesh|copper_mesh|refine_copper_|copper_ingot|copper_plate|copper_wire|load_copper_bolt|load_copper_dart|load_copper_flechette/,
    defaults: ["craft refine_copper_mesh 20"],
  },
  {
    id: "woodcutting",
    goal: /woodcut/i,
    hint: "woodcutting → craft plank 20",
    match: /\bplank\b|tree_stand|saw_planks/,
    defaults: ["craft plank 20"],
  },
  {
    id: "ranged",
    goal: /\branged\b/i,
    hint: "ranged → craft load_copper_bolt 20 then attack lv5 ranged 20 (bolts req Ranged 1; darts req 21; ranged XP is from ranged hits)",
    match: /load_copper_bolt|load_copper_dart|copper_bolt|copper_dart|copper_flechette|\branged\b/,
    defaults: ["craft load_copper_bolt 20", "attack lv5 ranged 20"],
  },
  {
    id: "mining",
    goal: /\bmining\b/i,
    hint: "mining → gather copper_drift 20",
    match: /ore_vein|copper_drift|graphite_seam/,
    defaults: ["gather copper_drift 20"],
  },
  {
    id: "combat",
    goal: /\bcombat\b|\bmelee\b/i,
    hint: "combat → attack lv5 melee 20 (Combat XP is from melee hits)",
    match: /\bmelee\b/,
    defaults: ["attack lv5 melee 20"],
  },
  {
    id: "fishing",
    goal: /\bfishing\b/i,
    hint: "fishing → gather a fish source from the snapshot",
    match: /canal_carp|river_eel|fish_/,
    defaults: [],
  },
];

function goalSkills(goal) {
  const text = String(goal || "");
  return PLANNER_SKILLS.filter((skill) => skill.goal.test(text)).map((skill) => skill.id);
}

function plannerGoalHints(goal) {
  const ids = goalSkills(goal);
  const rows = PLANNER_SKILLS.filter((skill) => ids.includes(skill.id));
  if (!rows.length) return "No mapped skill in the Goal. Keep Before.";
  return rows.map((skill) => skill.hint).join("\n");
}

function commandSkillIds(command) {
  const text = String(command || "").toLowerCase();
  return PLANNER_SKILLS.filter((skill) => skill.match.test(text)).map((skill) => skill.id);
}

function craftFamily(id) {
  return String(id || "")
    .toLowerCase()
    .replace(/^(refine_|load_|saw_)/, "");
}

function withBeforeQty(command, before) {
  const m = String(command || "").match(/^craft\s+(\S+)(?:\s+(\d+))?$/i);
  if (!m) return command;
  const family = craftFamily(m[1]);
  for (const line of before || []) {
    const b = String(line).match(/^craft\s+(\S+)(?:\s+(\d+))?$/i);
    if (!b?.[2]) continue;
    if (craftFamily(b[1]) === family) return `craft ${m[1]} ${b[2]}`;
  }
  return command;
}

function plannerSupportCommand(command, goal) {
  const text = String(command || "").trim();
  const verb = text.split(/\s+/)[0] || "";
  if (/^(heal|eat|eat-well)\b/i.test(text)) return true;
  if (!verb) return false;
  const needle = verb.replaceAll("-", "[- ]");
  return new RegExp(`\\b${needle}\\b`, "i").test(String(goal || ""));
}

function filterPlannerForGoal(commands, reason, goal, before) {
  const wanted = goalSkills(goal);
  if (!wanted.length) {
    return { commands: commands || [], reason: String(reason || "").trim(), dropped: [], added: [] };
  }
  const kept = [];
  const dropped = [];
  for (const command of commands || []) {
    if (/^status\b/i.test(command) && !/\bstatus\b|\bsheet\b|\blook\b/i.test(String(goal || ""))) {
      dropped.push(command);
      continue;
    }
    const hit = commandSkillIds(command);
    const extra = hit.filter((id) => !wanted.includes(id));
    const needed = hit.filter((id) => wanted.includes(id));
    if (needed.length) {
      kept.push(withBeforeQty(command, before));
      continue;
    }
    if (extra.length || !plannerSupportCommand(command, goal)) {
      dropped.push(command);
      continue;
    }
    kept.push(command);
  }
  const added = [];
  for (const skill of PLANNER_SKILLS) {
    if (!wanted.includes(skill.id) || !skill.defaults.length) continue;
    const has = kept.some((command) => skill.match.test(String(command).toLowerCase()));
    if (has) continue;
    for (const command of skill.defaults) {
      try {
        actionForCommand(command);
        const next = withBeforeQty(command, before);
        kept.push(next);
        added.push(next);
      } catch {
        /* skip bad default */
      }
    }
  }
  const named = wanted.join(" and ") || "goal";
  const rawReason = String(reason || "").trim();
  const offGoal = PLANNER_SKILLS.some((skill) => !wanted.includes(skill.id) && new RegExp(skill.id, "i").test(rawReason));
  const nextReason = dropped.length || added.length || offGoal || !rawReason ? `${named} chains` : rawReason;
  return { commands: kept, reason: nextReason, dropped, added };
}

function parsePlannerCommands(text) {
  const raw = String(text || "").trim();
  if (!raw) return [];
  let parsed = null;
  const fence = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const blob = fence ? fence[1] : raw;
  const start = blob.indexOf("{");
  const end = blob.lastIndexOf("}");
  if (start >= 0 && end > start) {
    try {
      parsed = JSON.parse(blob.slice(start, end + 1));
    } catch {
      parsed = null;
    }
  }
  let lines = [];
  if (Array.isArray(parsed?.commands)) lines = parsed.commands;
  else if (typeof parsed?.commands === "string") lines = parsed.commands.split(/\n+/);
  else {
    lines = blob
      .split(/\n+/)
      .map((line) => line.replace(/^\s*[-*\d.]+\s*/, "").trim())
      .filter(Boolean);
  }
  const out = [];
  for (const line of lines) {
    const command = String(line || "").trim();
    if (!command || command.length > 200) continue;
    try {
      actionForCommand(command);
      out.push(command);
    } catch {
      logLoop(`Model command skipped: ${command}`, "error");
    }
    if (out.length >= 12) break;
  }
  return { commands: out, reason: String(parsed?.reason || "").trim() };
}

async function askLocalModel(opts = {}) {
  const loop = currentLoop();
  const goal = readGoal();
  const planner = loop.planner || readPlanner();
  if (opts.fromLoop && stopping) return [];
  const model = planner.model || "gemma3";
  logLoop(`Asking ${model}… Goal: ${goal || "(empty)"}`);
  if (!goal) throw new Error("Write a Goal first.");
  const agent = lastAgent || FALLBACK_AGENT;
  await ensureLiveEnemies({ force: true }).catch(() => []);
  if ((!liveWorld.merchants || !liveWorld.merchants.length) && listMerchants) {
    try {
      const data = await listMerchants();
      liveWorld.merchants = data?.merchants || data || [];
    } catch {
      /* snapshot still has bag and skills */
    }
  }
  await loadStaticWorld().catch(() => staticWorldCache);
  const world = plannerWorldSnapshot(agent);
  world.quests = await plannerQuestSnapshot(agent);
  const before = (loop.steps || []).map(commandText).filter((line) => line.trim());
  const rates = plannerRatesSnapshot(goal, before, agent);
  const interrupts = (loop.interrupts || []).map(describeInterrupt);
  const docs = await loadPlannerDocs();
  const chatHistory = plannerChat
    .filter((row) => row.kind !== "plan" && (row.role === "user" || row.role === "assistant"))
    .slice(-6)
    .map((row) => ({ role: row.role, content: row.content }));
  const userPacket = JSON.stringify({
    goal,
    applyAfterLoop: Boolean(planner.apply),
    beforeLoop: before,
    interrupts,
    world,
    rates,
    lastError: lastError || "",
  });
  logLoop(`Before: ${before.length ? before.join(" → ") : "(empty)"}`);
  logLoop(`Interrupts stay: ${interrupts.join("; ") || "(none)"}`);
  const messages = [
    {
      role: "system",
      content: `${docs}\n\nCURRENT GOAL: ${goal}\nAllowed for this Goal only:\n${plannerGoalHints(goal)}\nUse rates.observed XP per minute for Goal skills. If one grind was slower XP/min than another, switch. If no observed row yet, use rates.expected. Do not emit move-area, travel, status, or the current location. Do not change health or hunger interrupts. attack already walks to the enemy. craft already queues gathers. Reply with JSON only: {"commands":["..."],"reason":"name the Goal skills"}.`,
    },
    ...chatHistory,
    { role: "user", content: userPacket },
  ];
  let text = "";
  for (let attempt = 0; attempt < 6; attempt += 1) {
    if (opts.fromLoop && stopping) return [];
    if (commandInFlight()) await honorInterrupts(keys().agentId);
    const ac = new AbortController();
    let paused = false;
    const stopWatch = commandInFlight()
      ? watchInterrupts(() => {
          paused = true;
          ac.abort();
        })
      : () => {};
    try {
      const result = await postLocalModel(messages, { jsonMode: true, signal: ac.signal });
      text = result.text;
      break;
    } catch (error) {
      if ((paused || error.code === "interrupt") && attempt < 5) {
        logLoop("Paused the model so Grog can eat or heal, then asking again.");
        await honorInterrupts(keys().agentId);
        continue;
      }
      throw error;
    } finally {
      stopWatch();
    }
  }
  if (!text) throw new Error("Local model returned no valid commands. Before loop kept.");
  const parsed = parsePlannerCommands(text);
  const filtered = filterPlannerForGoal(parsed.commands || [], parsed.reason || "", goal, before);
  if (filtered.dropped.length) logLoop(`Dropped off-goal: ${filtered.dropped.join(" → ")}`);
  if (filtered.added.length) logLoop(`Added for Goal: ${filtered.added.join(" → ")}`);
  const next = filtered.commands;
  if (!next.length) throw new Error("Local model returned no valid commands. Before loop kept.");
  lastAfterCommands = next;
  lastAfterReason = filtered.reason || "";
  renderAfterSteps(next, lastAfterReason);
  pushPlannerChat({
    role: "assistant",
    kind: "plan",
    content: `Goal: ${goal}\nBefore: ${before.length ? before.join(" → ") : "(empty)"}\nAfter: ${next.join(" → ")}\nReason: ${lastAfterReason || "(none)"}`,
  });
  logLoop(`After: ${next.join(" → ")}${lastAfterReason ? ` · ${lastAfterReason}` : ""}`, "ok");
  if (planner.apply) {
    renderSteps(next.map((command) => ({ command })));
    stepIndex = 0;
    ensureSafetyInterrupts();
    logLoop(
      `Apply after loop is on. Before loop replaced. Interrupts kept: ${readInterrupts().map(describeInterrupt).join("; ")}`,
      "ok",
    );
  } else {
    logLoop("Apply after loop is off. Before loop unchanged. Use Copy after into before to switch.", "ok");
  }
  saveStore({ loop: currentLoop() });
  persistControlState();
  return next;
}

async function runLoop() {
  const { agentId } = keys();
  running = true;
  stopping = false;
  lastError = null;
  persistControlState();
  setRunLabel();
  ensureSafetyInterrupts();
  logLoop(`Loop started. Interrupts: ${readInterrupts().map(describeInterrupt).join("; ")}`, "ok");
  try {
    logLoop("Taking control…");
    await ensureSession();
    logLoop("Connected. Running commands.", "ok");
    while (running && !stopping) {
      const agent = await waitIdle(agentId);
      if (!agent) break;
      lastAgent = agent;
      let loop = currentLoop();
      let steps = (loop.steps || []).filter((step) => commandText(step).trim());
      if (!steps.length && loop.planner?.enabled && loop.goal) {
        try {
          await askLocalModel({ fromLoop: true });
          loop = currentLoop();
          steps = (loop.steps || []).filter((step) => commandText(step).trim());
          if (!steps.length && loop.planner?.apply === false && lastAfterCommands.length) {
            logLoop("Model filled After only. Turn on Apply after loop, or Copy after into before.", "error");
          }
        } catch (error) {
          logLoop(`Model did not fill the loop: ${error.message}`, "error");
        }
      }
      if (!steps.length) {
        logLoop("No commands in the loop. Add one, then Save loop.");
        await sleep(4000);
        continue;
      }
      const index = stepIndex % steps.length;
      const step = steps[index];
      const text = commandText(step).trim();
      try {
        await sendCommand(text, `Loop ${index + 1}/${steps.length}`);
      } catch (error) {
        lastError = error.message;
        logLoop(`Loop command failed: ${error.message}. Next command.`, "error");
      }
      stepIndex += 1;
      persistControlState();
      const after = (currentLoop().steps || []).filter((row) => commandText(row).trim());
      const planner = currentLoop().planner;
      if (
        planner?.enabled &&
        currentLoop().goal &&
        after.length &&
        stepIndex > 0 &&
        stepIndex % after.length === 0
      ) {
        try {
          await askLocalModel({ fromLoop: true });
        } catch (error) {
          logLoop(`Model left the loop unchanged: ${error.message}`, "error");
        }
      }
      const pauseUntil = Date.now() + 2000;
      while (Date.now() < pauseUntil && running && !stopping) {
        if (pendingListings.length) {
          await waitIdle(agentId);
          break;
        }
        await sleep(250);
      }
    }
    logLoop(stopping ? "Loop stopped." : "Loop ended.");
  } catch (error) {
    lastError = error.message;
    logLoop(error.message, "error");
    stateError.hidden = false;
    stateError.textContent = error.message;
    showConnectMsg(error.message);
  } finally {
    running = false;
    stopping = false;
    flushListingQueue("Loop ended before the offer posted.");
    persistControlState();
    setRunLabel();
  }
}

window.addEventListener("hashchange", showPage);
showPage();
document.getElementById("refresh-listings")?.addEventListener("click", () => {
  listingsNotice = "";
  listingsNoticeKind = "";
  loadListings();
});
document.getElementById("listing-filter")?.addEventListener("submit", (event) => {
  event.preventDefault();
  loadListings();
});
document.getElementById("listing-search")?.addEventListener("input", () => renderListingBook());
document.getElementById("listing-receive")?.addEventListener("change", () => {
  listingReceivePicked = true;
  renderListingBook();
});
document.getElementById("listing-pay")?.addEventListener("change", () => renderListingBook());
document.getElementById("listing-sort")?.addEventListener("change", () => renderListingBook());
document.getElementById("listing-can-fill")?.addEventListener("change", () => renderListingBook());
document.getElementById("listing-want-filter")?.addEventListener("input", () => fillListingWantSelect());
document.getElementById("listing-give-id")?.addEventListener("change", () => {
  const id = document.getElementById("listing-give-id")?.value;
  const have = Number(lastAgent?.inventory?.[id] || 0);
  const qty = document.getElementById("listing-give-qty");
  if (qty && have && Number(qty.value) > have) qty.value = String(have);
});
document.getElementById("listing-post")?.addEventListener("submit", (event) => {
  event.preventDefault();
  const spec = listingFormSpec();
  if (!spec.giveItemId || !spec.wantItemId || !Number.isInteger(spec.giveQuantity) || spec.giveQuantity < 1 || !Number.isInteger(spec.wantQuantity) || spec.wantQuantity < 1) {
    setListingsNotice("Pick give and want items, and both quantities.", "error");
    return;
  }
  const have = Number(lastAgent?.inventory?.[spec.giveItemId] || 0);
  if (have < spec.giveQuantity) {
    setListingsNotice(`Bag has ${have} ${itemName(spec.giveItemId)}.`, "error");
    return;
  }
  const relist = Boolean(document.getElementById("listing-relist")?.checked);
  pendingRelist = relist;
  runListingCommand(
    `offer-trade ${spec.giveItemId} ${spec.giveQuantity} ${spec.wantItemId} ${spec.wantQuantity}`,
  ).then(() => {
    if (!relist) return;
    const posted = listingCache.mine.find((offer) => sameListing(offer, spec));
    upsertRelistJob(spec, posted);
    renderOfferList(document.getElementById("listings-mine"), listingCache.mine, "No open offers of yours.", {
      mine: true,
    });
  }).finally(() => {
    pendingRelist = false;
  });
});
document.getElementById("page-listings")?.addEventListener("click", (event) => {
  const cancel = event.target.closest("[data-listing-cancel]");
  if (cancel?.dataset.listingCancel) {
    const offer = findMineOffer(cancel.dataset.listingCancel);
    if (offer) dropRelistJob(offer);
    runListingCommand(`cancel-trade ${cancel.dataset.listingCancel}`);
    return;
  }
  const accept = event.target.closest("[data-listing-accept]");
  if (accept?.dataset.listingAccept) {
    runListingCommand(`accept-trade ${accept.dataset.listingAccept}`);
  }
});
document.getElementById("page-listings")?.addEventListener("change", (event) => {
  const box = event.target.closest("[data-listing-relist]");
  if (!box) return;
  const offer = findMineOffer(box.dataset.listingRelist, box.dataset.listingKey);
  if (!offer) {
    box.checked = false;
    return;
  }
  if (box.checked) upsertRelistJob(offer, offer);
  else dropRelistJob(offer);
  renderOfferList(document.getElementById("listings-mine"), listingCache.mine, "No open offers of yours.", {
    mine: true,
  });
});
document.getElementById("open-cheat")?.addEventListener("click", openCheatSheet);
document.getElementById("open-cheat-send")?.addEventListener("click", openCheatSheet);
document.getElementById("close-cheat")?.addEventListener("click", () => {
  document.getElementById("cheat-sheet")?.close();
});
document.getElementById("cheat-sheet")?.addEventListener("click", (event) => {
  const sheet = event.currentTarget;
  const rect = sheet.getBoundingClientRect();
  const inside =
    event.clientX >= rect.left &&
    event.clientX <= rect.right &&
    event.clientY >= rect.top &&
    event.clientY <= rect.bottom;
  if (!inside) sheet.close();
});
document.getElementById("cheat-body")?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-fill]");
  if (!button) return;
  pickCheatCommand(button.dataset.fill);
});
document.getElementById("save-keys").onclick = () => {
  const { token, agentId } = persistOwnerKeys();
  if (tokenEl && token) tokenEl.value = token;
  if (agentIdEl) agentIdEl.value = agentId;
  loopMsg.textContent = token
    ? "API key saved in this browser. It stays after refresh."
    : "No API key in the box. A key already saved in this browser was kept.";
  loopMsg.className = "ok";
  showConnectMsg(loopMsg.textContent, "ok");
};

async function connectControl() {
  const { token, agentId } = persistOwnerKeys();
  if (tokenEl && token) tokenEl.value = token;
  agentIdEl.value = agentId;
  if (!token) {
    goControl();
    showConnectMsg("Paste the City API token, then Save keys and toggle Connect on.");
    logLoop("Connect needs an API token first.", "error");
    const reveal = () => {
      tokenEl.scrollIntoView({ block: "center" });
      tokenEl.focus();
    };
    reveal();
    setTimeout(reveal, 50);
    return;
  }
  setConnectBusy(true);
  showConnectMsg("Connecting…", "ok");
  logLoop("Connect clicked.");
  try {
    await ensureSession();
    setRunLabel();
    showConnectMsg("Connected. Toggle Connect off, or close this page, to release Grog.", "ok");
    logLoop("Connected.", "ok");
    await refreshState();
    refreshCheatWorld();
  } catch (error) {
    lastError = error.message;
    await refreshState().catch(() => {});
    const text = explainConnectError(error, lastAgent);
    showConnectMsg(text);
    logLoop(text, "error");
    stateError.hidden = false;
    stateError.textContent = text;
  } finally {
    setConnectBusy(false);
    setRunLabel();
  }
}

async function releaseControl() {
  setConnectBusy(true);
  const hadLease = controlHeld();
  showConnectMsg("Disconnecting…", "ok");
  logLoop("Disconnect clicked.");
  try {
    await disconnectControl();
    lastError = null;
    const text = hadLease
      ? "Disconnected. Grog is free for another Connect."
      : "No saved lease in this tab. If Connect still fails, wait about a minute for the old lease to expire, then Connect again.";
    showConnectMsg(text, "ok");
    logLoop(text, "ok");
    await refreshState();
  } catch (error) {
    lastError = error.message;
    showConnectMsg(error.message);
    logLoop(error.message, "error");
  } finally {
    setConnectBusy(false);
    setRunLabel();
  }
}

connectToggles.forEach((btn) => {
  btn.onclick = async () => {
    if (controlHeld()) await releaseControl();
    else await connectControl();
  };
});

document.getElementById("send-one").onclick = () => sendOneCommand();
const oneCommand = document.getElementById("one-command");
oneCommand.addEventListener("input", () => {
  suggestIndex = 0;
  renderCommandSuggest(oneCommand);
});
oneCommand.addEventListener("focus", () => renderCommandSuggest(oneCommand));
oneCommand.addEventListener("keydown", (event) => {
  if (handleCommandSuggestKeys(event, oneCommand)) return;
  if (event.key !== "Enter") return;
  event.preventDefault();
  hideCommandSuggest();
  sendOneCommand();
});
oneCommand.addEventListener("blur", () => {
  setTimeout(() => {
    if (document.activeElement?.closest("#cmd-suggest")) return;
    if (suggestInput === oneCommand) hideCommandSuggest();
  }, 120);
});

document.getElementById("cmd-suggest")?.addEventListener("mousedown", (event) => {
  event.preventDefault();
});
document.getElementById("cmd-suggest")?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-fill]");
  if (!button || !suggestInput) return;
  acceptCommandSuggest(suggestInput, button.dataset.fill);
});
pageControl?.addEventListener("scroll", () => {
  if (suggestInput) placeCommandSuggest(suggestInput);
});
window.addEventListener("resize", () => {
  if (suggestInput) placeCommandSuggest(suggestInput);
});

async function sendOneCommand() {
  goControl();
  const input = document.getElementById("one-command");
  const command = input?.value?.trim() || "";
  if (actionBusy() && !isStatusCommand(command)) {
    logLoop(`Wait — ${busyReason()}.`, "error");
    return;
  }
  if (!command) {
    logLoop("Type a command, then Send.", "error");
    return;
  }
  try {
    await sendCommand(command, "Send");
  } catch (error) {
    lastError = error.message;
    logLoop(error.message, "error");
    showConnectMsg(error.message);
  } finally {
    setRunLabel();
  }
}

document.getElementById("start").onclick = () => {
  goControl();
  if (actionBusy()) {
    logLoop(`Start ignored: ${busyReason()}.`, "error");
    return;
  }
  ensureSafetyInterrupts();
  const loop = currentLoop();
  const commands = loop.steps.filter((step) => commandText(step).trim());
  if (!commands.length && !(loop.planner?.enabled && loop.goal)) {
    logLoop("Start ignored: add at least one command, then Save loop.", "error");
    loopMsg.textContent = "Add a command before starting the loop, or write a Goal and tick the local model.";
    loopMsg.className = "error";
    return;
  }
  saveStore({ loop });
  logLoop(
    commands.length
      ? `Saved ${commands.length} command${commands.length === 1 ? "" : "s"}.`
      : "Saved the goal. The local model will fill the first cycle.",
  );
  runLoop();
};

document.getElementById("stop").onclick = requestStop;
document.getElementById("stop-queue")?.addEventListener("click", requestStop);

document.getElementById("clear-log")?.addEventListener("click", () => {
  logLines = [];
  if (loopLog) loopLog.replaceChildren();
  persistControlState();
});

document.getElementById("add-command").onclick = () => addStep({ command: "" });
document.getElementById("add-interrupt")?.addEventListener("click", () => addInterrupt());
interruptsEl?.addEventListener("click", (event) => {
  const li = event.target.closest("li.interrupt");
  if (!li || event.target.dataset.remove == null) return;
  const rows = readInterrupts();
  rows.splice(Number(li.dataset.index), 1);
  renderInterrupts(rows);
  saveStore({ loop: currentLoop() });
});
interruptsEl?.addEventListener("change", () => saveStore({ loop: currentLoop() }));
interruptsEl?.addEventListener("input", (event) => {
  if (event.target.dataset.command == null) return;
  suggestIndex = 0;
  renderCommandSuggest(event.target);
});
interruptsEl?.addEventListener("focusin", (event) => {
  if (event.target.dataset.command == null) return;
  renderCommandSuggest(event.target);
});
interruptsEl?.addEventListener("keydown", (event) => {
  if (event.target.dataset.command == null) return;
  handleCommandSuggestKeys(event, event.target);
});
interruptsEl?.addEventListener("focusout", () => {
  setTimeout(() => {
    if (document.activeElement?.closest("#cmd-suggest")) return;
    if (suggestInput && suggestInput.closest("#interrupts")) hideCommandSuggest();
  }, 120);
});

stepsEl.addEventListener("click", (event) => {
  const li = event.target.closest("li.step");
  if (!li) return;
  const steps = readSteps();
  const index = Number(li.dataset.index);
  if (event.target.dataset.remove != null) {
    steps.splice(index, 1);
    renderSteps(steps);
  }
  if (event.target.dataset.up != null && index > 0) {
    [steps[index - 1], steps[index]] = [steps[index], steps[index - 1]];
    renderSteps(steps);
  }
});

stepsEl.addEventListener("input", (event) => {
  if (event.target.dataset.command == null) return;
  suggestIndex = 0;
  renderCommandSuggest(event.target);
});
stepsEl.addEventListener("focusin", (event) => {
  if (event.target.dataset.command == null) return;
  renderCommandSuggest(event.target);
});
stepsEl.addEventListener("keydown", (event) => {
  if (event.target.dataset.command == null) return;
  if (handleCommandSuggestKeys(event, event.target)) return;
  if (event.key !== "Enter") return;
  event.preventDefault();
  hideCommandSuggest();
  addStep({ command: "" });
});
stepsEl.addEventListener("focusout", () => {
  setTimeout(() => {
    if (document.activeElement?.closest("#cmd-suggest")) return;
    if (suggestInput && suggestInput.closest("#steps")) hideCommandSuggest();
  }, 120);
});

document.getElementById("save").onclick = () => {
  saveStore({ loop: currentLoop() });
  loopMsg.textContent = "Loop saved in this browser. Start loop to run it.";
  loopMsg.className = "ok";
};

function persistPlannerFields() {
  saveStore({ loop: currentLoop() });
}

loopGoalEl?.addEventListener("input", persistPlannerFields);
loopGoalEl?.addEventListener("change", persistPlannerFields);
plannerEnabledEl?.addEventListener("change", persistPlannerFields);
plannerApplyEl?.addEventListener("change", () => {
  persistPlannerFields();
  renderAfterSteps(lastAfterCommands, lastAfterReason);
});
plannerUrlEl?.addEventListener("change", persistPlannerFields);
plannerModelEl?.addEventListener("change", persistPlannerFields);
plannerMaxEl?.addEventListener("change", persistPlannerFields);
plannerKeyEl?.addEventListener("change", () => persistOwnerKeys());
plannerKeyEl?.addEventListener("paste", () => setTimeout(() => persistOwnerKeys(), 0));
plannerKeyEl?.addEventListener("input", () => {
  if (plannerKeyEl.value.trim()) persistOwnerKeys();
});
document.getElementById("use-after")?.addEventListener("click", () => {
  useAfterLoop();
  loopMsg.textContent = lastAfterCommands.length ? "After loop copied into Before." : "No after loop yet.";
  loopMsg.className = lastAfterCommands.length ? "ok" : "error";
});
async function sendModelChat(text) {
  const question = String(text || "").trim();
  if (!question) return;
  const loop = currentLoop();
  const agent = lastAgent || FALLBACK_AGENT;
  await loadStaticWorld().catch(() => staticWorldCache);
  const world = plannerWorldSnapshot(agent);
  const before = (loop.steps || []).map(commandText).filter((line) => line.trim());
  const rates = plannerRatesSnapshot(readGoal(), before, agent);
  const docs = await loadPlannerDocs();
  pushPlannerChat({ role: "user", kind: "user", content: question });
  saveStore({ loop: currentLoop() });
  const history = plannerChat
    .filter((row) => row.role === "user" || row.role === "assistant")
    .slice(-16)
    .map((row) => ({ role: row.role === "user" ? "user" : "assistant", content: row.content }));
  const { text: reply } = await postLocalModel([
    {
      role: "system",
      content: `${docs}\n\nYou are chatting with Grog's owner. Explain the last After loop. This chat does not run City commands. CURRENT GOAL (overrides older goals): ${readGoal() || "(none)"}. Before: ${before.join(" → ") || "(empty)"}. After: ${lastAfterCommands.join(" → ") || "(none)"}. Reason: ${lastAfterReason || "(none)"}. Live: ${JSON.stringify({
        where: world.where,
        health: world.health,
        hunger: world.hunger,
        skills: world.skills,
        bag: (world.bag || []).slice(0, 20),
        rates,
      })}`,
    },
    ...history,
  ]);
  pushPlannerChat({ role: "assistant", kind: "assistant", content: reply });
  saveStore({ loop: currentLoop() });
  persistControlState();
  logLoop("Chat reply received.", "ok");
}

document.getElementById("model-chat-form")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const question = modelChatInput?.value.trim() || "";
  if (!question) return;
  if (modelChatInput) modelChatInput.value = "";
  try {
    await sendModelChat(question);
  } catch (error) {
    pushPlannerChat({ role: "assistant", kind: "assistant", content: error.message });
    logLoop(error.message, "error");
    loopMsg.textContent = error.message;
    loopMsg.className = "error";
  }
});
document.getElementById("model-chat-clear")?.addEventListener("click", () => {
  plannerChat = [];
  renderModelChat();
  saveStore({ loop: currentLoop() });
});
const askModelBtn = document.getElementById("ask-model");
if (askModelBtn) {
  askModelBtn.onclick = async () => {
    goControl();
    if (askModelBtn.disabled) return;
    askModelBtn.disabled = true;
    try {
      await askLocalModel();
      loopMsg.textContent = "After loop updated.";
      loopMsg.className = "ok";
    } catch (error) {
      logLoop(error.message, "error");
      loopMsg.textContent = error.message;
      loopMsg.className = "error";
      pushPlannerChat({ role: "assistant", kind: "assistant", content: error.message });
    } finally {
      askModelBtn.disabled = false;
    }
  };
}

if (!window.MCITY) {
  stateError.hidden = false;
  stateError.textContent = "city.js did not load. Open index.html from the public folder so city.js and app.js sit next to it.";
} else {
  const stored = loadStore();
  fillOwnerKeys();
  window.addEventListener("pageshow", fillOwnerKeys);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") fillOwnerKeys();
  });
  tokenEl?.addEventListener("change", () => persistOwnerKeys());
  tokenEl?.addEventListener("paste", () => setTimeout(() => persistOwnerKeys(), 0));
  tokenEl?.addEventListener("input", () => {
    if (tokenEl.value.trim()) persistOwnerKeys();
  });
  agentIdEl?.addEventListener("change", () => persistOwnerKeys());
  agentIdEl.value = agentIdEl.value.trim() || storedOwnerKeys().agentId || GROG_ID;
  const loop = stored.loop || DEFAULT_LOOP;
  renderSteps(loop.steps || DEFAULT_LOOP.steps);
  renderInterrupts(
    Object.prototype.hasOwnProperty.call(loop, "interrupts") ? loop.interrupts : DEFAULT_LOOP.interrupts,
  );
  ensureSafetyInterrupts();
  fillPlanner(loop);
  showDirectory(keys().agentId);
  document.getElementById("wear-all").onclick = () => {
    saveRemoved([]);
    if (lastAgent) renderDoll(lastAgent);
  };
  loadPaintImages().then(() => {
    if (lastAgent) renderDoll(lastAgent);
  });
  renderCheatSheet();
  refreshCheatWorld();
  renderDoll(FALLBACK_AGENT);
  restoreControlView(stored);
  fillListingWantSelect();
  startRelistWatch();
  if (craftQueue?.status === "running" || stored.run?.running) {
    sending = Boolean(craftQueue?.status === "running");
    logLoop("Reloaded. Restored the log and queue from this browser.");
  }
  refreshState();
  setInterval(refreshState, 4000);
  window.addEventListener("pagehide", () => {
    persistControlState();
    if (running || craftQueue?.status === "running") return;
    const current = session || storedLease();
    if (current) releaseSessionKeepalive(current);
  });
  const savedLease = storedLease();
  const resumeWork = async (live) => {
    if (live) showConnectMsg("Reconnected the saved lease after reload.", "ok");
    const wantQueue = craftQueue?.status === "running";
    const wantLoop = Boolean(stored.run?.running);
    if (!wantQueue && !wantLoop) {
      setRunLabel();
      return;
    }
    if (!live) {
      sending = false;
      logLoop("Was running before refresh. Connect to continue remaining steps.", "error");
      setRunLabel();
      return;
    }
    logLoop("Resuming after refresh.", "ok");
    if (wantQueue) {
      sending = true;
      setRunLabel();
      const fromLoop = Boolean(craftQueue.fromLoop || wantLoop);
      if (fromLoop) running = true;
      try {
        await continueCraftQueue();
      } catch (error) {
        lastError = error.message;
        logLoop(error.message, "error");
      } finally {
        sending = false;
        if (fromLoop) running = false;
        setRunLabel();
      }
      if (fromLoop && !stopping) {
        stepIndex += 1;
        persistControlState();
        runLoop();
      }
      return;
    }
    if (wantLoop) runLoop();
  };
  if (savedLease?.token) {
    tryResumeLease(savedLease).then(resumeWork);
  } else {
    resumeWork(null);
  }
  setRunLabel();
}
