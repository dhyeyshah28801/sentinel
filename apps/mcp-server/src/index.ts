import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
config({ path: resolve(dirname(fileURLToPath(import.meta.url)), '../../../.env') });
import express, { Request, Response } from 'express';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { fetchLogs } from './tools/fetch-logs.js';
import { searchLogs } from './tools/search-logs.js';
import { getBatchJobStatus } from './tools/job-status.js';
import { listSources } from './tools/list-sources.js';

const PORT = Number(process.env.MCP_PORT ?? 3002);

// ── MCP Server ─────────────────────────────────────────────────────────────

const mcpServer = new Server(
  { name: 'sentinel-mcp', version: '1.0.0' },
  { capabilities: { tools: {} } },
);

mcpServer.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'fetch_logs',
      description: 'Fetch logs from a source within a time range',
      inputSchema: {
        type: 'object',
        properties: {
          source_id: { type: 'string' },
          start_time: { type: 'string' },
          end_time: { type: 'string' },
          limit: { type: 'number' },
        },
        required: ['source_id', 'start_time', 'end_time'],
      },
    },
    {
      name: 'search_logs',
      description: 'Search log entries matching a text query',
      inputSchema: {
        type: 'object',
        properties: {
          source_id: { type: 'string' },
          query: { type: 'string' },
          start_time: { type: 'string' },
          end_time: { type: 'string' },
        },
        required: ['source_id', 'query', 'start_time', 'end_time'],
      },
    },
    {
      name: 'get_batch_job_status',
      description: 'Get current status of a monitored batch job',
      inputSchema: {
        type: 'object',
        properties: { job_id: { type: 'string' } },
        required: ['job_id'],
      },
    },
    {
      name: 'list_sources',
      description: 'List all configured log sources',
      inputSchema: { type: 'object', properties: {} },
    },
  ],
}));

mcpServer.setRequestHandler(CallToolRequestSchema, async (req) => {
  const { name, arguments: args } = req.params;
  const a = (args ?? {}) as Record<string, unknown>;

  try {
    switch (name) {
      case 'fetch_logs': {
        const logs = await fetchLogs(
          String(a['source_id']),
          String(a['start_time']),
          String(a['end_time']),
          a['limit'] != null ? Number(a['limit']) : undefined,
        );
        return { content: [{ type: 'text', text: JSON.stringify(logs) }] };
      }
      case 'search_logs': {
        const logs = await searchLogs(
          String(a['source_id']),
          String(a['query']),
          String(a['start_time']),
          String(a['end_time']),
        );
        return { content: [{ type: 'text', text: JSON.stringify(logs) }] };
      }
      case 'get_batch_job_status': {
        const status = await getBatchJobStatus(String(a['job_id']));
        return { content: [{ type: 'text', text: JSON.stringify(status) }] };
      }
      case 'list_sources': {
        const sources = await listSources();
        return { content: [{ type: 'text', text: JSON.stringify(sources) }] };
      }
      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { content: [{ type: 'text', text: `Error: ${message}` }], isError: true };
  }
});

// ── Express HTTP API (for orchestrator) ────────────────────────────────────

const app = express();
app.use(express.json());

// MCP SSE transport
const transports = new Map<string, SSEServerTransport>();

app.get('/sse', async (_req: Request, res: Response) => {
  const transport = new SSEServerTransport('/messages', res);
  transports.set(transport.sessionId, transport);
  res.on('close', () => transports.delete(transport.sessionId));
  await mcpServer.connect(transport);
});

app.post('/messages', async (req: Request, res: Response) => {
  const sessionId = String(req.query['sessionId'] ?? '');
  const transport = transports.get(sessionId);
  if (!transport) {
    res.status(404).json({ error: 'Session not found' });
    return;
  }
  await transport.handlePostMessage(req, res);
});

// REST API endpoints for orchestrator
app.post('/api/fetch-logs', async (req: Request, res: Response) => {
  try {
    const { source_id, start_time, end_time, limit } = req.body as {
      source_id: string;
      start_time: string;
      end_time: string;
      limit?: number;
    };
    const logs = await fetchLogs(source_id, start_time, end_time, limit);
    res.json({ logs });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

app.post('/api/search-logs', async (req: Request, res: Response) => {
  try {
    const { source_id, query, start_time, end_time } = req.body as {
      source_id: string;
      query: string;
      start_time: string;
      end_time: string;
    };
    const logs = await searchLogs(source_id, query, start_time, end_time);
    res.json({ logs });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

app.get('/api/job-status/:jobId', async (req: Request, res: Response) => {
  try {
    const status = await getBatchJobStatus(req.params['jobId']);
    res.json(status);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

app.get('/api/sources', async (_req: Request, res: Response) => {
  try {
    const sources = await listSources();
    res.json({ sources });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'mcp-server', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`[mcp-server] Listening on port ${PORT}`);
});
