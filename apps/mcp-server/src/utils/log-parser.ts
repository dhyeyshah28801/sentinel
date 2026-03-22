import { LogEntry, LogLevel } from '@sentinel/shared';

const LOG_LEVELS: LogLevel[] = ['DEBUG', 'INFO', 'WARN', 'ERROR', 'FATAL'];

// Matches: [2024-01-15T10:30:00.000Z] [INFO] message
const BRACKETED_PATTERN = /^\[([^\]]+)\]\s+\[([A-Z]+)\]\s+(.+)$/;

// Matches: 2024-01-15T10:30:00.000Z INFO message
const PLAIN_PATTERN = /^(\d{4}-\d{2}-\d{2}T[\d:.Z]+)\s+([A-Z]+)\s+(.+)$/;

// Matches: 2024-01-15 10:30:00 [INFO] message
const SYSLOG_PATTERN = /^(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2})\s+\[([A-Z]+)\]\s+(.+)$/;

function normalizeLevel(raw: string): LogLevel {
  const upper = raw.toUpperCase();
  if ((LOG_LEVELS as string[]).includes(upper)) return upper as LogLevel;
  if (upper === 'WARNING') return 'WARN';
  if (upper === 'CRITICAL') return 'FATAL';
  return 'INFO';
}

/** Parse a single log line into a LogEntry, returning null if unparseable */
export function parseLogLine(line: string): LogEntry | null {
  const trimmed = line.trim();
  if (!trimmed) return null;

  for (const pattern of [BRACKETED_PATTERN, PLAIN_PATTERN, SYSLOG_PATTERN]) {
    const m = trimmed.match(pattern);
    if (m) {
      return {
        timestamp: new Date(m[1]).toISOString(),
        level: normalizeLevel(m[2]),
        message: m[3],
      };
    }
  }

  // Fallback: treat entire line as an INFO message with current timestamp
  return {
    timestamp: new Date().toISOString(),
    level: 'INFO',
    message: trimmed,
  };
}

/** Format multiple log entries into a single string block for Claude analysis */
export function logsToText(entries: LogEntry[]): string {
  return entries
    .map((e) => `[${e.timestamp}] [${e.level.padEnd(5)}] ${e.message}`)
    .join('\n');
}
