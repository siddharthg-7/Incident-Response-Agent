import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, Menu } from 'lucide-react';
import { api } from '../../services/api';

interface NavbarProps {
  onToggleMobileMenu?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onToggleMobileMenu }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [backendConnected, setBackendConnected] = useState<boolean | null>(null);
  const [projects, setProjects] = useState<Array<{ id: string; slug: string; name: string }>>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('proj-auth');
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
        if (list.length > 0) {
          setSelectedProjectId((prev) => {
            const match = window.location.pathname.match(/^\/projects\/([^/]+)/);
            if (match && match[1]) return match[1];
            const auth = list.find((p) => p.slug === 'auth-service' || p.id === 'proj-auth');
            return auth ? auth.id : (prev || list[0].id);
          });
        }
      })
      .catch(() => setProjects([]));
  }, []);

  return (
    <header className="h-14 border-b border-zinc-200 bg-white px-4 lg:px-6 flex items-center justify-between sticky top-0 z-40">
      <div className="flex items-center gap-3">
        {onToggleMobileMenu && (
          <button
            type="button"
            onClick={onToggleMobileMenu}
            aria-label="Toggle navigation"
            className="md:hidden p-1.5 rounded-md text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100"
          >
            <Menu className="w-4 h-4" />
          </button>
        )}
        <Link to="/dashboard" className="flex items-center gap-2.5 group">
          {/* Geometric S mark matching reference header */}
          <span className="w-6 h-6 rounded-md bg-zinc-900 text-white flex items-center justify-center shrink-0 shadow-xs">
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16.5 7.5C15.5 6 13.8 5 11.8 5C9.1 5 7 6.8 7 9C7 11.2 9 12 12 12.6C15 13.2 17 14 17 16.5C17 18.7 14.8 20 12 20C9.8 20 8 19 7 17.5" />
            </svg>
          </span>
          <span className="font-semibold text-zinc-900 tracking-tight text-sm">Sentinel Memory</span>
        </Link>
      </div>

      <div className="flex items-center gap-2.5">
        {/* Project Selector */}
        {projects.length > 0 && (
          <div className="relative flex items-center">
            <select
              aria-label="Select project"
              value={selectedProjectId}
              onChange={(e) => {
                const nextId = e.target.value;
                setSelectedProjectId(nextId);
                if (nextId) navigate(`/projects/${nextId}`);
              }}
              className="appearance-none rounded-lg border border-zinc-200 bg-white pl-3 pr-7 py-1.5 text-xs font-medium text-zinc-800 hover:border-zinc-300 focus:outline-none focus:border-emerald-500 cursor-pointer"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-zinc-400 pointer-events-none absolute right-2" />
          </div>
        )}

        {/* Connected / Mock Status Indicator */}
        <div
          className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-zinc-200 text-xs font-medium text-zinc-700"
          title={isMock ? 'Running with local mock API mode enabled' : backendConnected ? 'Connected to Sentinel backend' : 'Backend unreachable'}
        >
          {isMock ? (
            <>
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
              <span>Mock Mode</span>
            </>
          ) : backendConnected ? (
            <>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>Connected</span>
            </>
          ) : (
            <>
              <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
              <span className="text-red-700">Offline</span>
            </>
          )}
        </div>

        {/* Open Dashboard CTA */}
        <button
          type="button"
          onClick={() => {
            const targetId = selectedProjectId || (projects[0]?.id ?? 'proj-auth');
            navigate(`/projects/${targetId}`);
          }}
          className="rounded-lg bg-zinc-900 hover:bg-zinc-800 px-3 py-1.5 text-xs font-medium text-white transition-colors shrink-0"
        >
          Open Dashboard
        </button>
      </div>
    </header>
  );
};
