import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { dashboardAPI } from '../api/client';
import MuscleHeatmap from '../components/MuscleHeatmap';
import {
  Flame,
  Dumbbell,
  UtensilsCrossed,
  Droplets,
  Zap,
  ArrowRight,
  CheckCircle2,
  Clock,
  TrendingUp,
  AlertTriangle,
  Sparkles,
  RefreshCw,
  ShieldCheck
} from 'lucide-react';

export const Dashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saveDayLoading, setSaveDayLoading] = useState(false);
  const [saveDayResult, setSaveDayResult] = useState(null);
  const [timeframe, setTimeframe] = useState('Month');
  const navigate = useNavigate();

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const res = await dashboardAPI.getDashboardData();
      setData(res.data);
    } catch (err) {
      console.error('Error fetching dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleSaveMyDay = async (scenario) => {
    setSaveDayLoading(true);
    try {
      const res = await dashboardAPI.saveMyDay(scenario);
      setSaveDayResult(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setSaveDayLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-3 border-red-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-mono uppercase tracking-wider text-zinc-400">Loading Command Center...</span>
        </div>
      </div>
    );
  }

  const m = data?.metrics || {};
  const mission = data?.today_mission;
  const nextAction = data?.next_best_action;
  const body = data?.body_status;

  const calPct = m.calories?.target ? Math.min(100, Math.round((m.calories.consumed / m.calories.target) * 100)) : 0;
  const pPct = m.protein?.target ? Math.min(100, Math.round((m.protein.consumed / m.protein.target) * 100)) : 0;
  const waterPct = m.water?.target ? Math.min(100, Math.round((m.water.consumed / m.water.target) * 100)) : 0;

  return (
    <div className="space-y-6">
      {/* Top Banner / Greeting */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-[#121622] via-[#0f131d] to-[#0a0d15] border border-[#1e2638] shadow-lg">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            <span className="text-xs font-mono uppercase tracking-wider text-red-400 font-bold">
              Iron Forge Command Center
            </span>
          </div>
          <h1 className="text-2xl font-bold font-mono text-white">{data?.greeting}</h1>
          <p className="text-xs text-zinc-400 mt-1">{data?.today_date}</p>
        </div>

        <div className="flex items-center gap-4">
          <div className="px-4 py-2 rounded-xl bg-[#141b29] border border-[#232d44] text-center">
            <span className="text-[10px] font-mono uppercase text-zinc-400 block">Streak</span>
            <span className="text-base font-bold text-red-400 font-mono flex items-center justify-center gap-1">
              <Flame className="w-4 h-4 text-red-500 fill-red-500" /> {m.streak_days || 0} Days
            </span>
          </div>
          <div className="px-4 py-2 rounded-xl bg-[#141b29] border border-[#232d44] text-center">
            <span className="text-[10px] font-mono uppercase text-zinc-400 block">Workouts This Wk</span>
            <span className="text-base font-bold text-white font-mono">
              {m.workouts_completed_this_week || 0}
            </span>
          </div>
        </div>
      </div>

      {/* Hero Grid: Next Best Action & Today's Mission */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Next Best Action Card (Prioritization Engine) */}
        <div className="lg:col-span-5 p-6 rounded-2xl bg-gradient-to-br from-[#161a29] to-[#0e121c] border border-red-900/40 relative overflow-hidden shadow-xl flex flex-col justify-between">
          <div className="absolute top-0 right-0 w-32 h-32 bg-red-600/10 blur-2xl rounded-full pointer-events-none" />

          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-mono tracking-widest text-red-400 uppercase font-bold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Next Best Action
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-red-950/60 border border-red-800/40 text-red-300 font-semibold">
                {nextAction?.priority} PRIORITY
              </span>
            </div>
            <h3 className="text-lg font-bold text-white mb-2">{nextAction?.title}</h3>
            <p className="text-xs text-zinc-300 leading-relaxed mb-6">{nextAction?.description}</p>
          </div>

          <Link
            to={nextAction?.action_route || '/train'}
            className="w-full py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-lg shadow-red-950/40 transition-all cursor-pointer"
          >
            <span>{nextAction?.action_label || 'Execute Action'}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Today's Mission Card */}
        <div className="lg:col-span-7 p-6 rounded-2xl bg-[#0e131d] border border-[#1e2638] shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-mono tracking-widest text-zinc-400 uppercase font-bold flex items-center gap-1.5">
                <Dumbbell className="w-3.5 h-3.5 text-red-500" /> Today's Mission
              </span>
              {mission?.is_completed ? (
                <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-950/50 border border-emerald-800/60 text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Completed
                </span>
              ) : (
                <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-amber-950/40 border border-amber-800/50 text-amber-300 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Pending
                </span>
              )}
            </div>

            {mission ? (
              <>
                <div className="flex items-baseline justify-between mb-2">
                  <h3 className="text-xl font-bold font-mono text-white">{mission.day_name}</h3>
                  <span className="text-xs font-mono text-zinc-400">~{mission.duration_minutes} Mins</span>
                </div>
                <p className="text-xs text-zinc-400 mb-4">Target Focus: {mission.target_focus}</p>

                {/* Exercises Snapshot */}
                <div className="grid grid-cols-2 gap-2 mb-6">
                  {mission.exercises?.map((ex, idx) => (
                    <div key={idx} className="p-2.5 rounded-xl bg-[#141a27] border border-[#212b40] text-xs">
                      <div className="font-semibold text-white truncate">{ex.name}</div>
                      <div className="text-[10px] font-mono text-zinc-400 mt-0.5">
                        {ex.sets} sets × {ex.reps} ({ex.muscle})
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="py-8 text-center text-xs text-zinc-400">
                Rest Day scheduled. Focus on active recovery and protein timing.
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/train"
              className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-lg shadow-red-950/30 transition-all cursor-pointer"
            >
              <span>{mission?.is_completed ? 'Review Session Log' : 'Start Today\'s Workout'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/forge-ai"
              className="py-2.5 px-4 rounded-xl bg-[#141a27] hover:bg-[#1a2233] border border-[#242f47] text-zinc-200 text-xs font-mono flex items-center gap-1.5 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              <span>Modify via AI</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Fuel & Body Composition Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Calories */}
        <div className="p-5 rounded-2xl bg-[#0e131d] border border-[#1e2638] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-mono uppercase text-zinc-400">Energy Target</span>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <div>
            <div className="text-2xl font-bold font-mono text-white">
              {m.calories?.consumed || 0} <span className="text-xs font-normal text-zinc-400">/ {m.calories?.target || 2400} kcal</span>
            </div>
            <div className="w-full bg-[#182030] h-1.5 rounded-full mt-2.5 overflow-hidden">
              <div className="bg-amber-500 h-full rounded-full transition-all" style={{ width: `${calPct}%` }} />
            </div>
          </div>
          <div className="text-[11px] text-zinc-400 mt-2 flex justify-between font-mono">
            <span>{calPct}% fulfilled</span>
            <span>{Math.max(0, (m.calories?.target || 2400) - (m.calories?.consumed || 0))} kcal left</span>
          </div>
        </div>

        {/* Protein */}
        <div className="p-5 rounded-2xl bg-[#0e131d] border border-[#1e2638] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-mono uppercase text-zinc-400">Daily Protein</span>
            <UtensilsCrossed className="w-4 h-4 text-red-500" />
          </div>
          <div>
            <div className="text-2xl font-bold font-mono text-white">
              {m.protein?.consumed || 0} <span className="text-xs font-normal text-zinc-400">/ {m.protein?.target || 160}g</span>
            </div>
            <div className="w-full bg-[#182030] h-1.5 rounded-full mt-2.5 overflow-hidden">
              <div className="bg-red-500 h-full rounded-full transition-all" style={{ width: `${pPct}%` }} />
            </div>
          </div>
          <div className="text-[11px] text-zinc-400 mt-2 flex justify-between font-mono">
            <span>{pPct}% fulfilled</span>
            <span>{Math.max(0, (m.protein?.target || 160) - (m.protein?.consumed || 0))}g left</span>
          </div>
        </div>

        {/* Water */}
        <div className="p-5 rounded-2xl bg-[#0e131d] border border-[#1e2638] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-mono uppercase text-zinc-400">Hydration</span>
            <Droplets className="w-4 h-4 text-blue-400" />
          </div>
          <div>
            <div className="text-2xl font-bold font-mono text-white">
              {m.water?.consumed || 0} <span className="text-xs font-normal text-zinc-400">/ {m.water?.target || 3500} ml</span>
            </div>
            <div className="w-full bg-[#182030] h-1.5 rounded-full mt-2.5 overflow-hidden">
              <div className="bg-blue-500 h-full rounded-full transition-all" style={{ width: `${waterPct}%` }} />
            </div>
          </div>
          <div className="text-[11px] text-zinc-400 mt-2 flex justify-between font-mono">
            <span>{waterPct}% logged</span>
            <span>{Math.max(0, (m.water?.target || 3500) - (m.water?.consumed || 0))} ml left</span>
          </div>
        </div>

        {/* Body Status */}
        <div className="p-5 rounded-2xl bg-[#0e131d] border border-[#1e2638] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-mono uppercase text-zinc-400">Body Status</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div>
            <div className="text-2xl font-bold font-mono text-white">
              {body?.weight ? `${body.weight} kg` : 'N/A'}
            </div>
            <div className="text-xs text-zinc-400 font-mono mt-1">
              {body?.pbf ? `${body.pbf}% PBF` : 'PBF --'} • {body?.smm ? `${body.smm}kg SMM` : 'SMM --'}
            </div>
          </div>
          <Link
            to="/evolve"
            className="text-[11px] text-red-400 hover:text-red-300 font-mono flex items-center justify-between mt-2 pt-2 border-t border-[#1d2638]"
          >
            <span>Scan History</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>

      {/* Interactive Muscle Heatmap & Statistics (Gym Stats reference) */}
      <MuscleHeatmap
        activeTimeframe={timeframe}
        onTimeframeChange={setTimeframe}
        userLevel="Bronze"
        totalWeight={timeframe === 'Week' ? '2,450 kg' : timeframe === 'Month' ? '8,998 kg' : timeframe === 'Year' ? '72,400 kg' : '108,500 kg'}
        totalWorkouts={timeframe === 'Week' ? 3 : timeframe === 'Month' ? 12 : timeframe === 'Year' ? 96 : 142}
        totalTime={timeframe === 'Week' ? '135 min' : timeframe === 'Month' ? '540 min' : timeframe === 'Year' ? '4,320 min' : '6,400 min'}
      />

      {/* Save My Day Quick Adaptation Engine */}
      <div className="p-6 rounded-2xl bg-[#0e131d] border border-[#1e2638] shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-bold font-mono uppercase text-white tracking-wider">
              Save My Day — Immediate Adaptation
            </h3>
          </div>
          <span className="text-xs text-zinc-400">
            Life happens. Click an issue to instantly adapt today's plan:
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
          {[
            { id: 'missed_workout', label: 'Missed Workout' },
            { id: 'limited_time', label: 'Only 20 Mins' },
            { id: 'no_gym_access', label: 'No Gym / Travel' },
            { id: 'low_energy', label: 'Low Energy / Tired' },
            { id: 'diet_disruption', label: 'Diet Disrupted' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => handleSaveMyDay(item.id)}
              disabled={saveDayLoading}
              className="py-2.5 px-3 rounded-xl bg-[#141a27] hover:bg-[#1a2336] border border-[#232c42] text-xs font-mono text-zinc-300 hover:text-white transition-all text-center cursor-pointer disabled:opacity-50"
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Save My Day Output Box */}
        {saveDayResult && (
          <div className="mt-4 p-4 rounded-xl bg-gradient-to-r from-red-950/30 to-[#141b29] border border-red-800/40 text-xs">
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold text-red-400 font-mono uppercase">{saveDayResult.title}</span>
              <span className="font-mono text-[10px] text-emerald-400 bg-emerald-950/50 border border-emerald-800/40 px-2 py-0.5 rounded">
                {saveDayResult.action}
              </span>
            </div>
            <p className="text-zinc-300 leading-relaxed">{saveDayResult.advice}</p>
          </div>
        )}
      </div>
    </div>
  );
};
