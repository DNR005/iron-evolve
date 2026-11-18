import React, { useState } from 'react';
import { Shield, Info, ArrowLeftRight, Flame, Zap, CheckCircle2 } from 'lucide-react';

/**
 * MuscleHeatmap Component
 * Inspired by Gym Stats anatomical muscle fatigue & stimulus tracking.
 * Displays interactive Front & Back views of human anatomy with Gold / Bronze / Wood load tiers.
 */

// Tier color definitions matching the reference screenshot
const TIER_COLORS = {
  gold: {
    fill: '#eab308',
    glow: 'rgba(234, 179, 8, 0.4)',
    border: '#ca8a04',
    label: 'Gold (High Stimulus)',
  },
  bronze: {
    fill: '#b45309',
    glow: 'rgba(180, 83, 9, 0.3)',
    border: '#92400e',
    label: 'Bronze (Moderate Load)',
  },
  wood: {
    fill: '#451a03',
    glow: 'none',
    border: '#292524',
    label: 'Wood (Base / Rested)',
  },
  rested: {
    fill: '#1e293b',
    glow: 'none',
    border: '#0f172a',
    label: 'Fully Recovered',
  },
};

export default function MuscleHeatmap({
  muscleStats = {},
  userLevel = 'Bronze',
  totalWeight = '8,998 kg',
  totalWorkouts = 12,
  totalTime = '540 min',
  activeTimeframe = 'Month',
  onTimeframeChange,
}) {
  const [activeView, setActiveView] = useState('both'); // 'both' | 'front' | 'back'
  const [hoveredMuscle, setHoveredMuscle] = useState(null);

  // Default mock/computed tier map if not supplied
  const defaultTiers = {
    // Front muscles
    chest: 'bronze',
    shoulders_front: 'bronze',
    biceps: 'gold',
    forearms_front: 'wood',
    abs: 'wood',
    obliques: 'wood',
    quads: 'bronze',
    calves_front: 'wood',
    // Back muscles
    traps: 'wood',
    shoulders_rear: 'bronze',
    triceps: 'gold',
    lats: 'bronze',
    lower_back: 'wood',
    glutes: 'bronze',
    hamstrings: 'wood',
    calves_back: 'wood',
    ...muscleStats,
  };

  const getTier = (id) => defaultTiers[id] || 'wood';
  const getColor = (id) => TIER_COLORS[getTier(id)] || TIER_COLORS.wood;

  // Counts for the summary chips
  const counts = Object.values(defaultTiers).reduce((acc, tier) => {
    acc[tier] = (acc[tier] || 0) + 1;
    return acc;
  }, {});

  const renderMusclePath = (id, d, name) => {
    const tier = getTier(id);
    const color = getColor(id);
    const isHovered = hoveredMuscle?.id === id;

    return (
      <path
        key={id}
        d={d}
        fill={color.fill}
        stroke={isHovered ? '#ffffff' : color.border}
        strokeWidth={isHovered ? '2' : '1'}
        className="transition-all duration-200 cursor-pointer hover:brightness-125"
        style={{
          filter: tier === 'gold' ? 'drop-shadow(0 0 6px rgba(234,179,8,0.7))' : undefined,
        }}
        onMouseEnter={() => setHoveredMuscle({ id, name, tier })}
        onMouseLeave={() => setHoveredMuscle(null)}
      />
    );
  };

  return (
    <div className="w-full bg-[#11141c] border border-slate-800 rounded-3xl p-5 md:p-6 shadow-2xl text-slate-100">
      {/* Top Header & Time Filter Pills */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <span>Muscle Stimulus & Recovery</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-red-500/20 text-red-400 font-semibold border border-red-500/30">
              Interactive Heatmap
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Anatomical fatigue mapping across major muscle groups
          </p>
        </div>

        {/* Time Filter Pills: [Week] [Month] [Year] [All] */}
        {onTimeframeChange && (
          <div className="inline-flex p-1 bg-slate-900/90 rounded-xl border border-slate-800 self-start sm:self-auto">
            {['Week', 'Month', 'Year', 'All'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => onTimeframeChange(t)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                  activeTimeframe === t
                    ? 'bg-slate-700 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Summary Stat Cards Row */}
      <div className="grid grid-cols-3 gap-3 my-5">
        <div className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-3.5 flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400 uppercase font-bold tracking-wider">Workouts</div>
            <div className="text-lg md:text-xl font-black text-white">{totalWorkouts}</div>
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-3.5 flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400 uppercase font-bold tracking-wider">Time</div>
            <div className="text-lg md:text-xl font-black text-white">{totalTime}</div>
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-3.5 flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center shrink-0">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400 uppercase font-bold tracking-wider">Total Weight</div>
            <div className="text-lg md:text-xl font-black text-white">{totalWeight}</div>
          </div>
        </div>
      </div>

      {/* Level Banner & View Toggle */}
      <div className="flex items-center justify-between px-2 mb-2">
        <div className="flex items-center space-x-2">
          <span className="text-xs text-slate-400 font-medium">Your Level:</span>
          <span className="text-sm font-extrabold text-blue-400 uppercase tracking-wider">{userLevel}</span>
        </div>

        {/* View Switcher: Front | Both | Back */}
        <div className="inline-flex p-0.5 bg-slate-900 rounded-lg border border-slate-800 text-xs">
          <button
            type="button"
            onClick={() => setActiveView('front')}
            className={`px-2.5 py-1 rounded-md transition ${activeView === 'front' ? 'bg-slate-800 text-white font-bold' : 'text-slate-400'}`}
          >
            Front
          </button>
          <button
            type="button"
            onClick={() => setActiveView('both')}
            className={`px-2.5 py-1 rounded-md transition ${activeView === 'both' ? 'bg-slate-800 text-white font-bold' : 'text-slate-400'}`}
          >
            Both
          </button>
          <button
            type="button"
            onClick={() => setActiveView('back')}
            className={`px-2.5 py-1 rounded-md transition ${activeView === 'back' ? 'bg-slate-800 text-white font-bold' : 'text-slate-400'}`}
          >
            Back
          </button>
        </div>
      </div>

      {/* Anatomical Figures Container */}
      <div className="relative min-h-[380px] bg-slate-950/60 rounded-2xl border border-slate-900 flex items-center justify-center p-4">
        {/* Floating Tooltip if muscle hovered */}
        {hoveredMuscle && (
          <div className="absolute top-4 left-4 z-20 bg-slate-900/95 border border-slate-700/80 rounded-xl px-3 py-2 shadow-2xl backdrop-blur-sm pointer-events-none">
            <div className="text-xs font-bold text-white flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full inline-block"
                style={{ backgroundColor: TIER_COLORS[hoveredMuscle.tier]?.fill || '#fff' }}
              />
              {hoveredMuscle.name}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Status: <span className="font-semibold text-slate-200 capitalize">{hoveredMuscle.tier}</span> Stimulus
            </div>
          </div>
        )}

        <div className="flex items-center justify-center gap-8 md:gap-14 w-full">
          {/* FRONT BODY VIEW */}
          {(activeView === 'both' || activeView === 'front') && (
            <div className="flex flex-col items-center">
              <span className="text-[11px] uppercase tracking-wider font-bold text-slate-500 mb-2">Anterior (Front)</span>
              <svg viewBox="0 0 160 340" className="w-40 sm:w-48 h-80 drop-shadow-md">
                {/* Silhouette background frame */}
                <ellipse cx="80" cy="22" rx="14" ry="18" fill="#1e293b" />
                <path d="M72 40 L88 40 L90 52 L70 52 Z" fill="#1e293b" />

                {/* DELTOIDS (FRONT) */}
                {renderMusclePath(
                  'shoulders_front',
                  'M46 54 Q60 50 68 54 L64 74 Q52 74 46 66 Z M114 54 Q100 50 92 54 L96 74 Q108 74 114 66 Z',
                  'Shoulders (Deltoids)'
                )}

                {/* CHEST (PECTORALS) */}
                {renderMusclePath(
                  'chest',
                  'M68 56 Q79 53 79 62 L79 84 Q64 86 58 72 Z M92 56 Q81 53 81 62 L81 84 Q96 86 102 72 Z',
                  'Chest (Pectorals)'
                )}

                {/* BICEPS */}
                {renderMusclePath(
                  'biceps',
                  'M44 70 Q37 86 44 102 Q52 98 50 76 Z M116 70 Q123 86 116 102 Q108 98 110 76 Z',
                  'Biceps (Brachii)'
                )}

                {/* FOREARMS */}
                {renderMusclePath(
                  'forearms_front',
                  'M42 105 Q36 122 34 140 L44 142 Q49 122 47 105 Z M118 105 Q124 122 126 140 L116 142 Q111 122 113 105 Z',
                  'Forearms'
                )}

                {/* ABS / CORE */}
                {renderMusclePath(
                  'abs',
                  'M72 88 L88 88 L87 99 L73 99 Z M72 102 L88 102 L87 113 L73 113 Z M73 116 L87 116 L86 128 L74 128 Z',
                  'Abs (Abdominals)'
                )}

                {/* OBLIQUES */}
                {renderMusclePath(
                  'obliques',
                  'M62 88 Q70 102 68 126 L60 122 Q58 104 62 88 Z M98 88 Q90 102 92 126 L100 122 Q102 104 98 88 Z',
                  'Obliques'
                )}

                {/* QUADS (LEGS FRONT) */}
                {renderMusclePath(
                  'quads',
                  'M62 136 Q55 170 59 204 Q76 204 77 146 Z M98 136 Q105 170 101 204 Q84 204 83 146 Z',
                  'Quads (Quadriceps)'
                )}

                {/* KNEES */}
                <ellipse cx="64" cy="214" rx="6" ry="5" fill="#1e293b" />
                <ellipse cx="96" cy="214" rx="6" ry="5" fill="#1e293b" />

                {/* CALVES / TIBIALIS (FRONT) */}
                {renderMusclePath(
                  'calves_front',
                  'M58 222 Q52 248 58 280 L67 280 Q71 250 69 222 Z M102 222 Q108 248 102 280 L93 280 Q89 250 91 222 Z',
                  'Calves & Shins'
                )}

                {/* FEET */}
                <path d="M56 284 L68 284 L72 296 L52 296 Z M104 284 L92 284 L88 296 L108 296 Z" fill="#1e293b" />
              </svg>
            </div>
          )}

          {/* BACK BODY VIEW */}
          {(activeView === 'both' || activeView === 'back') && (
            <div className="flex flex-col items-center">
              <span className="text-[11px] uppercase tracking-wider font-bold text-slate-500 mb-2">Posterior (Back)</span>
              <svg viewBox="0 0 160 340" className="w-40 sm:w-48 h-80 drop-shadow-md">
                {/* Silhouette background frame */}
                <ellipse cx="80" cy="22" rx="14" ry="18" fill="#1e293b" />
                <path d="M72 40 L88 40 L90 52 L70 52 Z" fill="#1e293b" />

                {/* TRAPS / UPPER BACK */}
                {renderMusclePath(
                  'traps',
                  'M80 44 L66 56 L62 76 Q78 82 80 82 Q82 82 98 76 L94 56 Z',
                  'Trapezius (Upper Back)'
                )}

                {/* REAR DELTOIDS */}
                {renderMusclePath(
                  'shoulders_rear',
                  'M48 58 Q60 54 64 68 L58 78 Q48 74 48 58 Z M112 58 Q100 54 96 68 L102 78 Q112 74 112 58 Z',
                  'Rear Deltoids'
                )}

                {/* TRICEPS */}
                {renderMusclePath(
                  'triceps',
                  'M42 74 Q36 92 42 104 Q50 98 48 76 Z M118 74 Q124 92 118 104 Q110 98 112 76 Z',
                  'Triceps (Arms Back)'
                )}

                {/* LATS (LATISSIMUS DORSI) */}
                {renderMusclePath(
                  'lats',
                  'M63 76 Q54 94 62 118 L76 118 Q72 96 74 80 Z M97 76 Q106 94 98 118 L84 118 Q88 96 86 80 Z',
                  'Lats (Latissimus Dorsi)'
                )}

                {/* LOWER BACK (ERECTOR SPINAE) */}
                {renderMusclePath(
                  'lower_back',
                  'M72 120 L88 120 L86 136 L74 136 Z',
                  'Lower Back'
                )}

                {/* GLUTES */}
                {renderMusclePath(
                  'glutes',
                  'M60 138 Q80 136 79 160 Q66 172 58 158 Z M100 138 Q80 136 81 160 Q94 172 102 158 Z',
                  'Glutes (Maximus)'
                )}

                {/* HAMSTRINGS */}
                {renderMusclePath(
                  'hamstrings',
                  'M58 164 Q54 186 59 206 Q76 206 77 166 Z M102 164 Q106 186 101 206 Q84 206 83 166 Z',
                  'Hamstrings'
                )}

                {/* KNEES BACK */}
                <ellipse cx="64" cy="214" rx="6" ry="5" fill="#1e293b" />
                <ellipse cx="96" cy="214" rx="6" ry="5" fill="#1e293b" />

                {/* CALVES (GASTROCNEMIUS) */}
                {renderMusclePath(
                  'calves_back',
                  'M58 222 Q50 248 56 280 L67 280 Q73 248 68 222 Z M102 222 Q110 248 104 280 L93 280 Q87 248 92 222 Z',
                  'Calves (Gastrocnemius)'
                )}

                {/* FEET */}
                <path d="M56 284 L68 284 L70 296 L54 296 Z M104 284 L92 284 L90 296 L106 296 Z" fill="#1e293b" />
              </svg>
            </div>
          )}
        </div>
      </div>

      {/* Stimulus Level Legend Chips matching the reference screenshot */}
      <div className="flex flex-wrap items-center justify-center gap-3 mt-4 pt-3 border-t border-slate-800/80">
        <div className="flex items-center space-x-1.5 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-xs">
          <span className="w-2.5 h-2.5 rounded-full bg-[#eab308] shadow-[0_0_8px_rgba(234,179,8,0.8)]" />
          <span className="font-semibold text-slate-200">Gold:</span>
          <span className="text-yellow-400 font-bold">{counts.gold || 0}</span>
        </div>

        <div className="flex items-center space-x-1.5 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-xs">
          <span className="w-2.5 h-2.5 rounded-full bg-[#b45309]" />
          <span className="font-semibold text-slate-200">Bronze:</span>
          <span className="text-amber-500 font-bold">{counts.bronze || 0}</span>
        </div>

        <div className="flex items-center space-x-1.5 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-xs">
          <span className="w-2.5 h-2.5 rounded-full bg-[#451a03]" />
          <span className="font-semibold text-slate-200">Wood:</span>
          <span className="text-amber-800 font-bold">{counts.wood || 0}</span>
        </div>
      </div>
    </div>
  );
}
