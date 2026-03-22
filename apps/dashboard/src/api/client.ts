const BASE = '/api/v1';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API error ${res.status}: ${text}`);
  }
  return res.json() as Promise<T>;
}

// Jobs
export const api = {
  jobs: {
    list: () => request<Job[]>('/jobs'),
    get: (id: string) => request<Job>(`/jobs/${id}`),
    create: (body: Partial<Job>) => request<Job>('/jobs', { method: 'POST', body: JSON.stringify(body) }),
    update: (id: string, body: Partial<Job>) => request<Job>(`/jobs/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    delete: (id: string) => request<void>(`/jobs/${id}`, { method: 'DELETE' }),
    analyses: (id: string) => request<Analysis[]>(`/jobs/${id}/analyses`),
    anomalies: (id: string) => request<Anomaly[]>(`/jobs/${id}/anomalies`),
    analyze: (id: string) => request<{ message: string }>(`/jobs/${id}/analyze`, { method: 'POST' }),
  },
  analyses: {
    list: () => request<Analysis[]>('/analyses'),
    get: (id: string) => request<Analysis>(`/analyses/${id}`),
  },
  anomalies: {
    list: () => request<Anomaly[]>('/anomalies'),
    resolve: (id: string) => request<Anomaly>(`/anomalies/${id}/resolve`, { method: 'PATCH' }),
  },
  stakeholders: {
    list: () => request<Stakeholder[]>('/stakeholders'),
    create: (body: Partial<Stakeholder>) => request<Stakeholder>('/stakeholders', { method: 'POST', body: JSON.stringify(body) }),
    update: (id: string, body: Partial<Stakeholder>) => request<Stakeholder>(`/stakeholders/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    delete: (id: string) => request<void>(`/stakeholders/${id}`, { method: 'DELETE' }),
  },
  alertRules: {
    list: () => request<AlertRule[]>('/alert-rules'),
    create: (body: Partial<AlertRule>) => request<AlertRule>('/alert-rules', { method: 'POST', body: JSON.stringify(body) }),
    update: (id: string, body: Partial<AlertRule>) => request<AlertRule>(`/alert-rules/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    delete: (id: string) => request<void>(`/alert-rules/${id}`, { method: 'DELETE' }),
  },
  logSources: {
    list: () => request<LogSource[]>('/log-sources'),
    create: (body: Partial<LogSource>) => request<LogSource>('/log-sources', { method: 'POST', body: JSON.stringify(body) }),
    update: (id: string, body: Partial<LogSource>) => request<LogSource>(`/log-sources/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    delete: (id: string) => request<void>(`/log-sources/${id}`, { method: 'DELETE' }),
  },
};

// Local type definitions for API responses
export interface Job {
  id: string;
  name: string;
  description?: string;
  logSourceId?: string;
  logPattern?: string;
  scheduleCron?: string;
  expectedDurationMinutes?: number;
  analysisIntervalMinutes: number;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Analysis {
  id: string;
  jobId: string;
  severity: 'critical' | 'warning' | 'info';
  summary: string;
  recommendedAction?: string;
  durationMs?: number;
  tokenUsage?: { inputTokens: number; outputTokens: number };
  createdAt: string;
}

export interface Anomaly {
  id: string;
  analysisId: string;
  jobId: string;
  type: string;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  description: string;
  logSnippet?: string;
  resolved: boolean;
  resolvedAt?: string;
  createdAt: string;
}

export interface Stakeholder {
  id: string;
  name: string;
  email: string;
  slackHandle?: string;
  role?: string;
  createdAt: string;
}

export interface AlertRule {
  id: string;
  jobId: string;
  stakeholderId: string;
  minSeverity: string;
  channel: string;
  enabled: boolean;
  createdAt: string;
}

export interface LogSource {
  id: string;
  name: string;
  type: string;
  config: Record<string, unknown>;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}
