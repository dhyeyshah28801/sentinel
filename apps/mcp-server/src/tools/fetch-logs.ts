import { LogEntry, LogQuery } from '@sentinel/shared';
import { MockLogAdapter } from '../adapters/mock.js';
import { FileLogAdapter } from '../adapters/file.js';
import { ElasticsearchLogAdapter } from '../adapters/elasticsearch.js';
import { ScalyrLogAdapter } from '../adapters/scalyr.js';
import { LogSourceAdapter } from '../adapters/base.js';
import { db, logSources } from '@sentinel/db';
import { eq } from 'drizzle-orm';

async function getAdapter(sourceId: string): Promise<LogSourceAdapter> {
  const [source] = await db.select().from(logSources).where(eq(logSources.id, sourceId));
  if (!source) throw new Error(`Log source not found: ${sourceId}`);

  const config = source.config as Record<string, unknown>;

  switch (source.type) {
    case 'mock':
      return new MockLogAdapter();
    case 'file':
      return new FileLogAdapter(config as { path: string });
    case 'elasticsearch':
      return new ElasticsearchLogAdapter(config as { host: string; index: string });
    case 'scalyr':
      return new ScalyrLogAdapter(config as { api_token: string; server_host?: string; filter?: string });
    default:
      throw new Error(`Unknown log source type: ${source.type}`);
  }
}

/** Fetch logs from a source within a time window */
export async function fetchLogs(
  sourceId: string,
  startTime: string,
  endTime: string,
  limit?: number,
): Promise<LogEntry[]> {
  const adapter = await getAdapter(sourceId);
  const query: LogQuery = { sourceId, startTime, endTime, limit };
  return adapter.fetchLogs(query);
}
