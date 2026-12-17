/**
 * FoxSwarm - Ultra-Fast Antigravity Sidecar Backend.
 *
 * Preloads the lightweight ~5 KB HTML shell, static CSS/JS, and 12 cached WebP sprites
 * into RAM once at startup (0 disk I/O per open, 0 KB MCP SDK bloat -> < 30 ms load).
 * Supports both native Antigravity Sidecar (`sidecar_sdk`) and standalone QA (`--standalone`).
 */

import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ensureSqliteReady,
  getAgentChat,
  getConversationTitle,
  getRunSnapshot,
  getUiPrefs,
  listRuns,
  readSafeArtifact,
  resolveRootConversationId,
  resolveRunsForConversation,
  setUiPrefs,
} from '../../shared/backend_core.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const pluginRoot = join(__dirname, '..', '..');
const uiDir = join(pluginRoot, 'ui');
const assetsDir = join(pluginRoot, 'assets');
const mascotsDir = join(assetsDir, 'mascots');

// Preload all static assets into RAM once at startup for instant (< 1 ms) serving
function buildStaticAssets(injectPreload) {
  const shellRaw = readFileSync(join(uiDir, 'shell.html'), 'utf8');
  const cssBuf = readFileSync(join(uiDir, 'styles.css'));
  const graphBuf = readFileSync(join(uiDir, 'graph.js'));
  const appBuf = readFileSync(join(uiDir, 'app.js'));
  const hash = createHash('sha1').update(cssBuf).update(graphBuf).update(appBuf);

  const mascotEntries = [];
  const videoKeys = [];
  if (existsSync(mascotsDir)) {
    for (const f of readdirSync(mascotsDir).sort()) {
      if (!f.endsWith('.webp') && !f.endsWith('.webm')) continue;
      const buf = readFileSync(join(mascotsDir, f));
      hash.update(f).update(buf);
      mascotEntries.push([`/mascots/${f}`, buf, f.endsWith('.webm') ? 'video/webm' : 'image/webp']);
      if (f.endsWith('.webm') && f.startsWith('px_')) {
        videoKeys.push(f.slice(3, -5));
      }
    }
  }
  const ver = hash.digest('hex').slice(0, 8);

  const headTags = [
    injectPreload ? '<script src="/preload.js"></script>' : '',
    `<script>window.__ARENA_ASSET_VER__=${JSON.stringify(ver)};window.__ARENA_VIDEO_MASCOTS__=${JSON.stringify(videoKeys)};</script>`,
    `<link rel="stylesheet" href="/styles.css?v=${ver}">`,
  ]
    .filter(Boolean)
    .join('\n  ');
  const bodyTags = `<script src="/graph.js?v=${ver}"></script>\n  <script src="/app.js?v=${ver}"></script>`;

  const indexHtml = shellRaw
    .replace('<!-- HEAD_ASSETS -->', () => headTags)
    .replace('<!-- BODY_SCRIPTS -->', () => bodyTags);

  const map = new Map([
    ['/', { body: indexHtml, contentType: 'text/html; charset=utf-8', cache: 'no-cache' }],
    ['/styles.css', { body: cssBuf, contentType: 'text/css; charset=utf-8', cache: 'public, max-age=31536000, immutable' }],
    ['/graph.js', { body: graphBuf, contentType: 'application/javascript; charset=utf-8', cache: 'public, max-age=31536000, immutable' }],
    ['/app.js', { body: appBuf, contentType: 'application/javascript; charset=utf-8', cache: 'public, max-age=31536000, immutable' }],
    ['/logo.svg', { body: readFileSync(join(assetsDir, 'logo.svg')), contentType: 'image/svg+xml', cache: 'public, max-age=86400' }],
    ['/favicon.ico', { body: readFileSync(join(assetsDir, 'logo.svg')), contentType: 'image/svg+xml', cache: 'public, max-age=86400' }],
  ]);

  for (const [route, buf, mime] of mascotEntries) {
    map.set(route, {
      body: buf,
      contentType: mime,
      cache: 'public, max-age=31536000, immutable',
    });
  }
  return map;
}

