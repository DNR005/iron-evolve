import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Dumbbell, ArrowRight, AlertCircle } from 'lucide-react';

export const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await login(username, password);
      if (!data.onboarding_completed) {
        navigate('/onboarding');
      } else {
        navigate('/');
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Invalid username or password.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoFill = () => {
    setUsername('warrior');
    setPassword('forge123');
  };

  return (
    <div className="min-h-screen bg-[#fbfaf8] flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-[#ffffff] border border-[#e6dfd3] rounded-2xl p-8 shadow-sm">
        {/* Header */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-12 h-12 rounded-xl bg-[#171513] flex items-center justify-center text-[#fbfaf8] shadow-xs mb-3">
            <Dumbbell className="w-6 h-6 text-[#801426]" />
          </div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#171513]">
            IRON <span className="text-[#801426] font-black">FORGE</span>
          </h1>
          <p className="text-xs text-[#70685e] mt-1 font-medium italic">
            Athletic Intelligence & Adaptation
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#70685e] mb-1.5">
              Username
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Username"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-[#171513] placeholder-[#a8a29e] focus:outline-none focus:border-[#171513] text-sm font-medium transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#70685e] mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-[#171513] placeholder-[#a8a29e] focus:outline-none focus:border-[#171513] text-sm font-medium transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3 px-4 rounded-xl bg-[#801426] hover:bg-[#630c1c] text-[#ffffff] font-bold text-sm shadow-xs flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <span className="animate-spin w-4 h-4 border-2 border-[#fbfaf8] border-t-transparent rounded-full" />
            ) : (
              <>
                <span>Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-[#e6dfd3] flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={handleDemoFill}
            className="text-[#70685e] hover:text-[#171513] font-bold cursor-pointer"
          >
            Demo Auto-Fill
          </button>
          <Link
            to="/register"
            className="text-[#c29d59] hover:underline font-bold"
          >
            Create Account
          </Link>
        </div>
      </div>
    </div>
  );
};
