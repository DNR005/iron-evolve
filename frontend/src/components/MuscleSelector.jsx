import React from 'react';
import { Check } from 'lucide-react';

/**
 * MuscleSelector Component
 * Inspired by Fitbod's muscle group onboarding & selection screen.
 * Displays interactive circular badges with targeted anatomical muscle highlights.
 */

// SVG vector presets highlighting specific muscle regions on an athletic torso/silhouette
const MuscleVisual = ({ muscleKey, active }) => {
  const highlightColor = active ? '#ef4444' : '#f87171'; // vivid red or coral
  const dimColor = active ? '#334155' : '#475569';
  const baseFill = active ? '#1e293b' : '#0f172a';

  switch (muscleKey) {
    case 'chest':
      return (
        <svg viewBox="0 0 100 100" className="w-16 h-16 transition-transform duration-200 group-hover:scale-105">
          {/* Head & Neck */}
          <circle cx="50" cy="18" r="9" fill={dimColor} />
          <path d="M44 26 L56 26 L58 35 L42 35 Z" fill={dimColor} />
          {/* Shoulders & Arms outline */}
          <path d="M42 35 L26 40 L20 54 L17 68 L24 70 L28 55 L32 45" fill="none" stroke={dimColor} strokeWidth="3" strokeLinecap="round" />
          <path d="M58 35 L74 40 L80 54 L83 68 L76 70 L72 55 L68 45" fill="none" stroke={dimColor} strokeWidth="3" strokeLinecap="round" />
          {/* Torso/Ab outline */}
          <path d="M35 58 L38 82 L62 82 L65 58" fill="none" stroke={dimColor} strokeWidth="2.5" />
          {/* HIGHLIGHT: PECTORALIS MAJOR (Chest) */}
          <path
            d="M34 40 Q48 38 49 44 L49 57 Q38 58 32 46 Z"
            fill={highlightColor}
            className="transition-colors drop-shadow-[0_0_8px_rgba(239,68,68,0.7)]"
          />
          <path
            d="M66 40 Q52 38 51 44 L51 57 Q62 58 68 46 Z"
            fill={highlightColor}
            className="transition-colors drop-shadow-[0_0_8px_rgba(239,68,68,0.7)]"
          />
        </svg>
      );

    case 'shoulders':
      return (
        <svg viewBox="0 0 100 100" className="w-16 h-16 transition-transform duration-200 group-hover:scale-105">
          {/* Head & Neck */}
          <circle cx="50" cy="18" r="9" fill={dimColor} />
          {/* Torso & Arms background */}
          <path d="M35 38 Q50 36 65 38 L62 76 L38 76 Z" fill="none" stroke={dimColor} strokeWidth="2.5" />
          {/* HIGHLIGHT: DELTOIDS (Shoulders) */}
          <path
            d="M24 38 Q33 34 38 38 Q36 49 27 52 Q21 46 24 38 Z"
            fill={highlightColor}
            className="transition-colors drop-shadow-[0_0_8px_rgba(239,68,68,0.7)]"
          />
          <path
            d="M76 38 Q67 34 62 38 Q64 49 73 52 Q79 46 76 38 Z"
            fill={highlightColor}
            className="transition-colors drop-shadow-[0_0_8px_rgba(239,68,68,0.7)]"
          />
          {/* Forearms */}
          <path d="M26 53 L20 74 M74 53 L80 74" fill="none" stroke={dimColor} strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'abs':
      return (
        <svg viewBox="0 0 100 100" className="w-16 h-16 transition-transform duration-200 group-hover:scale-105">
          {/* Upper chest outline */}
          <path d="M30 32 Q50 35 70 32 L66 45 Q50 48 34 45 Z" fill="none" stroke={dimColor} strokeWidth="2.5" />
          <path d="M32 45 L28 78 L72 78 L68 45" fill="none" stroke={dimColor} strokeWidth="2" />
          {/* HIGHLIGHT: 6-PACK & OBLIQUES (Abs) */}
          <rect x="42" y="47" width="7" height="8" rx="1.5" fill={highlightColor} className="drop-shadow-[0_0_6px_rgba(239,68,68,0.6)]" />
          <rect x="51" y="47" width="7" height="8" rx="1.5" fill={highlightColor} className="drop-shadow-[0_0_6px_rgba(239,68,68,0.6)]" />
          <rect x="42" y="57" width="7" height="8" rx="1.5" fill={highlightColor} className="drop-shadow-[0_0_6px_rgba(239,68,68,0.6)]" />
          <rect x="51" y="57" width="7" height="8" rx="1.5" fill={highlightColor} className="drop-shadow-[0_0_6px_rgba(239,68,68,0.6)]" />
          <rect x="42" y="67" width="7" height="8" rx="1.5" fill={highlightColor} className="drop-shadow-[0_0_6px_rgba(239,68,68,0.6)]" />
          <rect x="51" y="67" width="7" height="8" rx="1.5" fill={highlightColor} className="drop-shadow-[0_0_6px_rgba(239,68,68,0.6)]" />
          {/* Obliques */}
          <path d="M36 54 Q40 60 36 68" stroke={highlightColor} strokeWidth="3" strokeLinecap="round" />
          <path d="M64 54 Q60 60 64 68" stroke={highlightColor} strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'biceps':
      return (
        <svg viewBox="0 0 100 100" className="w-16 h-16 transition-transform duration-200 group-hover:scale-105">
          {/* Torso outline */}
          <circle cx="50" cy="18" r="8" fill={dimColor} />
          <path d="M38 34 L62 34 L58 72 L42 72 Z" fill="none" stroke={dimColor} strokeWidth="2.5" />
          <path d="M28 35 L38 35 M62 35 L72 35" stroke={dimColor} strokeWidth="3" />
          {/* HIGHLIGHT: BICEPS */}
          <path
            d="M24 40 Q32 45 28 58 Q20 54 22 42 Z"
            fill={highlightColor}
            className="drop-shadow-[0_0_8px_rgba(239,68,68,0.7)]"
          />
          <path
            d="M76 40 Q68 45 72 58 Q80 54 78 42 Z"
            fill={highlightColor}
            className="drop-shadow-[0_0_8px_rgba(239,68,68,0.7)]"
          />
          {/* Forearms */}
          <path d="M26 59 L20 78 M74 59 L80 78" stroke={dimColor} strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'triceps':
      return (
        <svg viewBox="0 0 100 100" className="w-16 h-16 transition-transform duration-200 group-hover:scale-105">
          {/* Back of Head & Spine */}
          <circle cx="50" cy="18" r="8" fill={dimColor} />
          <path d="M50 26 L50 68" stroke={dimColor} strokeWidth="2" strokeDasharray="3 3" />
          <path d="M38 34 L62 34 L56 68 L44 68 Z" fill="none" stroke={dimColor} strokeWidth="2.5" />
          {/* HIGHLIGHT: TRICEPS (Posterior arm) */}
          <path
            d="M22 38 Q18 48 24 57 Q27 49 26 40 Z"
            fill={highlightColor}
            className="drop-shadow-[0_0_8px_rgba(239,68,68,0.7)]"
          />
          <path
            d="M78 38 Q82 48 76 57 Q73 49 74 40 Z"
            fill={highlightColor}
            className="drop-shadow-[0_0_8px_rgba(239,68,68,0.7)]"
          />
          <path d="M22 58 L18 78 M78 58 L82 78" stroke={dimColor} strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'back':
      return (
        <svg viewBox="0 0 100 100" className="w-16 h-16 transition-transform duration-200 group-hover:scale-105">
          {/* Head & Neck */}
          <circle cx="50" cy="18" r="8" fill={dimColor} />
          <path d="M44 26 L56 26 L58 34 L42 34 Z" fill={dimColor} />
          {/* HIGHLIGHT: LATS & UPPER BACK (Traps/Lats) */}
          <path
            d="M50 32 L40 40 L34 56 Q44 56 48 64 L50 32 Z"
            fill={highlightColor}
            className="drop-shadow-[0_0_8px_rgba(239,68,68,0.7)]"
          />
          <path
            d="M50 32 L60 40 L66 56 Q56 56 52 64 L50 32 Z"
            fill={highlightColor}
            className="drop-shadow-[0_0_8px_rgba(239,68,68,0.7)]"
          />
          {/* Arms outline */}
          <path d="M34 40 L22 55 L20 74" fill="none" stroke={dimColor} strokeWidth="2.5" />
          <path d="M66 40 L78 55 L80 74" fill="none" stroke={dimColor} strokeWidth="2.5" />
          <path d="M45 66 L42 78 L58 78 L55 66" fill="none" stroke={dimColor} strokeWidth="2" />
        </svg>
      );

    case 'quads':
      return (
        <svg viewBox="0 0 100 100" className="w-16 h-16 transition-transform duration-200 group-hover:scale-105">
          {/* Pelvis */}
          <path d="M32 24 L68 24 L62 36 L38 36 Z" fill="none" stroke={dimColor} strokeWidth="2" />
          {/* HIGHLIGHT: QUADS (Front upper legs) */}
          <path
            d="M38 36 Q32 50 34 68 Q44 68 45 42 Z"
            fill={highlightColor}
            className="drop-shadow-[0_0_8px_rgba(239,68,68,0.7)]"
          />
          <path
            d="M62 36 Q68 50 66 68 Q56 68 55 42 Z"
            fill={highlightColor}
            className="drop-shadow-[0_0_8px_rgba(239,68,68,0.7)]"
          />
          {/* Knees & Calves outline */}
          <circle cx="34" cy="72" r="3" fill={dimColor} />
          <circle cx="66" cy="72" r="3" fill={dimColor} />
          <path d="M34 75 L33 90 M66 75 L67 90" stroke={dimColor} strokeWidth="2.5" />
        </svg>
      );

    case 'hamstrings':
      return (
        <svg viewBox="0 0 100 100" className="w-16 h-16 transition-transform duration-200 group-hover:scale-105">
          {/* Glute outline */}
          <path d="M34 26 Q50 28 66 26 L64 38 Q50 42 36 38 Z" fill="none" stroke={dimColor} strokeWidth="2" />
          {/* HIGHLIGHT: HAMSTRINGS (Posterior upper leg) */}
          <path
            d="M37 40 Q33 54 36 68 Q45 68 46 42 Z"
            fill={highlightColor}
            className="drop-shadow-[0_0_8px_rgba(239,68,68,0.7)]"
          />
          <path
            d="M63 40 Q67 54 64 68 Q55 68 54 42 Z"
            fill={highlightColor}
            className="drop-shadow-[0_0_8px_rgba(239,68,68,0.7)]"
          />
          {/* Lower legs */}
          <path d="M36 72 L34 90 M64 72 L66 90" stroke={dimColor} strokeWidth="2.5" />
        </svg>
      );

    case 'glutes':
      return (
        <svg viewBox="0 0 100 100" className="w-16 h-16 transition-transform duration-200 group-hover:scale-105">
          {/* Lower spine */}
          <path d="M50 20 L50 35" stroke={dimColor} strokeWidth="2" strokeDasharray="2 2" />
          <path d="M42 30 L58 30" stroke={dimColor} strokeWidth="2" />
          {/* HIGHLIGHT: GLUTEUS MAXIMUS */}
          <path
            d="M34 35 Q50 36 49 46 Q47 56 34 54 Q30 44 34 35 Z"
            fill={highlightColor}
            className="drop-shadow-[0_0_8px_rgba(239,68,68,0.7)]"
          />
          <path
            d="M66 35 Q50 36 51 46 Q53 56 66 54 Q70 44 66 35 Z"
            fill={highlightColor}
            className="drop-shadow-[0_0_8px_rgba(239,68,68,0.7)]"
          />
          {/* Legs continuing downwards */}
          <path d="M34 56 L32 82 M66 56 L68 82" stroke={dimColor} strokeWidth="2.5" />
        </svg>
      );

    case 'calves':
    default:
      return (
        <svg viewBox="0 0 100 100" className="w-16 h-16 transition-transform duration-200 group-hover:scale-105">
          {/* Upper leg outline */}
          <path d="M36 18 L36 40 M64 18 L64 40" stroke={dimColor} strokeWidth="2.5" />
          <circle cx="36" cy="44" r="3" fill={dimColor} />
          <circle cx="64" cy="44" r="3" fill={dimColor} />
          {/* HIGHLIGHT: CALVES (Gastrocnemius) */}
          <path
            d="M33 48 Q26 58 32 72 Q39 70 38 48 Z"
            fill={highlightColor}
            className="drop-shadow-[0_0_8px_rgba(239,68,68,0.7)]"
          />
          <path
            d="M67 48 Q74 58 68 72 Q61 70 62 48 Z"
            fill={highlightColor}
            className="drop-shadow-[0_0_8px_rgba(239,68,68,0.7)]"
          />
          {/* Feet */}
          <path d="M32 74 L27 82 M68 74 L73 82" stroke={dimColor} strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
  }
};

const MUSCLE_GROUPS = [
  { id: 'chest', label: 'Chest', subtitle: 'Pectorals' },
  { id: 'shoulders', label: 'Shoulders', subtitle: 'Deltoids' },
  { id: 'abs', label: 'Abs & Core', subtitle: 'Abdominals' },
  { id: 'biceps', label: 'Biceps', subtitle: 'Arms (Front)' },
  { id: 'triceps', label: 'Triceps', subtitle: 'Arms (Back)' },
  { id: 'back', label: 'Back & Lats', subtitle: 'Upper Posterior' },
  { id: 'quads', label: 'Quads', subtitle: 'Legs (Front)' },
  { id: 'hamstrings', label: 'Hamstrings', subtitle: 'Legs (Back)' },
  { id: 'glutes', label: 'Glutes', subtitle: 'Hips & Posterior' },
  { id: 'calves', label: 'Calves', subtitle: 'Lower Legs' },
];

export default function MuscleSelector({
  selected = [],
  onChange,
  multiSelect = true,
  title = '',
  description = '',
}) {
  const isSelected = (id) => selected.includes(id);

  const toggleSelect = (id) => {
    if (!onChange) return;
    if (multiSelect) {
      if (isSelected(id)) {
        onChange(selected.filter((item) => item !== id));
      } else {
        onChange([...selected, id]);
      }
    } else {
      onChange(isSelected(id) ? [] : [id]);
    }
  };

  return (
    <div className="w-full">
      {(title || description) && (
        <div className="text-center mb-6">
          {title && <h3 className="text-xl font-bold text-white tracking-tight">{title}</h3>}
          {description && <p className="text-sm text-slate-400 mt-1 max-w-md mx-auto">{description}</p>}
        </div>
      )}

      {/* Grid of Circular Muscle Badges */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
        {MUSCLE_GROUPS.map((item) => {
          const active = isSelected(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleSelect(item.id)}
              className={`group relative flex flex-col items-center p-3 rounded-2xl transition-all duration-200 ${
                active
                  ? 'bg-red-950/20 border-2 border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.25)] scale-[1.03]'
                  : 'bg-slate-900/60 border border-slate-800 hover:border-slate-700 hover:bg-slate-800/40'
              }`}
            >
              {/* Circular Graphic Container */}
              <div
                className={`relative w-24 h-24 rounded-full flex items-center justify-center transition-all ${
                  active
                    ? 'border-2 border-red-500/80 bg-red-950/30'
                    : 'border border-slate-800/90 bg-slate-950/70 group-hover:border-slate-700'
                }`}
              >
                <MuscleVisual muscleKey={item.id} active={active} />

                {/* Check badge when selected */}
                {active && (
                  <div className="absolute top-0 right-0 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center shadow-lg border-2 border-slate-950">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </div>
                )}
              </div>

              {/* Title & Subtitle */}
              <span
                className={`mt-2.5 text-sm font-semibold tracking-tight transition-colors ${
                  active ? 'text-white' : 'text-slate-300 group-hover:text-white'
                }`}
              >
                {item.label}
              </span>
              <span className="text-[11px] text-slate-500 font-medium">{item.subtitle}</span>
            </button>
          );
        })}
      </div>

      {selected.length > 0 && (
        <div className="flex items-center justify-between mt-4 px-2 text-xs text-slate-400">
          <span>{selected.length} muscle group{selected.length > 1 ? 's' : ''} selected</span>
          <button
            type="button"
            onClick={() => onChange?.([])}
            className="text-red-400 hover:text-red-300 font-medium transition"
          >
            Clear selection
          </button>
        </div>
      )}
    </div>
  );
}
