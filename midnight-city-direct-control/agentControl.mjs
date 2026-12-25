#!/usr/bin/env node
/**
 * Own-AI control loop. Steps live in loop.json (edited by the local site).
 *
 *   cp .env.example .env
 *   node scripts/mcity-control.mjs claimable
 *   node agentControl.mjs
 *   node server.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { realpathSync } from "node:fs";
import { claimableIds, isBusy, root, runHelper } from "./city-helper.mjs";

const LOOP_PATH = join(root, "loop.json");
const IDLE_MS = 4000;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const KINDS = new Set(["eat", "craft", "gather", "move-area"]);

export function loadLoop() {
  const data = JSON.parse(readFileSync(LOOP_PATH, "utf8"));
  return normalizeLoop(data);
}

export function saveLoop(data) {
  const loop = normalizeLoop(data);
  writeFileSync(LOOP_PATH, `${JSON.stringify(loop, null, 2)}\n`);
  return loop;
}

function normalizeLoop(data) {
  const hungerOver = Number(data?.hungerOver);
  const steps = Array.isArray(data?.steps) ? data.steps.map(normalizeStep) : [];
  return {
    hungerOver: Number.isFinite(hungerOver) ? hungerOver : 50,
    steps,
  };
}

function normalizeStep(step) {
  const kind = String(step?.kind ?? "").trim();
  if (!KINDS.has(kind)) throw new Error(`unknown step kind: ${kind}`);
  if (kind === "eat") return { kind };
  if (kind === "craft") {
    const recipeId = String(step.recipeId ?? "").trim();
    const batches = Math.floor(Number(step.batches));
    if (!recipeId) throw new Error("craft needs recipeId");
    if (!Number.isInteger(batches) || batches < 1 || batches > 100) {
      throw new Error("craft batches must be 1–100");
    }
    return { kind, recipeId, batches };
  }
  if (kind === "gather") {
    const sourceId = String(step.sourceId ?? "").trim();
    if (!sourceId) throw new Error("gather needs sourceId");
    return { kind, sourceId };
  }
  const areaId = String(step.areaId ?? "").trim();
  if (!areaId) throw new Error("move-area needs areaId");
  return { kind, areaId };
}

const status = {
  running: false,
  stopping: false,
  connected: false,
  agentId: null,
  stepIndex: 0,
  lastAction: null,
  lastError: null,
};

export function getStatus() {
  return { ...status };
}

export async function connectAgent() {
  const claimable = await runHelper(["claimable"]);
  const ids = claimableIds(claimable);
  if (!ids.length) {
    throw new Error("No claimable agent. Pause hosted supervision or use Own AI.");
  }
  const agentId = process.env.MCITY_AGENT_ID || ids[0];
  await runHelper(["connect", String(agentId)]);
  status.connected = true;
  status.agentId = String(agentId);
  status.lastError = null;
  return status.agentId;
}

async function waitIdle() {
  for (;;) {
    if (status.stopping) return null;
    const context = await runHelper(["context"]);
    if (!isBusy(context)) return context;
    await sleep(IDLE_MS);
  }
}

async function runStep(step, hungerOver) {
  if (step.kind === "eat") {
    const needs = await runHelper(["needs"]);
    const hunger = needs.hunger ?? needs.needs?.hunger ?? {};
    const value = typeof hunger === "number" ? hunger : hunger.value;
    const state = hunger.state;
    if (state === "normal" || (typeof value === "number" && value <= hungerOver)) {
      return { skipped: true, reason: "not hungry" };
    }
    return runHelper(["eat"]);
  }
  if (step.kind === "craft") {
    return runHelper(["craft", step.recipeId, String(step.batches)]);
  }
  if (step.kind === "gather") {
    return runHelper(["gather", step.sourceId]);
  }
  return runHelper(["move-area", step.areaId]);
}

export async function startLoop() {
  if (status.running) return getStatus();
  status.running = true;
  status.stopping = false;
  status.lastError = null;
  if (!status.connected) await connectAgent();

  (async () => {
    try {
      while (status.running && !status.stopping) {
        await waitIdle();
        if (status.stopping) break;
        const loop = loadLoop();
        if (!loop.steps.length) {
          await sleep(IDLE_MS);
          continue;
        }
        const index = status.stepIndex % loop.steps.length;
        const step = loop.steps[index];
        status.lastAction = { at: new Date().toISOString(), step };
        const result = await runStep(step, loop.hungerOver);
        status.lastAction.result = result.outcome ?? result;
        if (result.outcome?.status === "failed") {
          status.lastError = result.outcome.reason ?? "action failed";
          await sleep(IDLE_MS);
        }
        status.stepIndex = index + 1;
      }
    } catch (error) {
      status.lastError = error.message;
    } finally {
      status.running = false;
      status.stopping = false;
    }
  })();

  return getStatus();
}

export function stopLoop() {
  status.stopping = true;
  return getStatus();
}

async function main() {
  await startLoop();
  process.stderr.write(`loop started for ${status.agentId}\n`);
  while (getStatus().running || getStatus().stopping) {
    await sleep(1000);
  }
  if (getStatus().lastError) throw new Error(getStatus().lastError);
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  main().catch((error) => {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  });
}
