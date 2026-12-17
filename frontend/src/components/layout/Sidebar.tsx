import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, AlertTriangle, Brain, History } from 'lucide-react';

export const Sidebar: React.FC = () => {
  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/incidents', label: 'Incidents Queue', icon: AlertTriangle },
    { to: '/memory', label: 'Memory Bank', icon: Brain },
    { to: '/learning', label: 'Learning Timeline', icon: History },
  ];

  return (
    <aside className="w-56 border-r border-white/10 bg-[#0B0D12] p-4 flex flex-col justify-between shrink-0">
      <div className="space-y-6">
        <div>
          <span className="text-xs font-medium text-slate-500 px-3">Operations</span>
          <nav className="mt-2 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${
                      isActive
                        ? 'bg-[#12161F] text-white font-medium border-l-2 border-emerald-400'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-[#12161F]/60'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="px-3 py-2.5 border-t border-white/10 text-[11px] text-slate-500 leading-relaxed">
        Detect → Recall → Diagnose → Contain → Retain
      </div>
    </aside>
  );
};
