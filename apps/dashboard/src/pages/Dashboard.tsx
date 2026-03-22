import { useState, useEffect } from 'react';
import { api, Analysis } from '../api/client.js';
import { JobCard } from '../components/JobCard.js';
import { AnomalyTimeline } from '../components/AnomalyTimeline.js';
import { useJobs } from '../hooks/useJobs.js';
import { useAnomalies } from '../hooks/useAnomalies.js';

export function Dashboard() {
  const { jobs, loading: jobsLoading } = useJobs();
  const { anomalies, resolve } = useAnomalies();
  const [analyses, setAnalyses] = useState<Analysis[]>([]);

  useEffect(() => {
    api.analyses.list().then(setAnalyses).catch(console.error);
  }, []);

  function getLastAnalysis(jobId: string): Analysis | undefined {
    return analyses.filter((a) => a.jobId === jobId).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )[0];
  }

  function getAnomalyCount24h(jobId: string): number {
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    return anomalies.filter(
      (a) => a.jobId === jobId && new Date(a.createdAt).getTime() >= cutoff,
    ).length;
  }

  const recent = anomalies.slice(0, 10);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-1 text-gray-500">Real-time status of all monitored batch jobs</p>
      </div>

      {jobsLoading ? (
        <div className="text-center text-gray-400 py-16">Loading jobs…</div>
      ) : jobs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-200 p-12 text-center">
          <p className="text-gray-400">No jobs configured. Add one in Settings.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {jobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              lastAnalysis={getLastAnalysis(job.id)}
              anomalyCount24h={getAnomalyCount24h(job.id)}
            />
          ))}
        </div>
      )}

      <div className="mt-10">
        <h2 className="mb-4 text-lg font-semibold text-gray-900">Recent Anomalies</h2>
        <AnomalyTimeline anomalies={recent} onResolve={resolve} />
      </div>
    </div>
  );
}
