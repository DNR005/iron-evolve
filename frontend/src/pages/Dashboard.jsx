import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { dashboardAPI } from '../api/client';
import { useDashboardRealtime } from '../hooks/useDashboardRealtime';
import { useLiveClock } from '../hooks/useLiveClock';
import {
  Flame,
  Dumbbell,
  UtensilsCrossed,
  Droplets,
  ArrowRight,
  CheckCircle2,
  Clock,
  Sparkles,
  Zap,
  Activity,
  Trophy,
  Lock
} from 'lucide-react';

export const Dashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saveDayLoading, setSaveDayLoading] = useState(false);
  const [saveDayResult, setSaveDayResult] = useState(null);
  const [recentPR, setRecentPR] = useState(null);
  const navigate = useNavigate();
  const liveClock = useLiveClock();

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

  // Live WebSocket Dashboard Real-Time Synchronization
  useDashboardRealtime({
    onMetricsUpdated: () => {
      fetchDashboard();
    },
    onPRAchieved: (prData) => {
      setRecentPR(prData);
      fetchDashboard();
      setTimeout(() => setRecentPR(null), 8000);
    },
    onSessionCompleted: () => {
      fetchDashboard();
    },
    onScheduleChanged: () => {
      fetchDashboard();
    },
  });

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
      <div className="min-h-[50vh] flex items-center justify-center">
        <div className="animate-spin w-6 h-6 border-2 border-[#171513] border-t-transparent rounded-full" />
      </div>
    );
  }

  const m = data?.metrics || {};
  const mission = data?.today_mission;
  const nextAction = data?.next_best_action;

  const calPct = m.calories?.target ? Math.min(100, Math.round((m.calories.consumed / m.calories.target) * 100)) : 0;
  const pPct = m.protein?.target ? Math.min(100, Math.round((m.protein.consumed / m.protein.target) * 100)) : 0;
  const waterPct = m.water?.target ? Math.min(100, Math.round((m.water.consumed / m.water.target) * 100)) : 0;

  return (
    <div className="space-y-6 font-sans">
      {/* Top Banner / Status Overview */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-[#ffffff] border border-[#e6dfd3] shadow-xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-[#c29d59] animate-pulse" />
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#70685e]">
              Live Command Center
            </span>
            <span className="text-[10px] font-bold text-[#801426]">• {liveClock.formattedDate}</span>
          </div>
          <h1 className="text-2xl font-extrabold text-[#171513] tracking-tight">
            {liveClock.greeting}, {data?.athlete_name || 'Athlete'}
          </h1>
          <p className="text-xs text-[#70685e] italic mt-0.5 flex items-center gap-1.5 font-medium">
            <Clock className="w-3.5 h-3.5 text-[#801426]" />
            <span>It is {liveClock.dayName} at {liveClock.formattedTime}</span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2.5 rounded-xl bg-[#f5f0e6] border border-[#e6dfd3] text-center min-w-[100px]">
            <span className="text-[10px] font-extrabold uppercase text-[#70685e] block">Streak</span>
            <span className="text-base font-extrabold text-[#171513] flex items-center justify-center gap-1">
              <Flame className="w-4 h-4 text-[#c29d59]" /> {m.streak_days || 0}d
            </span>
          </div>
          <div className="px-4 py-2.5 rounded-xl bg-[#f5f0e6] border border-[#e6dfd3] text-center min-w-[100px]">
            <span className="text-[10px] font-extrabold uppercase text-[#70685e] block">This Week</span>
            <span className="text-base font-extrabold text-[#171513]">
              {m.workouts_completed_this_week || 0} Done
            </span>
          </div>
        </div>
      </div>

      {/* Real-Time Personal Record Achievement Ticker */}
      {recentPR && (
        <div className="p-4 rounded-2xl bg-[#f5f0e6] border border-[#c29d59] shadow-xs flex items-center justify-between transition-all duration-300">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#171513] flex items-center justify-center text-[#c29d59]">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-[#c29d59]">
                  Live Personal Record
                </span>
                <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded bg-[#ffffff] border border-[#e6dfd3] text-[#171513]">
                  {recentPR.pr_type === 'ESTIMATED_1RM' ? 'Est. 1RM' : 'Max Weight'}
                </span>
              </div>
              <h4 className="text-sm font-extrabold text-[#171513] mt-0.5">
                {recentPR.exercise_name || 'Exercise'}: {recentPR.value} kg
              </h4>
            </div>
          </div>
          <div className="text-right">
            <span className="text-xs font-black text-[#171513]">
              +{recentPR.increase_kg || 0} kg
            </span>
            <span className="text-[10px] text-[#70685e] block italic">Verified PR</span>
          </div>
        </div>
      )}

      {/* Hero Cards: Today's Mission & Action */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Today's Mission Card */}
        <div className="lg:col-span-7 p-6 rounded-2xl bg-[#ffffff] border border-[#e6dfd3] shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-extrabold tracking-widest text-[#70685e] uppercase flex items-center gap-1.5">
                <Dumbbell className="w-3.5 h-3.5 text-[#801426]" /> Today's Mission
              </span>
              {mission?.is_completed ? (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#f0fdf4] border border-[#bbf7d0] text-emerald-800 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Completed
                </span>
              ) : (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#fcf2f4] border border-[#f3cbd2] text-[#801426] flex items-center gap-1">
                  <Clock className="w-3 h-3 text-[#801426]" /> Ready
                </span>
              )}
            </div>

            {mission ? (
              <>
                <div className="flex items-baseline justify-between mb-1">
                  <h3 className="text-xl font-extrabold text-[#171513]">{mission.day_name}</h3>
                  <span className="text-xs font-bold text-[#70685e]">~{mission.duration_minutes} Mins</span>
                </div>
                <p className="text-xs text-[#70685e] italic mb-3">Focus: {mission.target_focus}</p>

                {mission.is_compounded && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-[10px] font-black uppercase tracking-wider mb-4">
                    <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                    <span>Compounded Catch-Up: +{mission.catchup_exercises?.length || 2} Rollover Movements Active</span>
                  </div>
                )}

                {/* Exercises Snapshot */}
                <div className="grid grid-cols-2 gap-2 mb-6">
                  {(() => {
                    const uniqueExercises = [];
                    const seenNames = new Set();
                    for (const ex of (mission.exercises || [])) {
                      if (!seenNames.has(ex.name)) {
                        seenNames.add(ex.name);
                        uniqueExercises.push(ex);
                      }
                    }
                    return uniqueExercises.slice(0, 4).map((ex, idx) => (
                      <div key={idx} className="p-2.5 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] text-xs">
                        <div className="font-extrabold text-[#171513] truncate">{ex.name}</div>
                        <div className="text-[10px] text-[#70685e] mt-0.5 italic">
                          {ex.sets} sets × {ex.reps}
                        </div>
                      </div>
                    ));
                  })()}
                </div>
              </>
            ) : (
              <div className="py-8 text-center text-xs text-[#70685e] italic">
                Rest Day scheduled. Focus on hydration, stretching, and recovery.
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            {mission?.is_completed ? (
              <Link
                to="/evolve"
                className="flex-1 py-3 px-4 rounded-xl bg-[#f5f0e6] hover:bg-[#e6dfd3] border border-[#e6dfd3] text-[#171513] font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Today's Workout Complete • View Progress</span>
              </Link>
            ) : (
              <Link
                to="/train"
                className="flex-1 py-3 px-4 rounded-xl bg-[#801426] hover:bg-[#630c1c] text-[#ffffff] font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer"
              >
                <span>{mission?.is_compounded ? 'Start Catch-Up Workout' : 'Start Workout'}</span>
                <ArrowRight className="w-4 h-4 text-[#ffffff]" />
              </Link>
            )}
            <Link
              to="/forge-ai"
              className="py-3 px-4 rounded-xl bg-[#f5f0e6] hover:bg-[#e6dfd3] border border-[#e6dfd3] text-[#171513] text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#c29d59]" />
              <span>Ask Coach</span>
            </Link>
          </div>
        </div>

        {/* Priority Focus Card */}
        <div className="lg:col-span-5 p-6 rounded-2xl bg-[#f5f0e6] border border-[#e6dfd3] shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-extrabold tracking-widest text-[#70685e] uppercase flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#801426]" /> Priority Directive
              </span>
              <span className="text-[9px] font-extrabold uppercase px-2 py-0.5 rounded bg-[#fcf2f4] border border-[#f3cbd2] text-[#801426]">
                {nextAction?.priority || 'NORMAL'}
              </span>
            </div>
            <h3 className="text-base font-extrabold text-[#171513] mb-1.5">{nextAction?.title}</h3>
            <p className="text-xs text-[#70685e] leading-relaxed italic mb-6">{nextAction?.description}</p>
          </div>

          <Link
            to={nextAction?.action_route || '/train'}
            className="w-full py-2.5 px-4 rounded-xl bg-[#ffffff] border border-[#e6dfd3] hover:border-[#801426] text-[#171513] font-bold text-xs flex items-center justify-center gap-2 shadow-2xs transition-all cursor-pointer"
          >
            <span>{nextAction?.action_label === 'Start Workout' ? 'View Schedule' : (nextAction?.action_label || 'Execute Directive')}</span>
            <ArrowRight className="w-4 h-4 text-[#801426]" />
          </Link>
        </div>
      </div>

      {/* Fuel Summary Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Calories */}
        <div className="p-5 rounded-2xl bg-[#ffffff] border border-[#e6dfd3] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase text-[#70685e]">Energy Target</span>
            <Flame className="w-4 h-4 text-[#c29d59]" />
          </div>
          <div>
            <div className="text-2xl font-extrabold text-[#171513]">
              {m.calories?.consumed || 0} <span className="text-xs font-medium text-[#70685e]">/ {m.calories?.target || 2400} kcal</span>
            </div>
            <div className="w-full bg-[#f5f0e6] h-1.5 rounded-full mt-2.5 overflow-hidden">
              <div className="bg-[#171513] h-full rounded-full transition-all" style={{ width: `${calPct}%` }} />
            </div>
          </div>
          <div className="text-[11px] text-[#70685e] mt-2 flex justify-between font-bold">
            <span>{calPct}% consumed</span>
            <span>{Math.max(0, (m.calories?.target || 2400) - (m.calories?.consumed || 0))} kcal remaining</span>
          </div>
        </div>

        {/* Protein */}
        <div className="p-5 rounded-2xl bg-[#ffffff] border border-[#e6dfd3] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase text-[#70685e]">Protein Intake</span>
            <UtensilsCrossed className="w-4 h-4 text-[#801426]" />
          </div>
          <div>
            <div className="text-2xl font-extrabold text-[#171513]">
              {m.protein?.consumed || 0} <span className="text-xs font-medium text-[#70685e]">/ {m.protein?.target || 160}g</span>
            </div>
            <div className="w-full bg-[#f5f0e6] h-1.5 rounded-full mt-2.5 overflow-hidden">
              <div className="bg-[#801426] h-full rounded-full transition-all" style={{ width: `${pPct}%` }} />
            </div>
          </div>
          <div className="text-[11px] text-[#70685e] mt-2 flex justify-between font-bold">
            <span>{pPct}% fulfilled</span>
            <span>{Math.max(0, (m.protein?.target || 160) - (m.protein?.consumed || 0))}g needed</span>
          </div>
        </div>

        {/* Hydration */}
        <div className="p-5 rounded-2xl bg-[#ffffff] border border-[#e6dfd3] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase text-[#70685e]">Hydration</span>
            <Droplets className="w-4 h-4 text-[#0284c7]" />
          </div>
          <div>
            <div className="text-2xl font-extrabold text-[#171513]">
              {m.water?.consumed || 0} <span className="text-xs font-medium text-[#70685e]">/ {m.water?.target || 3500} ml</span>
            </div>
            <div className="w-full bg-[#f5f0e6] h-1.5 rounded-full mt-2.5 overflow-hidden">
              <div className="bg-[#0284c7] h-full rounded-full transition-all" style={{ width: `${waterPct}%` }} />
            </div>
          </div>
          <div className="text-[11px] text-[#70685e] mt-2 flex justify-between font-bold">
            <span>{waterPct}% logged</span>
            <span>{Math.max(0, (m.water?.target || 3500) - (m.water?.consumed || 0))} ml left</span>
          </div>
        </div>
      </div>
    </div>
  );
};
