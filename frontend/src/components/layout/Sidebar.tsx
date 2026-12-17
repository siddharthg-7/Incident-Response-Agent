import React, { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutGrid, AlertCircle, Brain, GitCommitHorizontal, ShieldCheck } from 'lucide-react';
import { api } from '../../services/api';

export const Sidebar: React.FC = () => {
  const [activeCount, setActiveCount] = useState<number | null>(null);

  useEffect(() => {
    api.listIncidents()
      .then((list) => {
        const open = list.filter((i) => i.status !== 'RESOLVED' && i.status !== 'POSTMORTEM_COMPLETE' && String(i.status) !== 'OVERRIDDEN');
        setActiveCount(open.length);
      })
      .catch(() => setActiveCount(null));
  }, []);

  const navItems = [
    { to: '/dashboard', label: 'Overview', icon: LayoutGrid },
    { to: '/incidents', label: 'Incidents Queue', icon: AlertCircle, badge: activeCount },
    { to: '/memory', label: 'Memory Bank', icon: Brain },
    { to: '/learning', label: 'Learning Timeline', icon: GitCommitHorizontal },
    { to: '/audit', label: 'Audit Trail', icon: ShieldCheck },
  ];

  return (
    <aside className="w-[220px] border-r border-[#E5E5E0] bg-[#F7F7F5] px-3 py-5 flex flex-col justify-between shrink-0">
      <nav className="space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center justify-between px-3 py-2 rounded-md text-[13px] transition-colors duration-150 ${
                  isActive
                    ? 'bg-[#EFEFEA] text-[#141413] font-medium'
                    : 'text-[#666662] hover:text-[#141413] hover:bg-[#EFEFEA]/60'
                }`
              }
            >
              <span className="flex items-center gap-2.5">
                <Icon className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                {item.label}
              </span>
              {typeof item.badge === 'number' && (
                <span className="font-mono text-[11px] text-[#666662] tabular-nums">{item.badge}</span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="px-3 pt-4 border-t border-[#E5E5E0] text-[11px] text-[#666662] leading-relaxed">
        <div className="font-medium text-[#141413]">Hindsight Engine</div>
        <div className="mt-0.5">Detect · Redact · Recall · Contain · Retain</div>
      </div>
    </aside>
  );
};
