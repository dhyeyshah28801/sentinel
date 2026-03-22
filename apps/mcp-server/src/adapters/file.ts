import fs from 'fs/promises';
import path from 'path';
import { LogEntry, LogQuery } from '@sentinel/shared';
import { LogSourceAdapter } from './base.js';
import { parseLogLine } from '../utils/log-parser.js';

interface FileAdapterConfig {
  path: string;
}

/** Adapter that reads log files from disk */
export class FileLogAdapter extends LogSourceAdapter {
  readonly type = 'file';
  private readonly config: FileAdapterConfig;

  constructor(config: FileAdapterConfig) {
    super();
    this.config = config;
  }

  async fetchLogs(query: LogQuery): Promise<LogEntry[]> {
    const filePath = path.resolve(this.config.path);
    const content = await fs.readFile(filePath, 'utf-8');
    const lines = content.split('\n').filter(Boolean);

    const start = new Date(query.startTime).getTime();
    const end = new Date(query.endTime).getTime();
    const limit = query.limit ?? 500;

    const entries: LogEntry[] = [];
    for (const line of lines) {
      const entry = parseLogLine(line);
      if (!entry) continue;
      const t = new Date(entry.timestamp).getTime();
      if (t >= start && t <= end) {
        entries.push(entry);
        if (entries.length >= limit) break;
      }
    }
    return entries;
  }

  async searchLogs(query: LogQuery & { query: string }): Promise<LogEntry[]> {
    const all = await this.fetchLogs(query);
    const term = query.query.toLowerCase();
    return all.filter((e) => e.message.toLowerCase().includes(term));
  }
}
