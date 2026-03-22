import { Anomaly } from '../api/client.js';
import { StatusBadge } from './StatusBadge.js';
import { formatDate } from '../lib/utils.js';

interface AnomalyTimelineProps {
  anomalies: Anomaly[];
  onResolve?: (id: string) => void;
}

export function AnomalyTimeline({ anomalies, onResolve }: AnomalyTimelineProps) {
  if (anomalies.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-gray-200 p-8 text-center text-sm text-gray-400">
        No anomalies detected
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {anomalies.map((anomaly) => (
        <div
          key={anomaly.id}
          className={`rounded-xl border p-4 transition-opacity ${
            anomaly.resolved ? 'opacity-50' : 'border-gray-200 bg-white shadow-sm'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <StatusBadge severity={anomaly.severity} />
                <span className="text-xs text-gray-400">{anomaly.type.replace(/_/g, ' ')}</span>
              </div>
              <h4 className="mt-1.5 font-medium text-gray-900">{anomaly.title}</h4>
              <p className="mt-1 text-sm text-gray-600">{anomaly.description}</p>
              {anomaly.logSnippet && (
                <pre className="mt-2 overflow-x-auto rounded-lg bg-gray-50 p-3 text-xs text-gray-700">
                  {anomaly.logSnippet}
                </pre>
              )}
              <p className="mt-2 text-xs text-gray-400">{formatDate(anomaly.createdAt)}</p>
            </div>
            {!anomaly.resolved && onResolve && (
              <button
                onClick={() => onResolve(anomaly.id)}
                className="shrink-0 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50"
              >
                Resolve
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
