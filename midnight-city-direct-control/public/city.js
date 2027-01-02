(() => {
  const OBSERVER = "https://midnight.city/observer";
  const STORE = "mcity-agent-control";
  const KEYS_STORE = "mcity-agent-control-keys";

  function readJson(key) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      const data = JSON.parse(raw);
      return data && typeof data === "object" ? data : null;
    } catch {
      return null;
    }
  }

  function loadKeys() {
    const dedicated = readJson(KEYS_STORE) || {};
    const store = readJson(STORE) || {};
    const token = String(dedicated.token || store.token || "").trim();
    const agentId = String(dedicated.agentId || store.agentId || "").trim();
    const modelKey = String(dedicated.modelKey || store.modelKey || "").trim();
    if (token && dedicated.token !== token) {
      try {
        localStorage.setItem(KEYS_STORE, JSON.stringify({ token, agentId, modelKey }));
      } catch {
        /* keep using STORE if this origin is full */
      }
    }
    return { token, agentId, modelKey };
  }

  function saveKeys(patch = {}) {
    const prev = loadKeys();
    const token = String(patch.token ?? prev.token ?? "").trim() || prev.token || "";
    const agentId = String(patch.agentId ?? prev.agentId ?? "").trim() || prev.agentId || "";
    const incomingKey = typeof patch.modelKey === "string" ? patch.modelKey.trim() : patch.modelKey;
    const modelKey = incomingKey || prev.modelKey || "";
    const keys = { token, agentId, modelKey };
    try {
      localStorage.setItem(KEYS_STORE, JSON.stringify(keys));
    } catch {
      /* quota: still return the in-memory keys */
    }
    return keys;
  }

  function loadStore() {
    const data = { ...(readJson(STORE) || {}) };
    const keys = loadKeys();
    if (keys.token) data.token = keys.token;
    if (keys.agentId) data.agentId = keys.agentId;
    return data;
  }

  function keepOwnerToken(next, prev) {
    const incoming = typeof next.token === "string" ? next.token.trim() : next.token;
    if (!incoming && prev.token) next.token = prev.token;
    return next;
  }

  function writeStore(data) {
    localStorage.setItem(STORE, JSON.stringify(data));
  }

  function saveStore(patch) {
    const prev = loadStore();
    const next = keepOwnerToken({ ...prev, ...patch }, prev);
    if (String(next.token || "").trim() || next.agentId) {
      saveKeys({ token: next.token, agentId: next.agentId });
    }
    try {
      writeStore(next);
    } catch {
      try {
        writeStore({ ...next, logs: Array.isArray(next.logs) ? next.logs.slice(-20) : [] });
      } catch {
        try {
          writeStore({
            token: next.token,
            agentId: next.agentId,
            loop: next.loop,
            lease: next.lease,
            wearRemoved: next.wearRemoved,
            clientInstanceId: next.clientInstanceId,
            run: next.run,
            relistJobs: next.relistJobs,
          });
        } catch {
          saveKeys({ token: next.token, agentId: next.agentId });
        }
      }
    }
    return next;
  }

  async function request(path, { token, method = "GET", body } = {}) {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body !== undefined) headers["Content-Type"] = "application/json";
    const response = await fetch(`${OBSERVER}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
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
        data?.reason ||
        (data ? JSON.stringify(data).slice(0, 280) : "") ||
        `${response.status} ${response.statusText}`;
      const error = new Error(detail);
      error.status = response.status;
      error.body = data;
      throw error;
    }
    return data;
  }

  function readAgent(agentId) {
    return request(`/api/agents/${encodeURIComponent(agentId)}`);
  }

  function claimable(ownerToken) {
    return request("/api/local-control/claimable", { token: ownerToken });
  }

  function clientInstanceId(agentId) {
    const store = loadStore();
    const prefix = `mcity-page:${agentId}`;
    if (store.clientInstanceId && String(store.clientInstanceId).startsWith(prefix)) {
      return store.clientInstanceId;
    }
    const id = prefix;
    saveStore({ clientInstanceId: id });
    return id;
  }

  function withClient(lease, agentId) {
    if (!lease || typeof lease !== "object") return lease;
    return {
      ...lease,
      clientInstanceId: lease.clientInstanceId || clientInstanceId(agentId),
      modelId: lease.modelId || "agent-control-page",
    };
  }

  function openSession(ownerToken, agentId) {
    const instanceId = clientInstanceId(agentId);
    return request("/api/local-control/session", {
      token: ownerToken,
      method: "POST",
      body: { agentId, clientInstanceId: instanceId, modelId: "agent-control-page" },
    }).then((lease) => withClient(lease, agentId));
  }

  function heartbeat(session) {
    return request("/api/local-control/session/heartbeat", {
      token: session.token,
      method: "POST",
      body: { sessionId: session.sessionId },
    }).then((lease) => withClient({ ...session, ...lease }, session.agentId));
  }

  async function releaseSession(session) {
    if (!session?.token || !session.sessionId) return false;
    try {
      await request("/api/local-control/session/release", {
        token: session.token,
        method: "POST",
        body: { sessionId: session.sessionId },
      });
      return true;
    } catch (error) {
      if (error.status === 404 || /not found|control_session_lost|no longer active/i.test(error.message || "")) {
        return false;
      }
      throw error;
    }
  }

  function releaseSessionKeepalive(session) {
    if (!session?.token || !session.sessionId) return;
    fetch(`${OBSERVER}/api/local-control/session/release`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${session.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ sessionId: session.sessionId }),
      keepalive: true,
    }).catch(() => {});
  }

  function postAction(session, action) {
    return request("/api/actions", {
      token: session.token,
      method: "POST",
      body: { ...action, agentId: session.agentId },
    });
  }

  function listTradeOffers(session, itemId) {
    const agentId = session?.agentId;
    if (!agentId || !session?.token) throw new Error("Connect first to read listings.");
    const query = itemId ? `?itemId=${encodeURIComponent(itemId)}` : "";
    return request(`/api/agents/${encodeURIComponent(agentId)}/trade-offers${query}`, {
      token: session.token,
    });
  }

  function listPublicTradeOffers(itemId, cursor) {
    const query = new URLSearchParams();
    if (itemId) query.set("itemId", itemId);
    if (cursor) query.set("cursor", cursor);
    const qs = query.toString();
    return request(`/api/trade-offers${qs ? `?${qs}` : ""}`);
  }

  function skillGet(session, path) {
    const agentId = session.agentId;
    return request(`/api/skill/agents/${encodeURIComponent(agentId)}/${path}`, {
      token: session.token,
    });
  }

  function listMerchants() {
    return request("/api/skill/merchants");
  }

  function readStats() {
    return request("/api/stats");
  }

  function readStaticWorld(version) {
    return request(`/api/static-world/${encodeURIComponent(version)}`);
  }

  function readProgression(agentId, token, query) {
    const q = query ? `?${String(query).replace(/^\?/, "")}` : "";
    return request(`/api/skill/agents/${encodeURIComponent(agentId)}/progression${q}`, token ? { token } : {});
  }

  function isBusy(agent) {
    if (!agent) return false;
    if (agent.activeAction || agent.activeWork) return true;
    const status = String(agent.status || "").toLowerCase();
    if (!status || status === "idle") return false;
    return status === "busy" || /travel|walk|moving|navigat|path/.test(status);
  }

  window.MCITY = {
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
    listPublicTradeOffers,
    isBusy,
  };
})();
