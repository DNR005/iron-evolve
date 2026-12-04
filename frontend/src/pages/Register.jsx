import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Dumbbell, ArrowRight, AlertCircle } from 'lucide-react';

export const Register = () => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    full_name: '',
    password: '',
    password_confirm: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    let val = e.target.value;
    if (e.target.name === 'username') {
      // Auto-replace spaces with underscores as user types
      val = val.replace(/\s+/g, '_');
    }
    setFormData({ ...formData, [e.target.name]: val });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.password_confirm) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await register(formData);
      navigate('/onboarding');
    } catch (err) {
      const errData = err.response?.data;
      if (errData?.detail) {
        setError(errData.detail);
      } else if (typeof errData === 'object' && Object.keys(errData).length > 0) {
        const firstKey = Object.keys(errData)[0];
        const msg = Array.isArray(errData[firstKey]) ? errData[firstKey][0] : errData[firstKey];
        setError(`${firstKey.replace('_', ' ')}: ${msg}`);
      } else if (err.message && err.message.toLowerCase().includes('network')) {
        setError('Cannot connect to backend server. Make sure the server is running on http://127.0.0.1:8000.');
      } else {
        setError(err.message || 'Registration failed. Please check your details.');
      }
    } finally {
      setLoading(false);
    }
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
            JOIN <span className="text-[#801426] font-black">FORGE</span>
          </h1>
          <p className="text-xs text-[#70685e] mt-1 font-medium italic">
            Initialize your profile
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#70685e] mb-1">
              Full Name
            </label>
            <input
              type="text"
              name="full_name"
              required
              value={formData.full_name}
              onChange={handleChange}
              placeholder="e.g. Alex Vance"
              className="w-full px-3.5 py-2.2 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-[#171513] placeholder-[#a8a29e] focus:outline-none focus:border-[#171513] text-sm font-medium transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#70685e] mb-1">
              Username <span className="text-[10px] text-[#a8a29e] lowercase font-normal">(spaces auto-converted to _)</span>
            </label>
            <input
              type="text"
              name="username"
              required
              value={formData.username}
              onChange={handleChange}
              placeholder="e.g. dhanush_bhai"
              className="w-full px-3.5 py-2.2 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-[#171513] placeholder-[#a8a29e] focus:outline-none focus:border-[#171513] text-sm font-medium transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#70685e] mb-1">
              Email
            </label>
            <input
              type="email"
              name="email"
              required
              value={formData.email}
              onChange={handleChange}
              placeholder="you@domain.com"
              className="w-full px-3.5 py-2.2 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-[#171513] placeholder-[#a8a29e] focus:outline-none focus:border-[#171513] text-sm font-medium transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#70685e] mb-1">
              Password
            </label>
            <input
              type="password"
              name="password"
              required
              value={formData.password}
              onChange={handleChange}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.2 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-[#171513] placeholder-[#a8a29e] focus:outline-none focus:border-[#171513] text-sm font-medium transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#70685e] mb-1">
              Confirm Password
            </label>
            <input
              type="password"
              name="password_confirm"
              required
              value={formData.password_confirm}
              onChange={handleChange}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.2 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-[#171513] placeholder-[#a8a29e] focus:outline-none focus:border-[#171513] text-sm font-medium transition-colors"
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
                <span>Register</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-[#e6dfd3] text-center text-xs text-[#70685e]">
          Already registered?{' '}
          <Link to="/login" className="text-[#c29d59] font-bold hover:underline">
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};
