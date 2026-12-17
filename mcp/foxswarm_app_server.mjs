/**
 * FoxSwarm - Native Antigravity MCP App Server.
 *
 * Provides:
 * - Full-screen left sidebar global entrypoint (`com.google.antigravity/ui` -> `global`)
 * - Self-contained offline HTML resource `ui://foxswarm/app.html` (`text/html;profile=mcp-app`)
 * - App-only read-only tools (`foxswarm_list_runs`, `foxswarm_get_run`, `foxswarm_get_chat`, `foxswarm_get_artifact`, `foxswarm_prefs`)
 *
 * NOTE: Does NOT declare an `aux_pane` entrypoint here so it never duplicates
 * the Sidecar's `+` Right Side Pane entry (`sidecars/foxswarm/sidecar.json`).
 */

import { readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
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
} from '../shared/backend_core.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const pluginRoot = join(__dirname, '..');
const uiHtmlPath = join(pluginRoot, 'ui', 'foxswarm.html');

const APP_URI = 'ui://foxswarm/app.html';
const APP_MIME = 'text/html;profile=mcp-app';

const server = new Server(
  { name: 'foxswarm', version: '1.0.0' },
  { capabilities: { tools: {}, resources: {} } }
);

server.setRequestHandler(ListResourcesRequestSchema, async () => ({
  resources: [
    {
      uri: APP_URI,
      name: 'FoxSwarm',
      description: 'Live multi-agent visual monitor for FoxSwarm runs with direct chat links, graph topology, and Jury verdicts.',
      mimeType: APP_MIME,
      _meta: {
        ui: {
          prefersBorder: false,
        },
      },
    },
  ],
}));

let _cachedHtml = { mtime: 0, text: '' };
function readUiHtmlCached() {
  const mt = statSync(uiHtmlPath).mtimeMs;
  if (_cachedHtml.mtime !== mt || !_cachedHtml.text) {
    _cachedHtml = { mtime: mt, text: readFileSync(uiHtmlPath, 'utf8') };
  }
  return _cachedHtml.text;
}

