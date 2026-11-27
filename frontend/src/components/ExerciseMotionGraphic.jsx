import React from 'react';
import { Activity, Flame, Shield, Info } from 'lucide-react';

/**
 * High-Fidelity Anatomical SVG Animation Engine
 * - Full anatomical muscle group map rendered on athlete figures
 * - Realistic contraction & stretch phases matching the lift trajectory
 * - Glowing warm amber/crimson illumination on working muscles
 * - Active synergist/stabilizer breakdown & biomechanical cues
 */

export default function ExerciseMotionGraphic({
  muscle = 'chest',
  exerciseName = 'Barbell Bench Press',
  isPlaying = true,
}) {
  const normalizedMuscle = muscle?.toLowerCase() || 'chest';
  const nameLower = exerciseName?.toLowerCase() || '';

  // Determine movement type & anatomical metadata
  let movementType = 'chest';
  let primaryMuscles = 'Pectoralis Major (Clavicular & Sternal Heads)';
  let synergistMuscles = 'Anterior Deltoids, Triceps Brachii';
  let executionCue = 'Lower under 3s control to lower chest. Drive through palms to lockout.';

  if (normalizedMuscle.includes('tricep') || nameLower.includes('tricep') || nameLower.includes('skull crusher')) {
    movementType = 'triceps';
    primaryMuscles = 'Triceps Brachii (Lateral, Long & Medial Heads)';
    synergistMuscles = 'Anconeus, Forearm Extensors';
    executionCue = 'Pin elbows flush to ribcage. Flare rope ends outward at peak lockout.';
  } else if (normalizedMuscle.includes('back') || normalizedMuscle.includes('lat') || nameLower.includes('pull') || nameLower.includes('row')) {
    movementType = 'back';
    primaryMuscles = 'Latissimus Dorsi, Rhomboids, Lower Trapezius';
    synergistMuscles = 'Biceps Brachii, Posterior Deltoids, Brachialis';
    executionCue = 'Retract and depress scapulae before pulling. Drive elbows down to hip pockets.';
  } else if (normalizedMuscle.includes('bicep') || nameLower.includes('curl')) {
    movementType = 'biceps';
    primaryMuscles = 'Biceps Brachii (Long & Short Heads), Brachialis';
    synergistMuscles = 'Brachioradialis, Anterior Deltoid';
    executionCue = 'Keep humerus fixed vertical. Supinate wrist as forearm curls upward.';
  } else if (normalizedMuscle.includes('shoulder') || normalizedMuscle.includes('delt') || (nameLower.includes('press') && !nameLower.includes('bench'))) {
    movementType = 'shoulder';
    primaryMuscles = 'Anterior & Lateral Deltoids';
    synergistMuscles = 'Triceps Brachii, Upper Trapezius, Serratus Anterior';
    executionCue = 'Engage core to prevent lumbar hyperextension. Press overhead in line with ears.';
  } else if (normalizedMuscle.includes('leg') || normalizedMuscle.includes('quad') || normalizedMuscle.includes('hamstring') || nameLower.includes('squat')) {
    movementType = 'leg';
    primaryMuscles = 'Quadriceps (Vastus Lateralis, Medialis & Rectus Femoris)';
    synergistMuscles = 'Gluteus Maximus, Hamstrings, Gastrocnemius';
    executionCue = 'Open hip angle, track knees over toes. Break parallel, push floor away through heels.';
  } else if (normalizedMuscle.includes('core') || normalizedMuscle.includes('ab')) {
    movementType = 'core';
    primaryMuscles = 'Rectus Abdominis (Upper & Lower Segments)';
    synergistMuscles = 'Internal/External Obliques, Transverse Abdominis';
    executionCue = 'Initiate with posterior pelvic tilt. Squeeze lower abdomen without momentum.';
  }

  return (
    <div className="relative w-full h-80 sm:h-96 rounded-2xl bg-[#ffffff] border border-[#e6dfd3] flex flex-col items-center justify-between p-4 shadow-xs select-none overflow-hidden font-sans">
      {/* Background Ambient Glow & Blueprint Grid */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#fbfaf8] via-[#ffffff] to-[#f5f0e6] opacity-95 pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-[#c29d59]/10 rounded-full blur-3xl pointer-events-none" />

      {/* Top Header Strip: Active Anatomy Label */}
      <div className="w-full flex items-center justify-between z-10 pb-2 border-b border-[#e6dfd3]">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#c2410c] animate-pulse" />
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#171513]">
            Target Anatomy: {muscle.toUpperCase()}
          </span>
        </div>
        <div className="text-[10px] font-extrabold uppercase tracking-widest text-[#70685e] px-2 py-0.5 rounded bg-[#f5f0e6] border border-[#e6dfd3]">
          Dynamic 2D Biomechanics
        </div>
      </div>

      {/* SVG Biomechanical Canvas */}
      <div className="relative w-full flex-1 flex items-center justify-center z-10 py-1">
        <svg
          viewBox="0 0 340 220"
          className="w-full h-full max-w-lg drop-shadow-sm select-none"
        >
          <defs>
            {/* Target Muscle Warm Glowing Filter */}
            <filter id="muscleGlowGold" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            {/* Hypertrophy Muscle Contraction Gradient */}
            <linearGradient id="muscleActiveGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f59e0b" />
              <stop offset="45%" stopColor="#ea580c" />
              <stop offset="100%" stopColor="#9a3412" />
            </linearGradient>

            {/* Baseline Muscle Anatomy (Dark Charcoal / Bronze Tone) */}
            <linearGradient id="muscleBaseGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#38332e" />
              <stop offset="100%" stopColor="#1f1c19" />
            </linearGradient>

            {/* Olympic Steel Barbell Gradient */}
            <linearGradient id="olympicSteel" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#e2e8f0" />
              <stop offset="50%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>
          </defs>

          {/* 1. CHEST / BENCH PRESS (Detailed Pectorals & Biomechanics) */}
          {movementType === 'chest' && (
            <g>
              {/* Bench Apparatus & Upright Racks */}
              <path d="M50 144 L250 152 L246 160 L45 152 Z" fill="#171513" stroke="#2b2724" strokeWidth="2" />
              <path d="M75 152 L60 196 M205 152 L220 196 M60 196 L220 196" stroke="#70685e" strokeWidth="4" strokeLinecap="round" />

              {/* Head & Neck Muscles */}
              <ellipse cx="72" cy="138" rx="13" ry="11" fill="url(#muscleBaseGrad)" />
              <path d="M84 140 L96 142 L94 150 L82 148 Z" fill="#2b2724" />

              {/* Full Torso Anatomy Base */}
              <path d="M96 140 Q145 144 180 148 L175 166 Q125 160 90 154 Z" fill="url(#muscleBaseGrad)" stroke="#171513" strokeWidth="1" />
              
              {/* Abdominal Wall & Serratus Anterior Lines */}
              <path d="M142 146 L175 149 L172 163 L138 159 Z" fill="#292524" />
              <line x1="148" y1="147" x2="146" y2="161" stroke="#3d3733" strokeWidth="1.5" />
              <line x1="158" y1="148" x2="156" y2="162" stroke="#3d3733" strokeWidth="1.5" />

              {/* Pelvis & Planted Legs */}
              <path d="M180 148 L204 152 L198 172 L172 166 Z" fill="#1f1c19" />
              <path d="M202 154 Q224 162 228 180 L224 196 L248 196" fill="none" stroke="#70685e" strokeWidth="7" strokeLinecap="round" />

              {/* HIGHLIGHT: PECTORALIS MAJOR (CLAVICULAR + STERNOCOSTAL HEADS) */}
              {/* Clavicular Upper Head */}
              <path
                d="M96 138 Q118 135 132 142 L130 147 Q114 144 94 143 Z"
                fill="url(#muscleActiveGrad)"
                className="animate-muscle-pulse"
                filter="url(#muscleGlowGold)"
              />
              {/* Sternal Lower Head */}
              <path
                d="M98 143 Q124 142 140 149 L136 156 Q118 153 96 149 Z"
                fill="url(#muscleActiveGrad)"
                className="animate-muscle-pulse"
                filter="url(#muscleGlowGold)"
              />

              {/* Synergist Highlight: Anterior Deltoid */}
              <ellipse cx="98" cy="140" rx="6" ry="4" fill="#ea580c" opacity="0.85" />

              {/* Moving Forearms, Barbell & Olympic Cast Iron Plates */}
              <g className={isPlaying ? 'animate-bench-press' : ''}>
                {/* Forearm & Grip */}
                <line x1="116" y1="142" x2="112" y2="90" stroke="#2b2724" strokeWidth="7" strokeLinecap="round" />
                <circle cx="112" cy="90" r="5" fill="#171513" />

                {/* Olympic Steel Barbell */}
                <line x1="35" y1="90" x2="195" y2="90" stroke="url(#olympicSteel)" strokeWidth="4.5" />
                
                {/* 20kg Outer & Inner Cast Plates */}
                <rect x="42" y="62" width="9" height="56" rx="2" fill="#171513" stroke="#c29d59" strokeWidth="2" />
                <rect x="32" y="68" width="8" height="44" rx="2" fill="#2b2724" stroke="#70685e" strokeWidth="1" />
                <rect x="180" y="62" width="9" height="56" rx="2" fill="#171513" stroke="#c29d59" strokeWidth="2" />
                <rect x="191" y="68" width="8" height="44" rx="2" fill="#2b2724" stroke="#70685e" strokeWidth="1" />
              </g>

              {/* Anatomical Pointer Label */}
              <line x1="120" y1="145" x2="120" y2="175" stroke="#c29d59" strokeWidth="1" strokeDasharray="2 2" />
              <text x="120" y="185" fill="#171513" fontSize="9" fontWeight="800" textAnchor="middle" fontFamily="Arial">
                PECTORALIS MAJOR
              </text>
            </g>
          )}

          {/* 2. TRICEPS / CABLE PUSHDOWN */}
          {movementType === 'triceps' && (
            <g>
              {/* Cable Pulley Tower */}
              <line x1="220" y1="10" x2="220" y2="195" stroke="#171513" strokeWidth="7" />
              <circle cx="210" cy="22" r="11" fill="#2b2724" stroke="#70685e" strokeWidth="2" />
              <line x1="210" y1="22" x2="162" y2="68" stroke="#70685e" strokeWidth="2" strokeDasharray="4 2" />

              {/* Standing Athlete Base Anatomy */}
              <circle cx="106" cy="42" r="14" fill="url(#muscleBaseGrad)" />
              {/* Torso & Spinal Erectors */}
              <path d="M100 58 L124 58 L116 136 L94 136 Z" fill="url(#muscleBaseGrad)" stroke="#171513" strokeWidth="1" />
              {/* Legs in Athletic Stance */}
              <line x1="102" y1="136" x2="92" y2="195" stroke="#70685e" strokeWidth="9" strokeLinecap="round" />
              <line x1="114" y1="136" x2="122" y2="195" stroke="#70685e" strokeWidth="9" strokeLinecap="round" />

              {/* Fixed Upper Arm (Humerus) */}
              <line x1="114" y1="64" x2="128" y2="106" stroke="#2b2724" strokeWidth="8" strokeLinecap="round" />

              {/* HIGHLIGHT: TRICEPS BRACHII (HORSESHOE CONTRACTION) */}
              <path
                d="M116 68 Q132 86 128 104 Q120 102 114 78 Z"
                fill="url(#muscleActiveGrad)"
                className="animate-muscle-pulse"
                filter="url(#muscleGlowGold)"
              />
              <path
                d="M120 72 Q126 84 124 96 Q120 94 116 78 Z"
                fill="#f59e0b"
                opacity="0.9"
              />

              {/* Moving Forearm, Grip & Cable Rope */}
              <g className={isPlaying ? 'animate-tricep-pushdown' : ''}>
                <line x1="128" y1="106" x2="164" y2="106" stroke="#2b2724" strokeWidth="6.5" strokeLinecap="round" />
                {/* Rope Knots & Clamp */}
                <circle cx="164" cy="106" r="6" fill="#c29d59" />
                <line x1="164" y1="98" x2="164" y2="116" stroke="#171513" strokeWidth="4" strokeLinecap="round" />
              </g>

              {/* Anatomical Label */}
              <text x="126" y="125" fill="#171513" fontSize="9" fontWeight="800" textAnchor="middle" fontFamily="Arial">
                TRICEPS (HORSESHOE)
              </text>
            </g>
          )}

          {/* 3. BACK / LAT PULLDOWN */}
          {movementType === 'back' && (
            <g>
              {/* Overhead Cable Beam & Cam Pulley */}
              <line x1="160" y1="8" x2="160" y2="34" stroke="#171513" strokeWidth="6" />
              <circle cx="160" cy="34" r="8" fill="#2b2724" />
              <line x1="160" y1="34" x2="160" y2="60" stroke="#70685e" strokeWidth="2" strokeDasharray="3 2" />

              {/* Ergonomic Bench & Thigh Roller Pads */}
              <rect x="130" y="146" width="60" height="9" rx="3" fill="#171513" />
              <line x1="160" y1="155" x2="160" y2="196" stroke="#70685e" strokeWidth="7" />

              {/* Seated Athlete Posterior Chain */}
              <circle cx="160" cy="82" r="13" fill="url(#muscleBaseGrad)" />
              <path d="M146 98 L174 98 L168 152 L152 152 Z" fill="url(#muscleBaseGrad)" />
              {/* Trapezius Diamonds */}
              <path d="M152 98 L160 92 L168 98 L160 114 Z" fill="#292524" />

              {/* HIGHLIGHT: LATISSIMUS DORSI (WING FLAPS SQUEEZE) */}
              <path
                d="M148 102 Q134 126 148 144 Q158 144 158 104 Z"
                fill="url(#muscleActiveGrad)"
                className="animate-muscle-pulse"
                filter="url(#muscleGlowGold)"
              />
              <path
                d="M172 102 Q186 126 172 144 Q162 144 162 104 Z"
                fill="url(#muscleActiveGrad)"
                className="animate-muscle-pulse"
                filter="url(#muscleGlowGold)"
              />

              {/* Moving Lat Bar & Pulling Arms */}
              <g className={isPlaying ? 'animate-lat-pulldown' : ''}>
                <line x1="146" y1="100" x2="112" y2="56" stroke="#2b2724" strokeWidth="6" strokeLinecap="round" />
                <line x1="174" y1="100" x2="208" y2="56" stroke="#2b2724" strokeWidth="6" strokeLinecap="round" />
                {/* Wide Angle Ergonomic Lat Bar */}
                <path d="M88 64 Q160 48 232 64" stroke="url(#olympicSteel)" strokeWidth="5.5" fill="none" strokeLinecap="round" />
                <circle cx="160" cy="52" r="4.5" fill="#c29d59" />
              </g>

              {/* Anatomical Label */}
              <text x="160" y="170" fill="#171513" fontSize="9" fontWeight="800" textAnchor="middle" fontFamily="Arial">
                LATISSIMUS DORSI
              </text>
            </g>
          )}

          {/* 4. BICEPS / CURL */}
          {movementType === 'biceps' && (
            <g>
              {/* Standing Athlete Base Musculature */}
              <circle cx="94" cy="38" r="14" fill="url(#muscleBaseGrad)" />
              <path d="M86 54 L114 54 L110 136 L90 136 Z" fill="url(#muscleBaseGrad)" stroke="#171513" strokeWidth="1" />
              {/* Quadriceps & Stance */}
              <line x1="94" y1="136" x2="88" y2="196" stroke="#70685e" strokeWidth="9" strokeLinecap="round" />
              <line x1="108" y1="136" x2="114" y2="196" stroke="#70685e" strokeWidth="9" strokeLinecap="round" />

              {/* Upper Arm Pinned */}
              <line x1="102" y1="58" x2="102" y2="92" stroke="#2b2724" strokeWidth="8" strokeLinecap="round" />

              {/* HIGHLIGHT: BICEPS BRACHII (PEAK HYPERTROPHY GLOW) */}
              <ellipse
                cx="105"
                cy="74"
                rx="7"
                ry="13"
                fill="url(#muscleActiveGrad)"
                className="animate-muscle-pulse"
                filter="url(#muscleGlowGold)"
              />
              <path d="M102 66 Q108 74 105 84" stroke="#fef08a" strokeWidth="1.5" strokeLinecap="round" />

              {/* Moving Forearm & Hex Dumbbell */}
              <g className={isPlaying ? 'animate-bicep-curl' : ''}>
                <line x1="100" y1="92" x2="100" y2="136" stroke="#2b2724" strokeWidth="6.5" strokeLinecap="round" />
                <g transform="translate(100, 136)">
                  {/* Steel Handle */}
                  <rect x="-10" y="-4" width="20" height="8" rx="2" fill="url(#olympicSteel)" />
                  {/* Heavy Hex Iron Heads */}
                  <rect x="-17" y="-13" width="7" height="26" rx="2" fill="#171513" stroke="#c29d59" strokeWidth="1.5" />
                  <rect x="10" y="-13" width="7" height="26" rx="2" fill="#171513" stroke="#c29d59" strokeWidth="1.5" />
                </g>
              </g>

              {/* Anatomical Label */}
              <text x="145" y="78" fill="#171513" fontSize="9" fontWeight="800" textAnchor="start" fontFamily="Arial">
                BICEPS BRACHII
              </text>
            </g>
          )}

          {/* 5. SHOULDERS / OVERHEAD PRESS */}
          {movementType === 'shoulder' && (
            <g>
              {/* Torso & Spinal Column */}
              <circle cx="160" cy="68" r="14" fill="url(#muscleBaseGrad)" />
              <path d="M140 86 L180 86 L174 168 L146 168 Z" fill="url(#muscleBaseGrad)" stroke="#171513" strokeWidth="1" />
              {/* Solid Base Legs */}
              <line x1="148" y1="168" x2="142" y2="196" stroke="#70685e" strokeWidth="9" strokeLinecap="round" />
              <line x1="172" y1="168" x2="178" y2="196" stroke="#70685e" strokeWidth="9" strokeLinecap="round" />

              {/* HIGHLIGHT: DELTOIDS (ANTERIOR & LATERAL HEADS) */}
              <path
                d="M134 86 Q144 80 148 86 L144 105 Q134 103 134 86 Z"
                fill="url(#muscleActiveGrad)"
                className="animate-muscle-pulse"
                filter="url(#muscleGlowGold)"
              />
              <path
                d="M186 86 Q176 80 172 86 L176 105 Q186 103 186 86 Z"
                fill="url(#muscleActiveGrad)"
                className="animate-muscle-pulse"
                filter="url(#muscleGlowGold)"
              />

              {/* Moving Overhead Press Arms & Barbell */}
              <g className={isPlaying ? 'animate-shoulder-press' : ''}>
                <line x1="140" y1="88" x2="128" y2="48" stroke="#2b2724" strokeWidth="5.5" strokeLinecap="round" />
                <line x1="180" y1="88" x2="192" y2="48" stroke="#2b2724" strokeWidth="5.5" strokeLinecap="round" />
                {/* Barbell Across Lockout */}
                <line x1="80" y1="42" x2="240" y2="42" stroke="url(#olympicSteel)" strokeWidth="4.5" />
                <rect x="88" y="24" width="8" height="38" rx="2" fill="#171513" stroke="#c29d59" strokeWidth="2" />
                <rect x="224" y="24" width="8" height="38" rx="2" fill="#171513" stroke="#c29d59" strokeWidth="2" />
              </g>

              {/* Anatomical Label */}
              <text x="160" y="125" fill="#171513" fontSize="9" fontWeight="800" textAnchor="middle" fontFamily="Arial">
                DELTOIDS (SHOULDERS)
              </text>
            </g>
          )}

          {/* 6. LEGS / SQUAT (Quadriceps Vastus Lateralis/Medialis Teardrop) */}
          {movementType === 'leg' && (
            <g>
              {/* Gym Platform Ground Floor */}
              <line x1="50" y1="196" x2="270" y2="196" stroke="#d5cbba" strokeWidth="3" />

              {/* Squatting Kinetic Chain */}
              <g className={isPlaying ? 'animate-squat' : ''}>
                <circle cx="160" cy="52" r="13" fill="url(#muscleBaseGrad)" />
                <path d="M146 68 L174 68 L170 120 L150 120 Z" fill="url(#muscleBaseGrad)" />

                {/* Olympic Barbell on Upper Traps */}
                <line x1="75" y1="62" x2="245" y2="62" stroke="url(#olympicSteel)" strokeWidth="5" />
                <rect x="84" y="36" width="9" height="52" rx="2" fill="#171513" stroke="#c29d59" strokeWidth="2" />
                <rect x="227" y="36" width="9" height="52" rx="2" fill="#171513" stroke="#c29d59" strokeWidth="2" />

                {/* HIGHLIGHT: QUADRICEPS (VASTUS LATERALIS + RECTUS FEMORIS + MEDIALIS TEARDROP) */}
                <path
                  d="M148 120 Q134 146 144 170 L156 170 Q164 146 156 120 Z"
                  fill="url(#muscleActiveGrad)"
                  className="animate-muscle-pulse"
                  filter="url(#muscleGlowGold)"
                />
                <path
                  d="M172 120 Q186 146 176 170 L164 170 Q156 146 164 120 Z"
                  fill="url(#muscleActiveGrad)"
                  className="animate-muscle-pulse"
                  filter="url(#muscleGlowGold)"
                />
                {/* Teardrop Medialis definition */}
                <ellipse cx="149" cy="164" rx="4" ry="5" fill="#fef08a" opacity="0.8" />
                <ellipse cx="171" cy="164" rx="4" ry="5" fill="#fef08a" opacity="0.8" />
              </g>

              {/* Shins / Tibia to Floor */}
              <line x1="146" y1="168" x2="142" y2="196" stroke="#70685e" strokeWidth="8" strokeLinecap="round" />
              <line x1="174" y1="168" x2="178" y2="196" stroke="#70685e" strokeWidth="8" strokeLinecap="round" />

              {/* Anatomical Label */}
              <text x="160" y="185" fill="#171513" fontSize="9" fontWeight="800" textAnchor="middle" fontFamily="Arial">
                QUADRICEPS FEMORIS
              </text>
            </g>
          )}

          {/* 7. CORE / ABS (6-Pack Rectus Abdominis + Obliques) */}
          {movementType === 'core' && (
            <g>
              <rect x="85" y="68" width="150" height="10" rx="3" fill="#171513" />
              <circle cx="160" cy="48" r="14" fill="url(#muscleBaseGrad)" />
              <path d="M146 64 L174 64 L170 136 L150 136 Z" fill="url(#muscleBaseGrad)" />

              {/* HIGHLIGHT: 6-PACK RECTUS ABDOMINIS SEGMENTS */}
              <rect x="153" y="82" width="6" height="8" rx="1.5" fill="url(#muscleActiveGrad)" className="animate-muscle-pulse" />
              <rect x="161" y="82" width="6" height="8" rx="1.5" fill="url(#muscleActiveGrad)" className="animate-muscle-pulse" />
              <rect x="153" y="94" width="6" height="8" rx="1.5" fill="url(#muscleActiveGrad)" className="animate-muscle-pulse" />
              <rect x="161" y="94" width="6" height="8" rx="1.5" fill="url(#muscleActiveGrad)" className="animate-muscle-pulse" />
              <rect x="153" y="106" width="6" height="8" rx="1.5" fill="url(#muscleActiveGrad)" className="animate-muscle-pulse" />
              <rect x="161" y="106" width="6" height="8" rx="1.5" fill="url(#muscleActiveGrad)" className="animate-muscle-pulse" />

              {/* External Obliques */}
              <path d="M147 88 Q144 104 150 120" stroke="#f59e0b" strokeWidth="3" fill="none" />
              <path d="M173 88 Q176 104 170 120" stroke="#f59e0b" strokeWidth="3" fill="none" />

              {/* Legs hanging */}
              <line x1="154" y1="136" x2="152" y2="188" stroke="#70685e" strokeWidth="8" strokeLinecap="round" />
              <line x1="166" y1="136" x2="168" y2="188" stroke="#70685e" strokeWidth="8" strokeLinecap="round" />

              {/* Anatomical Label */}
              <text x="160" y="152" fill="#171513" fontSize="9" fontWeight="800" textAnchor="middle" fontFamily="Arial">
                RECTUS ABDOMINIS
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* Bottom Educational Banner: Muscle Breakdown & Form Cue */}
      <div className="w-full grid grid-cols-1 sm:grid-cols-12 gap-2 p-3 rounded-xl bg-[#f5f0e6] border border-[#e6dfd3] z-10 text-xs">
        <div className="sm:col-span-7 flex flex-col justify-center">
          <div className="flex items-center gap-1.5 font-extrabold text-[#171513]">
            <Activity className="w-3.5 h-3.5 text-[#c29d59]" />
            <span>Biomechanical Execution Cue</span>
          </div>
          <p className="text-[11px] text-[#70685e] italic leading-tight mt-0.5">{executionCue}</p>
        </div>

        <div className="sm:col-span-5 flex flex-col justify-center sm:border-l border-[#e6dfd3] sm:pl-3">
          <span className="text-[10px] font-extrabold uppercase text-[#171513]">Primary Engine</span>
          <span className="text-[11px] text-[#c2410c] font-bold truncate">{primaryMuscles}</span>
          <span className="text-[10px] text-[#70685e] italic truncate">Synergists: {synergistMuscles}</span>
        </div>
      </div>
    </div>
  );
}
