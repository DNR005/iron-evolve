import React, { useState, useEffect } from 'react';
import { trainingAPI } from '../api/client';
import WorkoutPlayer from '../components/WorkoutPlayer';
import RecoveryAnatomyCard from '../components/RecoveryAnatomyCard';
import {
  Dumbbell,
  Play,
  CheckCircle2,
  Clock,
  RotateCcw,
  Sparkles,
  Trophy,
  Flame,
  ArrowRight,
  RefreshCw,
  Plus,
  Check,
  AlertCircle,
  Activity,
  Tv
} from 'lucide-react';

export const Train = () => {
  const [plan, setPlan] = useState(null);
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('player'); // 'player' | 'readiness' | 'routine'
  const [activeSession, setActiveSession] = useState(null);
  const [sessionLogs, setSessionLogs] = useState({}); // { workout_exercise_id: [ { set_num, weight, reps, completed } ] }
  const [restTimer, setRestTimer] = useState(null);
  const [timerRunning, setTimerRunning] = useState(false);
  const [prAlert, setPrAlert] = useState(null);
  const [progressionData, setProgressionData] = useState({});
  const [replaceModal, setReplaceModal] = useState(null); // workout_exercise object
  const [availableExercises, setAvailableExercises] = useState([]);

  const fetchPlan = async () => {
    try {
      setLoading(true);
      const res = await trainingAPI.getPlan();
      setPlan(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlan();
  }, []);

  // Rest Timer countdown
  useEffect(() => {
    let interval = null;
    if (timerRunning && restTimer > 0) {
      interval = setInterval(() => {
        setRestTimer((t) => t - 1);
      }, 1000);
    } else if (restTimer === 0) {
      setTimerRunning(false);
    }
    return () => clearInterval(interval);
  }, [timerRunning, restTimer]);

  const startWorkout = async (day) => {
    try {
      const res = await trainingAPI.startSession(day.id);
      setActiveSession(res.data);

      // Initialize local set log state for each exercise in this day
      const initialLogs = {};
      day.exercises?.forEach((we) => {
        initialLogs[we.id] = Array.from({ length: we.sets }, (_, i) => ({
          set_number: i + 1,
          weight_kg: 50.0,
          reps_completed: 10,
          rpe: 8.0,
          is_completed: false,
        }));
      });
      setSessionLogs(initialLogs);
    } catch (err) {
      console.error('Failed to start workout session:', err);
    }
  };

  const handleLogSet = async (weId, setIdx) => {
    if (!activeSession) return;
    const currentSet = sessionLogs[weId][setIdx];
    try {
      const res = await trainingAPI.logSet(activeSession.id, {
        workout_exercise_id: weId,
        set_number: currentSet.set_number,
        weight_kg: currentSet.weight_kg,
        reps_completed: currentSet.reps_completed,
        rpe: currentSet.rpe,
      });

      // Mark set completed locally
      setSessionLogs((prev) => {
        const copy = { ...prev };
        copy[weId][setIdx].is_completed = true;
        return copy;
      });

      // Show PR alert if achieved
      if (res.data.is_pr) {
        setPrAlert(`New Personal Record achieved! ${currentSet.weight_kg}kg × ${currentSet.reps_completed} reps!`);
      }

      // Trigger rest timer
      const currentWe = plan.days[selectedDayIndex].exercises.find((e) => e.id === weId);
      setRestTimer(currentWe?.rest_seconds || 90);
      setTimerRunning(true);
    } catch (err) {
      console.error('Failed to log set:', err);
    }
  };

  const handleCompleteSession = async () => {
    if (!activeSession) return;
    try {
      await trainingAPI.completeSession(activeSession.id, {
        rating: 5,
        notes: 'Great volume progression and form control.',
      });
      setActiveSession(null);
      setTimerRunning(false);
      setPrAlert('Session completed! Excellent effort logged in your database.');
      fetchPlan();
    } catch (err) {
      console.error('Failed to complete session:', err);
    }
  };

  const openReplaceModal = async (we) => {
    setReplaceModal(we);
    try {
      const res = await trainingAPI.getExercises({ muscle: we.exercise.primary_muscle });
      setAvailableExercises(res.data.filter((ex) => ex.id !== we.exercise.id));
    } catch (err) {
      console.error(err);
    }
  };

  const handleReplaceExercise = async (newExId) => {
    if (!replaceModal) return;
    try {
      await trainingAPI.replaceExercise({
        workout_exercise_id: replaceModal.id,
        new_exercise_id: newExId,
      });
      setReplaceModal(null);
      fetchPlan();
    } catch (err) {
      console.error(err);
    }
  };

  const checkProgression = async (exerciseId) => {
    try {
      const res = await trainingAPI.getProgression(exerciseId);
      setProgressionData((prev) => ({ ...prev, [exerciseId]: res.data }));
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-3 border-red-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-mono uppercase tracking-wider text-zinc-400">Loading Training Architecture...</span>
        </div>
      </div>
    );
  }

  const currentDay = plan?.days ? plan.days[selectedDayIndex] : null;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-[#121622] via-[#0f131d] to-[#0a0d15] border border-[#1e2638] flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Dumbbell className="w-4 h-4 text-red-500" />
            <span className="text-xs font-mono uppercase tracking-wider text-red-400 font-bold">
              Personalized Training Engine
            </span>
          </div>
          <h1 className="text-2xl font-bold font-mono text-white">{plan?.name || 'Workout Program'}</h1>
          <p className="text-xs text-zinc-400 mt-1">Split Type: {plan?.split_type} • Active Frequency: {plan?.days?.length || 4} Sessions/Week</p>
        </div>

        {/* Rest Timer Floating Widget */}
        {restTimer !== null && (
          <div className="px-5 py-2.5 rounded-2xl bg-[#131926] border border-[#232e45] flex items-center gap-4 shadow-xl">
            <div>
              <span className="text-[10px] font-mono text-zinc-400 block uppercase">Rest Timer</span>
              <span className={`text-xl font-mono font-bold ${restTimer === 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {Math.floor(restTimer / 60)}:{(restTimer % 60).toString().padStart(2, '0')}
              </span>
            </div>
            <button
              onClick={() => {
                setRestTimer(90);
                setTimerRunning(true);
              }}
              className="p-2 rounded-lg bg-[#1a2233] hover:bg-[#222c42] text-zinc-300 text-xs font-mono cursor-pointer"
              title="Reset 90s"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* PR Alert Banner */}
      {prAlert && (
        <div className="p-4 rounded-xl bg-gradient-to-r from-amber-950/40 to-[#141b29] border border-amber-500/50 text-amber-200 text-xs flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
            <span className="font-semibold">{prAlert}</span>
          </div>
          <button onClick={() => setPrAlert(null)} className="text-amber-400 hover:text-white font-mono text-xs">
            Dismiss
          </button>
        </div>
      )}

      {/* View Mode Switcher Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-1.5 rounded-2xl bg-[#0e131d] border border-[#1d2638]">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewMode('player')}
            className={`px-4 py-2 rounded-xl text-xs font-mono font-bold flex items-center gap-2 transition cursor-pointer ${
              viewMode === 'player'
                ? 'bg-red-600 text-white shadow-lg shadow-red-950/50'
                : 'text-zinc-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            <Tv className="w-3.5 h-3.5" />
            <span>2D Workout Player</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('readiness')}
            className={`px-4 py-2 rounded-xl text-xs font-mono font-bold flex items-center gap-2 transition cursor-pointer ${
              viewMode === 'readiness'
                ? 'bg-red-600 text-white shadow-lg shadow-red-950/50'
                : 'text-zinc-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Muscle Readiness Map</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('routine')}
            className={`px-4 py-2 rounded-xl text-xs font-mono font-bold flex items-center gap-2 transition cursor-pointer ${
              viewMode === 'routine'
                ? 'bg-red-600 text-white shadow-lg shadow-red-950/50'
                : 'text-zinc-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            <Dumbbell className="w-3.5 h-3.5" />
            <span>Exercise Routine &amp; Logs</span>
          </button>
        </div>

        <span className="text-[11px] font-mono text-zinc-500 pr-3 hidden md:inline">
          Interactive Coaching &amp; Live Tracking
        </span>
      </div>

      {/* VIEW 1: 2D WORKOUT PLAYER (Image 1) */}
      {viewMode === 'player' && (
        <div className="p-4 sm:p-6 rounded-3xl bg-[#0e131d] border border-[#1d2638]">
          <WorkoutPlayer
            exercises={
              currentDay?.exercises?.length
                ? currentDay.exercises.map((we) => ({
                    name: we.exercise?.name || 'Exercise',
                    sets: we.sets || 4,
                    reps: we.reps_target || '10-12',
                    weight: `${we.target_rpe ? we.target_rpe * 5 : 40} kg`,
                    target: we.exercise?.primary_muscle || 'triceps',
                  }))
                : undefined
            }
          />
        </div>
      )}

      {/* VIEW 2: MUSCLE READINESS & RECOVERY MAP (Image 2) */}
      {viewMode === 'readiness' && (
        <div className="p-4 sm:p-6 rounded-3xl bg-[#0e131d] border border-[#1d2638]">
          <RecoveryAnatomyCard
            gymName="Forge Athletic Club"
            duration={`${currentDay?.estimated_duration_minutes || 45}m`}
            focus={currentDay?.target_focus || 'Upper Body'}
            goal={plan?.goal_type || 'Get Stronger'}
            daysSinceLast={2}
            freshMuscleGroups={3}
            onStartWorkout={() => setViewMode('player')}
          />
        </div>
      )}

      {/* VIEW 3: DAY SELECTOR & DETAILED ROUTINE BOARD */}
      {viewMode === 'routine' && (
        <>
          {/* Day Selector Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            {plan?.days?.map((day, idx) => {
              const isSelected = idx === selectedDayIndex;
              return (
                <button
                  key={day.id}
                  onClick={() => setSelectedDayIndex(idx)}
                  className={`py-3 px-5 rounded-xl text-xs font-mono whitespace-nowrap transition-all border cursor-pointer ${
                    isSelected
                      ? 'bg-red-600/20 border-red-500 text-white font-bold shadow-md shadow-red-950/30'
                      : 'bg-[#10141f] border-[#1e2638] text-zinc-400 hover:text-zinc-200 hover:bg-[#141a27]'
                  }`}
                >
                  Day {day.day_number}: {day.day_name}
                </button>
              );
            })}
          </div>

      {/* Active Day Workout Board */}
      {currentDay && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-[#0e131d] border border-[#1d2638]">
            <div>
              <h2 className="text-lg font-bold font-mono text-white">{currentDay.day_name}</h2>
              <p className="text-xs text-zinc-400 mt-0.5">Focus: {currentDay.target_focus} • Estimated Duration: {currentDay.estimated_duration_minutes} Mins</p>
            </div>

            {!activeSession ? (
              <button
                onClick={() => startWorkout(currentDay)}
                className="py-2.5 px-6 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-lg shadow-red-950/40 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>Start Workout Session</span>
              </button>
            ) : (
              <button
                onClick={handleCompleteSession}
                className="py-2.5 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/40 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Complete &amp; Save Workout</span>
              </button>
            )}
          </div>

          {/* Exercise Cards */}
          <div className="space-y-4">
            {currentDay.exercises?.map((we, exIdx) => {
              const ex = we.exercise;
              const setsState = sessionLogs[we.id] || [];
              const prog = progressionData[ex.id];

              return (
                <div key={we.id} className="p-5 rounded-2xl bg-[#0e131d] border border-[#1e2638] shadow-md">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 mb-4 border-b border-[#1b2233]">
                    <div className="flex items-center gap-3">
                      <span className="w-7 h-7 rounded-lg bg-[#151c2c] border border-[#232e45] text-red-400 font-mono font-bold text-xs flex items-center justify-center">
                        {exIdx + 1}
                      </span>
                      <div>
                        <h3 className="text-base font-bold text-white">{ex.name}</h3>
                        <span className="text-[11px] font-mono text-zinc-400">
                          {ex.primary_muscle} • {ex.equipment} • Target: {we.sets} sets × {we.rep_range} reps • RPE {we.target_rpe}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => checkProgression(ex.id)}
                        className="py-1 px-2.5 rounded-lg bg-[#141a27] hover:bg-[#1a2336] border border-[#232d44] text-[11px] font-mono text-zinc-300 hover:text-white flex items-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3 text-purple-400" /> Overload Check
                      </button>
                      <button
                        onClick={() => openReplaceModal(we)}
                        className="py-1 px-2.5 rounded-lg bg-[#141a27] hover:bg-[#1a2336] border border-[#232d44] text-[11px] font-mono text-zinc-300 hover:text-white flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" /> Replace
                      </button>
                    </div>
                  </div>

                  {/* Overload Alert Notification */}
                  {prog && (
                    <div className={`p-3 rounded-xl mb-4 text-xs font-mono border ${
                      prog.eligible
                        ? 'bg-emerald-950/30 border-emerald-800/40 text-emerald-300'
                        : 'bg-[#131926] border-[#222d42] text-zinc-400'
                    }`}>
                      {prog.message}
                    </div>
                  )}

                  {/* Set Logging Matrix */}
                  {activeSession ? (
                    <div className="space-y-2">
                      <div className="grid grid-cols-12 text-[10px] font-mono uppercase text-zinc-400 px-3 pb-1">
                        <span className="col-span-2">Set</span>
                        <span className="col-span-3">Weight (kg)</span>
                        <span className="col-span-3">Reps</span>
                        <span className="col-span-2">RPE</span>
                        <span className="col-span-2 text-right">Action</span>
                      </div>

                      {setsState.map((set, sIdx) => (
                        <div
                          key={sIdx}
                          className={`grid grid-cols-12 items-center gap-2 p-2 rounded-xl border text-xs font-mono transition-colors ${
                            set.is_completed
                              ? 'bg-emerald-950/20 border-emerald-800/40 text-emerald-300'
                              : 'bg-[#141a27] border-[#212b3f]'
                          }`}
                        >
                          <span className="col-span-2 font-bold text-zinc-300 pl-2">Set {set.set_number}</span>
                          <div className="col-span-3">
                            <input
                              type="number"
                              step="0.5"
                              disabled={set.is_completed}
                              value={set.weight_kg}
                              onChange={(e) => {
                                const val = parseFloat(e.target.value) || 0;
                                setSessionLogs((prev) => {
                                  const copy = { ...prev };
                                  copy[we.id][sIdx].weight_kg = val;
                                  return copy;
                                });
                              }}
                              className="w-full px-2 py-1.5 rounded-lg bg-[#0d121c] border border-[#232d44] text-white text-xs font-mono"
                            />
                          </div>
                          <div className="col-span-3">
                            <input
                              type="number"
                              disabled={set.is_completed}
                              value={set.reps_completed}
                              onChange={(e) => {
                                const val = parseInt(e.target.value) || 0;
                                setSessionLogs((prev) => {
                                  const copy = { ...prev };
                                  copy[we.id][sIdx].reps_completed = val;
                                  return copy;
                                });
                              }}
                              className="w-full px-2 py-1.5 rounded-lg bg-[#0d121c] border border-[#232d44] text-white text-xs font-mono"
                            />
                          </div>
                          <div className="col-span-2">
                            <input
                              type="number"
                              step="0.5"
                              disabled={set.is_completed}
                              value={set.rpe}
                              onChange={(e) => {
                                const val = parseFloat(e.target.value) || 8;
                                setSessionLogs((prev) => {
                                  const copy = { ...prev };
                                  copy[we.id][sIdx].rpe = val;
                                  return copy;
                                });
                              }}
                              className="w-full px-2 py-1.5 rounded-lg bg-[#0d121c] border border-[#232d44] text-white text-xs font-mono"
                            />
                          </div>
                          <div className="col-span-2 text-right pr-1">
                            {set.is_completed ? (
                              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 font-bold">
                                <Check className="w-3.5 h-3.5" /> Done
                              </span>
                            ) : (
                              <button
                                onClick={() => handleLogSet(we.id, sIdx)}
                                className="py-1 px-3 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer"
                              >
                                Log
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-[#121724] border border-[#1e273b] text-xs text-zinc-400">
                      Target: {we.sets} working sets of {we.rep_range} reps with {we.rest_seconds}s rest. Click "Start Workout Session" to record working weights and unlock live progressive overload tracking.
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
      </>
      )}

      {/* Exercise Replacement Modal */}
      {replaceModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#0e131d] border border-[#232c42] rounded-2xl p-6 shadow-2xl max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#212b40]">
              <div>
                <h3 className="text-base font-bold text-white font-mono">Replace Exercise</h3>
                <p className="text-xs text-zinc-400">Replacing {replaceModal.exercise.name} with compatible movement</p>
              </div>
              <button
                onClick={() => setReplaceModal(null)}
                className="text-zinc-400 hover:text-white font-mono text-sm"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2 overflow-y-auto flex-1 pr-1">
              {availableExercises.map((ex) => (
                <div
                  key={ex.id}
                  onClick={() => handleReplaceExercise(ex.id)}
                  className="p-3 rounded-xl bg-[#141a27] hover:bg-red-950/20 border border-[#212b40] hover:border-red-500/50 cursor-pointer transition-all flex items-center justify-between"
                >
                  <div>
                    <div className="font-semibold text-white text-xs">{ex.name}</div>
                    <div className="text-[10px] font-mono text-zinc-400">{ex.primary_muscle} • {ex.equipment} • {ex.category}</div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-red-400" />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
