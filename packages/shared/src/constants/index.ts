import { Severity } from '../types/index.js';

export const SEVERITY_LEVELS: Severity[] = ['critical', 'warning', 'info'];

export const DEFAULT_ANALYSIS_INTERVAL_MINUTES = 30;
export const DEFAULT_MAX_LOG_LINES = 500;

export const SEVERITY_COLORS: Record<Severity, string> = {
  critical: '#ef4444',
  warning: '#f97316',
  info: '#22c55e',
};

export const SEVERITY_ORDER: Record<Severity, number> = {
  critical: 3,
  warning: 2,
  info: 1,
};

export const SEVERITY_BG_CLASSES: Record<Severity, string> = {
  critical: 'bg-red-100 text-red-800',
  warning: 'bg-orange-100 text-orange-800',
  info: 'bg-green-100 text-green-800',
};
