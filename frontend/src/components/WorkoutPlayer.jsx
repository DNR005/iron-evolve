import React, { useState } from 'react';
import {
  Play,
  Pause,
  Plus,
  Trash2,
  Check,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Flame,
  Award
} from 'lucide-react';
import ExerciseMotionGraphic from './ExerciseMotionGraphic';

/**
 * Minimalist Workout Player (White & Beige Edition)
 * - Self-paced: NO annoying timers forcing the user.
 * - Manual Set / Rep / Weight logging with instant toggles.
 * - Smooth 2D SVG Biomechanical Animation with clear form cues.
 */

export default function WorkoutPlayer({
  exercises = [],
  dayName = 'Session',
  onFinishWorkout,
  onLogSetBackend,
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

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
      }));
    });
    return initial;
  });

  const currentEx = exercises[currentIndex] || exercises[0] || {
    name: 'Barbell Bench Press',
    target: 'chest',
    sets: 3,
    reps: '10',
  };

  const currentSets = exerciseSets[currentIndex] || [];

  const updateSetField = (setIdx, field, val) => {
    setExerciseSets((prev) => {
      const copy = { ...prev };
      const sets = [...(copy[currentIndex] || [])];
      sets[setIdx] = { ...sets[setIdx], [field]: val };
      copy[currentIndex] = sets;
      return copy;
    });
  };

  const toggleSetComplete = (setIdx) => {
    setExerciseSets((prev) => {
      const copy = { ...prev };
      const sets = [...(copy[currentIndex] || [])];
      const isNowCompleted = !sets[setIdx].completed;
      sets[setIdx] = { ...sets[setIdx], completed: isNowCompleted };
      copy[currentIndex] = sets;

      if (isNowCompleted && onLogSetBackend) {
        onLogSetBackend(currentEx, sets[setIdx]);
      }
      return copy;
    });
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
      });
      copy[currentIndex] = sets;
      return copy;
    });
  };

  const removeSet = (setIdx) => {
    setExerciseSets((prev) => {
      const copy = { ...prev };
      const sets = (copy[currentIndex] || []).filter((_, idx) => idx !== setIdx);
      copy[currentIndex] = sets.map((s, idx) => ({ ...s, set_num: idx + 1 }));
      return copy;
    });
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

  const completedSetsCount = currentSets.filter((s) => s.completed).length;

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col space-y-5 font-sans">
      {/* 2D Realistic Animation */}
      <ExerciseMotionGraphic
        muscle={currentEx.target || currentEx.exercise?.primary_muscle || 'chest'}
        exerciseName={currentEx.name || currentEx.exercise?.name || 'Bench Press'}
        isPlaying={isPlaying}
      />

      {/* Exercise Card & Set Management */}
      <div className="bg-[#ffffff] border border-[#e6dfd3] rounded-2xl p-5 shadow-xs">
        <div className="flex items-start justify-between pb-4 border-b border-[#e6dfd3]">
          <div>
            <div className="flex items-center gap-2 mb-1">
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
              className="p-2 rounded-xl border border-[#e6dfd3] bg-[#fbfaf8] hover:bg-[#f5f0e6] text-[#171513] disabled:opacity-30 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              disabled={currentIndex === exercises.length - 1}
              className="p-2 rounded-xl border border-[#e6dfd3] bg-[#fbfaf8] hover:bg-[#f5f0e6] text-[#171513] disabled:opacity-30 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Set Logging Table (Self-Paced, No Timing) */}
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
                    ? 'bg-[#f5f0e6] border-[#171513]'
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
                    className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold transition-all cursor-pointer ${
                      s.completed
                        ? 'bg-[#171513] text-[#c29d59]'
                        : 'bg-[#ffffff] border border-[#e6dfd3] text-[#a8a29e] hover:border-[#171513]'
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
              className="px-3 py-1.5 rounded-xl border border-[#e6dfd3] bg-[#fbfaf8] hover:bg-[#f5f0e6] text-[#171513] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#c29d59]" />
              <span>Add Set</span>
            </button>

            <span className="text-xs text-[#70685e] font-bold">
              {completedSetsCount} of {currentSets.length} sets logged
            </span>
          </div>
        </div>
      </div>

      {/* Finish Session Footer */}
      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={handlePrev}
          disabled={currentIndex === 0}
          className="py-2.5 px-4 rounded-xl text-[#70685e] hover:text-[#171513] font-bold text-xs disabled:opacity-30 cursor-pointer"
        >
          Previous Movement
        </button>

        {currentIndex === exercises.length - 1 ? (
          <button
            type="button"
            onClick={onFinishWorkout}
            className="py-3 px-6 rounded-xl bg-[#171513] hover:bg-[#2b2724] text-[#fbfaf8] font-bold text-xs flex items-center gap-2 cursor-pointer shadow-xs"
          >
            <CheckCircle2 className="w-4 h-4 text-[#c29d59]" />
            <span>Complete Session</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleNext}
            className="py-2.5 px-5 rounded-xl bg-[#171513] hover:bg-[#2b2724] text-[#fbfaf8] font-bold text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <span>Next Movement</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
