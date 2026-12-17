import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Shield, Wifi, WifiOff, LayoutDashboard } from 'lucide-react';
import { api } from '../../services/api';

export const Navbar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [backendConnected, setBackendConnected] = useState<boolean | null>(null);
  const [projects, setProjects] = useState<Array<{ id: string; slug: string; name: string }>>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const isMock = api.isMockMode();

  useEffect(() => {
    const match = location.pathname.match(/^\/projects\/([^/]+)/);
    if (match && match[1]) {
      setSelectedProjectId(match[1]);
    }
  }, [location.pathname]);

  useEffect(() => {
    api.getHealth()
      .then((h) => {
        setBackendConnected(h.database?.includes('connected') || h.status === 'healthy');
      })
      .catch(() => {
        setBackendConnected(false);
      });
    api.listProjects()
      .then((list) => {
        setProjects(list);
        setSelectedProjectId((prev) => {
          const match = window.location.pathname.match(/^\/projects\/([^/]+)/);
          if (match && match[1]) return match[1];
          return prev || (list.length > 0 ? list[0].id : '');
        });
      })
      .catch(() => setProjects([]));
  }, []);

  return (
    <header className="h-14 border-b border-white/10 bg-[#0B0D12] px-6 flex items-center justify-between sticky top-0 z-50">
      <div className="flex items-center gap-2.5">
        <Shield className="w-5 h-5 text-emerald-400" />
        <span className="font-semibold text-slate-100 tracking-tight text-sm">Sentinel Memory</span>
      </div>

      <div className="flex items-center gap-3">
        {projects.length > 0 && (
          <div className="flex items-center gap-2">
            <select
              aria-label="Select project"
              value={selectedProjectId}
              onChange={(e) => {
                const nextId = e.target.value;
                setSelectedProjectId(nextId);
                if (nextId) navigate(`/projects/${nextId}`);
              }}
              className="rounded-lg border border-white/15 bg-[#12161F] px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            <button
              onClick={() => selectedProjectId && navigate(`/projects/${selectedProjectId}`)}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              Open Project Dashboard
            </button>
          </div>
        )}

        <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#12161F] border border-white/10 text-xs text-slate-400">
          {isMock ? (
            <span>Mock mode</span>
          ) : backendConnected ? (
            <>
              <Wifi className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-slate-300">Connected</span>
            </>
          ) : (
            <>
              <WifiOff className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-amber-300">Offline</span>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
