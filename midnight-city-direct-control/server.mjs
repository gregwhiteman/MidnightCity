#!/usr/bin/env node
/**
 * Local dashboard. Binds 127.0.0.1 only. Token stays in .env.
 *
 *   node server.mjs
 *   open http://127.0.0.1:8787
 */
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { connectAgent, getStatus, loadLoop, saveLoop, startLoop, stopLoop } from "./agentControl.mjs";
import { publicState, root, runHelper } from "./city-helper.mjs";

const HOST = "127.0.0.1";
const PORT = Number(process.env.AGENT_CONTROL_PORT || 8787);
const PUBLIC = join(root, "public");

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
};

function send(res, status, body, type = "application/json; charset=utf-8") {
  const payload = typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": type,
    "Cache-Control": "no-store",
  });
  res.end(payload);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

async function handleApi(req, res, url) {
  if (req.method === "GET" && url.pathname === "/api/loop") {
    return send(res, 200, loadLoop());
  }
  if (req.method === "PUT" && url.pathname === "/api/loop") {
    const body = JSON.parse((await readBody(req)) || "{}");
    return send(res, 200, saveLoop(body));
  }
  if (req.method === "GET" && url.pathname === "/api/control") {
    return send(res, 200, getStatus());
  }
  if (req.method === "POST" && url.pathname === "/api/control/connect") {
    const agentId = await connectAgent();
    return send(res, 200, { ...getStatus(), agentId });
  }
  if (req.method === "POST" && url.pathname === "/api/control/start") {
    return send(res, 200, await startLoop());
  }
  if (req.method === "POST" && url.pathname === "/api/control/stop") {
    return send(res, 200, stopLoop());
  }
  if (req.method === "GET" && url.pathname === "/api/state") {
    const settled = await Promise.allSettled([
      runHelper(["context"]),
      runHelper(["inventory"]),
      runHelper(["needs"]),
      runHelper(["progression"]),
    ]);
    const [context, inventory, needs, progression] = settled.map((row) =>
      row.status === "fulfilled" ? row.value : { error: row.reason.message },
    );
    return send(res, 200, publicState({ control: getStatus(), context, inventory, needs, progression }));
  }
  send(res, 404, { error: "not found" });
}

async function handleStatic(res, pathname) {
  const relative = pathname === "/" ? "/index.html" : pathname;
  const file = join(PUBLIC, relative);
  if (!file.startsWith(PUBLIC)) {
    send(res, 403, { error: "forbidden" });
    return;
  }
  try {
    const body = await readFile(file);
    send(res, 200, body, TYPES[extname(file)] || "application/octet-stream");
  } catch {
    send(res, 404, { error: "not found" });
  }
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", `http://${HOST}:${PORT}`);
    if (url.pathname.startsWith("/api/")) {
      await handleApi(req, res, url);
      return;
    }
    await handleStatic(res, url.pathname);
  } catch (error) {
    send(res, 400, { error: error.message });
  }
});

server.listen(PORT, HOST, () => {
  process.stdout.write(`Agent control http://${HOST}:${PORT}\n`);
});
