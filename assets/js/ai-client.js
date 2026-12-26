(function () {
  const config = window.VELOCE_AI_CONFIG && typeof window.VELOCE_AI_CONFIG === "object" ? window.VELOCE_AI_CONFIG : {};

  function apiBase() {
    if (typeof config.apiBase === "string") return config.apiBase.replace(/\/+$/, "");
    const host = window.location.hostname;
    if (host === "127.0.0.1" || host === "localhost") {
      return window.location.port === "4180" ? "" : `${window.location.protocol}//${host}:4180`;
    }
    return "";
  }

  function staticallyHostedWithoutBackend() {
    if (typeof config.apiBase === "string" && config.apiBase.trim()) return false;
    const host = window.location.hostname;
    const localStaticPreview =
      ["127.0.0.1", "localhost"].includes(host) && window.location.port !== "4180";
    return (
      localStaticPreview ||
      window.location.protocol === "file:" ||
      host.endsWith(".github.io") ||
      host.endsWith(".pages.dev") ||
      host.endsWith(".vercel.app")
    );
  }

  async function request(path, options = {}) {
    if (staticallyHostedWithoutBackend()) {
      return { ok: false, offline: true, error: "backend_not_configured" };
    }
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), Number(config.timeoutMs) || 50000);
    try {
      const response = await window.fetch(`${apiBase()}${path}`, {
        ...options,
        headers: { "Content-Type": "application/json", ...(options.headers || {}) },
        signal: controller.signal,
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || payload.ok === false) {
        return { ok: false, status: response.status, error: payload.error || `http_${response.status}`, payload };
      }
      return payload;
    } catch (error) {
      return { ok: false, offline: true, error: error?.name === "AbortError" ? "timeout" : "network_error" };
    } finally {
      window.clearTimeout(timeout);
    }
  }

  let healthPromise = null;
  function health(force = false) {
    if (force || !healthPromise) {
      healthPromise = request("/api/health").then((result) => {
        if (!result.ok) {
          return {
            ok: false,
            offline: true,
            error: result.error || "backend_unavailable",
            ai: { provider: "offline", configured: false, live: false },
            references: 0,
          };
        }
        return result;
      });
    }
    return healthPromise;
  }

  function generateConcepts(payload) {
    return request("/api/ai/concepts", { method: "POST", body: JSON.stringify(payload) });
  }

  function syncOrder(order) {
    return request("/api/orders", { method: "POST", body: JSON.stringify({ order }) });
  }

  function getOrders() {
    return request("/api/orders");
  }

  function syncMessage(message) {
    return request("/api/messages", { method: "POST", body: JSON.stringify(message) });
  }

  window.VeloceAi = {
    apiBase,
    staticallyHostedWithoutBackend,
    health,
    generateConcepts,
    syncOrder,
    getOrders,
    syncMessage,
  };
})();
