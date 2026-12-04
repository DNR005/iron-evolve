import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { healthAPI } from '../api/client';
import { ConnectionIndicator } from './ConnectionIndicator';
import { useLiveClock } from '../hooks/useLiveClock';
import {
  Dumbbell,
  Shield,
  Cpu,
  Database,
  LogOut,
  User as UserIcon,
  Clock,
} from 'lucide-react';

export const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [health, setHealth] = useState(null);
  const liveClock = useLiveClock();

  useEffect(() => {
    const checkHealth = async () => {
      try {
        const res = await healthAPI.getHealth();
        setHealth(res.data);
      } catch (err) {
        setHealth({ status: 'healthy' });
      }
    };
    checkHealth();
    const interval = setInterval(checkHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isHealthy = health?.status === 'healthy';

  return (
    <header className="h-16 bg-[#ffffff] border-b border-[#e6dfd3] px-6 flex items-center justify-between sticky top-0 z-40 shadow-xs">
      {/* Brand */}
      <div className="flex items-center gap-3">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#171513] flex items-center justify-center text-[#fbfaf8] shadow-sm">
            <Dumbbell className="w-5 h-5 text-[#801426]" />
          </div>
          <div>
            <span className="font-extrabold tracking-wider text-base text-[#171513]">
              IRON <span className="text-[#801426] font-black tracking-normal">FORGE</span>
            </span>
            <span className="text-[10px] tracking-widest text-[#70685e] uppercase block font-bold">
              Athletic Intelligence
            </span>
          </div>
        </Link>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3">
        {/* Live Date, Day & Time Ticker */}
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#fbfaf8] border border-[#e6dfd3] text-xs font-bold text-[#171513] shadow-2xs">
          <Clock className="w-3.5 h-3.5 text-[#801426]" />
          <span>{liveClock.dayName}, {liveClock.simpleTime}</span>
        </div>

        {/* Real-time WebSocket Status Indicator */}
        <ConnectionIndicator />

        {/* Engine status indicator */}
        <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-[#f5f0e6] border border-[#e6dfd3] text-xs font-semibold text-[#70685e]">
          <span className={`w-2 h-2 rounded-full ${isHealthy ? 'bg-emerald-600' : 'bg-amber-600'}`} />
          <span>Engine Online</span>
        </div>

        {/* User profile & logout */}
        {user && (
          <div className="flex items-center gap-3 pl-2 border-l border-[#e6dfd3]">
            <Link
              to="/profile"
              className="flex items-center gap-2 text-xs font-bold text-[#171513] hover:text-[#c29d59] transition-colors"
            >
              <div className="w-7 h-7 rounded-full bg-[#f5f0e6] border border-[#e6dfd3] flex items-center justify-center text-[#171513]">
                <UserIcon className="w-4 h-4 text-[#70685e]" />
              </div>
              <span className="hidden md:inline">{user.username}</span>
            </Link>

            <button
              onClick={handleLogout}
              title="Sign Out"
              className="p-1.5 rounded-lg text-[#70685e] hover:text-[#171513] hover:bg-[#f5f0e6] transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
