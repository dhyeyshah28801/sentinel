import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api, Job, Analysis, Anomaly } from '../api/client.js';
import { StatusBadge } from '../components/StatusBadge.js';
import { AnomalyTimeline } from '../components/AnomalyTimeline.js';
import { formatDate, timeAgo } from '../lib/utils.js';

export function JobDetail() {
  const { id } = useParams<{ id: string }>();
  const [job, setJob] = useState<Job | null>(null);
  const [analyses, setAnalyses] = useState<Analysis[]>([]);
  const [anomalies, setAnomalies] = useState<Anomaly[]>([]);
  const [triggering, setTriggering] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    const [j, a, an] = await Promise.all([
      api.jobs.get(id),
      api.jobs.analyses(id),
      api.jobs.anomalies(id),
    ]);
    setJob(j);
    setAnalyses(a.sort((x, y) => new Date(y.createdAt).getTime() - new Date(x.createdAt).getTime()));
    setAnomalies(an.sort((x, y) => new Date(y.createdAt).getTime() - new Date(x.createdAt).getTime()));
  }, [id]);

  useEffect(() => { load().catch(console.error); }, [load]);

  async function triggerAnalysis() {
    if (!id) return;
    setTriggering(true);
    try {
      await api.jobs.analyze(id);
      setTimeout(() => load(), 3000);
    } finally {
      setTriggering(false);
    }
  }

  async function resolveAnomaly(anomalyId: string) {
    await api.anomalies.resolve(anomalyId);
    await load();
  }

  if (!job) return <div className="text-center text-gray-400 py-16">Loading…</div>;

  const lastAnalysis = analyses[0];

  return (
    <div>
      <div className="mb-2">
        <Link to="/" className="text-sm text-gray-400 hover:text-gray-600">← Dashboard</Link>
      </div>

      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900">{job.name}</h1>
            {lastAnalysis && <StatusBadge severity={lastAnalysis.severity} />}
          </div>
          {job.description && <p className="mt-1 text-gray-500">{job.description}</p>}
          <div className="mt-2 flex gap-4 text-sm text-gray-400">
            {job.scheduleCron && <span>Schedule: {job.scheduleCron}</span>}
            {job.expectedDurationMinutes && <span>Expected: {job.expectedDurationMinutes}m</span>}
            <span>Analysis every {job.analysisIntervalMinutes}m</span>
          </div>
        </div>
        <button
          onClick={triggerAnalysis}
          disabled={triggering}
          className="shrink-0 rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 disabled:opacity-50"
        >
          {triggering ? 'Running…' : 'Run Analysis'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent Analyses */}
        <div>
          <h2 className="mb-3 font-semibold text-gray-900">Analysis History</h2>
          <div className="space-y-2">
            {analyses.slice(0, 10).map((analysis) => (
              <div key={analysis.id} className="rounded-xl border border-gray-200 bg-white p-4">
                <div className="flex items-center justify-between">
                  <StatusBadge severity={analysis.severity} />
                  <span className="text-xs text-gray-400">{timeAgo(analysis.createdAt)}</span>
                </div>
                <p className="mt-2 text-sm text-gray-700">{analysis.summary}</p>
                {analysis.recommendedAction && (
                  <p className="mt-2 text-xs text-gray-500 italic">{analysis.recommendedAction}</p>
                )}
                {analysis.durationMs && (
                  <p className="mt-1 text-xs text-gray-400">
                    {(analysis.durationMs / 1000).toFixed(1)}s · {analysis.tokenUsage?.inputTokens ?? 0} in / {analysis.tokenUsage?.outputTokens ?? 0} out tokens
                  </p>
                )}
              </div>
            ))}
            {analyses.length === 0 && (
              <p className="text-sm text-gray-400">No analyses yet.</p>
            )}
          </div>
        </div>

        {/* Anomalies */}
        <div>
          <h2 className="mb-3 font-semibold text-gray-900">Anomalies ({anomalies.length})</h2>
          <AnomalyTimeline
            anomalies={anomalies.slice(0, 20)}
            onResolve={resolveAnomaly}
          />
        </div>
      </div>
    </div>
  );
}
