import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { api } from '../services/api';

export const AuditTrailPage: React.FC = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.listProjects()
      .then(async (projects) => {
        const dashboards = await Promise.all(projects.map((p) => api.getProjectDashboard(p.id)));
        const merged = dashboards.flatMap((d) =>
          (d.audit_logs || []).map((a: any) => ({ ...a, project_name: d.project.name }))
        );
        setLogs(merged);
      })
      .catch(() => setLogs([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.15 }}
      className="space-y-6 max-w-6xl mx-auto pb-12"
    >
      <div>
        <h1 className="text-2xl font-semibold text-[#141413] tracking-tight">Containment Audit Trail</h1>
        <p className="text-sm text-[#666662] mt-1">
          Immutable log of reversible autonomous blocks and security-lead rollbacks.
        </p>
      </div>

      <div className="bg-white border border-[#E5E5E0] rounded-lg overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            <div className="h-8 bg-[#EFEFEA] rounded animate-pulse" />
            <div className="h-8 bg-[#EFEFEA] rounded animate-pulse" />
          </div>
        ) : logs.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#666662]">No containment audit entries recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E5E5E0] bg-[#F7F7F5] text-[#666662] font-medium">
                  <th className="py-2.5 px-5">Project</th>
                  <th className="py-2.5 px-5">Incident</th>
                  <th className="py-2.5 px-5">Action</th>
                  <th className="py-2.5 px-5">Target</th>
                  <th className="py-2.5 px-5">Status</th>
                  <th className="py-2.5 px-5 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5E0]">
                {logs.map((a) => (
                  <tr key={a.id} className="hover:bg-[#F7F7F5]/60">
                    <td className="py-3 px-5 font-medium text-[#141413]">{a.project_name}</td>
                    <td className="py-3 px-5 font-mono">
                      <Link to={`/incidents/${a.incident_id}`} className="text-[#141413] hover:underline">
                        {a.incident_id}
                      </Link>
                    </td>
                    <td className="py-3 px-5 font-mono text-[#141413]">{a.action_type}</td>
                    <td className="py-3 px-5 font-mono text-[#666662]">{a.target}</td>
                    <td className="py-3 px-5">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#141413]">
                        <span className={`w-1.5 h-1.5 rounded-full ${a.status === 'OVERRIDDEN' ? 'bg-[#D97706]' : 'bg-[#16A34A]'}`} />
                        {a.status === 'OVERRIDDEN' ? 'Overridden' : 'Active'}
                      </span>
                    </td>
                    <td className="py-3 px-5 text-right font-mono text-[#666662] tabular-nums">
                      {a.created_at ? new Date(a.created_at).toLocaleString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </motion.div>
  );
};
