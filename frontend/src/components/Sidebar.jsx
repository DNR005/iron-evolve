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
  { name: 'Command Center', path: '/', icon: LayoutDashboard },
  { name: 'Train', path: '/train', icon: Dumbbell },
  { name: 'Fuel', path: '/fuel', icon: UtensilsCrossed },
  { name: 'Forge AI', path: '/forge-ai', icon: Bot, highlight: true },
  { name: 'Evolve', path: '/evolve', icon: TrendingUp },
  { name: 'Profile & Settings', path: '/profile', icon: Settings },
];

export const Sidebar = () => {
  return (
    <aside className="w-64 bg-[#0a0d15] border-r border-[#1a2133] flex flex-col justify-between shrink-0 min-h-[calc(100vh-4rem)]">
      <div className="py-6 px-4 space-y-1.5">
        <div className="px-3 pb-3 text-[11px] font-mono tracking-wider text-zinc-400 uppercase font-semibold">
          Core Operations
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all group ${
                  isActive
                    ? 'bg-gradient-to-r from-red-600/20 to-red-600/5 text-white border border-red-500/40 shadow-sm shadow-red-950/20'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-[#121724] border border-transparent'
                } ${item.highlight && !isActive ? 'hover:border-purple-500/30' : ''}`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`w-5 h-5 transition-colors ${
                      isActive
                        ? 'text-red-500'
                        : item.highlight
                        ? 'text-purple-400 group-hover:text-purple-300'
                        : 'text-zinc-400 group-hover:text-zinc-200'
                    }`}
                  />
                  <span>{item.name}</span>
                  {item.highlight && (
                    <span className="ml-auto flex items-center gap-1 text-[10px] font-mono uppercase bg-purple-950/60 text-purple-300 border border-purple-800/40 px-1.5 py-0.5 rounded-md">
                      <Sparkles className="w-2.5 h-2.5" /> AI
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </div>

      {/* Philosophy Banner */}
      <div className="p-4 m-4 rounded-xl bg-gradient-to-br from-[#121622] to-[#0c0f18] border border-[#1d2538]">
        <div className="text-[10px] font-mono tracking-widest text-red-400 uppercase font-semibold mb-1">
          Iron Forge Principle
        </div>
        <p className="text-xs text-zinc-400 leading-relaxed italic">
          "Understand the user. Build the plan. Track the journey. Adapt when life changes."
        </p>
      </div>
    </aside>
  );
};
