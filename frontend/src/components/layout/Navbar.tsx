import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Shield } from 'lucide-react';
import { api } from '../../services/api';

export const Navbar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [backendConnected, setBackendConnected] = useState<boolean | null>(null);
  const [projects, setProjects] = useState<Array<{ id: string; slug: string; name: string }>>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');

  useEffect(() => {
    const match = location.pathname.match(/^\/projects\/([^/]+)/);
    if (match && match[1]) {
      setSelectedProjectId(match[1]);
    }
  }, [location.pathname]);

  useEffect(() => {
    api.getHealth()
      .then((h) => setBackendConnected(h.database?.includes('connected') || h.status === 'healthy'))
      .catch(() => setBackendConnected(false));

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
    <header className="h-14 border-b border-[#E5E5E0] bg-white px-6 flex items-center justify-between sticky top-0 z-50">
      <div className="flex items-center gap-2.5">
        <Shield className="w-4 h-4 text-[#141413]" strokeWidth={1.75} />
        <span className="font-semibold text-[#141413] tracking-tight text-sm">Sentinel Memory</span>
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
              className="h-8 rounded-md border border-[#E5E5E0] bg-white px-2.5 text-xs font-medium text-[#141413] hover:border-[#C8C8C2]"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>

            <button
              onClick={() => selectedProjectId && navigate(`/projects/${selectedProjectId}`)}
              className="h-8 px-3.5 rounded-md bg-[#141413] hover:bg-[#2B2B29] text-white text-xs font-medium transition-colors duration-150"
            >
              Open Dashboard
            </button>
          </div>
        )}

        <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#E5E5E0] bg-[#F7F7F5] text-xs text-[#666662]">
          <span className={`w-1.5 h-1.5 rounded-full ${backendConnected ? 'bg-[#16A34A]' : 'bg-[#D97706]'}`} />
          <span>{backendConnected ? 'Connected' : 'Offline'}</span>
        </div>
      </div>
    </header>
  );
};
