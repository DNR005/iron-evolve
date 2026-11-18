import React, { useState } from 'react';
import {
  ChevronDown,
  Dumbbell,
  Clock,
  Sparkles,
  Flame,
  Check,
  Play,
  RotateCw,
  Activity
} from 'lucide-react';

/**
 * RecoveryAnatomyCard Component
 * Faithfully reproduces the aesthetic and layout of Image 2.
 * Features:
 * - 2D Smooth Animated Anatomical Silhouette with glowing muscle fibers
 * - Floating recovery percentage badges (e.g. 16% on traps, 43% on shoulders, 91% on glutes)
 * - Fresh muscle groups counter & Days since last workout
 * - Target muscles mini cards (Quads 100%, Shoulders 94%)
 * - Exercise sequence listing with muscle mini-thumbnails
 * - Glowing "Start Workout" CTA
 */

export default function RecoveryAnatomyCard({
  gymName = 'Your gym',
  duration = '45m',
  focus = 'Upper Body',
  goal = 'Get Stronger',
  daysSinceLast = 3,
  freshMuscleGroups = 2,
  targetMuscles = [
    { name: 'Quads', recovery: 100 },
    { name: 'Shoulders', recovery: 94 },
    { name: 'Chest', recovery: 88 },
  ],
  exercises = [
    { name: 'Back Squat', sets: 6, reps: 2, weight: '130 Lb', muscle: 'quads' },
    { name: 'Dumbbell Front Raise', sets: 3, reps: 13, weight: '12.5 Lb', muscle: 'shoulders' },
    { name: 'Mountain Climbers', sets: 6, reps: 20, weight: 'Bodyweight', muscle: 'abs' },
    { name: 'Overhead Dumbbell Lunge', sets: 3, reps: 12, weight: '15 Lb', muscle: 'quads' },
  ],
  onStartWorkout,
}) {
  const [activeTab, setActiveTab] = useState('workout'); // 'workout' | 'muscles'

  return (
    <div className="w-full max-w-xl mx-auto bg-[#10141f] border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-2xl text-slate-100 flex flex-col space-y-6">
      {/* Top Bar: Gym Dropdown & Options */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          className="flex items-center space-x-2 px-3 py-1.5 rounded-full bg-slate-900 border border-slate-800 hover:border-slate-700 transition"
        >
          <div className="w-5 h-5 rounded-full bg-amber-400/20 text-amber-400 font-black text-[11px] flex items-center justify-center">
            Y
          </div>
          <span className="text-xs font-semibold text-white">{gymName}</span>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
        </button>

        {/* Quick Menu Indicator */}
        <div className="flex items-center space-x-1.5 text-slate-500">
          <span className="w-1 h-1 rounded-full bg-slate-500" />
          <span className="w-1 h-1 rounded-full bg-slate-500" />
          <span className="w-1 h-1 rounded-full bg-slate-500" />
        </div>
      </div>

      {/* Filter Pills Row: [45m] [Upper Body] [Get Stronger] */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800 text-xs font-medium text-slate-300">
          <span>{duration}</span>
          <ChevronDown className="w-3 h-3 text-slate-400" />
        </div>
        <div className="flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800 text-xs font-medium text-slate-300">
          <span>{focus}</span>
          <ChevronDown className="w-3 h-3 text-slate-400" />
        </div>
        <div className="flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800 text-xs font-medium text-slate-300">
          <span>{goal}</span>
          <ChevronDown className="w-3 h-3 text-slate-400" />
        </div>
      </div>

      {/* Main Grid: Anatomy Figure & Floating Recovery Pills + Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
        {/* Left Column: Metrics & Target Muscle Cards */}
        <div className="sm:col-span-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800">
              <span className="text-2xl font-black text-white font-mono block">{daysSinceLast}</span>
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                Days Since Last Workout
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800">
              <span className="text-2xl font-black text-emerald-400 font-mono block">{freshMuscleGroups}</span>
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                Fresh Muscle Groups
              </span>
            </div>
          </div>

          {/* Target Muscles Section */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                {targetMuscles.length} Target Muscles
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {targetMuscles.map((tm) => (
                <div
                  key={tm.name}
                  className="p-2.5 rounded-2xl bg-slate-900/70 border border-slate-800 flex items-center space-x-2.5"
                >
                  <div className="w-8 h-8 rounded-xl bg-red-950/40 border border-red-800/40 flex items-center justify-center text-red-400 shrink-0">
                    <Activity className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white leading-tight">{tm.name}</div>
                    <div className="text-[11px] font-mono font-semibold text-emerald-400">{tm.recovery}%</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: 2D Animated Body Anatomy with Floating Percentage Pills */}
        <div className="sm:col-span-6 relative flex items-center justify-center p-2 min-h-[300px]">
          {/* Subtle glowing aura */}
          <div className="absolute inset-0 bg-red-600/5 rounded-full blur-2xl pointer-events-none" />

          {/* Posterior Anatomical SVG Silhouette */}
          <svg viewBox="0 0 160 320" className="w-44 h-72 drop-shadow-xl select-none">
            {/* Base body mannequin */}
            <ellipse cx="80" cy="24" rx="14" ry="17" fill="#334155" />
            <path d="M72 40 L88 40 L92 52 L68 52 Z" fill="#334155" />

            {/* HIGH STIMULUS (TRAPS & UPPER BACK): 16% Recovery (Red) */}
            <path
              d="M80 44 L66 56 L62 76 Q78 82 80 82 Q82 82 98 76 L94 56 Z"
              fill="#ef4444"
              className="animate-muscle-pulse"
              style={{ filter: 'drop-shadow(0 0 8px rgba(239, 68, 68, 0.8))' }}
            />

            {/* SHOULDERS (REAR DELTS): 43% Recovery (Coral/Red) */}
            <path
              d="M48 58 Q60 54 64 68 L58 78 Q48 74 48 58 Z M112 58 Q100 54 96 68 L102 78 Q112 74 112 58 Z"
              fill="#f87171"
              className="animate-muscle-pulse"
              style={{ filter: 'drop-shadow(0 0 6px rgba(248, 113, 113, 0.6))' }}
            />

            {/* TRICEPS & ARMS */}
            <path
              d="M42 74 Q36 92 42 104 Q50 98 48 76 Z M118 74 Q124 92 118 104 Q110 98 112 76 Z"
              fill="#ef4444"
              className="animate-muscle-pulse"
            />
            <path d="M40 106 L34 135 M120 106 L126 135" stroke="#475569" strokeWidth="5" strokeLinecap="round" />

            {/* LATS */}
            <path
              d="M63 76 Q54 94 62 118 L76 118 Q72 96 74 80 Z M97 76 Q106 94 98 118 L84 118 Q88 96 86 80 Z"
              fill="#dc2626"
            />

            {/* GLUTES: 91% Recovery (Lavender/Purple like in Image 2) */}
            <path
              d="M60 138 Q80 136 79 160 Q66 172 58 158 Z M100 138 Q80 136 81 160 Q94 172 102 158 Z"
              fill="#c084fc"
              style={{ filter: 'drop-shadow(0 0 6px rgba(192, 132, 252, 0.5))' }}
            />

            {/* HAMSTRINGS & CALVES (Rested/Gray-Violet) */}
            <path d="M58 164 Q54 186 59 206 Q76 206 77 166 Z M102 164 Q106 186 101 206 Q84 206 83 166 Z" fill="#64748b" />
            <path d="M58 218 Q50 244 56 276 L67 276 Q73 244 68 218 Z M102 218 Q110 244 104 276 L93 276 Q87 244 92 218 Z" fill="#475569" />
          </svg>

          {/* FLOATING 2D PERCENTAGE BADGES (Directly from Image 2) */}
          {/* 16% on Upper Back / Traps */}
          <div className="absolute top-12 left-1/2 -translate-x-1/2 z-10 px-2.5 py-0.5 rounded-full bg-red-600 text-white font-mono text-[11px] font-black shadow-[0_0_12px_rgba(239,68,68,0.8)] border border-red-400 animate-float-slow">
            16%
          </div>

          {/* 43% on Left Shoulder / Rear Delt */}
          <div className="absolute top-24 left-2 sm:left-4 z-10 px-2 py-0.5 rounded-full bg-red-500/90 text-white font-mono text-[10px] font-black shadow-[0_0_10px_rgba(239,68,68,0.7)] border border-red-300 animate-float-slow" style={{ animationDelay: '0.8s' }}>
            43%
          </div>

          {/* 91% on Glutes */}
          <div className="absolute top-44 left-1/2 -translate-x-1/2 z-10 px-2.5 py-0.5 rounded-full bg-purple-500 text-white font-mono text-[11px] font-black shadow-[0_0_12px_rgba(168,85,247,0.8)] border border-purple-300 animate-float-slow" style={{ animationDelay: '1.4s' }}>
            91%
          </div>
        </div>
      </div>

      {/* Exercises Section */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
            {exercises.length} Exercises Scheduled
          </span>
          <span className="text-[11px] font-mono text-red-400">Total Volume: 14 Sets</span>
        </div>

        <div className="space-y-2">
          {exercises.map((ex, i) => (
            <div
              key={ex.name}
              className="p-3 rounded-2xl bg-slate-900/60 border border-slate-800/80 hover:border-slate-700 flex items-center justify-between transition-all group"
            >
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-xl bg-slate-800 flex items-center justify-center text-slate-400 group-hover:text-red-400 group-hover:bg-red-950/30 transition">
                  <Dumbbell className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-white tracking-tight">{ex.name}</h4>
                  <div className="text-xs text-slate-400">
                    {ex.sets} Sets • {ex.reps} Reps {ex.weight ? `• ${ex.weight}` : ''}
                  </div>
                </div>
              </div>

              {/* Action icon or options */}
              <div className="text-slate-600 group-hover:text-slate-400 transition">
                <Play className="w-4 h-4 fill-current" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Sticky Glowing Action Button (Image 2) */}
      <button
        type="button"
        onClick={onStartWorkout}
        className="w-full py-4 rounded-2xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-extrabold text-base tracking-wide flex items-center justify-center space-x-2 shadow-[0_0_30px_rgba(239,68,68,0.5)] active:scale-98 transition duration-200 cursor-pointer"
      >
        <Play className="w-5 h-5 fill-current" />
        <span>Start Workout</span>
      </button>
    </div>
  );
}
