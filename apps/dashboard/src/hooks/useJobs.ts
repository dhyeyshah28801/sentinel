import { useState, useCallback } from 'react';
import { api, Job } from '../api/client.js';
import { usePolling } from './usePolling.js';

export function useJobs() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    try {
      const data = await api.jobs.list();
      setJobs(data);
      setError(null);
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  usePolling(fetch, 30_000);

  return { jobs, loading, error, refresh: fetch };
}
