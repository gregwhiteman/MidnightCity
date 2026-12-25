#!/usr/bin/env node

import { realpathSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { openWorkSession } from "./mcity-control.mjs";
import { parseDuration } from "./mcity-work.mjs";
import { buildSkillCtx } from "./behaviors/skill-ctx.mjs";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const TICK_MS = 3_000;
const IDLE_MS = 5_000;
const MAX_PROGRESSION_BATCH = 32;

function controlLost(error) {
  return error?.code === "CONTROL_LOST" || [401, 403, 404, 409].includes(error?.status);
}

function transient(error) {
  return (
    error?.status === 429 ||
    error?.status >= 500 ||
    error?.code === "OBSERVER_UPDATING" ||
    ["TimeoutError", "AbortError"].includes(error?.name) ||
    (error instanceof TypeError && error.message === "fetch failed")
  );
}

export async function loadBehavior(name) {
  if (!/^[a-z0-9-]+$/.test(name ?? "")) {
    throw new Error("behavior name must be lower-case letters, digits, or dashes");
  }
  const url = new URL(`./behaviors/${name}.mjs`, import.meta.url).href;
  const module = await import(url);
  const decide = module.decide ?? module.default?.decide;
  const meta = module.meta ?? module.default?.meta;
  if (typeof decide !== "function") {
    throw new Error(`behavior '${name}' must export decide(ctx)`);
  }
  if (!meta || !Array.isArray(meta.actionKinds) || !Array.isArray(meta.reads)) {
    throw new Error(`behavior '${name}' must export meta { actionKinds, reads }`);
  }
  return { decide, meta, planGather: module.planGather, progressionQuery: module.progressionQuery };
}

export function parseSpec(spec) {
  const text = String(spec ?? "").trim();
  const raw = text.startsWith("[") ? JSON.parse(text) : text.split(",");
  if (!Array.isArray(raw) || raw.length === 0) throw new Error("empty behavior spec");
  return raw.map((entry) => {
    const item = typeof entry === "string" ? { name: entry.trim() } : entry;
    if (!item || typeof item.name !== "string") {
      throw new Error("each behavior must be a name or { name, params }");
    }
    const params = item.params ?? {};
    if (typeof params !== "object" || Array.isArray(params)) {
      throw new Error(`params for '${item.name}' must be an object`);
    }
    return { name: item.name, params };
  });
}

const READ_ENDPOINTS = {
  progression: "progression?includeBlocked=true",
  inventory: "inventory",
  resources: "resources",
  "live-events": "live-events",
};
const PUBLIC_READS = { merchants: "merchants" };

export async function readSocial(client, entries) {
  const groupIds = [...new Set(entries
    .filter((entry) => entry.behavior.meta.reads.includes("social"))
    .map((entry) => entry.params.groupId)
    .filter((groupId) => typeof groupId === "string" && groupId))];
  if (!groupIds.length) return client.read("social");
  const pages = await Promise.all(groupIds.map((groupId) => client.read(`social?groupId=${encodeURIComponent(groupId)}`)));
  return { ...pages[0], groups: pages.flatMap((page) => page.groups ?? []) };
}

async function decideGatherTick(planGather, params, context, loadRead) {
  const inputs = { context };
  for (;;) {
    const decision = planGather(buildSkillCtx(inputs, params), (read) => !Object.hasOwn(inputs, read));
    if (decision.kind !== "read") return decision;
    const read = decision.read;
    inputs[read] = await loadRead(read);
  }
}

// During an observer rollout, an old pod ignores `view` and returns the full report.
async function readBehaviorView(client, search) {
  const response = await client.read(`progression?${search}`);
  if (response && Object.hasOwn(response, "agent")) {
    throw Object.assign(new Error("observer is updating; retrying the behavior view"), { code: "OBSERVER_UPDATING" });
  }
  return response;
}

// Only plan the remaining projections after a decision actually asks for progression.
async function readBehaviorProgression(client, entries, index, context, cache) {
  const pending = new Map();
  let requestedKey;
  for (let i = index; i < entries.length && pending.size < MAX_PROGRESSION_BATCH; i++) {
    const { behavior, params } = entries[i];
    if (!behavior.progressionQuery) {
      if (behavior.meta.reads.includes("progression")) break; // A custom full read supplies all later decisions.
      continue;
    }
    const query = behavior.progressionQuery({ ...context, params });
    if (!query) {
      if (i === index) return undefined;
      continue;
    }
    const { nodes, ...base } = query;
    const key = new URLSearchParams(base).toString();
    const cached = cache.get(key);
    if (i === index) requestedKey = key;
    if (cached && (!nodes || cached.nodes)) {
      if (i === index) return cached.response;
      continue;
    }
    if (!pending.has(key) || nodes) pending.set(key, query);
  }

  const queries = [...pending.values()];
  if (queries.length === 1) {
    const [query] = queries;
    const response = await readBehaviorView(client, new URLSearchParams(query));
    cache.set(requestedKey, { nodes: query.nodes, response });
  } else {
    const search = new URLSearchParams({ view: "batch", reads: JSON.stringify(queries) });
    const result = await readBehaviorView(client, search);
    if (!Array.isArray(result?.capabilities) || result.capabilities.length !== queries.length) {
      throw new Error("Invalid progression batch response");
    }
    let i = 0;
    for (const [key, query] of pending) {
      cache.set(key, { nodes: query.nodes, response: { capabilities: result.capabilities[i++] } });
    }
  }
  return cache.get(requestedKey).response;
}

export async function runBehaviorSession(client, entries, {
  durationMs,
  shouldStop = () => false,
  now = Date.now,
  wait = sleep,
  log = () => {},
}) {
  const lease = client.lease();
  const endsAt = now() + durationMs;
  let nextHeartbeat = 0;
  const report = (state, detail = null) =>
    log({ agentId: lease.agentId, state, detail, at: now() });

  report("starting");
  while (now() < endsAt && !shouldStop()) {
    try {
      if (now() >= nextHeartbeat) {
        const renewed = await client.heartbeat();
        nextHeartbeat = now() + renewed.heartbeatIntervalMs;
      }
      const data = { context: await client.read("context") };
      if (data.context?.agent?.activeModule?.locksCommonActions) {
        report("blocked", "agent is locked into an exclusive module");
        await wait(IDLE_MS);
        continue;
      }
      const loadRead = async (read, key = read) => {
        if (Object.hasOwn(data, read)) return data[read];
        if (!Object.hasOwn(data, key)) {
          data[key] = read === "social"
            ? await readSocial(client, entries)
            : PUBLIC_READS[read]
              ? await client.readPublic(PUBLIC_READS[read])
              : await client.read(READ_ENDPOINTS[key] ?? key);
        }
        return data[key];
      };
      const progressionCache = new Map();
      const context = buildSkillCtx({ context: data.context });
      let decision = { kind: "idle" };
      let idleReason = null;
      for (const [index, { behavior, params }] of entries.entries()) {
        const readForDecision = (read) => {
          if (read === "progression" && behavior.progressionQuery) {
            return data.progression ?? readBehaviorProgression(client, entries, index, context, progressionCache);
          }
          if (read === "resources" && behavior.planGather) {
            return loadRead(read, `resources?areaId=${encodeURIComponent(params.areaId)}`);
          }
          return loadRead(read);
        };
        if (behavior.planGather) {
          decision = await decideGatherTick(behavior.planGather, params, data.context, readForDecision);
        } else {
          const inputs = { ...data };
          for (const read of behavior.meta.reads) inputs[read] = await readForDecision(read);
          decision = behavior.decide(buildSkillCtx(inputs, params));
        }
        if (decision.kind !== "idle") break;
        if (!idleReason && decision.reason) idleReason = decision.reason;
      }
      if (decision.kind === "idle") {
        report("idle", idleReason);
        await wait(IDLE_MS);
        continue;
      }
      if (decision.kind === "done") {
        report("finished", "behavior reports the step is done");
        return { state: "finished" };
      }
      if (decision.kind === "blocked") {
        report("blocked", decision.reason);
        return { state: "blocked", reason: decision.reason };
      }
      if (decision.action.kind === "open_conversation") {
        report("needs_ai", decision.action.request);
        return { state: "needs_ai", request: decision.action.request };
      }
      await client.submit(decision.action);
      report("acting", decision.action);
      await wait(TICK_MS);
    } catch (error) {
      if (controlLost(error)) {
        report("control_lost", error.message);
        return { state: "control_lost", reason: error.message };
      }
      if (!transient(error)) throw error;
      report("retrying", error.message);
      await wait(TICK_MS);
    }
  }
  const state = shouldStop() ? "stopped" : "finished";
  report(state);
  return { state };
}

async function runCommand(spec, durationMs) {
  const entries = await Promise.all(
    parseSpec(spec).map(async ({ name, params }) => ({
      behavior: await loadBehavior(name),
      params,
    })),
  );
  const client = await openWorkSession();
  let stopping = false;
  const signalStop = () => {
    stopping = true;
  };
  process.on("SIGINT", signalStop);
  process.on("SIGTERM", signalStop);
  try {
    const result = await runBehaviorSession(client, entries, {
      durationMs,
      shouldStop: () => stopping,
      log: (entry) => process.stdout.write(`${JSON.stringify(entry)}\n`),
    });
    if (result.state === "control_lost" || result.state === "blocked") process.exitCode = 1;
  } finally {
    process.off("SIGINT", signalStop);
    process.off("SIGTERM", signalStop);
    try {
      await client.release();
    } catch {}
  }
}

async function main() {
  const [command = "help", ...args] = process.argv.slice(2);
  if (command === "run" && args.length === 2) {
    return runCommand(args[0], parseDuration(args[1]));
  }
  if (command === "help" && !args.length) {
    return process.stdout.write(
      "Connect first. Command: run <spec> <duration>. <spec> is a comma list of\n" +
        "behaviors in priority order, or a JSON array of names or {name, params}.\n" +
        "Example: run grave-recovery,buy-salves,combat 30m.\n",
    );
  }
  throw new Error("usage: mcity-behavior.mjs run <spec> <duration>");
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  main().catch((error) => {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  });
}
