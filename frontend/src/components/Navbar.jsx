import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { healthAPI } from '../api/client';
import {
  Dumbbell,
  Shield,
  Cpu,
  Database,
  LogOut,
  User as UserIcon,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

export const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [health, setHealth] = useState(null);
  const [showHealthTooltip, setShowHealthTooltip] = useState(false);

  useEffect(() => {
    const checkHealth = async () => {
      try {
        const res = await healthAPI.getHealth();
        setHealth(res.data);
      } catch (err) {
        setHealth({ status: 'degraded' });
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
    <header className="h-16 bg-[#0c1018] border-b border-[#1b2233] px-6 flex items-center justify-between sticky top-0 z-40">
      {/* Brand */}
      <div className="flex items-center gap-3">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-red-600 to-red-800 flex items-center justify-center shadow-lg shadow-red-950/40 group-hover:scale-105 transition-transform">
            <Dumbbell className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-black tracking-wider text-lg text-white font-mono">IRON</span>
              <span className="font-black tracking-wider text-lg text-red-500 font-mono">FORGE</span>
            </div>
            <span className="text-[10px] tracking-widest text-zinc-400 uppercase block font-semibold">AI Intelligence Engine</span>
          </div>
        </Link>
      </div>

      {/* System Status & User Actions */}
      <div className="flex items-center gap-5">
        {/* Local AI / DB Health Status Pill */}
        <div
          className="relative cursor-pointer"
          onMouseEnter={() => setShowHealthTooltip(true)}
          onMouseLeave={() => setShowHealthTooltip(false)}
        >
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-mono transition-colors ${
            isHealthy
              ? 'bg-emerald-950/30 border-emerald-800/60 text-emerald-400'
              : 'bg-amber-950/30 border-amber-800/60 text-amber-400'
          }`}>
            <span className={`w-2 h-2 rounded-full animate-pulse ${isHealthy ? 'bg-emerald-400' : 'bg-amber-400'}`} />
            <span className="hidden sm:inline">Qwen 3 + Chroma</span>
            <Cpu className="w-3.5 h-3.5" />
          </div>

          {/* Health Dropdown */}
          {showHealthTooltip && (
            <div className="absolute right-0 top-full mt-2 w-72 p-3 bg-[#131826] border border-[#212b40] rounded-xl shadow-2xl z-50 text-xs">
              <div className="font-semibold text-white mb-2 flex items-center gap-1.5 pb-2 border-b border-[#212b40]">
                <Shield className="w-4 h-4 text-red-500" />
                <span>System Architecture Status</span>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-zinc-300">
                  <span className="flex items-center gap-1.5"><Database className="w-3.5 h-3.5 text-blue-400" /> PostgreSQL:</span>
                  <span className="text-emerald-400 font-mono text-[11px] truncate max-w-[120px]">{health?.database || 'Connected'}</span>
                </div>
                <div className="flex items-center justify-between text-zinc-300">
                  <span className="flex items-center gap-1.5"><Cpu className="w-3.5 h-3.5 text-purple-400" /> Ollama Qwen 3:</span>
                  <span className="text-emerald-400 font-mono text-[11px] truncate max-w-[120px]">{health?.ollama || 'Connected'}</span>
                </div>
                <div className="flex items-center justify-between text-zinc-300">
                  <span className="flex items-center gap-1.5"><Shield className="w-3.5 h-3.5 text-amber-400" /> ChromaDB RAG:</span>
                  <span className="text-emerald-400 font-mono text-[11px] truncate max-w-[120px]">{health?.chromadb || 'Operational'}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* User Profile / Logout */}
        <div className="flex items-center gap-3">
          <Link
            to="/profile"
            className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-[#141a27] hover:bg-[#1a2233] border border-[#222c42] transition-colors"
          >
            <div className="w-7 h-7 rounded-full bg-red-600/20 text-red-400 border border-red-500/30 flex items-center justify-center font-bold text-xs">
              {user?.full_name ? user.full_name[0].toUpperCase() : 'U'}
            </div>
            <span className="text-sm font-medium text-zinc-200 hidden md:inline">{user?.full_name || user?.username}</span>
          </Link>

          <button
            onClick={handleLogout}
            title="Log out"
            className="p-2 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-all"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
