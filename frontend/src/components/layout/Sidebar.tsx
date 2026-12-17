import React, { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { LayoutGrid, AlertTriangle, BookOpen, Activity, FileText, X } from 'lucide-react';
import { api } from '../../services/api';

interface SidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen = false, onCloseMobile }) => {
  const location = useLocation();
  const [incidentCount, setIncidentCount] = useState<number | null>(null);
  const isMock = api.isMockMode();

  useEffect(() => {
    let mounted = true;
    api.listIncidents()
      .then((list) => {
        if (mounted) {
          setIncidentCount(list.length);
        }
      })
      .catch(() => {
        if (mounted) setIncidentCount(null);
      });
    return () => {
      mounted = false;
    };
  }, [location.pathname]);

  const navItems = [
    { to: '/dashboard', label: 'Overview', icon: LayoutGrid },
    { to: '/incidents', label: 'Incidents Queue', icon: AlertTriangle, badge: incidentCount },
    { to: '/memory', label: 'Memory Bank', icon: BookOpen },
    { to: '/learning', label: 'Timeline', icon: Activity },
    { to: '/audit', label: 'Audit Trail', icon: FileText },
  ];

  const sidebarContent = (
    <div className="flex flex-col justify-between h-full">
      <div className="p-3 pt-4">
        <div className="flex items-center justify-between md:hidden mb-3 px-2">
          <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Navigation</span>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation"
              className="p-1 rounded text-zinc-500 hover:text-zinc-900"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3 py-2 rounded-lg text-[13px] transition-colors ${
                    isActive
                      ? 'bg-white text-zinc-900 font-medium border border-zinc-200/90 shadow-[0_1px_2px_rgba(0,0,0,0.03)]'
                      : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100/80 border border-transparent'
                  }`
                }
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0 text-zinc-500" />
                  <span>{item.label}</span>
                </span>
                {typeof item.badge === 'number' && (
                  <span className="text-[11px] font-mono tabular-nums px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-600">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="px-4 py-3 border-t border-zinc-200/80 text-[11px] text-zinc-400">
        {isMock ? 'Sentinel v1.4.2 · Mock Mode' : 'Sentinel v1.4.2 · Verified'}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed narrow sidebar */}
      <aside className="hidden md:flex w-52 border-r border-zinc-200 bg-[#F9FAFB] flex-col shrink-0">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-zinc-900/30 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="relative w-60 max-w-[80vw] bg-[#F9FAFB] border-r border-zinc-200 h-full z-10 shadow-lg">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};
