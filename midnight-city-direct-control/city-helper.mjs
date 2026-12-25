import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const root = dirname(fileURLToPath(import.meta.url));
const helper = join(root, "scripts", "mcity-control.mjs");

export function runHelper(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [helper, ...args], {
      cwd: root,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(stderr.trim() || stdout.trim() || `exit ${code}`));
        return;
      }
      try {
        resolve(JSON.parse(stdout));
      } catch {
        reject(new Error(stdout.trim() || "empty helper output"));
      }
    });
  });
}

export function claimableIds(payload) {
  if (Array.isArray(payload?.agentIds)) return payload.agentIds;
  if (Array.isArray(payload?.agents)) {
    return payload.agents.map((row) => row.agentId || row.id).filter(Boolean);
  }
  if (Array.isArray(payload)) return payload.map((row) => row.agentId || row.id || row).filter(Boolean);
  return [];
}

export function isBusy(context) {
  const agent = context.agent ?? context;
  return Boolean(agent.activeAction || agent.activeWork || agent.status === "busy");
}

export function publicState(parts) {
  return JSON.parse(JSON.stringify(parts, (key, value) => {
    if (/token|password|authorization|apiKey|api_key/i.test(key)) return undefined;
    return value;
  }));
}
