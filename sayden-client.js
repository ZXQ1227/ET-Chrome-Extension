(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ETSaydenClient = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const DEFAULT_CONFIG = Object.freeze({
    host: '127.0.0.1',
    port: 47821,
    token: '',
    captureContext: true,
    captureUrl: true
  });
  const ALLOWED_HOSTS = new Set(['127.0.0.1', 'localhost']);
  const HEALTH_TIMEOUT = 4000;
  const SYNC_TIMEOUT = 10000;

  function normalizeConfig(input = {}) {
    const rawHost = typeof input.host === 'string' ? input.host.trim().toLowerCase() : DEFAULT_CONFIG.host;
    const host = ALLOWED_HOSTS.has(rawHost) ? rawHost : DEFAULT_CONFIG.host;
    const parsedPort = Number.parseInt(String(input.port ?? DEFAULT_CONFIG.port), 10);
    const port = Number.isInteger(parsedPort) && parsedPort >= 1024 && parsedPort <= 65535
      ? parsedPort
      : DEFAULT_CONFIG.port;
    const token = typeof input.token === 'string' ? input.token.trim().slice(0, 256) : '';
    return {
      host,
      port,
      token,
      captureContext: input.captureContext !== false,
      captureUrl: input.captureUrl !== false
    };
  }

  function validateEndpoint(config) {
    if (!config || typeof config !== 'object') return { ok: false, code: 'invalid_config' };
    const host = typeof config.host === 'string' ? config.host.trim().toLowerCase() : '';
    const port = Number.parseInt(String(config.port), 10);
    if (!ALLOWED_HOSTS.has(host) || !Number.isInteger(port) || port < 1024 || port > 65535) {
      return { ok: false, code: 'invalid_config' };
    }
    const token = typeof config.token === 'string' ? config.token.trim() : '';
    if (!token) return { ok: false, code: 'missing_token' };
    return { ok: true, baseUrl: `http://${host}:${port}`, token };
  }

  async function fetchJsonWithTimeout(url, options, timeoutMs, fetchImpl) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetchImpl(url, {
        ...options,
        credentials: 'omit',
        signal: controller.signal
      });
      let data = null;
      try { data = await response.json(); } catch (_) { data = null; }
      return { ok: response.ok, status: response.status, data };
    } finally {
      clearTimeout(timer);
    }
  }

  async function checkHealth(config, fetchImpl = fetch) {
    const checked = validateEndpoint(config);
    if (!checked.ok) return checked;
    try {
      const res = await fetchJsonWithTimeout(
        `${checked.baseUrl}/api/v1/health`,
        {
          method: 'GET',
          headers: { Authorization: `Bearer ${checked.token}` }
        },
        HEALTH_TIMEOUT,
        fetchImpl
      );
      if (res.status === 401 || res.status === 403) return { ok: false, code: 'auth' };
      if (!res.ok) return { ok: false, code: 'server', status: res.status };
      if (!res.data || res.data.ok !== true || res.data.app !== 'sayden') {
        return { ok: false, code: 'shape' };
      }
      return {
        ok: true,
        app: res.data.app,
        version: String(res.data.version || ''),
        protocolVersion: Number(res.data.protocolVersion || 1)
      };
    } catch (e) {
      return { ok: false, code: e && e.name === 'AbortError' ? 'timeout' : 'offline' };
    }
  }

  async function syncBatch(config, batchPayload, fetchImpl = fetch) {
    const checked = validateEndpoint(config);
    if (!checked.ok) return checked;
    if (!batchPayload || batchPayload.schemaVersion !== 1 || !Array.isArray(batchPayload.items) || !batchPayload.items.length) {
      return { ok: false, code: 'empty' };
    }
    try {
      const res = await fetchJsonWithTimeout(
        `${checked.baseUrl}/api/v1/et/import`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${checked.token}`
          },
          body: JSON.stringify(batchPayload)
        },
        SYNC_TIMEOUT,
        fetchImpl
      );
      if (res.status === 401 || res.status === 403) return { ok: false, code: 'auth' };
      if (!res.ok) return { ok: false, code: 'server', status: res.status };
      if (!res.data || res.data.ok !== true || !Array.isArray(res.data.results)) {
        return { ok: false, code: 'shape' };
      }
      return {
        ok: true,
        batchId: res.data.batchId || batchPayload.batchId,
        results: res.data.results
      };
    } catch (e) {
      return { ok: false, code: e && e.name === 'AbortError' ? 'timeout' : 'offline' };
    }
  }

  return {
    DEFAULT_CONFIG,
    ALLOWED_HOSTS,
    normalizeConfig,
    validateEndpoint,
    checkHealth,
    syncBatch
  };
});
