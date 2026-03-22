import { LogEntry, LogLevel, LogQuery } from '@sentinel/shared';
import { LogSourceAdapter } from './base.js';

interface ScalyrConfig {
  /** Scalyr Read Log API token */
  api_token: string;
  /** e.g. "app.scalyr.com" or "app.eu.scalyr.com" */
  server_host?: string;
  /** Optional default Scalyr filter expression, e.g. "$logfile='/var/log/app.log'" */
  filter?: string;
}

interface ScalyrMatch {
  timestamp: number;     // nanoseconds since epoch
  message: string;
  severity?: string;
  thread?: string;
  attributes?: Record<string, unknown>;
}

interface ScalyrQueryResponse {
  status: string;
  message?: string;
  matches: ScalyrMatch[];
}

const SEVERITY_MAP: Record<string, LogLevel> = {
  finest: 'DEBUG',
  finer: 'DEBUG',
  fine: 'DEBUG',
  info: 'INFO',
  warning: 'WARN',
  error: 'ERROR',
  fatal: 'FATAL',
};

function mapSeverity(raw?: string): LogLevel {
  if (!raw) return 'INFO';
  return SEVERITY_MAP[raw.toLowerCase()] ?? 'INFO';
}

/** Log adapter for Scalyr (DataSet by SentinelOne) */
export class ScalyrLogAdapter extends LogSourceAdapter {
  readonly type = 'scalyr';
  private readonly config: ScalyrConfig;

  constructor(config: ScalyrConfig) {
    super();
    this.config = config;
  }

  private get baseUrl(): string {
    const host = this.config.server_host ?? 'app.scalyr.com';
    return `https://${host}`;
  }

  private async query(
    filter: string,
    startTime: string,
    endTime: string,
    maxCount: number,
  ): Promise<ScalyrMatch[]> {
    const body = {
      token: this.config.api_token,
      queryType: 'log',
      filter,
      startTime: new Date(startTime).getTime() * 1_000_000, // ms → ns
      endTime: new Date(endTime).getTime() * 1_000_000,
      maxCount,
      pageMode: 'head',
    };

    const res = await fetch(`${this.baseUrl}/api/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      throw new Error(`Scalyr API error: ${res.status} ${res.statusText}`);
    }

    const data = await res.json() as ScalyrQueryResponse;

    if (data.status !== 'success') {
      throw new Error(`Scalyr query failed: ${data.message ?? data.status}`);
    }

    return data.matches;
  }

  private mapMatch(match: ScalyrMatch): LogEntry {
    return {
      // Convert nanoseconds → ISO string
      timestamp: new Date(match.timestamp / 1_000_000).toISOString(),
      level: mapSeverity(match.severity),
      message: match.message,
      source: 'scalyr',
      metadata: match.attributes,
    };
  }

  async fetchLogs(query: LogQuery): Promise<LogEntry[]> {
    const filter = this.config.filter ?? '';
    const matches = await this.query(
      filter,
      query.startTime,
      query.endTime,
      query.limit ?? 500,
    );
    return matches.map((m) => this.mapMatch(m));
  }

  async searchLogs(query: LogQuery & { query: string }): Promise<LogEntry[]> {
    // Combine the adapter's default filter with the search term
    const parts = [this.config.filter, `"${query.query}"`].filter(Boolean);
    const filter = parts.join(' ');
    const matches = await this.query(
      filter,
      query.startTime,
      query.endTime,
      query.limit ?? 500,
    );
    return matches.map((m) => this.mapMatch(m));
  }
}
