import { useState, useCallback } from 'react';
import { api, Anomaly } from '../api/client.js';
import { usePolling } from './usePolling.js';

export function useAnomalies(jobId?: string) {
  const [anomalies, setAnomalies] = useState<Anomaly[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    try {
      const data = jobId ? await api.jobs.anomalies(jobId) : await api.anomalies.list();
      setAnomalies(data);
      setError(null);
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  usePolling(fetch, 30_000);

  const resolve = useCallback(async (id: string) => {
    await api.anomalies.resolve(id);
    await fetch();
  }, [fetch]);

  return { anomalies, loading, error, resolve, refresh: fetch };
}
