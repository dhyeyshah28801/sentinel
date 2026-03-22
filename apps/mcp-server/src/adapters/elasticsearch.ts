import { LogEntry, LogQuery } from '@sentinel/shared';
import { LogSourceAdapter } from './base.js';

interface ElasticsearchConfig {
  host: string;
  index: string;
  username?: string;
  password?: string;
}

/** Adapter that queries Elasticsearch for log entries */
export class ElasticsearchLogAdapter extends LogSourceAdapter {
  readonly type = 'elasticsearch';
  private readonly config: ElasticsearchConfig;

  constructor(config: ElasticsearchConfig) {
    super();
    this.config = config;
  }

  private get headers(): Record<string, string> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (this.config.username && this.config.password) {
      const creds = Buffer.from(`${this.config.username}:${this.config.password}`).toString('base64');
      headers['Authorization'] = `Basic ${creds}`;
    }
    return headers;
  }

  async fetchLogs(query: LogQuery): Promise<LogEntry[]> {
    const url = `${this.config.host}/${this.config.index}/_search`;
    const body = {
      size: query.limit ?? 500,
      sort: [{ '@timestamp': 'asc' }],
      query: {
        range: {
          '@timestamp': { gte: query.startTime, lte: query.endTime },
        },
      },
    };

    const res = await fetch(url, {
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      throw new Error(`Elasticsearch query failed: ${res.status} ${res.statusText}`);
    }

    const data = await res.json() as { hits: { hits: Array<{ _source: Record<string, unknown> }> } };
    return data.hits.hits.map((hit) => this.mapHit(hit._source));
  }

  async searchLogs(query: LogQuery & { query: string }): Promise<LogEntry[]> {
    const url = `${this.config.host}/${this.config.index}/_search`;
    const body = {
      size: query.limit ?? 500,
      sort: [{ '@timestamp': 'asc' }],
      query: {
        bool: {
          must: [
            { range: { '@timestamp': { gte: query.startTime, lte: query.endTime } } },
            { multi_match: { query: query.query, fields: ['message', 'log.level'] } },
          ],
        },
      },
    };

    const res = await fetch(url, {
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      throw new Error(`Elasticsearch search failed: ${res.status} ${res.statusText}`);
    }

    const data = await res.json() as { hits: { hits: Array<{ _source: Record<string, unknown> }> } };
    return data.hits.hits.map((hit) => this.mapHit(hit._source));
  }

  private mapHit(source: Record<string, unknown>): LogEntry {
    return {
      timestamp: String(source['@timestamp'] ?? source['timestamp'] ?? new Date().toISOString()),
      level: String(source['level'] ?? source['log.level'] ?? 'INFO').toUpperCase() as LogEntry['level'],
      message: String(source['message'] ?? ''),
      metadata: source,
    };
  }
}
