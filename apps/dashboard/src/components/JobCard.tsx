import { Link } from 'react-router-dom';
import { Job, Analysis } from '../api/client.js';
import { StatusBadge } from './StatusBadge.js';
import { timeAgo } from '../lib/utils.js';

interface JobCardProps {
  job: Job;
  lastAnalysis?: Analysis;
  anomalyCount24h: number;
}

export function JobCard({ job, lastAnalysis, anomalyCount24h }: JobCardProps) {
  const severity = lastAnalysis?.severity ?? 'info';

  return (
    <Link
      to={`/jobs/${job.id}`}
      className="block rounded-xl border border-gray-200 bg-white p-5 shadow-sm hover:shadow-md transition-shadow"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="truncate font-semibold text-gray-900">{job.name}</h3>
          {job.description && (
            <p className="mt-0.5 truncate text-sm text-gray-500">{job.description}</p>
          )}
        </div>
        <StatusBadge severity={severity} className="shrink-0" />
      </div>

      <div className="mt-4 flex items-center gap-6 text-sm text-gray-500">
        <span>
          <span className="font-medium text-gray-900">{anomalyCount24h}</span> anomalies (24h)
        </span>
        {lastAnalysis && (
          <span>Last checked {timeAgo(lastAnalysis.createdAt)}</span>
        )}
        {!lastAnalysis && <span className="text-gray-400">Never analyzed</span>}
      </div>

      <div className="mt-3 flex items-center gap-2 text-xs text-gray-400">
        {job.scheduleCron && <span>⏱ {job.scheduleCron}</span>}
        {job.analysisIntervalMinutes && (
          <span>· Analysis every {job.analysisIntervalMinutes}m</span>
        )}
        <span className={`ml-auto rounded-full px-2 py-0.5 ${job.enabled ? 'bg-green-50 text-green-600' : 'bg-gray-100 text-gray-400'}`}>
          {job.enabled ? 'Active' : 'Disabled'}
        </span>
      </div>
    </Link>
  );
}
