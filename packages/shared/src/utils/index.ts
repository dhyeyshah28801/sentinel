import { Severity } from '../types/index.js';
import { SEVERITY_ORDER } from '../constants/index.js';

/** Format a date string or Date to a locale string */
export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleString();
}

/** Return a human-readable "time ago" string */
export function timeAgo(date: string | Date): string {
  const now = Date.now();
  const then = new Date(date).getTime();
  const seconds = Math.floor((now - then) / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

/** Get numeric order for a severity level */
export function getSeverityOrder(severity: Severity): number {
  return SEVERITY_ORDER[severity];
}

/** Format a log entry to a single string */
export function formatLogEntry(timestamp: string, level: string, message: string): string {
  return `[${timestamp}] [${level.padEnd(5)}] ${message}`;
}

/** Truncate a string to a max length with ellipsis */
export function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return str.substring(0, maxLength) + '...';
}

/** Pick the higher severity of two */
export function maxSeverity(a: Severity, b: Severity): Severity {
  return getSeverityOrder(a) >= getSeverityOrder(b) ? a : b;
}
