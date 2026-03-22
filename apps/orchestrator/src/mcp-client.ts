import { LogEntry } from '@sentinel/shared';

/** Format log entries as a plain-text block for Claude */
export function logsToText(entries: LogEntry[]): string {
  return entries
    .map((e) => `[${e.timestamp}] [${e.level.padEnd(5)}] ${e.message}`)
    .join('\n');
}
