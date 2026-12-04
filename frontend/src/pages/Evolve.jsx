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
  ChevronDown,
  ChevronUp,
  Dumbbell,
  Flame,
  Award,
  Clock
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
  const [expandedSessionId, setExpandedSessionId] = useState(null);

  // Scan Comparison State
  const [scanAId, setScanAId] = useState('');
  const [scanBId, setScanBId] = useState('');
  const [comparisonResult, setComparisonResult] = useState(null);
  const [inbodyScans, setInbodyScans] = useState([]);

  // Log Measurement Modal
  const [showLogModal, setShowLogModal] = useState(false);
  const [logForm, setLogForm] = useState({
    date: new Date().toISOString().split('T')[0],
    weight: 78.0,
    body_fat_percentage: 16.0,
    skeletal_muscle_mass: 36.0,
    waist_cm: 80.0,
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
      setHistory(histRes.data || []);
      setInbodyScans(scansRes.data || []);

      if (scansRes.data && scansRes.data.length >= 2) {
        setScanAId(scansRes.data[scansRes.data.length - 1].id);
        setScanBId(scansRes.data[0].id);
        const compRes = await evolveAPI.compareScans(
          scansRes.data[scansRes.data.length - 1].measurement?.id,
          scansRes.data[0].measurement?.id
        );
        setComparisonResult(compRes.data);
      }
    } catch (err) {
      console.error('Failed to load evolution data:', err);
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
      <div className="min-h-[50vh] flex items-center justify-center font-sans">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-[#801426] border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-bold uppercase tracking-wider text-[#70685e]">Loading Progress Hub...</span>
        </div>
      </div>
    );
  }

  const completedLogs = overview?.completed_workouts || [];

  return (
    <div className="space-y-6 max-w-6xl mx-auto font-sans">
      {/* Header Banner */}
      <div className="p-6 rounded-2xl bg-[#ffffff] border border-[#e6dfd3] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#801426] flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5" /> Performance & Evolution
            </span>
          </div>
          <h1 className="text-2xl font-black text-[#171513]">Progress Hub</h1>
          <p className="text-xs text-[#70685e] italic mt-0.5">Authoritative performance tracking, body metrics, and training logs</p>
        </div>

        <button
          onClick={() => setShowLogModal(true)}
          className="py-2.5 px-4 rounded-xl bg-[#801426] hover:bg-[#630c1c] text-[#ffffff] font-bold text-xs flex items-center gap-2 shadow-xs cursor-pointer active:scale-[0.98] transition-all self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Log Metrics</span>
        </button>
      </div>

      {/* KPI Cards: Workouts, Volume, Reps, Sets */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-[#ffffff] border border-[#e6dfd3] shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#70685e]">Workouts</span>
            <CheckCircle2 className="w-4 h-4 text-[#801426]" />
          </div>
          <div className="text-3xl font-black text-[#171513]">
            {overview?.total_workouts_completed || 0}
          </div>
          <div className="text-xs text-[#70685e] mt-1 font-semibold">
            {overview?.workouts_last_30_days || 0} completed past 30 days
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[#ffffff] border border-[#e6dfd3] shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#70685e]">Volume Lifted</span>
            <Dumbbell className="w-4 h-4 text-[#801426]" />
          </div>
          <div className="text-3xl font-black text-[#171513]">
            {(overview?.total_volume_lifted || 0).toLocaleString()} <span className="text-sm font-bold text-[#70685e]">kg</span>
          </div>
          <div className="text-xs text-[#70685e] mt-1 font-semibold">
            Cumulative tonnage moved
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[#ffffff] border border-[#e6dfd3] shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#70685e]">Total Reps</span>
            <Flame className="w-4 h-4 text-[#801426]" />
          </div>
          <div className="text-3xl font-black text-[#171513]">
            {(overview?.total_reps_completed || 0).toLocaleString()}
          </div>
          <div className="text-xs text-[#70685e] mt-1 font-semibold">
            Across {overview?.total_sets_completed || 0} working sets
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[#ffffff] border border-[#e6dfd3] shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#70685e]">Bodyweight</span>
            <Scale className="w-4 h-4 text-[#801426]" />
          </div>
          <div className="text-3xl font-black text-[#171513]">
            {overview?.current_weight || 75.0} <span className="text-sm font-bold text-[#70685e]">kg</span>
          </div>
          <div className={`text-xs font-bold mt-1 ${overview?.weight_delta <= 0 ? 'text-emerald-700' : 'text-[#801426]'}`}>
            {overview?.weight_delta > 0 ? `+${overview.weight_delta}` : (overview?.weight_delta || 0)} kg delta
          </div>
        </div>
      </div>

      {/* Completed Workouts Log Section */}
      <div className="p-6 rounded-2xl bg-[#ffffff] border border-[#e6dfd3] shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-extrabold text-[#171513]">Completed Workout Sessions</h2>
            <p className="text-xs text-[#70685e] italic">Detailed set-by-set history recorded during training</p>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#fcf2f4] border border-[#f3cbd2] text-[#801426]">
            {completedLogs.length} Logged
          </span>
        </div>

        {completedLogs.length > 0 ? (
          <div className="space-y-3">
            {completedLogs.map((log) => {
              const isExpanded = expandedSessionId === log.session_id;
              return (
                <div key={log.session_id} className="rounded-xl border border-[#e6dfd3] bg-[#fbfaf8] overflow-hidden transition-all">
                  <div
                    onClick={() => setExpandedSessionId(isExpanded ? null : log.session_id)}
                    className="p-4 flex items-center justify-between cursor-pointer hover:bg-[#f5f0e6] transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-[#801426] text-white flex items-center justify-center font-bold text-xs shadow-2xs">
                        <Dumbbell className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-extrabold text-[#171513]">{log.day_name}</span>
                          {log.is_compounded && (
                            <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-200">
                              Compounded Catch-Up
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#70685e] italic">
                          Target Focus: {log.target_focus} • {log.duration_minutes} mins • {new Date(log.completed_at || log.started_at).toLocaleDateString()}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right hidden sm:block">
                        <div className="text-xs font-extrabold text-[#171513]">{log.total_volume_kg.toLocaleString()} kg</div>
                        <div className="text-[10px] text-[#70685e]">{log.total_sets} sets • {log.total_reps} reps</div>
                      </div>
                      {isExpanded ? <ChevronUp className="w-4 h-4 text-[#70685e]" /> : <ChevronDown className="w-4 h-4 text-[#70685e]" />}
                    </div>
                  </div>

                  {/* Expanded Set Details */}
                  {isExpanded && (
                    <div className="p-4 border-t border-[#e6dfd3] bg-[#ffffff] space-y-3">
                      <div className="text-xs font-bold text-[#171513] uppercase tracking-wider">Exercise & Set Breakdown</div>
                      {log.exercises && log.exercises.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {log.exercises.map((ex, exIdx) => (
                            <div key={exIdx} className="p-3 rounded-lg border border-[#e6dfd3] bg-[#fbfaf8]">
                              <div className="flex items-center justify-between mb-2">
                                <span className="font-extrabold text-xs text-[#171513]">{ex.name}</span>
                                <span className="text-[10px] font-semibold text-[#801426] uppercase">{ex.muscle}</span>
                              </div>
                              <div className="space-y-1">
                                {ex.sets.map((st, stIdx) => (
                                  <div key={stIdx} className="flex items-center justify-between text-[11px] text-[#70685e] font-semibold px-2 py-1 rounded bg-[#ffffff] border border-[#e6dfd3]">
                                    <span>Set #{st.set_number}</span>
                                    <span className="font-bold text-[#171513]">{st.weight_kg} kg × {st.reps_completed} reps</span>
                                    <span className="text-[10px] text-emerald-700 font-bold">✓ Logged</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-xs text-[#70685e] italic">No sets recorded for this workout.</div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-8 text-center text-xs text-[#70685e] italic rounded-xl bg-[#fbfaf8] border border-[#e6dfd3]">
            No completed workouts yet. Start today's mission in the Train tab to log your sets.
          </div>
        )}
      </div>

      {/* Longitudinal Recharts Trend Chart */}
      <div className="p-6 rounded-2xl bg-[#ffffff] border border-[#e6dfd3] shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-extrabold text-[#171513]">Body Composition Trajectory</h2>
            <p className="text-xs text-[#70685e] italic">Weight (kg), Muscle Mass (kg), and Body Fat (%)</p>
          </div>
        </div>

        <div className="h-64 w-full">
          {history.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={history} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e6dfd3" />
                <XAxis dataKey="date" stroke="#70685e" tick={{ fontSize: 10, fill: '#70685e' }} />
                <YAxis stroke="#70685e" tick={{ fontSize: 10, fill: '#70685e' }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e6dfd3', borderRadius: '12px', fontSize: '11px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}
                  labelStyle={{ color: '#171513', fontWeight: 'bold' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Line type="monotone" dataKey="weight" name="Weight (kg)" stroke="#801426" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="skeletal_muscle_mass" name="Muscle Mass (kg)" stroke="#16a34a" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="body_fat_percentage" name="Body Fat (%)" stroke="#2563eb" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-[#70685e] italic">
              Log at least 2 measurements or scans to plot progression curves.
            </div>
          )}
        </div>
      </div>

      {/* Log Measurement Modal */}
      {showLogModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#ffffff] border border-[#e6dfd3] rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#e6dfd3]">
              <h3 className="text-base font-extrabold text-[#171513]">Log Progress Measurement</h3>
              <button onClick={() => setShowLogModal(false)} className="text-[#70685e] hover:text-[#171513] font-bold text-sm cursor-pointer">✕</button>
            </div>

            <form onSubmit={handleLogMeasurement} className="space-y-3">
              <div>
                <label className="text-[10px] uppercase font-bold text-[#70685e] block mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={logForm.date}
                  onChange={(e) => setLogForm({ ...logForm, date: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-[#171513] text-xs font-bold focus:outline-none focus:border-[#801426]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] uppercase font-bold text-[#70685e] block mb-1">Weight (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={logForm.weight}
                    onChange={(e) => setLogForm({ ...logForm, weight: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-[#171513] text-xs font-bold focus:outline-none focus:border-[#801426]"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-bold text-[#70685e] block mb-1">Body Fat (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={logForm.body_fat_percentage}
                    onChange={(e) => setLogForm({ ...logForm, body_fat_percentage: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-[#171513] text-xs font-bold focus:outline-none focus:border-[#801426]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] uppercase font-bold text-[#70685e] block mb-1">Muscle Mass (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={logForm.skeletal_muscle_mass}
                    onChange={(e) => setLogForm({ ...logForm, skeletal_muscle_mass: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-[#171513] text-xs font-bold focus:outline-none focus:border-[#801426]"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-bold text-[#70685e] block mb-1">Waist (cm)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={logForm.waist_cm}
                    onChange={(e) => setLogForm({ ...logForm, waist_cm: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-[#171513] text-xs font-bold focus:outline-none focus:border-[#801426]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowLogModal(false)}
                  className="py-2 px-4 rounded-xl border border-[#e6dfd3] text-[#70685e] hover:text-[#171513] text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2 px-5 rounded-xl bg-[#801426] hover:bg-[#630c1c] text-[#ffffff] font-bold text-xs cursor-pointer shadow-xs"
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
