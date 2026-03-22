/** Severity levels for anomalies and analysis results */
export type Severity = 'critical' | 'warning' | 'info';

/** Types of anomalies that can be detected */
export type AnomalyType =
  | 'error'
  | 'performance_degradation'
  | 'silent_failure'
  | 'resource_warning'
  | 'data_anomaly';

/** A single anomaly detected during log analysis */
export interface Anomaly {
  type: AnomalyType;
  severity: Severity;
  title: string;
  description: string;
  log_snippet?: string;
}

/** Full analysis result stored in the database */
export interface AnalysisResult {
  id: string;
  jobId: string;
  severity: Severity;
  summary: string;
  anomalies: Anomaly[];
  recommendedAction?: string;
  confidence?: number;
  rawPrompt?: string;
  rawResponse?: Record<string, unknown>;
  logWindowStart?: string;
  logWindowEnd?: string;
  tokenUsage?: { inputTokens: number; outputTokens: number };
  durationMs?: number;
  createdAt: string;
}

/** Response shape from Claude API */
export interface ClaudeAnalysisResponse {
  severity: Severity;
  summary: string;
  anomalies: Anomaly[];
  recommended_action: string;
  confidence: number;
}