function handleApiRoute(pathname, params, defaultConvId = '') {
  if (pathname === '/api/health') {
    return {
      status: 200,
      contentType: 'application/json; charset=utf-8',
      body: '{"ok":true,"service":"foxswarm"}',
    };
  }
  if (pathname === '/api/prefs') {
    const parseBoolParam = (v) => {
      if (v === undefined || v === null || v === '') return undefined;
      return v === '1' || v === 'true' || v === true;
    };
    const patch = {};
    const s = parseBoolParam(params.showSubagents);
    const f = parseBoolParam(params.focusMode);
    const h = parseBoolParam(params.hideInactive);
    if (s !== undefined) patch.showSubagents = s;
    if (f !== undefined) patch.focusMode = f;
    if (h !== undefined) patch.hideInactive = h;
    if (params.graphView === 'steps' || params.graphView === 'network') {
      patch.graphView = params.graphView;
    }
    const prefs = Object.keys(patch).length > 0 ? setUiPrefs(patch) : getUiPrefs();
    return {
      status: 200,
      contentType: 'application/json; charset=utf-8',
      body: JSON.stringify({ prefs }),
    };
  }
  if (pathname === '/api/runs') {
    const hasExplicitConv =
      Object.prototype.hasOwnProperty.call(params, 'convId') ||
      Object.prototype.hasOwnProperty.call(params, 'conversationId');
    const convId = hasExplicitConv
      ? String(params.convId || params.conversationId || '').trim()
      : String(defaultConvId || '').trim();
    const rootConvId = convId ? resolveRootConversationId(convId) : '';
    const strict =
      params.strict === '1' ||
      params.strict === 'true' ||
      Boolean(defaultConvId) ||
      hasExplicitConv;
    const runs = strict
      ? convId
        ? resolveRunsForConversation(convId)
        : []
      : listRuns(rootConvId || convId);
    const chatTitle =
      (rootConvId ? getConversationTitle(rootConvId) : '') ||
      (runs[0]?.chat_title || '') ||
      (convId ? getConversationTitle(convId) : '');
    return {
      status: 200,
      contentType: 'application/json; charset=utf-8',
      body: JSON.stringify({
        runs,
        conversationId: convId || null,
        rootConversationId: rootConvId || null,
        chatTitle: chatTitle || null,
        scoped: Boolean(strict),
        uiPrefs: getUiPrefs(),
      }),
    };
  }
  if (pathname === '/api/run') {
    const runId = params.runId || '';
    const clientEtag = params.etag || '';
    const demoStep = params.demoStep !== undefined && params.demoStep !== '' ? Number(params.demoStep) : null;
    const snap = getRunSnapshot(runId, { demoStep });
    if (!snap) {
      return {
        status: 404,
        contentType: 'application/json; charset=utf-8',
        body: '{"error":"run_not_found"}',
      };
    }
    const prefs = getUiPrefs();
    const compositeEtag = `${snap.etag || ''}|p${prefs.updatedAt || 0}`;
    if (clientEtag && compositeEtag && clientEtag === compositeEtag) {
      return {
        status: 200,
        contentType: 'application/json; charset=utf-8',
        body: '{"unchanged":true}',
      };
    }
    return {
      status: 200,
      contentType: 'application/json; charset=utf-8',
      body: JSON.stringify({ ...snap, etag: compositeEtag, ui_prefs: prefs }),
    };
  }
  if (pathname === '/api/chat') {
    const chat = getAgentChat(params.runId || '', params.agentId || '', params.convId || '');
    return {
      status: 200,
      contentType: 'application/json; charset=utf-8',
      body: JSON.stringify(chat),
    };
  }
  if (pathname === '/api/artifact') {
    const art = readSafeArtifact(params.runId || '', params.artifactId || '');
    if (!art) {
      return {
        status: 404,
        contentType: 'application/json; charset=utf-8',
        body: '{"error":"artifact_not_found"}',
      };
    }
    return {
      status: 200,
      contentType: art.mime,
      body: art.buffer,
      headers: { 'Cache-Control': 'no-store' },
    };
  }
  return null;
}

async function runStandalone(port) {
  await ensureSqliteReady();
  const staticMap = buildStaticAssets(false);
  // Warm run index cache immediately on startup
  listRuns();

  const server = createServer((req, res) => {
    const url = new URL(req.url || '/', `http://127.0.0.1:${port}`);
    if (req.method === 'GET' && staticMap.has(url.pathname)) {
      const asset = staticMap.get(url.pathname);
      res.writeHead(200, {
        'Content-Type': asset.contentType,
        'Cache-Control': asset.cache,
      });
      res.end(asset.body);
      return;
    }
    if (req.method === 'GET' && url.pathname.startsWith('/api/')) {
      const params = {};
      for (const [k, v] of url.searchParams.entries()) params[k] = v;
      const out = handleApiRoute(url.pathname, params);
      if (out) {
        res.writeHead(out.status || 200, {
          'Content-Type': out.contentType,
          'Cache-Control': 'no-store',
          ...(out.headers || {}),
        });
        res.end(out.body);
        return;
      }
    }
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  });

  await new Promise((resolve) => {
    server.listen(port, '127.0.0.1', () => {
      console.log(`[foxswarm] standalone listening on http://127.0.0.1:${port}`);
      resolve();
    });
  });
}

async function runAntigravitySidecar() {
  await ensureSqliteReady();
  const { SidecarApp, Response } = await import('sidecar_sdk');
  const app = new SidecarApp();
  const staticMap = buildStaticAssets(true);
  // Pre-warm run index cache at sidecar startup so the very first UI open is instant
  listRuns();

  for (const [route, asset] of staticMap.entries()) {
    app.page(
      route,
      () =>
        new Response(asset.body, {
          contentType: asset.contentType,
          headers: { 'Cache-Control': asset.cache },
        })
    );
  }

  for (const route of ['/api/health', '/api/prefs', '/api/runs', '/api/run', '/api/chat', '/api/artifact']) {
    app.api(
      route,
      (data) => {
        const out = handleApiRoute(route, data || {}, app.config?.conversationId || '');
        if (!out) {
          return new Response('{"error":"not_found"}', {
            contentType: 'application/json',
            status: 404,
          });
        }
        return new Response(out.body, {
          contentType: out.contentType,
          status: out.status || 200,
          headers: out.headers,
        });
      },
      'GET'
    );
  }

  await app.run();
}

const isStandalone = process.argv.includes('--standalone');
if (isStandalone) {
  const portIdx = process.argv.indexOf('--port');
  const port = portIdx !== -1 && process.argv[portIdx + 1] ? Number(process.argv[portIdx + 1]) : 4389;
  runStandalone(port).catch((err) => {
    console.error('[foxswarm] fatal standalone error:', err);
    process.exit(1);
  });
} else {
  runAntigravitySidecar().catch((err) => {
    console.error('[foxswarm] fatal sidecar error:', err);
    process.exit(1);
  });
}
