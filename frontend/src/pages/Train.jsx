import React, { useState, useEffect } from 'react';
import { trainingAPI } from '../api/client';
import WorkoutPlayer from '../components/WorkoutPlayer';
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
  Check
} from 'lucide-react';

export const Train = () => {
  const [plan, setPlan] = useState(null);
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [activeSession, setActiveSession] = useState(null);
  const [playerExercises, setPlayerExercises] = useState([]);
  const [missedStatus, setMissedStatus] = useState(null);
  const [currentWeek, setCurrentWeek] = useState(1);
  const [currentSplit, setCurrentSplit] = useState('ppl');
  const [notification, setNotification] = useState('');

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

  useEffect(() => {
    fetchPlanAndStatus();
  }, []);

  // Switch or Regenerate Split
  const handleSwitchSplit = async (newSplit) => {
    try {
      setLoading(true);
      setCurrentSplit(newSplit);
      const res = await trainingAPI.generatePlan({
        split_type: newSplit,
        week_number: currentWeek,
      });
      setPlan(res.data);
      setNotification(`Switched split to ${newSplit.toUpperCase()}.`);
      setTimeout(() => setNotification(''), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Switch Week variation (1..4)
  const handleSwitchWeek = async (weekNum) => {
    try {
      setLoading(true);
      setCurrentWeek(weekNum);
      const res = await trainingAPI.generatePlan({
        split_type: currentSplit,
        week_number: weekNum,
      });
      setPlan(res.data);
      setNotification(`Week ${weekNum} programming loaded.`);
      setTimeout(() => setNotification(''), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Start Standard Session
  const handleStartWorkout = async (day) => {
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
      }));
      setPlayerExercises(exercisesToPlay);
    } catch (err) {
      console.error('Failed to start session:', err);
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

  // Log Set to Backend
  const handleLogSetBackend = async (exercise, setData) => {
    if (!activeSession) return;
    try {
      await trainingAPI.logSet(activeSession.id, {
        workout_exercise_id: exercise.workout_exercise_id || exercise.id,
        set_number: setData.set_num,
        weight_kg: setData.weight,
        reps_completed: setData.reps,
      });
    } catch (err) {
      console.error('Failed to record set:', err);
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
          <h1 className="text-xl font-extrabold text-[#171513]">
            {activeSession ? 'Active Session' : 'Training Schedule'}
          </h1>
          <p className="text-xs text-[#70685e] italic">
            6-day structured split with week-to-week progressive adaptation.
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
                className={`w-7 h-7 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                  currentWeek === wk
                    ? 'bg-[#171513] text-[#fbfaf8]'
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
            exercises={playerExercises}
            dayName={activeSession.day_name}
            onFinishWorkout={handleFinishWorkout}
            onLogSetBackend={handleLogSetBackend}
          />
        </div>
      ) : (
        <>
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
                    className="py-1.5 px-3 rounded-xl bg-[#171513] text-[#fbfaf8] hover:bg-[#2b2724] text-xs font-bold cursor-pointer"
                  >
                    Merge Muscles Today
                  </button>
                  <button
                    type="button"
                    onClick={handleShiftSchedule}
                    className="py-1.5 px-3 rounded-xl bg-[#ffffff] border border-[#e6dfd3] text-[#171513] text-xs font-bold hover:bg-[#f5f0e6] cursor-pointer"
                  >
                    Shift 1 Day
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 3 Split Selection Toggle Bar */}
          <div className="p-2 rounded-2xl bg-[#ffffff] border border-[#e6dfd3] shadow-xs">
            <div className="text-[10px] font-extrabold uppercase text-[#70685e] px-2 pt-1 pb-2">
              Select 6-Day Split Architecture
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                { id: 'ppl', title: 'Push / Pull / Legs', desc: 'Chest/Back/Legs x2' },
                { id: 'double_muscle', title: 'Two Muscles / Day', desc: 'Chest & Tri, Back & Bi' },
                { id: 'single_muscle', title: 'Single Muscle / Day', desc: 'Chest, Back, Shoulders...' },
              ].map((split) => (
                <button
                  key={split.id}
                  type="button"
                  onClick={() => handleSwitchSplit(split.id)}
                  className={`p-3 rounded-xl text-left border cursor-pointer transition-all ${
                    currentSplit === split.id
                      ? 'bg-[#f5f0e6] border-[#171513] shadow-xs'
                      : 'bg-[#fbfaf8] border-[#e6dfd3] hover:border-[#171513]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-xs text-[#171513]">{split.title}</span>
                    {currentSplit === split.id && <Check className="w-3.5 h-3.5 text-[#c29d59]" />}
                  </div>
                  <span className="text-[11px] text-[#70685e] block mt-0.5 italic">{split.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 6-Day Horizontal Schedule Selector */}
          <div className="grid grid-cols-2 sm:grid-cols-7 gap-2">
            {days.map((day, idx) => {
              const isSelected = idx === selectedDayIndex;
              const isRest = day.is_rest || day.day_name.includes('Rest');
              return (
                <button
                  key={day.id}
                  type="button"
                  onClick={() => setSelectedDayIndex(idx)}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-[#171513] text-[#fbfaf8] border-[#171513] shadow-xs'
                      : 'bg-[#ffffff] text-[#171513] border-[#e6dfd3] hover:bg-[#f5f0e6]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-[10px] font-extrabold uppercase ${
                      isSelected ? 'text-[#c29d59]' : 'text-[#70685e]'
                    }`}>
                      Day {day.day_number}
                    </span>
                    {isRest && (
                      <span className="text-[9px] font-bold uppercase opacity-60">
                        Rest
                      </span>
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
                    <span className="text-[10px] font-bold text-[#c29d59] uppercase">
                      Week {currentWeek} Adaptation
                    </span>
                  </div>
                  <h2 className="text-xl font-extrabold text-[#171513]">
                    {selectedDay.day_name}
                  </h2>
                  <p className="text-xs text-[#70685e] italic">
                    Focus: {selectedDay.target_focus} • Duration: {selectedDay.estimated_duration_minutes} min
                  </p>
                </div>

                {!selectedDay.day_name.includes('Rest') && (
                  <button
                    type="button"
                    onClick={() => handleStartWorkout(selectedDay)}
                    className="py-3 px-6 rounded-xl bg-[#171513] hover:bg-[#2b2724] text-[#fbfaf8] font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-xs transition-all"
                  >
                    <Play className="w-4 h-4 fill-current text-[#c29d59]" />
                    <span>Start Workout</span>
                  </button>
                )}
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
        </>
      )}
    </div>
  );
};
