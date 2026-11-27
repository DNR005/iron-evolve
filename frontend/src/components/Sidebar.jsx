import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Dumbbell,
  UtensilsCrossed,
  Bot,
  TrendingUp,
  Settings,
  Sparkles
} from 'lucide-react';

const navItems = [
  { name: 'Dashboard', path: '/', icon: LayoutDashboard },
  { name: 'Workouts', path: '/train', icon: Dumbbell },
  { name: 'Nutrition', path: '/fuel', icon: UtensilsCrossed },
  { name: 'AI Trainer', path: '/forge-ai', icon: Bot, highlight: true },
  { name: 'Progress', path: '/evolve', icon: TrendingUp },
  { name: 'Settings', path: '/profile', icon: Settings },
];

export const Sidebar = () => {
  return (
    <aside className="w-60 bg-[#fbfaf8] border-r border-[#e6dfd3] flex flex-col justify-between shrink-0 min-h-[calc(100vh-4rem)]">
      <div className="py-6 px-3 space-y-1">
        <div className="px-3 pb-2 text-[10px] tracking-wider text-[#70685e] uppercase font-bold">
          Navigation
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl font-bold text-sm transition-all group ${
                  isActive
                    ? 'bg-[#171513] text-[#fbfaf8] shadow-xs'
                    : 'text-[#70685e] hover:text-[#171513] hover:bg-[#f5f0e6]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`w-4 h-4 transition-colors ${
                      isActive
                        ? 'text-[#c29d59]'
                        : 'text-[#70685e] group-hover:text-[#171513]'
                    }`}
                  />
                  <span>{item.name}</span>
                  {item.highlight && (
                    <span className={`ml-auto text-[9px] uppercase font-extrabold px-1.5 py-0.5 rounded ${
                      isActive
                        ? 'bg-[#c29d59] text-[#171513]'
                        : 'bg-[#f5f0e6] text-[#c29d59] border border-[#e6dfd3]'
                    }`}>
                      Coach
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </div>

      {/* Minimal Footer */}
      <div className="p-3 m-3 rounded-xl bg-[#f5f0e6] border border-[#e6dfd3]">
        <div className="text-[10px] tracking-widest text-[#171513] uppercase font-bold mb-0.5">
          Focus
        </div>
        <p className="text-[11px] text-[#70685e] leading-snug italic font-medium">
          "Consistency breeds results."
        </p>
      </div>
    </aside>
  );
};
