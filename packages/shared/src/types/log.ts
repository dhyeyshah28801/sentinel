export type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR' | 'FATAL';
export type LogSourceType = 'file' | 'elasticsearch' | 'cloudwatch' | 'mock';

/** A single parsed log entry */
export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  source?: string;
  metadata?: Record<string, unknown>;
}

/** A configured log source */
export interface LogSource {
  id: string;
  name: string;
  type: LogSourceType;
  config: Record<string, unknown>;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Query parameters for fetching logs */
export interface LogQuery {
  sourceId: string;
  startTime: string;
  endTime: string;
  limit?: number;
  query?: string;
}
