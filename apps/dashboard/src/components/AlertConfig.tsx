import { useState } from 'react';
import { api, Stakeholder, Job, AlertRule } from '../api/client.js';

interface AlertConfigProps {
  stakeholders: Stakeholder[];
  jobs: Job[];
  alertRules: AlertRule[];
  onRefresh: () => void;
}

export function AlertConfig({ stakeholders, jobs, alertRules, onRefresh }: AlertConfigProps) {
  const [jobId, setJobId] = useState('');
  const [stakeholderId, setStakeholderId] = useState('');
  const [minSeverity, setMinSeverity] = useState('warning');
  const [channel, setChannel] = useState('email');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.alertRules.create({ jobId, stakeholderId, minSeverity, channel, enabled: true });
      setJobId('');
      setStakeholderId('');
      onRefresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    await api.alertRules.delete(id);
    onRefresh();
  }

  return (
    <div>
      <form onSubmit={handleSubmit} className="mb-6 rounded-xl border border-gray-200 bg-white p-5">
        <h3 className="mb-4 font-semibold text-gray-900">New Alert Rule</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm text-gray-600 mb-1">Job</label>
            <select
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
              value={jobId}
              onChange={(e) => setJobId(e.target.value)}
              required
            >
              <option value="">Select job…</option>
              {jobs.map((j) => <option key={j.id} value={j.id}>{j.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">Stakeholder</label>
            <select
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
              value={stakeholderId}
              onChange={(e) => setStakeholderId(e.target.value)}
              required
            >
              <option value="">Select person…</option>
              {stakeholders.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">Min Severity</label>
            <select
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
              value={minSeverity}
              onChange={(e) => setMinSeverity(e.target.value)}
            >
              <option value="critical">Critical</option>
              <option value="warning">Warning</option>
              <option value="info">Info</option>
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">Channel</label>
            <select
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
              value={channel}
              onChange={(e) => setChannel(e.target.value)}
            >
              <option value="email">Email</option>
              <option value="slack">Slack</option>
              <option value="both">Both</option>
            </select>
          </div>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="mt-4 rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Add Rule'}
        </button>
      </form>

      <div className="space-y-2">
        {alertRules.map((rule) => {
          const job = jobs.find((j) => j.id === rule.jobId);
          const stakeholder = stakeholders.find((s) => s.id === rule.stakeholderId);
          return (
            <div key={rule.id} className="flex items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm">
              <span>
                <strong>{job?.name ?? rule.jobId}</strong> → {stakeholder?.name ?? rule.stakeholderId}
                <span className="ml-2 text-gray-500">({rule.minSeverity}+ via {rule.channel})</span>
              </span>
              <button
                onClick={() => handleDelete(rule.id)}
                className="text-red-500 hover:text-red-700"
              >
                Remove
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
