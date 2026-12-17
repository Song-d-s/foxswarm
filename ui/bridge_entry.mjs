/**
 * FoxSwarm - Instant Dual-Transport Runtime Bridge.
 *
 * - Sidecar mode: detects `window.sidecar` synchronously (0 ms latency, ZERO 1800ms MCP timeout),
 *   uses `window.sidecar.fetch`, and exposes native `window.sidecar.ui.toggleConversation(convId)`
 *   so clicking any sub-agent opens its real Antigravity conversation just like Swarm.
 * - MCP App mode (Left Sidebar Full-Screen): connects via `@modelcontextprotocol/ext-apps`.
 */

import {
  App,
  applyDocumentTheme,
  applyHostFonts,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';

function extractToolPayload(res) {
  if (!res) return null;
  if (res.structuredContent && typeof res.structuredContent === 'object') {
    return res.structuredContent;
  }
  const textPart = Array.isArray(res.content)
    ? res.content.find((c) => c && c.type === 'text' && typeof c.text === 'string')
    : null;
  if (textPart) {
    try {
      return JSON.parse(textPart.text);
    } catch {
      return { text: textPart.text };
    }
  }
  return null;
}

function createBridge() {
  let mode = 'http';
  let mcpApp = null;
  let onExternalRunSelected = null;

  const getHttpFetch = () =>
    window.sidecar?.fetch ? window.sidecar.fetch.bind(window.sidecar) : fetch;

  function applyMcpHostContext(ctx) {
    if (!ctx) return;
    if (ctx.theme) applyDocumentTheme(ctx.theme);
    if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
    if (ctx.styles?.css?.fonts) applyHostFonts(ctx.styles.css.fonts);
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      if (ctx.theme === 'light' || ctx.theme === 'dark') {
        window.__ARENA_HOST_THEME__ = ctx.theme;
        document.documentElement.setAttribute('data-theme', ctx.theme);
      }
      if (typeof window.__ARENA_SYNC_THEME__ === 'function') {
        window.__ARENA_SYNC_THEME__();
      }
    }
  }

  async function init(callbacks = {}) {
    onExternalRunSelected = callbacks.onRunSelected || null;

    // Instant path 1: Antigravity Sidecar runtime already injected via /preload.js (0 ms!)
    if (typeof window !== 'undefined' && window.sidecar) {
      mode = 'http';
      return { mode: 'http' };
    }

    // Instant path 2: Local standalone HTTP server (0 ms!)
    const isHttpOrigin =
      typeof window !== 'undefined' &&
      (window.location.protocol === 'http:' || window.location.protocol === 'https:');
    if (isHttpOrigin) {
      mode = 'http';
      return { mode: 'http' };
    }

    // Path 3: Antigravity MCP App Global Full-Screen iframe (postMessage)
    try {
      const app = new App({ name: 'FoxSwarm', version: '2.0.0' }, {});

      app.onhostcontextchanged = (ctx) => {
        applyMcpHostContext(ctx);
      };

      app.ontoolresult = (result) => {
        const payload = extractToolPayload(result);
        if (payload?.run_id && typeof onExternalRunSelected === 'function') {
          onExternalRunSelected(payload.run_id, payload);
        }
      };

      const connectPromise = app.connect();
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('mcp_connect_timeout')), 1500)
      );
      await Promise.race([connectPromise, timeoutPromise]);

      applyMcpHostContext(app.getHostContext?.());

      mcpApp = app;
      mode = 'mcp-app';
      return { mode: 'mcp-app' };
    } catch {
      mode = 'offline';
      return { mode };
    }
  }

  async function listRuns(opts = {}) {
    const hasSidecar = typeof window !== 'undefined' && Boolean(window.sidecar);
    const convId =
      opts && Object.prototype.hasOwnProperty.call(opts, 'convId')
        ? String(opts.convId || '')
        : hasSidecar
          ? String(window.sidecar.conversationId || '')
          : '';
    const strict = Boolean(opts?.strict);
    if (mode === 'mcp-app' && mcpApp) {
      const res = await mcpApp.callServerTool({
        name: 'foxswarm_list_runs',
        arguments: { convId, strict },
      });
      const data = extractToolPayload(res);
      if (typeof window !== 'undefined') {
        window.__ARENA_CHAT_TITLE__ = data?.chatTitle || '';
        if (data?.uiPrefs) {
          window.__ARENA_UI_PREFS__ = data.uiPrefs;
        }
      }
      return data?.runs || [];
    }
    const p = new URLSearchParams();
    if (strict) {
      p.set('strict', '1');
      p.set('convId', convId);
    } else if (convId) {
      p.set('convId', convId);
    }
    const url = p.toString() ? `/api/runs?${p.toString()}` : '/api/runs';
    const r = await getHttpFetch()(url, { cache: 'no-store' });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const data = await r.json();
    if (typeof window !== 'undefined') {
      window.__ARENA_CHAT_TITLE__ = data.chatTitle || '';
      if (data.uiPrefs) window.__ARENA_UI_PREFS__ = data.uiPrefs;
    }
    return data.runs || [];
  }

  async function getRun(runId, opts = {}) {
    if (mode === 'mcp-app' && mcpApp) {
      const mcpArgs = { runId };
      if (opts.etag) mcpArgs.etag = opts.etag;
      if (opts.demoStep !== undefined && opts.demoStep !== null && opts.demoStep !== '') {
        mcpArgs.demoStep = Number(opts.demoStep);
      }
      const res = await mcpApp.callServerTool({
        name: 'foxswarm_get_run',
        arguments: mcpArgs,
      });
      return extractToolPayload(res);
    }
    const qs = new URLSearchParams({ runId });
    if (opts.etag) qs.set('etag', opts.etag);
    if (opts.demoStep !== undefined && opts.demoStep !== null && opts.demoStep !== '') {
      qs.set('demoStep', String(opts.demoStep));
    }
    const r = await getHttpFetch()(`/api/run?${qs.toString()}`, { cache: 'no-store' });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  }

  async function getChat(runId, agentId, convId) {
    if (mode === 'mcp-app' && mcpApp) {
      const res = await mcpApp.callServerTool({
        name: 'foxswarm_get_chat',
        arguments: { runId, agentId: agentId || '', convId: convId || '' },
      });
      return extractToolPayload(res);
    }
    const qs = new URLSearchParams({ runId, agentId: agentId || '', convId: convId || '' });
    const r = await getHttpFetch()(`/api/chat?${qs.toString()}`, { cache: 'no-store' });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  }

  async function getArtifactUrl(runId, artifactId) {
    if (mode === 'mcp-app' && mcpApp) {
      const res = await mcpApp.callServerTool({
        name: 'foxswarm_get_artifact',
        arguments: { runId, artifactId },
      });
      const data = extractToolPayload(res);
      return data?.dataUri || '';
    }
    const qs = new URLSearchParams({ runId, artifactId });
    return `/api/artifact?${qs.toString()}`;
  }

  async function getPrefs() {
    if (mode === 'mcp-app' && mcpApp) {
      const res = await mcpApp.callServerTool({ name: 'foxswarm_prefs', arguments: {} });
      return extractToolPayload(res)?.prefs || null;
    }
    const r = await getHttpFetch()('/api/prefs', { cache: 'no-store' });
    if (!r.ok) return null;
    const data = await r.json();
    return data?.prefs || null;
  }

  async function setPrefs(patch = {}) {
    if (mode === 'mcp-app' && mcpApp) {
      const res = await mcpApp.callServerTool({ name: 'foxswarm_prefs', arguments: patch });
      return extractToolPayload(res)?.prefs || null;
    }
    const p = new URLSearchParams();
    if (typeof patch.showSubagents === 'boolean') p.set('showSubagents', patch.showSubagents ? '1' : '0');
    if (typeof patch.focusMode === 'boolean') p.set('focusMode', patch.focusMode ? '1' : '0');
    if (typeof patch.hideInactive === 'boolean') p.set('hideInactive', patch.hideInactive ? '1' : '0');
    if (patch.graphView === 'steps' || patch.graphView === 'network') p.set('graphView', patch.graphView);
    const r = await getHttpFetch()(`/api/prefs?${p.toString()}`, { cache: 'no-store' });
    if (!r.ok) return null;
    const data = await r.json();
    return data?.prefs || null;
  }

  function canOpenNativeConversation() {
    return Boolean(typeof window !== 'undefined' && window.sidecar?.ui?.toggleConversation);
  }

  function openNativeConversation(convId) {
    if (!convId || !canOpenNativeConversation()) return false;
    window.sidecar.ui.toggleConversation(convId);
    return true;
  }

  return {
    init,
    listRuns,
    getRun,
    getChat,
    getArtifactUrl,
    getPrefs,
    setPrefs,
    canOpenNativeConversation,
    openNativeConversation,
    getMode: () => mode,
  };
}

if (typeof window !== 'undefined') {
  window.ArenaBridge = createBridge();
}
