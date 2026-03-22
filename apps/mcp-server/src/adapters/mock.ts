import { LogEntry, LogLevel, LogQuery } from '@sentinel/shared';
import { LogSourceAdapter } from './base.js';

type Scenario = 'healthy' | 'errors' | 'performance' | 'silent_failure' | 'resource_warning';

const SCENARIOS: Scenario[] = ['healthy', 'errors', 'performance', 'silent_failure', 'resource_warning'];

function pickScenario(): Scenario {
  // Rotate scenario based on minute of the hour
  const index = Math.floor(Date.now() / 60000) % SCENARIOS.length;
  return SCENARIOS[index];
}

function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function iso(offset: number, base: Date): string {
  return new Date(base.getTime() + offset * 1000).toISOString();
}

function makeEntry(timestamp: string, level: LogLevel, message: string): LogEntry {
  return { timestamp, level, message };
}

function generateHealthyLogs(base: Date, count: number): LogEntry[] {
  const logs: LogEntry[] = [];
  for (let i = 0; i < count; i++) {
    const t = iso(i * 2, base);
    logs.push(makeEntry(t, 'INFO', `Processing batch record ${i + 1}/${count} — OK`));
  }
  logs.unshift(makeEntry(iso(-5, base), 'INFO', 'Batch job started'));
  logs.push(makeEntry(iso(count * 2 + 2, base), 'INFO', `Batch job completed. Processed ${count} records in ${count * 2 + 7}s`));
  return logs;
}

function generateErrorLogs(base: Date): LogEntry[] {
  const logs: LogEntry[] = [];
  logs.push(makeEntry(iso(0, base), 'INFO', 'Batch job started'));
  logs.push(makeEntry(iso(5, base), 'INFO', 'Processing record batch 1/500 — OK'));
  logs.push(makeEntry(iso(10, base), 'INFO', 'Processing record batch 2/500 — OK'));
  logs.push(makeEntry(iso(15, base), 'ERROR', 'Connection timeout after 30000ms: ETIMEDOUT db.prod.internal:5432'));
  logs.push(makeEntry(iso(16, base), 'ERROR', 'Retrying connection (attempt 1/3)…'));
  logs.push(makeEntry(iso(18, base), 'ERROR', 'Retrying connection (attempt 2/3)…'));
  logs.push(makeEntry(iso(21, base), 'ERROR', 'java.lang.NullPointerException at BatchProcessor.process(BatchProcessor.java:142)'));
  logs.push(makeEntry(iso(21, base), 'ERROR', '  at RecordMapper.map(RecordMapper.java:87)'));
  logs.push(makeEntry(iso(21, base), 'ERROR', '  at JobRunner.run(JobRunner.java:55)'));
  logs.push(makeEntry(iso(25, base), 'WARN', 'Skipping 12 records due to mapping errors'));
  logs.push(makeEntry(iso(30, base), 'ERROR', 'Unhandled exception — job terminated abnormally'));
  return logs;
}

function generatePerformanceLogs(base: Date): LogEntry[] {
  const logs: LogEntry[] = [];
  logs.push(makeEntry(iso(0, base), 'INFO', 'Batch job started'));
  for (let i = 0; i < 10; i++) {
    const duration = 500 + i * 800;
    logs.push(makeEntry(iso(i * 30, base), 'WARN', `Slow query detected: SELECT * FROM transactions WHERE … — ${duration}ms (threshold: 500ms)`));
  }
  logs.push(makeEntry(iso(350, base), 'WARN', 'Job duration 5m 50s — exceeds expected 3m 00s'));
  logs.push(makeEntry(iso(360, base), 'INFO', 'Batch job completed. Processed 500 records in 360s'));
  return logs;
}

function generateSilentFailureLogs(base: Date): LogEntry[] {
  const logs: LogEntry[] = [];
  logs.push(makeEntry(iso(0, base), 'INFO', 'Batch job started'));
  logs.push(makeEntry(iso(2, base), 'INFO', 'Querying data source for new records…'));
  logs.push(makeEntry(iso(3, base), 'INFO', 'Query returned 0 results'));
  logs.push(makeEntry(iso(4, base), 'INFO', 'No records to process'));
  logs.push(makeEntry(iso(5, base), 'INFO', 'Batch job completed. Processed 0 records'));
  return logs;
}

function generateResourceWarningLogs(base: Date): LogEntry[] {
  const logs: LogEntry[] = [];
  logs.push(makeEntry(iso(0, base), 'INFO', 'Batch job started'));
  logs.push(makeEntry(iso(5, base), 'WARN', 'Memory usage: 78% (heap: 3.1GB / 4GB)'));
  logs.push(makeEntry(iso(15, base), 'WARN', 'Memory usage: 88% (heap: 3.5GB / 4GB)'));
  logs.push(makeEntry(iso(25, base), 'WARN', 'Thread pool saturation: 95/100 threads active'));
  logs.push(makeEntry(iso(30, base), 'WARN', 'Memory usage: 95% (heap: 3.8GB / 4GB) — approaching OOM threshold'));
  logs.push(makeEntry(iso(35, base), 'WARN', 'Disk space low: /data 91% used (18.2GB / 20GB)'));
  logs.push(makeEntry(iso(40, base), 'WARN', 'Connection pool exhaustion: 0/50 connections available'));
  logs.push(makeEntry(iso(50, base), 'INFO', 'Batch job completed. Processed 500 records'));
  return logs;
}

/** Mock log adapter that generates realistic scenario-based fake logs */
export class MockLogAdapter extends LogSourceAdapter {
  readonly type = 'mock';

  async fetchLogs(query: LogQuery): Promise<LogEntry[]> {
    const base = new Date(query.startTime);
    const scenario = pickScenario();
    let logs: LogEntry[];

    switch (scenario) {
      case 'healthy':
        logs = generateHealthyLogs(base, randomBetween(20, 50));
        break;
      case 'errors':
        logs = generateErrorLogs(base);
        break;
      case 'performance':
        logs = generatePerformanceLogs(base);
        break;
      case 'silent_failure':
        logs = generateSilentFailureLogs(base);
        break;
      case 'resource_warning':
        logs = generateResourceWarningLogs(base);
        break;
    }

    const limit = query.limit ?? 500;
    return logs.slice(0, limit);
  }

  async searchLogs(query: LogQuery & { query: string }): Promise<LogEntry[]> {
    const all = await this.fetchLogs(query);
    const term = query.query.toLowerCase();
    return all.filter(
      (e) =>
        e.message.toLowerCase().includes(term) ||
        e.level.toLowerCase().includes(term),
    );
  }
}
