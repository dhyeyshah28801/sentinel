import { useState, useEffect, useCallback } from 'react';
import { api, Stakeholder, Job, AlertRule, LogSource } from '../api/client.js';
import { AlertConfig } from '../components/AlertConfig.js';

export function Settings() {
  const [stakeholders, setStakeholders] = useState<Stakeholder[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [alertRules, setAlertRules] = useState<AlertRule[]>([]);
  const [logSources, setLogSources] = useState<LogSource[]>([]);
  const [tab, setTab] = useState<'stakeholders' | 'alerts' | 'sources' | 'jobs'>('jobs');

  // New job form state
  const [jobName, setJobName] = useState('');
  const [jobDesc, setJobDesc] = useState('');
  const [jobInterval, setJobInterval] = useState('30');
  const [jobSourceId, setJobSourceId] = useState('');

  // New stakeholder form state
  const [sName, setSName] = useState('');
  const [sEmail, setSEmail] = useState('');
  const [sSlack, setSSlack] = useState('');

  // New log source form state
  const [srcName, setSrcName] = useState('');
  const [srcType, setSrcType] = useState('mock');
  const [srcConfig, setSrcConfig] = useState('{}');
  const [srcConfigError, setSrcConfigError] = useState('');

  const refresh = useCallback(async () => {
    const [s, j, r, l] = await Promise.all([
      api.stakeholders.list(),
      api.jobs.list(),
      api.alertRules.list(),
      api.logSources.list(),
    ]);
    setStakeholders(s);
    setJobs(j);
    setAlertRules(r);
    setLogSources(l);
  }, []);

  useEffect(() => { refresh().catch(console.error); }, [refresh]);

  async function addJob(e: React.FormEvent) {
    e.preventDefault();
    await api.jobs.create({
      name: jobName,
      description: jobDesc,
      analysisIntervalMinutes: Number(jobInterval),
      logSourceId: jobSourceId || undefined,
      enabled: true,
    });
    setJobName(''); setJobDesc(''); setJobInterval('30'); setJobSourceId('');
    await refresh();
  }

  async function deleteJob(id: string) {
    await api.jobs.delete(id);
    await refresh();
  }

  async function addStakeholder(e: React.FormEvent) {
    e.preventDefault();
    await api.stakeholders.create({ name: sName, email: sEmail, slackHandle: sSlack || undefined });
    setSName(''); setSEmail(''); setSSlack('');
    await refresh();
  }

  async function deleteStakeholder(id: string) {
    await api.stakeholders.delete(id);
    await refresh();
  }

  async function addLogSource(e: React.FormEvent) {
    e.preventDefault();
    let config: Record<string, unknown> = {};
    try {
      config = JSON.parse(srcConfig);
      setSrcConfigError('');
    } catch {
      setSrcConfigError('Invalid JSON — please check the config field.');
      return;
    }
    await api.logSources.create({ name: srcName, type: srcType, config, enabled: true });
    setSrcName(''); setSrcConfig('{}');
    await refresh();
  }

  async function deleteLogSource(id: string) {
    await api.logSources.delete(id);
    await refresh();
  }

  const TABS = [
    { key: 'jobs', label: 'Jobs' },
    { key: 'stakeholders', label: 'Stakeholders' },
    { key: 'alerts', label: 'Alert Rules' },
    { key: 'sources', label: 'Log Sources' },
  ] as const;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="mt-1 text-gray-500">Manage jobs, stakeholders, alert rules, and log sources</p>
      </div>

      <div className="mb-6 flex gap-1 border-b border-gray-200">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              tab === t.key
                ? 'border-b-2 border-gray-900 text-gray-900'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'jobs' && (
        <div>
          <form onSubmit={addJob} className="mb-6 rounded-xl border border-gray-200 bg-white p-5">
            <h3 className="mb-4 font-semibold">New Batch Job</h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="col-span-2">
                <label className="block text-sm text-gray-600 mb-1">Name</label>
                <input className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" value={jobName} onChange={(e) => setJobName(e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Interval (min)</label>
                <input type="number" className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" value={jobInterval} onChange={(e) => setJobInterval(e.target.value)} min="1" />
              </div>
              <div className="col-span-2">
                <label className="block text-sm text-gray-600 mb-1">Description</label>
                <input className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" value={jobDesc} onChange={(e) => setJobDesc(e.target.value)} />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Log Source</label>
                <select className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" value={jobSourceId} onChange={(e) => setJobSourceId(e.target.value)}>
                  <option value="">— none —</option>
                  {logSources.map((s) => (
                    <option key={s.id} value={s.id}>{s.name} ({s.type})</option>
                  ))}
                </select>
              </div>
            </div>
            <button type="submit" className="mt-4 rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700">Add Job</button>
          </form>
          <div className="space-y-2">
            {jobs.map((job) => (
              <div key={job.id} className="flex items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-3">
                <div>
                  <span className="font-medium text-gray-900">{job.name}</span>
                  {job.description && <span className="ml-2 text-sm text-gray-400">{job.description}</span>}
                </div>
                <button onClick={() => deleteJob(job.id)} className="text-red-500 text-sm hover:text-red-700">Delete</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'stakeholders' && (
        <div>
          <form onSubmit={addStakeholder} className="mb-6 rounded-xl border border-gray-200 bg-white p-5">
            <h3 className="mb-4 font-semibold">New Stakeholder</h3>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm text-gray-600 mb-1">Name</label>
                <input className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" value={sName} onChange={(e) => setSName(e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Email</label>
                <input type="email" className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" value={sEmail} onChange={(e) => setSEmail(e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Slack Handle</label>
                <input className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" value={sSlack} onChange={(e) => setSSlack(e.target.value)} placeholder="@user" />
              </div>
            </div>
            <button type="submit" className="mt-4 rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700">Add Stakeholder</button>
          </form>
          <div className="space-y-2">
            {stakeholders.map((s) => (
              <div key={s.id} className="flex items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-3">
                <div>
                  <span className="font-medium">{s.name}</span>
                  <span className="ml-2 text-sm text-gray-400">{s.email}</span>
                  {s.slackHandle && <span className="ml-2 text-sm text-gray-400">{s.slackHandle}</span>}
                </div>
                <button onClick={() => deleteStakeholder(s.id)} className="text-red-500 text-sm hover:text-red-700">Delete</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'alerts' && (
        <AlertConfig stakeholders={stakeholders} jobs={jobs} alertRules={alertRules} onRefresh={refresh} />
      )}

      {tab === 'sources' && (
        <div>
          <form onSubmit={addLogSource} className="mb-6 rounded-xl border border-gray-200 bg-white p-5">
            <h3 className="mb-4 font-semibold">New Log Source</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-600 mb-1">Name</label>
                <input className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" value={srcName} onChange={(e) => setSrcName(e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Type</label>
                <select className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" value={srcType} onChange={(e) => { setSrcType(e.target.value); setSrcConfig('{}'); }}>
                  <option value="mock">Mock (Demo)</option>
                  <option value="file">File</option>
                  <option value="elasticsearch">Elasticsearch</option>
                  <option value="scalyr">Scalyr / DataSet</option>
                </select>
              </div>
              {srcType !== 'mock' && (
                <div className="col-span-2">
                  <label className="block text-sm text-gray-600 mb-1">
                    Config (JSON)
                    {srcType === 'elasticsearch' && (
                      <span className="ml-2 text-xs text-gray-400">e.g. {`{"host":"http://localhost:9200","index":"app-logs-*"}`}</span>
                    )}
                    {srcType === 'scalyr' && (
                      <span className="ml-2 text-xs text-gray-400">e.g. {`{"api_token":"...","server_host":"app.scalyr.com","filter":""}`}</span>
                    )}
                    {srcType === 'file' && (
                      <span className="ml-2 text-xs text-gray-400">e.g. {`{"path":"/var/log/app.log"}`}</span>
                    )}
                  </label>
                  <textarea
                    rows={3}
                    className={`w-full rounded-lg border px-3 py-2 text-sm font-mono ${srcConfigError ? 'border-red-400' : 'border-gray-200'}`}
                    value={srcConfig}
                    onChange={(e) => { setSrcConfig(e.target.value); setSrcConfigError(''); }}
                    spellCheck={false}
                  />
                  {srcConfigError && <p className="mt-1 text-xs text-red-500">{srcConfigError}</p>}
                </div>
              )}
            </div>
            <button type="submit" className="mt-4 rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700">Add Source</button>
          </form>
          <div className="space-y-2">
            {logSources.map((src) => (
              <div key={src.id} className="flex items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-3">
                <div>
                  <span className="font-medium">{src.name}</span>
                  <span className={`ml-2 rounded-full px-2 py-0.5 text-xs ${src.enabled ? 'bg-green-50 text-green-600' : 'bg-gray-100 text-gray-400'}`}>{src.type}</span>
                </div>
                <button onClick={() => deleteLogSource(src.id)} className="text-red-500 text-sm hover:text-red-700">Delete</button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
