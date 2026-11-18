import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  CheckCircle2,
  Dumbbell,
  Flame,
  Volume2,
  VolumeX,
  Maximize2
} from 'lucide-react';

/**
 * WorkoutPlayer Component
 * Inspired directly by modern interactive fitness video/2D players (Image 1).
 * Features live timer, animated athletic bench/standing figure with 2D pulsing muscle fibers,
 * glassmorphism transport controls, and set completion tracker.
 */

// Vector graphic of an athlete performing an exercise with 2D animated glowing muscle fibers
const ExerciseIllustration = ({ muscleGroup = 'triceps', isPlaying = true }) => {
  return (
    <div className="relative w-full h-64 sm:h-72 rounded-3xl bg-gradient-to-b from-[#161a24] to-[#0c0f17] border border-slate-800/80 flex items-center justify-center overflow-hidden shadow-2xl">
      {/* Background radial spotlight */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-red-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* SVG Canvas depicting Athlete on Bench / Lifting */}
      <svg
        viewBox="0 0 320 220"
        className="w-full h-full max-w-sm drop-shadow-2xl select-none"
      >
        <defs>
          {/* Neon Glow Filters */}
          <filter id="neon-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient id="muscleGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f87171" />
            <stop offset="100%" stopColor="#ef4444" />
          </linearGradient>
        </defs>

        {/* WORKOUT BENCH */}
        <g stroke="#334155" strokeWidth="2.5" fill="none">
          {/* Bench Pad */}
          <path d="M70 125 L230 135 L225 145 L65 135 Z" fill="#1e293b" stroke="#475569" strokeWidth="2" />
          {/* Legs & Frame */}
          <path d="M95 135 L75 185 M85 185 L65 185" strokeWidth="4" strokeLinecap="round" stroke="#1e293b" />
          <path d="M195 135 L215 185 M205 185 L225 185" strokeWidth="4" strokeLinecap="round" stroke="#1e293b" />
          <path d="M75 185 L215 185" strokeWidth="3" stroke="#0f172a" />
        </g>

        {/* ATHLETE BODY (Monochrome athletic mannequin) */}
        <g fill="#cbd5e1" stroke="#94a3b8" strokeWidth="1">
          {/* Head resting on bench */}
          <ellipse cx="85" cy="120" rx="12" ry="10" fill="#94a3b8" />
          {/* Neck */}
          <path d="M95 122 L110 124 L108 132 L94 130 Z" fill="#64748b" />
          {/* Torso lying back */}
          <path d="M105 122 Q150 126 175 130 L170 148 Q130 144 100 138 Z" fill="#475569" />
          {/* Pelvis & Shorts */}
          <path d="M175 130 L200 133 L195 155 L168 150 Z" fill="#0f172a" stroke="#1e293b" strokeWidth="2" />
          {/* Leg & Foot planted firmly on ground */}
          <path d="M198 136 Q220 142 225 165 L220 195 L245 195" fill="none" stroke="#64748b" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
        </g>

        {/* BARBELL & WEIGHT PLATES */}
        <g stroke="#94a3b8" strokeWidth="3">
          <line x1="60" y1="90" x2="110" y2="75" stroke="#e2e8f0" strokeWidth="4" />
          {/* Weight plates */}
          <rect x="52" y="65" width="8" height="40" rx="2" fill="#0f172a" stroke="#475569" strokeWidth="2" />
          <rect x="42" y="70" width="8" height="30" rx="2" fill="#0f172a" stroke="#475569" strokeWidth="2" />
        </g>

        {/* ARMS EXTENDING UPWARDS TO BARBELL */}
        <g fill="#94a3b8">
          {/* Forearms gripping bar */}
          <path d="M102 85 L125 110 L118 116 L95 90 Z" fill="#64748b" />
        </g>

        {/* TARGET MUSCLE HIGHLIGHT (TRICEPS) WITH 2D ANIMATED PULSE */}
        <g
          className={isPlaying ? 'animate-muscle-pulse' : ''}
          filter="url(#neon-glow)"
        >
          {/* Lateral & Long Head of Triceps */}
          <path
            d="M108 110 Q124 104 135 116 Q130 128 116 124 Z"
            fill="url(#muscleGrad)"
            stroke="#fca5a5"
            strokeWidth="1.5"
          />
          {/* Medial Head */}
          <path
            d="M125 112 Q138 114 142 122 Q132 126 122 120 Z"
            fill="url(#muscleGrad)"
            stroke="#fca5a5"
            strokeWidth="1.5"
          />
          {/* Tendon fiber accent */}
          <path d="M112 114 Q125 110 134 118" stroke="#ffffff" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        </g>

        {/* Interactive Pulse Rings around target muscle */}
        {isPlaying && (
          <circle
            cx="126"
            cy="118"
            r="16"
            fill="none"
            stroke="#ef4444"
            strokeWidth="1"
            className="animate-ping opacity-60"
          />
        )}
      </svg>

      {/* Floating 2D Status Tag */}
      <div className="absolute top-4 right-4 flex items-center space-x-2 px-3 py-1 rounded-full bg-slate-900/80 border border-slate-700/70 backdrop-blur-md">
        <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-200">
          Target: {muscleGroup}
        </span>
      </div>

      {/* Live Intensity Gauge Badge */}
      <div className="absolute bottom-4 left-4 flex items-center space-x-1.5 px-3 py-1 rounded-xl bg-slate-950/80 border border-red-500/30 text-red-400 text-xs font-mono">
        <Flame className="w-3.5 h-3.5 fill-red-500 text-red-500" />
        <span>Peak Stimulus</span>
      </div>
    </div>
  );
};

