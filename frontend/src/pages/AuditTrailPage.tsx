import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Info, RefreshCw, RotateCcw, ShieldCheck } from 'lucide-react';
import { api } from '../services/api';
import { AuditLogEntry } from '../types';
import { LoadingState, EmptyState } from '../components/common';

export const AuditTrailPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [projectsChecked, setProjectsChecked] = useState<number>(0);
  const [isMock, setIsMock] = useState<boolean>(api.isMockMode());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAuditData = () => {
    setLoading(true);
    setError(null);
    api.listAuditLogs()
      .then((res) => {
        setLogs(res.logs);
        setProjectsChecked(res.projectsChecked);
        setIsMock(res.isMock);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to query project audit logs from backend');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAuditData();
  }, []);

  return (
    <div className="space-y-5 max-w-[1200px] mx-auto pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold text-zinc-900 tracking-tight">Audit Trail</h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Immutable containment actions and security-lead override records from project dashboards.
          </p>
        </div>

        <button
          type="button"
          onClick={loadAuditData}
          className="px-3 py-1.5 bg-white hover:bg-zinc-50 text-zinc-700 border border-zinc-200 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5 text-zinc-500" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Honest Backend Capability Banner */}
      <div className="bg-white border border-zinc-200 rounded-xl p-4 flex items-start gap-3 text-xs shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
        <Info className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
        <div className="space-y-1 text-zinc-600 leading-relaxed">
          <div className="font-semibold text-zinc-900">Backend Audit Log Coverage</div>
          {isMock ? (
            <p>
              Mock mode is enabled (<code className="font-mono text-zinc-800">VITE_USE_MOCK_API=true</code>). A
              dedicated global <code className="font-mono text-zinc-800">GET /api/audit-logs</code> endpoint does not
              exist in the backend, and fabricated audit records are intentionally withheld. Connect to the live backend
              with seeded projects or webhook containment events to inspect real{' '}
              <code className="font-mono text-zinc-800">AuditLogModel</code> entries.
            </p>
          ) : (
            <p>
              Showing real <code className="font-mono text-zinc-800">AuditLogModel</code> entries aggregated across{' '}
              <strong>{projectsChecked}</strong> project{projectsChecked === 1 ? '' : 's'} via{' '}
              <code className="font-mono text-zinc-800">GET /api/projects/&#123;project_id&#125;/dashboard</code>. Note:
              a standalone global <code className="font-mono text-zinc-800">GET /api/audit-logs</code> endpoint for
              unassigned incidents is not implemented on the backend.
            </p>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          Backend error: {error}
        </div>
      )}

      {/* Audit Log Table */}
      <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
        <div className="px-5 py-3.5 border-b border-zinc-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-zinc-500" />
            <h2 className="text-sm font-semibold text-zinc-900">Containment &amp; Override Ledger</h2>
          </div>
          <span className="text-[11px] text-zinc-500 tabular-nums">{logs.length} records</span>
        </div>

        {loading ? (
          <LoadingState message="Querying backend project audit logs..." />
        ) : logs.length === 0 ? (
          <EmptyState
            title="No Audit Records Available"
            description={
              isMock
                ? 'Audit entries are only produced by the live backend containment pipeline and security-lead overrides.'
                : 'No containment or override audit log entries have been recorded across registered projects yet.'
            }
            icon={<ShieldCheck className="w-5 h-5 text-zinc-400" />}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                  <th className="py-2.5 px-4">Audit ID</th>
                  <th className="py-2.5 px-4">Project</th>
                  <th className="py-2.5 px-4">Incident</th>
                  <th className="py-2.5 px-4">Action</th>
                  <th className="py-2.5 px-4">Target</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {logs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-zinc-50/70 transition-colors">
                    <td className="py-3 px-4 font-mono text-[11px] text-zinc-700 whitespace-nowrap">
                      {entry.id}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {entry.project_id ? (
                        <Link
                          to={`/projects/${entry.project_id}`}
                          className="text-zinc-900 font-medium hover:underline"
                        >
                          {entry.project_name || entry.project_id}
                        </Link>
                      ) : (
                        <span className="text-zinc-500">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] whitespace-nowrap">
                      <Link to={`/incidents/${entry.incident_id}`} className="text-zinc-800 hover:underline">
                        {entry.incident_id}
                      </Link>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-zinc-800 whitespace-nowrap">
                      {entry.action_type}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-zinc-600 whitespace-nowrap">
                      {entry.target}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded border ${
                          entry.status === 'OVERRIDDEN'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}
                      >
                        {entry.status === 'OVERRIDDEN' && <RotateCcw className="w-3 h-3" />}
                        {entry.status}
                      </span>
                      {entry.override_reason && (
                        <div className="text-[11px] text-zinc-500 mt-0.5 max-w-xs truncate">
                          {entry.overridden_by}: {entry.override_reason}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-[11px] text-zinc-500 whitespace-nowrap tabular-nums">
                      {entry.created_at
                        ? new Date(entry.created_at).toLocaleString([], {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AuditTrailPage;