server.setRequestHandler(ReadResourceRequestSchema, async (req) => {
  if (req.params?.uri !== APP_URI) {
    throw new Error(`Unknown resource URI: ${req.params?.uri}`);
  }
  const html = readUiHtmlCached();
  return {
    contents: [
      {
        uri: APP_URI,
        mimeType: APP_MIME,
        text: html,
        _meta: {
          ui: {
            prefersBorder: false,
          },
        },
      },
    ],
  };
});

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'open_foxswarm',
      title: 'FoxSwarm',
      description:
        'Opens the live FoxSwarm dashboard to monitor active runs (agent roster, direct chat links, interactive graph, and Jury sub-scores).',
      inputSchema: {
        type: 'object',
        properties: {
          runId: {
            type: 'string',
            description: 'Optional run identifier to open (defaults to the latest active run).',
          },
        },
      },
      _meta: {
        ui: {
          resourceUri: APP_URI,
        },
        'com.google.antigravity/ui': {
          entrypoints: [
            {
              type: 'global',
              title: 'FoxSwarm',
            },
          ],
        },
      },
    },
    {
      name: 'foxswarm_list_runs',
      description: 'Lists local FoxSwarm runs (app-only).',
      inputSchema: {
        type: 'object',
        properties: {
          convId: { type: 'string' },
          strict: { type: 'boolean' },
        },
      },
      _meta: { ui: { visibility: ['app'] } },
    },
    {
      name: 'foxswarm_get_run',
      description: 'Returns the full live snapshot for a FoxSwarm run (app-only).',
      inputSchema: {
        type: 'object',
        properties: {
          runId: { type: 'string' },
          etag: { type: 'string' },
          demoStep: { type: 'number' },
        },
        required: ['runId'],
      },
      _meta: { ui: { visibility: ['app'] } },
    },
    {
      name: 'foxswarm_get_chat',
      description: 'Reads and translates an agent transcript.jsonl log into plain English (app-only).',
      inputSchema: {
        type: 'object',
        properties: {
          runId: { type: 'string' },
          agentId: { type: 'string' },
          convId: { type: 'string' },
        },
        required: ['runId'],
      },
      _meta: { ui: { visibility: ['app'] } },
    },
    {
      name: 'foxswarm_get_artifact',
      description: 'Returns a verified visual proof artifact as a safe data URI (app-only).',
      inputSchema: {
        type: 'object',
        properties: {
          runId: { type: 'string' },
          artifactId: { type: 'string' },
        },
        required: ['runId', 'artifactId'],
      },
      _meta: { ui: { visibility: ['app'] } },
    },
    {
      name: 'foxswarm_prefs',
      description: 'Reads or updates synced FoxSwarm UI preferences across conversations (app-only).',
      inputSchema: {
        type: 'object',
        properties: {
          showSubagents: { type: 'boolean' },
          focusMode: { type: 'boolean' },
          hideInactive: { type: 'boolean' },
          graphView: { type: 'string', enum: ['steps', 'network'] },
        },
      },
      _meta: { ui: { visibility: ['app'] } },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const name = req.params?.name;
  const args = req.params?.arguments || {};

  if (name === 'open_foxswarm') {
    const runs = listRuns();
    const targetId = args.runId || runs[0]?.run_id || null;
    const summary = {
      run_id: targetId,
      runs_count: runs.length,
      latest_status: runs[0]?.status || 'idle',
    };
    return {
      content: [
        {
          type: 'text',
          text: `FoxSwarm ready (${runs.length} run${runs.length === 1 ? '' : 's'} detected).`,
        },
      ],
      structuredContent: summary,
    };
  }

  if (name === 'foxswarm_list_runs') {
    const convId = String(args.convId || '').trim();
    const rootConvId = convId ? resolveRootConversationId(convId) : '';
    const strict = Boolean(args.strict);
    const runs = strict
      ? convId
        ? resolveRunsForConversation(convId)
        : []
      : listRuns(rootConvId || convId);
    const chatTitle =
      (rootConvId ? getConversationTitle(rootConvId) : '') ||
      (runs[0]?.chat_title || '') ||
      (convId ? getConversationTitle(convId) : '');
    const payload = {
      runs,
      conversationId: convId || null,
      rootConversationId: rootConvId || null,
      chatTitle: chatTitle || null,
      scoped: Boolean(strict),
      uiPrefs: getUiPrefs(),
    };
    return {
      content: [{ type: 'text', text: JSON.stringify(payload) }],
      structuredContent: payload,
    };
  }

  if (name === 'foxswarm_get_run') {
    const runId = String(args.runId || '');
    const clientEtag = String(args.etag || '');
    const snap = getRunSnapshot(runId, { demoStep: args.demoStep ?? null });
    if (!snap) {
      return {
        isError: true,
        content: [{ type: 'text', text: JSON.stringify({ error: 'run_not_found' }) }],
      };
    }
    const uiPrefs = getUiPrefs();
    const compositeEtag = `${snap.etag || ''}|p${uiPrefs.updatedAt || 0}`;
    if (clientEtag && compositeEtag && clientEtag === compositeEtag) {
      const unchangedPayload = { unchanged: true };
      return {
        content: [{ type: 'text', text: JSON.stringify(unchangedPayload) }],
        structuredContent: unchangedPayload,
      };
    }
    const out = { ...snap, etag: compositeEtag, ui_prefs: uiPrefs };
    return {
      content: [{ type: 'text', text: JSON.stringify(out) }],
      structuredContent: out,
    };
  }

  if (name === 'foxswarm_prefs') {
    const patch = {};
    if (typeof args.showSubagents === 'boolean') patch.showSubagents = args.showSubagents;
    if (typeof args.focusMode === 'boolean') patch.focusMode = args.focusMode;
    if (typeof args.hideInactive === 'boolean') patch.hideInactive = args.hideInactive;
    if (args.graphView === 'steps' || args.graphView === 'network') patch.graphView = args.graphView;
    const prefs = Object.keys(patch).length > 0 ? setUiPrefs(patch) : getUiPrefs();
    return {
      content: [{ type: 'text', text: JSON.stringify({ prefs }) }],
      structuredContent: { prefs },
    };
  }

  if (name === 'foxswarm_get_chat') {
    const chat = getAgentChat(
      String(args.runId || ''),
      String(args.agentId || ''),
      String(args.convId || '')
    );
    return {
      content: [{ type: 'text', text: JSON.stringify(chat) }],
      structuredContent: chat,
    };
  }

  if (name === 'foxswarm_get_artifact') {
    const art = readSafeArtifact(String(args.runId || ''), String(args.artifactId || ''));
    if (!art) {
      return {
        isError: true,
        content: [{ type: 'text', text: JSON.stringify({ error: 'artifact_not_found' }) }],
      };
    }
    const payload = {
      id: art.id,
      label: art.label,
      filename: art.filename,
      mime: art.mime,
      dataUri: art.dataUri,
    };
    return {
      content: [{ type: 'text', text: JSON.stringify(payload) }],
      structuredContent: payload,
    };
  }

  return {
    isError: true,
    content: [{ type: 'text', text: `Unknown tool: ${name}` }],
  };
});

async function main() {
  await ensureSqliteReady();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error('[foxswarm] MCP server fatal error:', err);
  process.exit(1);
});