export default function WorkoutPlayer({
  exercises = [
    { name: 'EZ Barbell Lying Triceps Extension', sets: 4, reps: '10-12', weight: '30 kg', target: 'triceps' },
    { name: 'Incline Dumbbell Press', sets: 4, reps: '8-10', weight: '24 kg', target: 'chest' },
    { name: 'Barbell Overhead Press', sets: 3, reps: '8', weight: '45 kg', target: 'shoulders' },
    { name: 'Cable Lateral Raise', sets: 3, reps: '12-15', weight: '10 kg', target: 'shoulders' },
    { name: 'Standing Calf Raise', sets: 4, reps: '15', weight: '60 kg', target: 'calves' },
  ],
  onFinishWorkout,
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [seconds, setSeconds] = useState(27);
  const [completedSets, setCompletedSets] = useState({}); // { [exIndex]: count }
  const timerRef = useRef(null);

  const currentEx = exercises[currentIndex] || exercises[0];

  // Timer interval
  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [isPlaying]);

  const formatTime = (totalSec) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleNext = () => {
    if (currentIndex < exercises.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setSeconds(0);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
      setSeconds(0);
    }
  };

  const logCurrentSet = () => {
    setCompletedSets((prev) => {
      const cur = prev[currentIndex] || 0;
      const next = cur + 1;
      return { ...prev, [currentIndex]: next };
    });
  };

  const totalSets = currentEx.sets || 4;
  const currentLogged = completedSets[currentIndex] || 0;

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col space-y-4 select-none">
      {/* 2D Animated Graphic Viewport */}
      <ExerciseIllustration
        muscleGroup={currentEx.target}
        isPlaying={isPlaying}
      />

      {/* Exercise Information & Timer Block */}
      <div className="px-2">
        <div className="flex items-baseline justify-between">
          <div className="text-4xl sm:text-5xl font-black font-mono tracking-tight text-white flex items-center space-x-2">
            <span>{formatTime(seconds)}</span>
          </div>

          <div className="text-right">
            <span className="text-xs uppercase tracking-widest font-mono text-red-500 font-bold">
              Exercise {currentIndex + 1}/{exercises.length}
            </span>
            <div className="text-xs text-slate-400 font-medium">
              {currentLogged} of {totalSets} Sets Done
            </div>
          </div>
        </div>

        <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight mt-1">
          {currentEx.name}
        </h2>
        <div className="flex items-center space-x-3 text-xs text-slate-400 mt-1">
          <span className="flex items-center space-x-1">
            <Dumbbell className="w-3.5 h-3.5 text-slate-500" />
            <span>Target: <strong className="text-slate-200">{currentEx.weight || '30 kg'}</strong></span>
          </span>
          <span>•</span>
          <span>Reps: <strong className="text-slate-200">{currentEx.reps || '10-12'}</strong></span>
        </div>
      </div>

      {/* Glassmorphism Transport Pill (matching Image 1) */}
      <div className="relative w-full rounded-2xl glass-pill p-3 sm:p-4 flex items-center justify-between border border-slate-700/60 shadow-xl overflow-hidden">
        {/* Subtle running background progress bar */}
        <div
          className="absolute inset-y-0 left-0 bg-red-600/10 pointer-events-none transition-all duration-300"
          style={{ width: `${Math.min(100, (seconds % 60) * 1.66)}%` }}
        />

        {/* Previous Button */}
        <button
          type="button"
          onClick={handlePrev}
          disabled={currentIndex === 0}
          className="relative z-10 w-12 h-12 rounded-xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 active:scale-95 transition disabled:opacity-30 disabled:pointer-events-none"
        >
          <SkipBack className="w-6 h-6 fill-current" />
        </button>

        {/* Big Play / Pause Button */}
        <button
          type="button"
          onClick={() => setIsPlaying(!isPlaying)}
          className="relative z-10 w-16 h-16 rounded-2xl bg-white text-slate-950 flex items-center justify-center hover:bg-slate-100 active:scale-95 shadow-[0_0_25px_rgba(255,255,255,0.4)] transition"
        >
          {isPlaying ? (
            <Pause className="w-7 h-7 fill-current stroke-current" />
          ) : (
            <Play className="w-7 h-7 fill-current stroke-current ml-0.5" />
          )}
        </button>

        {/* Next Button */}
        <button
          type="button"
          onClick={handleNext}
          disabled={currentIndex === exercises.length - 1}
          className="relative z-10 w-12 h-12 rounded-xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 active:scale-95 transition disabled:opacity-30 disabled:pointer-events-none"
        >
          <SkipForward className="w-6 h-6 fill-current" />
        </button>
      </div>

      {/* Set Completion & Log Bar */}
      <div className="flex items-center justify-between gap-3 px-1">
        <button
          type="button"
          onClick={logCurrentSet}
          className="flex-1 py-3 px-4 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-sm flex items-center justify-center space-x-2 glow-btn transition active:scale-98"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>Log Set ({currentLogged + 1}/{totalSets})</span>
        </button>

        <button
          type="button"
          onClick={() => setSeconds(0)}
          className="py-3 px-3.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 transition text-xs font-semibold flex items-center space-x-1"
          title="Reset timer"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Motivational Coaching Footer (Image 1 reference) */}
      <div className="text-center pt-2">
        <p className="text-sm font-bold tracking-wider text-slate-300 uppercase">
          Form Matters. Reps Count.
        </p>
      </div>
    </div>
  );
}
