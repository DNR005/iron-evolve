import React, { useState, useEffect } from 'react';
import { trainingAPI } from '../api/client';
import WorkoutPlayer from '../components/WorkoutPlayer';
import { useRealtime } from '../hooks/useRealtime';
import { useLiveClock } from '../hooks/useLiveClock';
import {
  EVENT_ACTIVITY_HISTORY_UPDATED,
  EVENT_SCHEDULE_ROTATION_SHIFTED,
  EVENT_SCHEDULE_PLAN_REGENERATED,
  EVENT_WORKOUT_SESSION_COMPLETED,
  EVENT_SCHEDULE_WORKOUT_MISSED,
} from '../realtime/eventTypes';
import {
  Dumbbell,
  Play,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Layers,
  Sparkles,
  RefreshCw,
  ArrowRight,
  RotateCcw,
  Check,
  History,
  Clock,
  ChevronDown,
  ChevronUp,
  Activity,
  Lock
} from 'lucide-react';

export const Train = () => {
  const liveClock = useLiveClock();
  const [activeTab, setActiveTab] = useState('schedule'); // 'schedule' | 'history'
  const [plan, setPlan] = useState(null);
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [activeSession, setActiveSession] = useState(null);
  const [playerExercises, setPlayerExercises] = useState([]);
  const [missedStatus, setMissedStatus] = useState(null);
  const [currentWeek, setCurrentWeek] = useState(1);
  const [currentSplit, setCurrentSplit] = useState('ppl');
  const [notification, setNotification] = useState('');
  const [updatingPlan, setUpdatingPlan] = useState(false);
  
  // History state
  const [historyList, setHistoryList] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [expandedSessionId, setExpandedSessionId] = useState(null);

  const fetchPlanAndStatus = async () => {
    try {
      setLoading(true);
      const [planRes, missedRes] = await Promise.all([
        trainingAPI.getPlan(),
        trainingAPI.getMissedStatus(),
      ]);
      setPlan(planRes.data);
      if (planRes.data?.week_number) {
        setCurrentWeek(planRes.data.week_number);
      }
      if (planRes.data?.split_type) {
        setCurrentSplit(planRes.data.split_type);
      }
      setMissedStatus(missedRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async () => {
    try {
      setLoadingHistory(true);
      const res = await trainingAPI.getHistory();
      setHistoryList(res.data || []);
    } catch (err) {
      console.error('Failed to load history:', err);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    fetchPlanAndStatus();
    fetchHistory();
  }, []);

  // Restore Active Session on Mount
  useEffect(() => {
    const checkActiveSession = async () => {
      try {
        const res = await trainingAPI.getActiveSession();
        if (res.data?.active_session) {
          const sess = res.data.active_session;
          setActiveSession(sess);
          if (sess.workout_day?.exercises) {
            const exercisesToPlay = sess.workout_day.exercises.map((we) => ({
              id: we.id,
              workout_exercise_id: we.id,
              name: we.exercise?.name,
              target: we.exercise?.primary_muscle,
              sets: we.sets,
              reps: we.rep_range,
              weight: '45.0',
              exercise: we.exercise,
            }));
            setPlayerExercises(exercisesToPlay);
          }
        }
      } catch (err) {
        console.warn('No active session found on mount:', err);
      }
    };
    checkActiveSession();
  }, []);

  // Real-Time Subscriptions for Dynamic Training Synchronization
  const { subscribe } = useRealtime();
  useEffect(() => {
    const unsubs = [
      subscribe(EVENT_ACTIVITY_HISTORY_UPDATED, () => {
        fetchHistory();
      }),
      subscribe(EVENT_WORKOUT_SESSION_COMPLETED, () => {
        fetchHistory();
        fetchPlanAndStatus();
      }),
      subscribe(EVENT_SCHEDULE_ROTATION_SHIFTED, () => {
        fetchPlanAndStatus();
      }),
      subscribe(EVENT_SCHEDULE_PLAN_REGENERATED, () => {
        fetchPlanAndStatus();
      }),
      subscribe(EVENT_SCHEDULE_WORKOUT_MISSED, () => {
        fetchPlanAndStatus();
      }),
    ];

    return () => {
      unsubs.forEach((unsub) => unsub && unsub());
    };
  }, [subscribe]);

  useEffect(() => {
    if (activeTab === 'history') {
      fetchHistory();
    }
  }, [activeTab]);

  // Switch or Regenerate Split - Instant UI update + background sync
  const handleSwitchSplit = async (newSplit) => {
    setCurrentSplit(newSplit);
    setUpdatingPlan(true);
    try {
      const res = await trainingAPI.generatePlan({
        split_type: newSplit,
        week_number: currentWeek,
      });
      setPlan(res.data);
      setNotification(`Switched split to ${newSplit.toUpperCase()}.`);
      setTimeout(() => setNotification(''), 2500);
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingPlan(false);
    }
  };

  // Switch Week variation (1..4) - Instant UI update + background sync
  const handleSwitchWeek = async (weekNum) => {
    setCurrentWeek(weekNum);
    setUpdatingPlan(true);
    try {
      const res = await trainingAPI.generatePlan({
        split_type: currentSplit,
        week_number: weekNum,
      });
      setPlan(res.data);
      setNotification(`Week ${weekNum} programming loaded.`);
      setTimeout(() => setNotification(''), 2500);
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingPlan(false);
    }
  };

  // Start Standard Session with Auto Missed-Workout Merging
  const handleStartWorkout = async (day) => {
    // If a missed day exists earlier in the week, automatically merge it into today!
    if (missedStatus?.has_missed_workout && missedStatus.missed_day) {
      await handleMergeMissed(day, missedStatus.missed_day);
      return;
    }

    try {
      const res = await trainingAPI.startSession(day.id);
      setActiveSession(res.data);

      const exercisesToPlay = (day.exercises || []).map((we) => ({
        id: we.id,
        workout_exercise_id: we.id,
        name: we.exercise?.name,
        target: we.exercise?.primary_muscle,
        sets: we.sets,
        reps: we.rep_range,
        weight: '45.0',
        exercise: we.exercise,
        is_merged: false,
      }));

      // If backend auto-merged exercises from missed day
      if (res.data?.merged_exercises && res.data.merged_exercises.length > 0) {
        const mergedList = res.data.merged_exercises.map((me) => ({
          id: me.id,
          workout_exercise_id: me.workout_exercise_id,
          name: me.exercise?.name,
          target: me.exercise?.primary_muscle,
          sets: me.sets,
          reps: me.rep_range,
          weight: '45.0',
          exercise: me.exercise,
          is_merged: true,
          merged_from: me.merged_from,
        }));
        setPlayerExercises([...exercisesToPlay, ...mergedList]);
      } else {
        setPlayerExercises(exercisesToPlay);
      }
    } catch (err) {
      console.error('Failed to start session:', err);
      const msg = err.response?.data?.error || 'Failed to start session.';
      setNotification(msg);
      setTimeout(() => setNotification(''), 4000);
    }
  };

  // Merge Missed Workout into Today
  const handleMergeMissed = async (todayDay, missedDay) => {
    try {
      const res = await trainingAPI.startSession(todayDay.id, missedDay.id);
      setActiveSession(res.data);

      // Standard today's exercises
      const todayList = (todayDay.exercises || []).map((we) => ({
        id: we.id,
        workout_exercise_id: we.id,
        name: we.exercise?.name,
        target: we.exercise?.primary_muscle,
        sets: we.sets,
        reps: we.rep_range,
        weight: '45.0',
        exercise: we.exercise,
        is_merged: false,
      }));

      // Merged exercises from missed day
      const mergedList = (res.data.merged_exercises || []).map((me) => ({
        id: me.id,
        workout_exercise_id: me.workout_exercise_id,
        name: me.exercise?.name,
        target: me.exercise?.primary_muscle,
        sets: me.sets,
        reps: me.rep_range,
        weight: '45.0',
        exercise: me.exercise,
        is_merged: true,
        merged_from: me.merged_from,
      }));

      setPlayerExercises([...todayList, ...mergedList]);
      setMissedStatus(null);
    } catch (err) {
      console.error('Failed to merge workouts:', err);
    }
  };

  // Shift Schedule
  const handleShiftSchedule = async () => {
    try {
      await trainingAPI.shiftSchedule();
      setNotification('Schedule shifted. Missed workout queued as today.');
      setMissedStatus(null);
      fetchPlanAndStatus();
      setTimeout(() => setNotification(''), 3000);
    } catch (err) {
      console.error(err);
    }
  };

  // Log Set to Backend with Idempotency Key & Offline Fallback
  const handleLogSetBackend = async (exercise, setData) => {
    if (!activeSession) return;
    const payload = {
      workout_exercise_id: exercise.workout_exercise_id || exercise.id,
      set_number: setData.set_num,
      weight_kg: setData.weight,
      reps_completed: setData.reps,
      idempotency_key: setData.idempotency_key,
    };
    try {
      await trainingAPI.logSet(activeSession.id, payload);
    } catch (err) {
      console.warn('Failed to record set on server, enqueuing offline action:', err);
      if (window.__realtimeOfflineQueue) {
        window.__realtimeOfflineQueue.enqueue({
          type: 'training.log_set',
          payload: {
            sessionId: activeSession.id,
            setData: payload,
          },
        });
      }
    }
  };

  // Finish Workout
  const handleFinishWorkout = async () => {
    if (!activeSession) return;
    try {
      await trainingAPI.completeSession(activeSession.id, {
        notes: 'Session executed via manual logging.',
      });
      setActiveSession(null);
      setNotification('Workout completed and logged successfully.');
      setTimeout(() => setNotification(''), 3000);
      fetchPlanAndStatus();
      fetchHistory();
    } catch (err) {
      setActiveSession(null);
    }
  };

  if (loading && !plan) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin w-6 h-6 border-2 border-[#171513] border-t-transparent rounded-full" />
      </div>
    );
  }

  const days = plan?.days || [];
  const selectedDay = days[selectedDayIndex] || days[0];

  return (
    <div className="space-y-6 max-w-5xl mx-auto font-sans">
      {/* Top Bar: Title & Notifications */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-xl font-extrabold text-[#171513]">
              {activeSession ? 'Active Session' : 'Training Schedule'}
            </h1>
            {plan?.name && (
              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-[#f5f0e6] border border-[#e6dfd3] text-[#70685e]">
                {plan.name}
              </span>
            )}
          </div>
          <p className="text-xs text-[#70685e] italic mt-0.5 flex items-center gap-1.5 font-medium">
            <Clock className="w-3.5 h-3.5 text-[#801426]" />
            <span>Live Schedule • Today is {liveClock.dayName}, {liveClock.formattedTime}</span>
          </p>
        </div>

        {/* Week Selector (Weeks 1 to 4) */}
        {!activeSession && (
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#f5f0e6] border border-[#e6dfd3]">
            <span className="text-[10px] font-extrabold uppercase px-2 text-[#70685e]">
              Week
            </span>
            {[1, 2, 3, 4].map((wk) => (
              <button
                key={wk}
                type="button"
                onClick={() => handleSwitchWeek(wk)}
                className={`w-7 h-7 rounded-lg text-xs font-extrabold cursor-pointer active:scale-[0.95] transition-all duration-150 ${
                  currentWeek === wk
                    ? 'bg-[#801426] text-[#ffffff] shadow-2xs'
                    : 'text-[#70685e] hover:text-[#171513]'
                }`}
              >
                {wk}
              </button>
            ))}
          </div>
        )}
      </div>

      {notification && (
        <div className="p-3 rounded-xl bg-[#f5f0e6] border border-[#c29d59] text-xs font-bold text-[#171513] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#c29d59]" />
          <span>{notification}</span>
        </div>
      )}

      {/* ACTIVE WORKOUT PLAYER MODE */}
      {activeSession ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-extrabold text-[#70685e] uppercase">
              {activeSession.day_name}
            </span>
            <button
              type="button"
              onClick={() => setActiveSession(null)}
              className="text-xs font-bold text-[#991b1b] hover:underline cursor-pointer"
            >
              Exit Session
            </button>
          </div>

          <WorkoutPlayer
            activeSession={activeSession}
            exercises={playerExercises}
            dayName={activeSession.day_name}
            onFinishWorkout={handleFinishWorkout}
            onLogSetBackend={handleLogSetBackend}
          />
        </div>
      ) : (
        <>
          {/* Sub-Navigation Tabs: Schedule vs History */}
          <div className="flex items-center justify-between gap-3 border-b border-[#e6dfd3] pb-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('schedule')}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer active:scale-[0.98] transition-all duration-150 flex items-center gap-2 ${
                  activeTab === 'schedule'
                    ? 'bg-[#801426] text-[#ffffff] shadow-xs'
                    : 'bg-[#ffffff] text-[#70685e] border border-[#e6dfd3] hover:text-[#171513]'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Routine & Schedule</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer active:scale-[0.98] transition-all duration-150 flex items-center gap-2 ${
                  activeTab === 'history'
                    ? 'bg-[#801426] text-[#ffffff] shadow-xs'
                    : 'bg-[#ffffff] text-[#70685e] border border-[#e6dfd3] hover:text-[#171513]'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                <span>Real-Time History & Log</span>
                {historyList.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-[#c29d59] text-[#171513] font-black">
                    {historyList.length}
                  </span>
                )}
              </button>
            </div>

            {activeTab === 'history' && (
              <button
                type="button"
                onClick={fetchHistory}
                disabled={loadingHistory}
                className="p-2 rounded-xl bg-[#ffffff] border border-[#e6dfd3] text-[#70685e] hover:text-[#171513] cursor-pointer active:scale-[0.95] transition-all duration-150 text-xs flex items-center gap-1.5 font-bold"
                title="Refresh History"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingHistory ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            )}
          </div>

          {activeTab === 'schedule' ? (
            <div className="space-y-6">
              {/* Missed Workout Intelligent Banner */}
              {missedStatus?.has_missed_workout && missedStatus.missed_day && (
                <div className="p-4 rounded-2xl bg-[#fffbeb] border border-[#fde68a] text-[#92400e] shadow-xs">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <AlertCircle className="w-5 h-5 text-[#d97706] shrink-0" />
                      <div>
                        <span className="font-extrabold text-sm block">
                          Missed Session Detected: Day {missedStatus.missed_day.day_number} — {missedStatus.missed_day.day_name}
                        </span>
                        <span className="text-xs text-[#b45309] italic">
                          Target muscles: {missedStatus.missed_day.target_focus}. Merge into today's session or shift rotation.
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleMergeMissed(selectedDay, missedStatus.missed_day)}
                        className="py-1.5 px-3 rounded-xl bg-[#171513] text-[#fbfaf8] hover:bg-[#2b2724] active:scale-[0.96] transition-all duration-150 text-xs font-bold cursor-pointer"
                      >
                        Merge Muscles Today
                      </button>
                      <button
                        type="button"
                        onClick={handleShiftSchedule}
                        className="py-1.5 px-3 rounded-xl bg-[#ffffff] border border-[#e6dfd3] text-[#171513] text-xs font-bold hover:bg-[#f5f0e6] active:scale-[0.96] transition-all duration-150 cursor-pointer"
                      >
                        Shift 1 Day
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* 6-Day Horizontal Schedule Selector */}
              <div className="grid grid-cols-2 sm:grid-cols-7 gap-2">
                {days.map((day, idx) => {
                  const isSelected = idx === selectedDayIndex;
                  const isRest = day.is_rest || day.day_name.includes('Rest');
                  const isLocked = day.is_locked;
                  const isDone = day.is_completed_today;
                  return (
                    <button
                      key={day.id}
                      type="button"
                      onClick={() => setSelectedDayIndex(idx)}
                      className={`p-3 rounded-xl border text-left cursor-pointer active:scale-[0.97] transition-all duration-150 ${
                        isSelected
                          ? 'bg-[#801426] text-[#ffffff] border-[#801426] shadow-xs'
                          : isDone
                          ? 'bg-[#f0fdf4] text-[#171513] border-[#bbf7d0]'
                          : isLocked
                          ? 'bg-[#fbfaf8] text-[#70685e] border-[#e6dfd3] opacity-80'
                          : 'bg-[#ffffff] text-[#171513] border-[#e6dfd3] hover:bg-[#f5f0e6]'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className={`text-[10px] font-extrabold uppercase ${
                          isSelected ? 'text-[#ffffff]' : 'text-[#70685e]'
                        }`}>
                          Day {day.day_number}
                        </span>
                        {isDone ? (
                          <span className="text-[9px] font-extrabold text-emerald-700 flex items-center gap-0.5">
                            <Check className="w-3 h-3" /> Done
                          </span>
                        ) : isLocked ? (
                          <Lock className={`w-3 h-3 ${isSelected ? 'text-[#c29d59]' : 'text-[#a8a29e]'}`} />
                        ) : isRest ? (
                          <span className="text-[9px] font-bold uppercase opacity-60">
                            Rest
                          </span>
                        ) : (
                          <span className="w-2 h-2 rounded-full bg-[#c29d59]" />
                        )}
                      </div>
                      <span className="font-extrabold text-xs block truncate leading-tight">
                        {day.day_name.split('(')[0]}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Selected Day Routine Card */}
              {selectedDay && (
                <div className="bg-[#ffffff] border border-[#e6dfd3] rounded-2xl p-6 shadow-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#e6dfd3]">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-[#f5f0e6] text-[#70685e]">
                          Day {selectedDay.day_number} Program
                        </span>
                        {selectedDay.is_completed_today ? (
                          <span className="text-[10px] font-bold text-emerald-700 uppercase bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                            Completed Today
                          </span>
                        ) : selectedDay.is_locked ? (
                          <span className="text-[10px] font-bold text-[#70685e] uppercase bg-[#f5f0e6] px-2 py-0.5 rounded border border-[#e6dfd3] flex items-center gap-1">
                            <Lock className="w-3 h-3 text-[#c29d59]" /> Locked
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-[#c29d59] uppercase">
                            Week {currentWeek} Adaptation
                          </span>
                        )}
                      </div>
                      <h2 className="text-xl font-extrabold text-[#171513]">
                        {selectedDay.day_name}
                      </h2>
                      <p className="text-xs text-[#70685e] italic">
                        Focus: {selectedDay.target_focus} • Duration: {selectedDay.estimated_duration_minutes} min
                      </p>
                    </div>

                    {selectedDay.is_completed_today ? (
                      <div className="py-2.5 px-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-xs flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>Completed Today • Great work!</span>
                      </div>
                    ) : selectedDay.is_locked ? (
                      <div className="py-2.5 px-4 rounded-xl bg-[#f5f0e6] border border-[#e6dfd3] text-[#70685e] font-bold text-xs flex items-center gap-2">
                        <Lock className="w-4 h-4 text-[#c29d59]" />
                        <span>Locked • Unlocks on Day {selectedDay.day_number} at 12:00 AM</span>
                      </div>
                    ) : !selectedDay.day_name.includes('Rest') ? (
                      <button
                        type="button"
                        onClick={() => handleStartWorkout(selectedDay)}
                        className="py-3 px-6 rounded-xl bg-[#801426] hover:bg-[#630c1c] text-[#ffffff] font-bold text-xs flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] shadow-xs transition-all duration-150"
                      >
                        <Play className="w-4 h-4 fill-current text-[#ffffff]" />
                        <span>{missedStatus?.has_missed_workout ? 'Start Catch-Up Workout' : 'Start Workout'}</span>
                      </button>
                    ) : null}
                  </div>

                  {/* Exercise List */}
                  <div className="mt-5 space-y-2.5">
                    {(selectedDay.exercises || []).map((we, index) => (
                      <div
                        key={we.id}
                        className="p-3.5 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] flex items-center justify-between"
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-6 h-6 rounded-lg bg-[#f5f0e6] text-[#171513] font-extrabold text-xs flex items-center justify-center">
                            {index + 1}
                          </span>
                          <div>
                            <span className="font-extrabold text-xs text-[#171513] block">
                              {we.exercise?.name}
                            </span>
                            <span className="text-[11px] text-[#70685e] italic">
                              {we.exercise?.primary_muscle} • {we.sets} sets × {we.rep_range} reps
                            </span>
                          </div>
                        </div>

                        <div className="text-right">
                          <span className="text-[10px] font-bold uppercase text-[#70685e] block">
                            RPE {we.target_rpe || '8.0'}
                          </span>
                          <span className="text-[10px] text-[#a8a29e] italic">Manual Logging</span>
                        </div>
                      </div>
                    ))}

                    {(selectedDay.exercises || []).length === 0 && (
                      <div className="py-8 text-center text-xs text-[#70685e] italic">
                        Rest & active recovery scheduled. Focus on hydration and mobility.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* REAL-TIME WORKOUT HISTORY & TELEMETRY */
            <div className="space-y-6">
              {/* Telemetry Overview Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-2xl bg-[#ffffff] border border-[#e6dfd3] shadow-xs">
                  <div className="flex items-center justify-between text-[#70685e] mb-1">
                    <span className="text-[11px] font-extrabold uppercase">Completed Sessions</span>
                    <CheckCircle2 className="w-4 h-4 text-[#c29d59]" />
                  </div>
                  <div className="text-2xl font-black text-[#171513]">
                    {historyList.length}
                  </div>
                  <span className="text-[10px] text-[#70685e] italic">Real-time database logged</span>
                </div>

                <div className="p-4 rounded-2xl bg-[#ffffff] border border-[#e6dfd3] shadow-xs">
                  <div className="flex items-center justify-between text-[#70685e] mb-1">
                    <span className="text-[11px] font-extrabold uppercase">Total Volume Lifted</span>
                    <Dumbbell className="w-4 h-4 text-[#c29d59]" />
                  </div>
                  <div className="text-2xl font-black text-[#171513]">
                    {historyList.reduce((acc, s) => acc + (s.total_volume_kg || 0), 0).toLocaleString()} <span className="text-xs font-bold text-[#70685e]">kg</span>
                  </div>
                  <span className="text-[10px] text-[#70685e] italic">Cumulative tonnage</span>
                </div>

                <div className="p-4 rounded-2xl bg-[#ffffff] border border-[#e6dfd3] shadow-xs">
                  <div className="flex items-center justify-between text-[#70685e] mb-1">
                    <span className="text-[11px] font-extrabold uppercase">Total Sets Completed</span>
                    <Layers className="w-4 h-4 text-[#c29d59]" />
                  </div>
                  <div className="text-2xl font-black text-[#171513]">
                    {historyList.reduce((acc, s) => acc + (s.sets_count || (s.sets?.length || 0)), 0)}
                  </div>
                  <span className="text-[10px] text-[#70685e] italic">Manual verified logs</span>
                </div>
              </div>

              {/* History Timeline */}
              {loadingHistory ? (
                <div className="py-12 flex justify-center items-center">
                  <div className="animate-spin w-6 h-6 border-2 border-[#171513] border-t-transparent rounded-full" />
                </div>
              ) : historyList.length === 0 ? (
                <div className="p-8 rounded-2xl bg-[#ffffff] border border-[#e6dfd3] text-center space-y-2">
                  <Clock className="w-8 h-8 text-[#70685e] mx-auto opacity-40" />
                  <h3 className="text-sm font-extrabold text-[#171513]">No Session History Yet</h3>
                  <p className="text-xs text-[#70685e] max-w-sm mx-auto italic">
                    Start and complete Day 1 from your schedule. Real-time completion timestamps, lifted volume, and reps will be recorded here automatically.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {historyList.map((session) => {
                    const isExpanded = expandedSessionId === session.id;
                    return (
                      <div
                        key={session.id}
                        className="p-5 rounded-2xl bg-[#ffffff] border border-[#e6dfd3] shadow-xs space-y-3"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-[#f5f0e6] text-[#171513] border border-[#e6dfd3] flex items-center gap-1">
                                <Calendar className="w-3 h-3 text-[#c29d59]" />
                                {session.date_formatted || 'Recorded Session'}
                              </span>
                              {session.time_formatted && (
                                <span className="text-[10px] font-bold text-[#70685e] flex items-center gap-1">
                                  <Clock className="w-3 h-3 text-[#70685e]" />
                                  {session.time_formatted}
                                </span>
                              )}
                              {session.merged_from_day && (
                                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-[#fef3c7] text-[#92400e] border border-[#fde68a]">
                                  Merged Double Split
                                </span>
                              )}
                            </div>
                            <h3 className="text-base font-extrabold text-[#171513]">
                              {session.day_name || 'Workout Session'}
                            </h3>
                            <p className="text-xs text-[#70685e] italic">
                              Target Focus: {session.target_focus || 'Full Routine'}
                            </p>
                          </div>

                          <div className="flex items-center gap-3">
                            <div className="text-right">
                              <span className="text-xs font-black text-[#171513] block">
                                {session.total_volume_kg} kg
                              </span>
                              <span className="text-[10px] text-[#70685e] block">
                                {session.duration_minutes} min • {session.sets_count || session.sets?.length || 0} sets
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => setExpandedSessionId(isExpanded ? null : session.id)}
                              className="p-2 rounded-xl bg-[#f5f0e6] hover:bg-[#e6dfd3] text-[#171513] transition-colors cursor-pointer"
                              title="Toggle Set Details"
                            >
                              {isExpanded ? (
                                <ChevronUp className="w-4 h-4" />
                              ) : (
                                <ChevronDown className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Expandable Set Details */}
                        {isExpanded && (
                          <div className="mt-3 pt-3 border-t border-[#e6dfd3] space-y-2">
                            <div className="text-[10px] font-extrabold uppercase text-[#70685e] tracking-wider">
                              Logged Exercise Sets & Timestamps
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {(session.sets || []).map((s, idx) => (
                                <div
                                  key={s.id || idx}
                                  className="p-2.5 rounded-xl bg-[#fbfaf8] border border-[#e6dfd3] flex items-center justify-between text-xs"
                                >
                                  <div>
                                    <span className="font-extrabold text-[#171513] block">
                                      {s.exercise_name || `Exercise Set`}
                                    </span>
                                    <span className="text-[10px] text-[#70685e] italic">
                                      Set #{s.set_number}
                                    </span>
                                  </div>
                                  <div className="text-right">
                                    <span className="font-black text-[#171513] block">
                                      {s.weight_kg} kg × {s.reps_completed} reps
                                    </span>
                                    {s.logged_at && (
                                      <span className="text-[9px] text-[#a8a29e]">
                                        {new Date(s.logged_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>

                            {(!session.sets || session.sets.length === 0) && (
                              <div className="text-xs text-[#70685e] italic py-2">
                                No individual set entries logged for this session.
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
