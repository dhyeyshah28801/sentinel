import { LogEntry, LogQuery } from '@sentinel/shared';

/** Abstract base class for all log source adapters */
export abstract class LogSourceAdapter {
  abstract readonly type: string;

  /** Fetch log entries matching the query */
  abstract fetchLogs(query: LogQuery): Promise<LogEntry[]>;

  /** Search log entries matching a text query */
  abstract searchLogs(query: LogQuery & { query: string }): Promise<LogEntry[]>;
}
