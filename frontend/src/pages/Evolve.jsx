import React, { useState, useEffect } from 'react';
import { evolveAPI, inbodyAPI } from '../api/client';
import {
  TrendingUp,
  Activity,
  Plus,
  Scale,
  Calendar,
  Layers,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Flame,
  Dumbbell
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from 'recharts';

export const Evolve = () => {
  const [overview, setOverview] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  // Scan Comparison State
  const [scanAId, setScanAId] = useState('');
  const [scanBId, setScanBId] = useState('');
  const [comparisonResult, setComparisonResult] = useState(null);
  const [inbodyScans, setInbodyScans] = useState([]);

  // Log Measurement Modal
  const [showLogModal, setShowLogModal] = useState(false);
  const [logForm, setLogForm] = useState({
    date: new Date().toISOString().split('T')[0],
    weight: 80.0,
    body_fat_percentage: 18.0,
    skeletal_muscle_mass: 35.0,
    waist_cm: 82.0,
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [ovRes, histRes, scansRes] = await Promise.all([
        evolveAPI.getOverview(),
        evolveAPI.getHistory(),
        inbodyAPI.getHistory(),
      ]);
      setOverview(ovRes.data);
      setHistory(histRes.data);
      setInbodyScans(scansRes.data);

      if (scansRes.data.length >= 2) {
        setScanAId(scansRes.data[scansRes.data.length - 1].id);
        setScanBId(scansRes.data[0].id);
        const compRes = await evolveAPI.compareScans(
          scansRes.data[scansRes.data.length - 1].measurement?.id,
          scansRes.data[0].measurement?.id
        );
        setComparisonResult(compRes.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCompare = async () => {
    try {
      const res = await evolveAPI.compareScans(scanAId, scanBId);
      setComparisonResult(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogMeasurement = async (e) => {
    e.preventDefault();
    try {
      await evolveAPI.logMeasurement(logForm);
      setShowLogModal(false);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-3 border-red-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-mono uppercase tracking-wider text-zinc-400">Loading Evolution Engine...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-[#121622] via-[#0f131d] to-[#0a0d15] border border-[#1e2638] flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp className="w-4 h-4 text-red-500" />
            <span className="text-xs font-mono uppercase tracking-wider text-red-400 font-bold">
              Long-Term Body Transformation Matrix
            </span>
          </div>
          <h1 className="text-2xl font-bold font-mono text-white">Evolve Tracking</h1>
          <p className="text-xs text-zinc-400 mt-1">Multi-scan longitudinal comparison and compositional trajectory</p>
        </div>

        <button
          onClick={() => setShowLogModal(true)}
          className="py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-xs flex items-center gap-2 shadow-lg shadow-red-950/40 cursor-pointer self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Log Progress Metric</span>
        </button>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-[#0e131d] border border-[#1e2638]">
          <span className="text-xs font-mono uppercase text-zinc-400 block mb-1">Bodyweight Delta</span>
          <div className="text-2xl font-bold font-mono text-white">
            {overview?.current_weight || 0} kg
          </div>
          <div className={`text-xs font-mono mt-1 ${overview?.weight_delta <= 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
            {overview?.weight_delta > 0 ? `+${overview.weight_delta}` : overview?.weight_delta} kg overall
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#0e131d] border border-[#1e2638]">
          <span className="text-xs font-mono uppercase text-zinc-400 block mb-1">Muscle Mass Shift</span>
          <div className="text-2xl font-bold font-mono text-white">
            {overview?.current_smm ? `${overview.current_smm} kg` : 'N/A'}
          </div>
          <div className={`text-xs font-mono mt-1 ${overview?.smm_delta >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {overview?.smm_delta > 0 ? `+${overview.smm_delta}` : overview?.smm_delta} kg SMM
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#0e131d] border border-[#1e2638]">
          <span className="text-xs font-mono uppercase text-zinc-400 block mb-1">Body Fat Delta</span>
          <div className="text-2xl font-bold font-mono text-white">
            {overview?.current_pbf ? `${overview.current_pbf}%` : 'N/A'}
          </div>
          <div className={`text-xs font-mono mt-1 ${overview?.pbf_delta <= 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
            {overview?.pbf_delta > 0 ? `+${overview.pbf_delta}` : overview?.pbf_delta}% PBF
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#0e131d] border border-[#1e2638]">
          <span className="text-xs font-mono uppercase text-zinc-400 block mb-1">Training Consistency</span>
          <div className="text-2xl font-bold font-mono text-white">
            {overview?.consistency_percentage || 0}%
          </div>
          <div className="text-xs font-mono text-zinc-400 mt-1">
            {overview?.workouts_last_30_days || 0} sessions past 30 days
          </div>
        </div>
      </div>

      {/* Longitudinal Recharts Trend Chart */}
      <div className="p-6 rounded-2xl bg-[#0e131d] border border-[#1e2638] shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold font-mono text-white">Body Composition Chronology</h2>
            <p className="text-xs text-zinc-400">Tracking Weight (kg), Muscle Mass (kg), and Body Fat (%)</p>
          </div>
        </div>

        <div className="h-72 w-full">
          {history.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={history} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f283d" />
                <XAxis dataKey="date" stroke="#64748b" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f1422', borderColor: '#242f47', borderRadius: '12px', fontSize: '11px' }}
                  labelStyle={{ color: '#ffffff', fontWeight: 'bold' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Line type="monotone" dataKey="weight" name="Weight (kg)" stroke="#ef4444" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="skeletal_muscle_mass" name="Muscle Mass (kg)" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="body_fat_percentage" name="Body Fat (%)" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-zinc-400 font-mono">
              Log at least 2 measurements or scans to plot longitudinal curves.
            </div>
          )}
        </div>
      </div>

      {/* InBody Scan Comparative Engine */}
      <div className="p-6 rounded-2xl bg-[#0e131d] border border-[#1e2638] shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <h2 className="text-base font-bold font-mono text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-red-500" /> InBody Scan Comparator
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">Objective physiological delta analysis between two distinct scans</p>
          </div>

          {inbodyScans.length >= 2 && (
            <div className="flex items-center gap-2">
              <select
                value={scanAId}
                onChange={(e) => setScanAId(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
              >
                {inbodyScans.map((s) => (
                  <option key={s.id} value={s.measurement?.id || s.id}>
                    Scan {s.scan_date} ({s.measurement?.weight || '--'}kg)
                  </option>
                ))}
              </select>

              <span className="text-xs text-zinc-500 font-mono">vs</span>

              <select
                value={scanBId}
                onChange={(e) => setScanBId(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
              >
                {inbodyScans.map((s) => (
                  <option key={s.id} value={s.measurement?.id || s.id}>
                    Scan {s.scan_date} ({s.measurement?.weight || '--'}kg)
                  </option>
                ))}
              </select>

              <button
                onClick={handleCompare}
                className="py-1.5 px-3 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-mono cursor-pointer"
              >
                Compare
              </button>
            </div>
          )}
        </div>

        {comparisonResult ? (
          <div className="space-y-4">
            {/* Interpretation Banner */}
            <div className="p-4 rounded-xl bg-gradient-to-r from-red-950/30 to-[#141b29] border border-red-800/40 text-xs">
              <span className="text-[10px] font-mono uppercase text-red-400 font-bold block mb-1">
                Comparative Insight
              </span>
              <p className="text-white font-medium leading-relaxed">{comparisonResult.interpretation}</p>
            </div>

            {/* Delta Table */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
              <div className="p-3.5 rounded-xl bg-[#131926] border border-[#1f283d]">
                <span className="text-[10px] text-zinc-400 block uppercase">Weight Change</span>
                <span className={`text-lg font-bold block mt-1 ${comparisonResult.delta?.weight_kg <= 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {comparisonResult.delta?.weight_kg > 0 ? `+${comparisonResult.delta?.weight_kg}` : comparisonResult.delta?.weight_kg} kg
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-[#131926] border border-[#1f283d]">
                <span className="text-[10px] text-zinc-400 block uppercase">Muscle Mass Shift</span>
                <span className={`text-lg font-bold block mt-1 ${comparisonResult.delta?.skeletal_muscle_mass_kg >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {comparisonResult.delta?.skeletal_muscle_mass_kg > 0 ? `+${comparisonResult.delta?.skeletal_muscle_mass_kg}` : comparisonResult.delta?.skeletal_muscle_mass_kg} kg
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-[#131926] border border-[#1f283d]">
                <span className="text-[10px] text-zinc-400 block uppercase">Fat Mass Delta</span>
                <span className={`text-lg font-bold block mt-1 ${comparisonResult.delta?.body_fat_mass_kg <= 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {comparisonResult.delta?.body_fat_mass_kg > 0 ? `+${comparisonResult.delta?.body_fat_mass_kg}` : comparisonResult.delta?.body_fat_mass_kg} kg
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-[#131926] border border-[#1f283d]">
                <span className="text-[10px] text-zinc-400 block uppercase">Visceral Fat Level</span>
                <span className={`text-lg font-bold block mt-1 ${comparisonResult.delta?.visceral_fat_level <= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {comparisonResult.delta?.visceral_fat_level > 0 ? `+${comparisonResult.delta?.visceral_fat_level}` : comparisonResult.delta?.visceral_fat_level} levels
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-6 text-center text-xs text-zinc-400 font-mono bg-[#121724] rounded-xl border border-[#1e273b]">
            Upload or confirm multiple InBody reports to unlock side-by-side scan delta analysis.
          </div>
        )}
      </div>

      {/* Log Measurement Modal */}
      {showLogModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#0e131d] border border-[#232c42] rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#212b40]">
              <h3 className="text-base font-bold text-white font-mono">Log Progress Measurement</h3>
              <button onClick={() => setShowLogModal(false)} className="text-zinc-400 hover:text-white font-mono text-sm">✕</button>
            </div>

            <form onSubmit={handleLogMeasurement} className="space-y-3">
              <div>
                <label className="text-[10px] font-mono uppercase text-zinc-400 block mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={logForm.date}
                  onChange={(e) => setLogForm({ ...logForm, date: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-mono uppercase text-zinc-400 block mb-1">Weight (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={logForm.weight}
                    onChange={(e) => setLogForm({ ...logForm, weight: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-lg bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-zinc-400 block mb-1">Body Fat (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={logForm.body_fat_percentage}
                    onChange={(e) => setLogForm({ ...logForm, body_fat_percentage: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-lg bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-mono uppercase text-zinc-400 block mb-1">Muscle Mass (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={logForm.skeletal_muscle_mass}
                    onChange={(e) => setLogForm({ ...logForm, skeletal_muscle_mass: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-lg bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-zinc-400 block mb-1">Waist (cm)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={logForm.waist_cm}
                    onChange={(e) => setLogForm({ ...logForm, waist_cm: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-lg bg-[#141a27] border border-[#232c42] text-white text-xs font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowLogModal(false)}
                  className="py-2 px-4 rounded-lg bg-[#141a27] text-zinc-300 text-xs font-mono"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2 px-5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-semibold text-xs font-mono"
                >
                  Save Measurement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
