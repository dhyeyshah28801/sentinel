import { useState } from 'react';
import { useAnomalies } from '../hooks/useAnomalies.js';
import { AnomalyTimeline } from '../components/AnomalyTimeline.js';

type Filter = 'all' | 'critical' | 'warning' | 'info' | 'unresolved';

export function Anomalies() {
  const { anomalies, loading, resolve } = useAnomalies();
  const [filter, setFilter] = useState<Filter>('unresolved');

  const filtered = anomalies.filter((a) => {
    if (filter === 'all') return true;
    if (filter === 'unresolved') return !a.resolved;
    return a.severity === filter;
  });

  const FILTERS: { value: Filter; label: string }[] = [
    { value: 'unresolved', label: 'Unresolved' },
    { value: 'all', label: 'All' },
    { value: 'critical', label: 'Critical' },
    { value: 'warning', label: 'Warning' },
    { value: 'info', label: 'Info' },
  ];

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Anomalies</h1>
        <p className="mt-1 text-gray-500">{anomalies.length} total anomalies detected</p>
      </div>

      <div className="mb-5 flex gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              filter === f.value
                ? 'bg-gray-900 text-white'
                : 'border border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center text-gray-400 py-16">Loading…</div>
      ) : (
        <AnomalyTimeline anomalies={filtered} onResolve={resolve} />
      )}
    </div>
  );
}
