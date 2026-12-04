import React, { useState, useEffect, useMemo } from 'react';
import {
  Play,
  Pause,
  Plus,
  Trash2,
  Check,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock,
  Dumbbell,
  Layers,
  Sparkles,
  Zap,
} from 'lucide-react';
import WorkoutAvatar from './WorkoutAvatar';
import { useSessionTimer } from '../hooks/useSessionTimer';
import { useWorkoutRealtime } from '../hooks/useWorkoutRealtime';
import { trainingAPI } from '../api/client';

export default function WorkoutPlayer({
  activeSession,
  exercises = [],
  dayName = 'Session',
  onFinishWorkout,
  onLogSetBackend,
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [sessionStatus, setSessionStatus] = useState(activeSession?.status || 'ACTIVE');
  const [pausedAt, setPausedAt] = useState(activeSession?.paused_at || null);
  const [autoAdvanceMsg, setAutoAdvanceMsg] = useState('');

  // Live timer from authoritative backend timestamp
  const { formatted: timerFormatted } = useSessionTimer(
    activeSession?.started_at,
    pausedAt,
    sessionStatus
  );

  // Set-level state per exercise index
  const [exerciseSets, setExerciseSets] = useState(() => {
    const initial = {};
    exercises.forEach((ex, idx) => {
      const defaultWeight = parseFloat(ex.weight) || 45.0;
      const count = ex.sets || 3;
      initial[idx] = Array.from({ length: count }, (_, sIdx) => ({
        id: `${idx}-${sIdx}`,
        set_num: sIdx + 1,
        weight: defaultWeight,
        reps: parseInt(ex.reps) || 10,
        completed: false,
        backend_id: null,
      }));
    });
    return initial;
  });

  // Real-time synchronization across browser tabs
  useWorkoutRealtime({
    sessionId: activeSession?.id,
    onSetLogged: (newSet) => {
      // Find matching exercise and set
      setExerciseSets((prev) => {
        const copy = { ...prev };
        exercises.forEach((ex, idx) => {
          if (
            ex.id === newSet.workout_exercise ||
            ex.workout_exercise_id === newSet.workout_exercise ||
            ex.exercise?.id === newSet.workout_exercise?.exercise
          ) {
            const sets = [...(copy[idx] || [])];
            const targetSetIdx = sets.findIndex(
              (s) => s.set_num === newSet.set_number
            );
            if (targetSetIdx !== -1) {
              sets[targetSetIdx] = {
                ...sets[targetSetIdx],
                weight: newSet.weight_kg,
                reps: newSet.reps_completed,
                completed: true,
                backend_id: newSet.id,
              };
            }
            copy[idx] = sets;
          }
        });
        return copy;
      });
    },
    onSetDeleted: (deletedSetId) => {
      setExerciseSets((prev) => {
        const copy = { ...prev };
        Object.keys(copy).forEach((idx) => {
          copy[idx] = copy[idx].filter((s) => s.backend_id !== deletedSetId);
        });
        return copy;
      });
    },
    onSessionPaused: (data) => {
      setSessionStatus('PAUSED');
      setPausedAt(data.paused_at || new Date().toISOString());
    },
    onSessionResumed: () => {
      setSessionStatus('ACTIVE');
      setPausedAt(null);
    },
    onSessionCompleted: () => {
      if (onFinishWorkout) onFinishWorkout();
    },
  });

  const currentEx = exercises[currentIndex] || exercises[0] || {
    name: 'Barbell Bench Press',
    target: 'chest',
    sets: 3,
    reps: '10',
  };

  const currentSets = exerciseSets[currentIndex] || [];

  // Cumulative volume calculation
  const totalVolume = useMemo(() => {
    let vol = 0;
    Object.values(exerciseSets).forEach((sets) => {
      sets.forEach((s) => {
        if (s.completed) {
          vol += (parseFloat(s.weight) || 0) * (parseInt(s.reps) || 0);
        }
      });
    });
    return Math.round(vol);
  }, [exerciseSets]);

  const totalCompletedSets = useMemo(() => {
    let count = 0;
    Object.values(exerciseSets).forEach((sets) => {
      sets.forEach((s) => {
        if (s.completed) count += 1;
      });
    });
    return count;
  }, [exerciseSets]);

  const updateSetField = (setIdx, field, val) => {
    setExerciseSets((prev) => {
      const copy = { ...prev };
      const sets = [...(copy[currentIndex] || [])];
      sets[setIdx] = { ...sets[setIdx], [field]: val };
      copy[currentIndex] = sets;
      return copy;
    });
  };

  const toggleSetComplete = async (setIdx) => {
    const targetSet = currentSets[setIdx];
    const isNowCompleted = !targetSet.completed;

    const nextSets = [...currentSets];
    nextSets[setIdx] = { ...nextSets[setIdx], completed: isNowCompleted };

    setExerciseSets((prev) => ({
      ...prev,
      [currentIndex]: nextSets,
    }));

    if (isNowCompleted && onLogSetBackend) {
      const idempotencyKey = `set_${activeSession?.id || 'live'}_${currentEx.id || currentIndex}_${setIdx}_${Date.now()}`;
      onLogSetBackend(currentEx, {
        ...targetSet,
        idempotency_key: idempotencyKey,
      });
    }

    // Auto-advance logic: When user completes all sets for the movement
    const allSetsDone = nextSets.length > 0 && nextSets.every((s) => s.completed);
    if (isNowCompleted && allSetsDone) {
      if (currentIndex < exercises.length - 1) {
        const nextExName = exercises[currentIndex + 1]?.name || exercises[currentIndex + 1]?.exercise?.name || 'next exercise';
        setAutoAdvanceMsg(`All sets completed! Advancing to ${nextExName}...`);
        setTimeout(() => {
          setCurrentIndex((prev) => Math.min(prev + 1, exercises.length - 1));
          setAutoAdvanceMsg('');
        }, 900);
      } else {
        setAutoAdvanceMsg('All exercises & sets complete! You can now finish the workout.');
      }
    } else {
      setAutoAdvanceMsg('');
    }
  };

  const addSet = () => {
    setExerciseSets((prev) => {
      const copy = { ...prev };
      const sets = [...(copy[currentIndex] || [])];
      const lastSet = sets[sets.length - 1];
      sets.push({
        id: `${currentIndex}-${sets.length}`,
        set_num: sets.length + 1,
        weight: lastSet ? lastSet.weight : 45.0,
        reps: lastSet ? lastSet.reps : 10,
        completed: false,
        backend_id: null,
      });
      copy[currentIndex] = sets;
      return copy;
    });
  };

  const removeSet = async (setIdx) => {
    const targetSet = currentSets[setIdx];
    if (targetSet?.backend_id && activeSession?.id) {
      try {
        await trainingAPI.deleteSet(activeSession.id, targetSet.backend_id);
      } catch (e) {
        console.error('Failed to delete set from backend:', e);
      }
    }

    setExerciseSets((prev) => {
      const copy = { ...prev };
      const sets = (copy[currentIndex] || []).filter((_, idx) => idx !== setIdx);
      copy[currentIndex] = sets.map((s, idx) => ({ ...s, set_num: idx + 1 }));
      return copy;
    });
  };

  const handleTogglePause = async () => {
    if (!activeSession?.id) return;
    try {
      if (sessionStatus === 'ACTIVE') {
        await trainingAPI.pauseSession(activeSession.id);
        setSessionStatus('PAUSED');
        setPausedAt(new Date().toISOString());
      } else {
        await trainingAPI.resumeSession(activeSession.id);
        setSessionStatus('ACTIVE');
        setPausedAt(null);
      }
    } catch (e) {
      console.error('Failed to toggle session pause state:', e);
    }
  };

  const handleNext = () => {
    if (currentIndex < exercises.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  const completedCurrentExSets = currentSets.filter((s) => s.completed).length;

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col space-y-4 font-sans">
      {/* Live Session Telemetry Bar */}
      <div className="p-3.5 rounded-2xl bg-[#ffffff] border border-[#e6dfd3] shadow-xs flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full ${sessionStatus === 'ACTIVE' ? 'bg-[#16a34a] animate-pulse' : 'bg-[#d97706]'}`} />
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#70685e]" />
              <span className="text-sm font-black text-[#171513] tracking-wider">
                {timerFormatted}
              </span>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 text-xs text-[#70685e]">
            <Dumbbell className="w-3.5 h-3.5 text-[#801426]" />
            <span className="font-bold text-[#171513]">{totalVolume.toLocaleString()}</span> kg volume
          </div>

          <div className="hidden sm:flex items-center gap-1.5 text-xs text-[#70685e]">
            <Layers className="w-3.5 h-3.5 text-[#801426]" />
            <span className="font-bold text-[#171513]">{totalCompletedSets}</span> sets logged
          </div>
        </div>

        {/* Pause / Resume Session Button */}
        {activeSession?.id && (
          <button
            type="button"
            onClick={handleTogglePause}
            className={`py-1.5 px-3 rounded-xl border text-xs font-extrabold flex items-center gap-1.5 cursor-pointer active:scale-[0.96] transition-all duration-150 ${
              sessionStatus === 'ACTIVE'
                ? 'bg-[#f5f0e6] border-[#e6dfd3] text-[#171513] hover:border-[#171513]'
                : 'bg-[#171513] border-[#171513] text-[#fbfaf8]'
            }`}
          >
            {sessionStatus === 'ACTIVE' ? (
              <>
                <Pause className="w-3.5 h-3.5 text-[#c29d59]" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 text-[#c29d59] fill-current" />
                <span>Resume Session</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Auto-Advance Notification Banner */}
      {autoAdvanceMsg && (
        <div className="p-3 rounded-xl bg-[#fcf2f4] border border-[#f3cbd2] text-[#801426] text-xs font-bold flex items-center justify-between animate-fade-in shadow-2xs">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-[#801426] animate-bounce" />
            <span>{autoAdvanceMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              if (currentIndex < exercises.length - 1) setCurrentIndex(prev => prev + 1);
            }}
            className="underline cursor-pointer hover:text-[#5a0e1c]"
          >
            Advance Now &rarr;
          </button>
        </div>
      )}

      {/* High-Fidelity Cybernetic Cyborg Avatar with Biomechanical Engine */}
      <WorkoutAvatar
        muscle={currentEx.target || currentEx.exercise?.primary_muscle || 'chest'}
        exerciseName={currentEx.name || currentEx.exercise?.name || 'Bench Press'}
        isPlaying={isPlaying && sessionStatus === 'ACTIVE'}
        completedReps={completedCurrentExSets}
      />

      {/* Exercise Card & Set Management */}
      <div className="bg-[#ffffff] border border-[#e6dfd3] rounded-2xl p-5 shadow-xs">
        <div className="flex items-start justify-between pb-4 border-b border-[#e6dfd3]">
          <div>
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-[#f5f0e6] text-[#70685e]">
                Movement {currentIndex + 1} of {exercises.length}
              </span>
              {currentEx.is_merged && (
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-[#fef3c7] text-[#92400e] border border-[#fde68a]">
                  Merged Muscle ({currentEx.merged_from})
                </span>
              )}
            </div>
            <h2 className="text-xl font-extrabold text-[#171513]">
              {currentEx.name || currentEx.exercise?.name}
            </h2>
            <p className="text-xs text-[#70685e] italic">
              Target: {currentEx.target || currentEx.exercise?.primary_muscle} • Rep Range: {currentEx.rep_range || '8-12'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrev}
              disabled={currentIndex === 0}
              className="p-2 rounded-xl border border-[#e6dfd3] bg-[#fbfaf8] hover:bg-[#f5f0e6] text-[#171513] disabled:opacity-30 cursor-pointer active:scale-[0.95] transition-all"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              disabled={currentIndex === exercises.length - 1}
              className="p-2 rounded-xl border border-[#e6dfd3] bg-[#fbfaf8] hover:bg-[#f5f0e6] text-[#171513] disabled:opacity-30 cursor-pointer active:scale-[0.95] transition-all"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Set Logging Table (Self-Paced, Manual Logging) */}
        <div className="mt-4">
          <div className="grid grid-cols-12 text-[10px] font-extrabold uppercase tracking-wider text-[#70685e] pb-2 px-2">
            <span className="col-span-2">Set</span>
            <span className="col-span-4">Weight (kg)</span>
            <span className="col-span-4">Reps Done</span>
            <span className="col-span-2 text-right">Log</span>
          </div>

          <div className="space-y-2">
            {currentSets.map((s, sIdx) => (
              <div
                key={s.id || sIdx}
                className={`grid grid-cols-12 items-center px-3 py-2.5 rounded-xl border transition-all ${
                  s.completed
                    ? 'bg-[#f5f0e6] border-[#171513] shadow-2xs'
                    : 'bg-[#fbfaf8] border-[#e6dfd3]'
                }`}
              >
                <div className="col-span-2 font-extrabold text-xs text-[#171513]">
                  #{s.set_num}
                </div>

                {/* Weight Field */}
                <div className="col-span-4 pr-2">
                  <input
                    type="number"
                    step="0.5"
                    value={s.weight}
                    onChange={(e) => updateSetField(sIdx, 'weight', parseFloat(e.target.value) || 0)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#ffffff] border border-[#e6dfd3] text-xs font-bold text-[#171513] focus:outline-none focus:border-[#171513]"
                  />
                </div>

                {/* Reps Field */}
                <div className="col-span-4 pr-2">
                  <input
                    type="number"
                    value={s.reps}
                    onChange={(e) => updateSetField(sIdx, 'reps', parseInt(e.target.value) || 0)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#ffffff] border border-[#e6dfd3] text-xs font-bold text-[#171513] focus:outline-none focus:border-[#171513]"
                  />
                </div>

                {/* Complete / Remove Actions */}
                <div className="col-span-2 flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleSetComplete(sIdx)}
                    className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold transition-all cursor-pointer active:scale-[0.94] ${
                      s.completed
                        ? 'bg-[#801426] text-[#ffffff] shadow-2xs'
                        : 'bg-[#ffffff] border border-[#e6dfd3] text-[#a8a29e] hover:border-[#801426]'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  {currentSets.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeSet(sIdx)}
                      className="p-1 text-[#a8a29e] hover:text-[#991b1b] cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Add Set Button */}
          <div className="mt-3 flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={addSet}
              className="px-3 py-1.5 rounded-xl border border-[#e6dfd3] bg-[#fbfaf8] hover:bg-[#f5f0e6] text-[#171513] text-xs font-bold flex items-center gap-1.5 cursor-pointer active:scale-[0.96] transition-all"
            >
              <Plus className="w-3.5 h-3.5 text-[#c29d59]" />
              <span>Add Set</span>
            </button>

            <span className="text-xs text-[#70685e] font-bold">
              {completedCurrentExSets} of {currentSets.length} sets logged
            </span>
          </div>
        </div>
      </div>

      {/* Navigation & Complete Session Footer */}
      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={handlePrev}
          disabled={currentIndex === 0}
          className="py-2.5 px-4 rounded-xl text-[#70685e] hover:text-[#171513] font-bold text-xs disabled:opacity-30 cursor-pointer active:scale-[0.98] transition-all"
        >
          Previous Movement
        </button>

        {currentIndex === exercises.length - 1 ? (
          <button
            type="button"
            onClick={onFinishWorkout}
            className={`py-3 px-6 rounded-xl font-bold text-xs flex items-center gap-2 cursor-pointer active:scale-[0.98] shadow-xs transition-all ${
              completedCurrentExSets === currentSets.length && currentSets.length > 0
                ? 'bg-[#16a34a] hover:bg-[#15803d] text-white ring-2 ring-[#86efac]'
                : 'bg-[#171513] hover:bg-[#2b2724] text-[#fbfaf8]'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 text-[#c29d59]" />
            <span>Complete Session</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleNext}
            className={`py-2.5 px-5 rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer active:scale-[0.98] transition-all ${
              completedCurrentExSets === currentSets.length && currentSets.length > 0
                ? 'bg-[#171513] hover:bg-[#2b2724] text-[#c29d59] ring-2 ring-[#c29d59]'
                : 'bg-[#171513] hover:bg-[#2b2724] text-[#fbfaf8]'
            }`}
          >
            <span>{completedCurrentExSets === currentSets.length && currentSets.length > 0 ? 'Next Movement →' : 'Next Movement'}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
