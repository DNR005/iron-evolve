import React from 'react';
import { Flame, Play, Pause, Compass, Activity } from 'lucide-react';

/**
 * Enhanced Realistic 2D Biomechanical SVG Animation Engine
 * Styled for the minimalist White & Beige aesthetic:
 * - 60 FPS GPU-accelerated cubic-bezier curves
 * - Form trajectory indicators so the athlete immediately understands the movement
 * - Active target muscle pulse with glowing warm amber/gold/crimson hues
 * - Tempo rhythm guide (Lower controlled -> Explode up)
 */

export default function ExerciseMotionGraphic({
  muscle = 'chest',
  exerciseName = 'Barbell Bench Press',
  isPlaying = true,
}) {
  const normalizedMuscle = muscle?.toLowerCase() || 'chest';
  const nameLower = exerciseName?.toLowerCase() || '';

  // Determine movement type
  let movementType = 'chest';
  let movementCue = 'Lower bar controlled to mid-chest. Drive feet down, press up explosively.';
  let targetArea = 'Pectoralis Major & Triceps';

  if (normalizedMuscle.includes('tricep') || nameLower.includes('tricep') || nameLower.includes('skull crusher')) {
    movementType = 'triceps';
    movementCue = 'Pin elbows tightly to ribs. Extend forearms down with peak horseshoe squeeze.';
    targetArea = 'Triceps Brachii (Lateral & Long Head)';
  } else if (normalizedMuscle.includes('back') || normalizedMuscle.includes('lat') || nameLower.includes('pull') || nameLower.includes('row')) {
    movementType = 'back';
    movementCue = 'Depress scapula first. Drive elbows down towards hips, squeeze lats.';
    targetArea = 'Latissimus Dorsi & Rhomboids';
  } else if (normalizedMuscle.includes('bicep') || nameLower.includes('curl')) {
    movementType = 'biceps';
    movementCue = 'Keep upper arm perpendicular. Curl weight up toward clavicle, supinate wrist.';
    targetArea = 'Biceps Brachii & Brachialis';
  } else if (normalizedMuscle.includes('shoulder') || normalizedMuscle.includes('delt') || (nameLower.includes('press') && !nameLower.includes('bench'))) {
    movementType = 'shoulder';
    movementCue = 'Press vertically overhead in natural scapular plane. Lock out over crown.';
    targetArea = 'Anterior & Lateral Deltoids';
  } else if (normalizedMuscle.includes('leg') || normalizedMuscle.includes('quad') || normalizedMuscle.includes('hamstring') || nameLower.includes('squat')) {
    movementType = 'leg';
    movementCue = 'Hinge hips back, track knees over toes. Hit parallel depth, drive through mid-foot.';
    targetArea = 'Quadriceps, Glutes & Hamstrings';
  } else if (normalizedMuscle.includes('core') || normalizedMuscle.includes('ab')) {
    movementType = 'core';
    movementCue = 'Posterior pelvic tilt. Contract lower abdominals to raise legs without swinging.';
    targetArea = 'Rectus Abdominis & Obliques';
  }

  return (
    <div className="relative w-full h-72 sm:h-80 rounded-2xl bg-[#ffffff] border border-[#e6dfd3] flex flex-col items-center justify-center overflow-hidden shadow-xs select-none">
      {/* Background Subtle Gradient & Grid */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#fbfaf8] via-[#ffffff] to-[#f5f0e6] opacity-90 pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-[#c29d59]/10 rounded-full blur-3xl pointer-events-none" />

      {/* Dynamic Biomechanical SVG Canvas */}
      <svg
        viewBox="0 0 320 220"
        className="w-full h-full max-w-md drop-shadow-sm select-none z-10"
      >
        <defs>
          {/* Target Muscle Warm Glow Filter */}
          <filter id="muscleGlowGold" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3.0" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <linearGradient id="muscleWarmGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f59e0b" />
            <stop offset="50%" stopColor="#c2410c" />
            <stop offset="100%" stopColor="#9a3412" />
          </linearGradient>

          <linearGradient id="barbellSteel" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#cbd5e1" />
            <stop offset="100%" stopColor="#64748b" />
          </linearGradient>
        </defs>

        {/* 1. CHEST / BENCH PRESS */}
        {movementType === 'chest' && (
          <g>
            {/* Bench Structure */}
            <path d="M55 140 L245 148 L240 156 L50 148 Z" fill="#171513" stroke="#2b2724" strokeWidth="2" />
            <path d="M80 148 L65 190 M200 148 L215 190 M65 190 L215 190" stroke="#70685e" strokeWidth="4" strokeLinecap="round" />

            {/* Athlete Torso & Head */}
            <ellipse cx="75" cy="135" rx="12" ry="10" fill="#2b2724" />
            <path d="M98 138 Q145 141 175 145 L170 160 Q125 155 94 150 Z" fill="#171513" />
            <path d="M175 145 L198 148 L194 168 L168 162 Z" fill="#2b2724" />
            <path d="M198 150 Q218 156 222 174 L218 192 L240 192" fill="none" stroke="#70685e" strokeWidth="6" strokeLinecap="round" />

            {/* TARGET MUSCLE: PECTORALS GLOW */}
            <path
              d="M100 137 Q126 134 142 142 L139 150 Q118 149 98 145 Z"
              fill="url(#muscleWarmGrad)"
              className="animate-muscle-pulse"
              filter="url(#muscleGlowGold)"
            />

            {/* MOVING ARMS & BARBELL (Up & Down smooth loop) */}
            <g className={isPlaying ? 'animate-bench-press' : ''}>
              {/* Forearm */}
              <line x1="116" y1="138" x2="112" y2="92" stroke="#2b2724" strokeWidth="6" strokeLinecap="round" />
              {/* Barbell Shaft */}
              <line x1="45" y1="92" x2="185" y2="92" stroke="url(#barbellSteel)" strokeWidth="4" />
              {/* Weight Plates (Cast Iron Plates) */}
              <rect x="52" y="68" width="8" height="48" rx="2" fill="#171513" stroke="#c29d59" strokeWidth="2" />
              <rect x="42" y="74" width="8" height="36" rx="2" fill="#2b2724" />
              <rect x="175" y="68" width="8" height="48" rx="2" fill="#171513" stroke="#c29d59" strokeWidth="2" />
              <rect x="185" y="74" width="8" height="36" rx="2" fill="#2b2724" />
            </g>

            {/* Form Trajectory Guide Arrow */}
            <line x1="112" y1="95" x2="112" y2="125" stroke="#c29d59" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.6" />
          </g>
        )}

        {/* 2. TRICEPS / CABLE PUSHDOWN */}
        {movementType === 'triceps' && (
          <g>
            {/* Cable Machine Frame */}
            <line x1="210" y1="15" x2="210" y2="195" stroke="#171513" strokeWidth="6" />
            <circle cx="200" cy="26" r="10" fill="#2b2724" />
            <line x1="200" y1="26" x2="155" y2="70" stroke="#70685e" strokeWidth="2" strokeDasharray="4 2" />

            {/* Athlete */}
            <circle cx="108" cy="45" r="14" fill="#2b2724" />
            <path d="M102 60 L124 60 L118 132 L98 132 Z" fill="#171513" />
            <line x1="104" y1="132" x2="96" y2="195" stroke="#70685e" strokeWidth="8" strokeLinecap="round" />
            <line x1="116" y1="132" x2="120" y2="195" stroke="#70685e" strokeWidth="8" strokeLinecap="round" />

            {/* Upper Arm pinned */}
            <line x1="116" y1="65" x2="128" y2="105" stroke="#2b2724" strokeWidth="7" strokeLinecap="round" />

            {/* TARGET MUSCLE: TRICEPS HORSESHOE */}
            <path
              d="M118 70 Q129 86 126 102 Q120 100 115 80 Z"
              fill="url(#muscleWarmGrad)"
              className="animate-muscle-pulse"
              filter="url(#muscleGlowGold)"
            />

            {/* MOVING FOREARM & ROPE */}
            <g className={isPlaying ? 'animate-tricep-pushdown' : ''}>
              <line x1="128" y1="105" x2="162" y2="105" stroke="#2b2724" strokeWidth="6" strokeLinecap="round" />
              <circle cx="162" cy="105" r="5" fill="#c29d59" />
              <line x1="162" y1="98" x2="162" y2="114" stroke="#171513" strokeWidth="4" />
            </g>
          </g>
        )}

        {/* 3. BACK / LAT PULLDOWN */}
        {movementType === 'back' && (
          <g>
            {/* Machine Top & Pulley */}
            <line x1="160" y1="10" x2="160" y2="35" stroke="#171513" strokeWidth="5" />
            <line x1="160" y1="35" x2="160" y2="60" stroke="#70685e" strokeWidth="2" strokeDasharray="3 2" />
            {/* Seat & Thigh Pad */}
            <rect x="135" y="145" width="50" height="8" rx="2" fill="#171513" />
            <line x1="160" y1="153" x2="160" y2="195" stroke="#70685e" strokeWidth="6" />

            {/* Seated Athlete */}
            <circle cx="160" cy="85" r="13" fill="#2b2724" />
            <path d="M148 100 L172 100 L168 150 L152 150 Z" fill="#171513" />
            <path d="M152 150 L140 170 L145 195 M168 150 L180 170 L175 195" stroke="#70685e" strokeWidth="7" strokeLinecap="round" />

            {/* TARGET MUSCLE: LATS SQUEEZE */}
            <path
              d="M150 105 Q138 126 150 142 Q158 142 158 105 Z"
              fill="url(#muscleWarmGrad)"
              className="animate-muscle-pulse"
              filter="url(#muscleGlowGold)"
            />
            <path
              d="M170 105 Q182 126 170 142 Q162 142 162 105 Z"
              fill="url(#muscleWarmGrad)"
              className="animate-muscle-pulse"
              filter="url(#muscleGlowGold)"
            />

            {/* MOVING BAR & ARMS */}
            <g className={isPlaying ? 'animate-lat-pulldown' : ''}>
              <line x1="150" y1="102" x2="115" y2="60" stroke="#2b2724" strokeWidth="5" strokeLinecap="round" />
              <line x1="170" y1="102" x2="205" y2="60" stroke="#2b2724" strokeWidth="5" strokeLinecap="round" />
              {/* Ergonomic Lat Bar */}
              <path d="M90 66 Q160 52 230 66" stroke="url(#barbellSteel)" strokeWidth="5" fill="none" strokeLinecap="round" />
              <circle cx="160" cy="56" r="4" fill="#c29d59" />
            </g>
          </g>
        )}

        {/* 4. BICEPS / CURL */}
        {movementType === 'biceps' && (
          <g>
            {/* Standing Athlete */}
            <circle cx="95" cy="40" r="14" fill="#2b2724" />
            <path d="M88 56 L112 56 L108 135 L92 135 Z" fill="#171513" />
            <line x1="94" y1="135" x2="90" y2="195" stroke="#70685e" strokeWidth="8" strokeLinecap="round" />
            <line x1="106" y1="135" x2="110" y2="195" stroke="#70685e" strokeWidth="8" strokeLinecap="round" />

            {/* Upper Arm pinned */}
            <line x1="102" y1="60" x2="102" y2="92" stroke="#2b2724" strokeWidth="7" strokeLinecap="round" />

            {/* TARGET MUSCLE: BICEP PEAK */}
            <ellipse
              cx="104"
              cy="76"
              rx="6"
              ry="11"
              fill="url(#muscleWarmGrad)"
              className="animate-muscle-pulse"
              filter="url(#muscleGlowGold)"
            />

            {/* MOVING FOREARM & DUMBBELL */}
            <g className={isPlaying ? 'animate-bicep-curl' : ''}>
              <line x1="100" y1="92" x2="100" y2="135" stroke="#2b2724" strokeWidth="6" strokeLinecap="round" />
              <g transform="translate(100, 135)">
                <rect x="-10" y="-4" width="20" height="8" rx="2" fill="url(#barbellSteel)" />
                <rect x="-16" y="-12" width="6" height="24" rx="2" fill="#171513" stroke="#c29d59" strokeWidth="1.5" />
                <rect x="10" y="-12" width="6" height="24" rx="2" fill="#171513" stroke="#c29d59" strokeWidth="1.5" />
              </g>
            </g>
          </g>
        )}

        {/* 5. SHOULDERS / OVERHEAD PRESS */}
        {movementType === 'shoulder' && (
          <g>
            {/* Athlete */}
            <circle cx="160" cy="70" r="14" fill="#2b2724" />
            <path d="M142 88 L178 88 L172 165 L148 165 Z" fill="#171513" />
            <line x1="150" y1="165" x2="145" y2="195" stroke="#70685e" strokeWidth="8" strokeLinecap="round" />
            <line x1="170" y1="165" x2="175" y2="195" stroke="#70685e" strokeWidth="8" strokeLinecap="round" />

            {/* TARGET MUSCLE: DELTOIDS */}
            <path
              d="M136 88 Q144 82 148 88 L144 104 Q136 102 136 88 Z"
              fill="url(#muscleWarmGrad)"
              className="animate-muscle-pulse"
              filter="url(#muscleGlowGold)"
            />
            <path
              d="M184 88 Q176 82 172 88 L176 104 Q184 102 184 88 Z"
              fill="url(#muscleWarmGrad)"
              className="animate-muscle-pulse"
              filter="url(#muscleGlowGold)"
            />

            {/* MOVING OVERHEAD PRESS BAR */}
            <g className={isPlaying ? 'animate-shoulder-press' : ''}>
              <line x1="140" y1="90" x2="130" y2="52" stroke="#2b2724" strokeWidth="5" strokeLinecap="round" />
              <line x1="180" y1="90" x2="190" y2="52" stroke="#2b2724" strokeWidth="5" strokeLinecap="round" />
              {/* Barbell */}
              <line x1="85" y1="46" x2="235" y2="46" stroke="url(#barbellSteel)" strokeWidth="4" />
              <rect x="92" y="28" width="7" height="36" rx="2" fill="#171513" stroke="#c29d59" strokeWidth="2" />
              <rect x="221" y="28" width="7" height="36" rx="2" fill="#171513" stroke="#c29d59" strokeWidth="2" />
            </g>
          </g>
        )}

        {/* 6. LEGS / SQUAT */}
        {movementType === 'leg' && (
          <g>
            <line x1="60" y1="195" x2="260" y2="195" stroke="#e6dfd3" strokeWidth="3" />

            {/* SQUATTING ATHLETE */}
            <g className={isPlaying ? 'animate-squat' : ''}>
              <circle cx="160" cy="55" r="13" fill="#2b2724" />
              <path d="M148 70 L172 70 L168 120 L152 120 Z" fill="#171513" />

              {/* Barbell on Traps */}
              <line x1="85" y1="65" x2="235" y2="65" stroke="url(#barbellSteel)" strokeWidth="5" />
              <rect x="94" y="40" width="8" height="50" rx="2" fill="#171513" stroke="#c29d59" strokeWidth="2" />
              <rect x="218" y="40" width="8" height="50" rx="2" fill="#171513" stroke="#c29d59" strokeWidth="2" />

              {/* TARGET MUSCLE: QUADS & GLUTES */}
              <path
                d="M150 120 Q138 145 146 168 L156 168 Q164 145 158 120 Z"
                fill="url(#muscleWarmGrad)"
                className="animate-muscle-pulse"
                filter="url(#muscleGlowGold)"
              />
              <path
                d="M170 120 Q182 145 174 168 L164 168 Q156 145 162 120 Z"
                fill="url(#muscleWarmGrad)"
                className="animate-muscle-pulse"
                filter="url(#muscleGlowGold)"
              />
            </g>

            {/* Lower legs */}
            <line x1="148" y1="165" x2="145" y2="195" stroke="#70685e" strokeWidth="7" strokeLinecap="round" />
            <line x1="172" y1="165" x2="175" y2="195" stroke="#70685e" strokeWidth="7" strokeLinecap="round" />
          </g>
        )}

        {/* 7. CORE / ABS */}
        {movementType === 'core' && (
          <g>
            <rect x="90" y="70" width="140" height="10" rx="2" fill="#171513" />
            <circle cx="160" cy="50" r="14" fill="#2b2724" />
            <path d="M148 65 L172 65 L168 135 L152 135 Z" fill="#171513" />

            {/* TARGET MUSCLE: RECTUS ABDOMINIS */}
            <rect
              x="153"
              y="85"
              width="14"
              height="35"
              rx="4"
              fill="url(#muscleWarmGrad)"
              className="animate-muscle-pulse"
              filter="url(#muscleGlowGold)"
            />

            {/* Legs raising */}
            <line x1="156" y1="135" x2="156" y2="185" stroke="#70685e" strokeWidth="8" strokeLinecap="round" />
          </g>
        )}
      </svg>

      {/* Target Muscle Tag (Top Right) */}
      <div className="absolute top-3.5 right-3.5 flex items-center space-x-1.5 px-3 py-1 rounded-full bg-[#fbfaf8] border border-[#e6dfd3] shadow-xs">
        <span className="w-2 h-2 rounded-full bg-[#c2410c] animate-pulse" />
        <span className="text-[10px] font-bold uppercase tracking-wider text-[#171513]">
          {muscle.toUpperCase()}
        </span>
      </div>

      {/* Tempo & Execution Cue Footer (Bottom Bar) */}
      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between px-3 py-2 rounded-xl bg-[#f5f0e6] border border-[#e6dfd3] text-xs">
        <div className="flex items-center gap-2 text-[#171513] font-bold">
          <Activity className="w-3.5 h-3.5 text-[#c29d59]" />
          <span className="text-[11px] truncate max-w-[280px] sm:max-w-md italic">{movementCue}</span>
        </div>
        <div className="text-[10px] font-bold text-[#70685e] uppercase tracking-wider hidden sm:block">
          {targetArea}
        </div>
      </div>
    </div>
  );
}
