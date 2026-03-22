import { Severity } from './analysis.js';

export type JobStatus = 'healthy' | 'warning' | 'critical' | 'unknown';

/** A monitored batch job */
export interface BatchJob {
  id: string;
  name: string;
  description?: string;
  logSourceId?: string;
  logPattern?: string;
  scheduleCron?: string;
  expectedDurationMinutes?: number;
  analysisIntervalMinutes: number;
  enabled: boolean;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

/** Input for creating or updating a batch job */
export interface JobConfig {
  name: string;
  description?: string;
  logSourceId?: string;
  logPattern?: string;
  scheduleCron?: string;
  expectedDurationMinutes?: number;
  analysisIntervalMinutes?: number;
  enabled?: boolean;
  metadata?: Record<string, unknown>;
}

/** Batch job enriched with live status */
export interface JobWithStatus extends BatchJob {
  lastAnalysisSeverity?: Severity;
  anomalyCount24h: number;
  lastAnalyzedAt?: string;
}
