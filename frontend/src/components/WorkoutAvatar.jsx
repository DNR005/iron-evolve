import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Play, Pause, FastForward, RotateCcw, Activity } from 'lucide-react';

/* ---------- Mathematical & Biomechanical Helpers ---------- */
const L = (a, b, c) => a + (b - a) * c;
const rad = (d) => (d * Math.PI) / 180;
const ease = (x) => x * x * (3 - 2 * x);

// One rep cycle: Lift 0-0.45 (concentric), Peak hold 0.45-0.5, Lower 0.5-0.95 (eccentric), Reset 0.95-1.0
const prog = (t) => (t < 0.45 ? ease(t / 0.45) : t < 0.5 ? 1 : t < 0.95 ? 1 - ease((t - 0.5) / 0.45) : 0);

const phaseOf = (t) => {
  if (t < 0.45) return 'Concentric (Drive)';
  if (t < 0.50) return 'Peak Contraction';
  if (t < 0.95) return 'Eccentric (Negative)';
  return 'Reset / Extension';
};

const BASE = [176, 183, 196]; // Metallic Silver Neutral
const PRI = [255, 68, 28];    // Hypertrophic Glowing Crimson / Amber Red
const SEC = [234, 158, 42];   // Secondary Stabilizer Gold

const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

// Orient and scale a limb segment between two anchor points
const seg = (a, b, base, sx = 1) => {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 0.01;
  const ang = (Math.atan2(-dx, dy) * 180) / Math.PI;
  return `translate(${a.x} ${a.y}) rotate(${ang}) scale(${sx} ${len / base})`;
};

const S0 = { x: 152, y: 152 }; // Neutral Shoulder Anchor
const polar = (S, len, a) => ({ x: S.x - len * Math.sin(rad(a)), y: S.y + len * Math.cos(rad(a)) });
const STAND = { hip: { x: 178, y: 316 }, knee: { x: 176, y: 446 }, ankle: { x: 168, y: 574 } };

/* ---------- Comprehensive 10-Exercise Biomechanical Library ---------- */
const EX = {
  // 1. Shoulders: Overhead Dumbbell / Military Press
  press: {
    name: 'Overhead Press',
    targetCategory: 'delts',
    period: 3.8,
    primary: ['delts'],
    secondary: ['triceps', 'traps', 'pecs'],
    cue: 'Drive vertically in line with ears. Lock out without hyperextending lumbar spine.',
    pose: (p) => {
      const E = polar(S0, 70, L(88, 168, p));
      return { S: S0, E, H: { x: E.x, y: E.y - 62 }, gear: 'db', dy: 0, leg: STAND, sq: 0 };
    },
  },

  // 2. Triceps: Skull Crushers / Overhead Extension / Cable Pushdown
  triceps: {
    name: 'Skull Crushers / Pushdown',
    targetCategory: 'triceps',
    period: 3.5,
    primary: ['triceps'],
    secondary: ['forearms', 'delts'],
    cue: 'Lock humerus fixed in space. Flex and extend strictly through the elbow joint.',
    pose: (p) => {
      // Upper arm fixed horizontal/semi-vertical, forearm pivots from 90deg flexion to full lockout
      const E = { x: S0.x - 14, y: S0.y + 60 };
      const ang = L(28, 172, p);
      const H = { x: E.x - 58 * Math.sin(rad(ang)), y: E.y + 58 * Math.cos(rad(ang)) };
      return { S: S0, E, H, gear: 'db', dy: 0, leg: STAND, sq: 0 };
    },
  },

  // 3. Chest: Barbell / Dumbbell Bench Press
  bench: {
    name: 'Bench Press',
    targetCategory: 'pecs',
    period: 4.0,
    primary: ['pecs'],
    secondary: ['triceps', 'delts'],
    cue: 'Retract scapulae into bench. Lower bar under 3s control, press explosive to apex.',
    pose: (p) => {
      // Concentric: hands drive up from chest to arm extension
      const E = { x: L(112, 142, p), y: L(186, 126, p) };
      const H = { x: L(120, 150, p), y: L(148, 82, p) };
      return { S: S0, E, H, gear: 'bar', barY: H.y, dy: 0, leg: STAND, sq: 0 };
    },
  },

  // 4. Biceps: Barbell / Dumbbell Curl
  curl: {
    name: 'Biceps Curl',
    targetCategory: 'biceps',
    period: 3.6,
    primary: ['biceps'],
    secondary: ['forearms', 'delts'],
    cue: 'Elbows pinned to your ribcage; only the forearms move through concentric arc.',
    pose: (p) => {
      const f = L(0, 138, p);
      const E = { x: S0.x - 6, y: S0.y + 68 };
      const H = { x: E.x - 12 * Math.sin(rad(f)), y: E.y + 62 * Math.cos(rad(f)) };
      return { S: S0, E, H, gear: 'bar', barY: H.y, dy: 0, leg: STAND, sq: 0 };
    },
  },

  // 5. Delts: Lateral Raise
  lateral: {
    name: 'Lateral Raise',
    targetCategory: 'delts',
    period: 3.6,
    primary: ['delts'],
    secondary: ['traps', 'forearms'],
    cue: 'Lead with the elbows, slight forward tilt, stop right at shoulder parallel.',
    pose: (p) => {
      const a = L(6, 84, p);
      const E = polar(S0, 70, a);
      return { S: S0, E, H: polar(E, 62, a - 12), gear: 'db', dy: 0, leg: STAND, sq: 0 };
    },
  },

  // 6. Back: Lat Pulldown / Bent-Over Row
  row: {
    name: 'Lat Pulldown / Row',
    targetCategory: 'lats',
    period: 3.8,
    primary: ['lats', 'traps'],
    secondary: ['biceps', 'forearms', 'delts'],
    cue: 'Depress and retract scapulae. Drive elbows toward hip pockets, squeeze lats.',
    pose: (p) => {
      // Pulling downward from above head down to clavicle
      const H = { x: L(110, 132, p), y: L(65, 152, p) };
      const E = { x: L(92, 118, p), y: L(120, 192, p) };
      return { S: S0, E, H, gear: 'bar', barY: H.y, dy: 0, leg: STAND, sq: 0 };
    },
  },

  // 7. Legs: Back Squat / Leg Press
  squat: {
    name: 'Back Squat',
    targetCategory: 'quads',
    period: 4.4,
    primary: ['quads'],
    secondary: ['abs', 'obliques', 'calves'],
    cue: 'Knees track over toes, chest high, break parallel and drive through mid-foot.',
    pose: (p) => {
      const th = L(0, 66, p), ps = th * 0.6;
      const hipY = 574 - 128 * Math.cos(rad(ps)) - 130 * Math.cos(rad(th));
      const dy = hipY - 316;
      return {
        S: { x: S0.x, y: S0.y + dy },
        E: { x: 116, y: 206 + dy },
        H: { x: 102, y: 150 + dy },
        gear: 'back',
        barY: 146 + dy,
        dy,
        sq: p,
        leg: {
          hip: { x: 178, y: hipY },
          knee: { x: 176 - 18 * p, y: hipY + 130 * Math.cos(rad(th)) },
          ankle: { x: 168 - 8 * p, y: 574 },
        },
      };
    },
  },

  // 8. Posterior Chain: Deadlift / Romanian Deadlift
  deadlift: {
    name: 'Deadlift / RDL',
    targetCategory: 'hamstrings',
    period: 4.2,
    primary: ['hamstrings', 'traps'],
    secondary: ['quads', 'abs', 'forearms'],
    cue: 'Hinge back at the hips with neutral spine. Engage lats to keep bar against shins.',
    pose: (p) => {
      const th = L(0, 38, p);
      const hipY = 574 - 130 * Math.cos(rad(th * 0.5)) - 128;
      const dy = (hipY - 316) * 0.7;
      const barY = L(340, 520, p);
      return {
        S: { x: S0.x, y: S0.y + dy },
        E: { x: 144, y: 236 + dy },
        H: { x: 144, y: barY },
        gear: 'bar',
        barY: barY,
        dy,
        sq: p * 0.5,
        leg: {
          hip: { x: 178, y: hipY },
          knee: { x: 176 - 10 * p, y: 446 + dy * 0.3 },
          ankle: { x: 168, y: 574 },
        },
      };
    },
  },

  // 9. Core: Abdominal Crunch
  abs: {
    name: 'Abdominal Crunch',
    targetCategory: 'abs',
    period: 3.2,
    primary: ['abs'],
    secondary: ['obliques'],
    cue: 'Posterior pelvic tilt. Roll ribcage toward pelvis, exhaling fully at peak squeeze.',
    pose: (p) => {
      const dy = p * 12;
      return {
        S: { x: S0.x, y: S0.y + dy },
        E: { x: 128, y: 130 + dy },
        H: { x: 160, y: 80 + dy },
        gear: null,
        dy,
        sq: 0,
        leg: STAND,
      };
    },
  },

  // 10. Calves: Standing Calf Raise
  calves: {
    name: 'Standing Calf Raise',
    targetCategory: 'calves',
    period: 3.2,
    primary: ['calves'],
    secondary: ['quads'],
    cue: 'Full stretch at bottom, explode onto balls of feet, hold 2s peak contraction.',
    pose: (p) => {
      const rise = p * 24;
      const dy = -rise;
      return {
        S: { x: S0.x, y: S0.y + dy },
        E: { x: 132, y: 220 + dy },
        H: { x: 136, y: 290 + dy },
        gear: 'db',
        dy,
        sq: 0,
        leg: {
          hip: { x: 178, y: 316 + dy },
          knee: { x: 176, y: 446 + dy },
          ankle: { x: 168, y: 574 + dy },
        },
      };
    },
  },
};

const MUSCLE_NAMES = {
  delts: 'Deltoids',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearms: 'Forearms',
  traps: 'Trapezius',
  pecs: 'Pectorals (Chest)',
  lats: 'Latissimus Dorsi',
  abs: 'Abdominals',
  obliques: 'Obliques',
  quads: 'Quadriceps',
  hamstrings: 'Hamstrings',
  calves: 'Calves',
};

/* ---------- Automatic Exercise Detection Function ---------- */
export function detectExerciseKey(exerciseName = '', muscle = '') {
  const n = exerciseName.toLowerCase();
  const m = muscle.toLowerCase();

  // 1. High-priority compound & specialized movement matchers
  if (n.includes('calf') || n.includes('calves')) {
    return 'calves';
  }
  if (n.includes('woodchopper') || n.includes('hanging leg') || n.includes('crunch') || n.includes('plank') || n.includes('ab wheel')) {
    return 'abs';
  }
  if (n.includes('row') || n.includes('pulldown') || n.includes('pull up') || n.includes('pull-up') || n.includes('chin up') || n.includes('chin-up') || n.includes('t-bar')) {
    return 'row';
  }
  if (n.includes('reverse pec deck') || n.includes('face pull') || n.includes('rear delt') || n.includes('lateral raise') || n.includes('front raise') || n.includes('shrug')) {
    return 'lateral';
  }
  if (n.includes('leg curl') || n.includes('deadlift') || n.includes('rdl') || n.includes('romanian') || n.includes('hip thrust') || n.includes('good morning')) {
    return 'deadlift';
  }
  if (n.includes('squat') || n.includes('leg press') || n.includes('lunge') || n.includes('split squat') || n.includes('leg extension') || n.includes('hack')) {
    return 'squat';
  }
  if (n.includes('close-grip') || n.includes('skull crusher') || n.includes('tricep') || n.includes('pushdown') || n.includes('dip')) {
    return 'triceps';
  }
  if (n.includes('bench') || n.includes('chest') || n.includes('fly') || n.includes('pushup') || n.includes('push-up') || n.includes('pec deck')) {
    return 'bench';
  }
  if (n.includes('curl') || n.includes('bicep') || n.includes('preacher') || n.includes('hammer')) {
    return 'curl';
  }
  if (n.includes('shoulder press') || n.includes('overhead press') || n.includes('military press') || n.includes('overhead barbell') || n.includes('arnold')) {
    return 'press';
  }

  // 2. Fallback to muscle group
  if (m.includes('tricep')) return 'triceps';
  if (m.includes('chest') || m.includes('pec')) return 'bench';
  if (m.includes('bicep')) return 'curl';
  if (m.includes('shoulder') || m.includes('delt')) return 'press';
  if (m.includes('back') || m.includes('lat')) return 'row';
  if (m.includes('hamstring') || m.includes('glute')) return 'deadlift';
  if (m.includes('quad') || m.includes('leg')) return 'squat';
  if (m.includes('calf') || m.includes('calves')) return 'calves';
  if (m.includes('ab') || m.includes('core')) return 'abs';

  return 'press';
}

/* ---------- SVG Anatomical Rendering Helpers ---------- */
function renderMuscle(c, k, d, id) {
  const r = c.role(k);
  const lvl = r ? c.eff * (r === 'p' ? 1 : 0.55) : 0;
  const col = mix(BASE, r === 's' ? SEC : PRI, lvl);
  return (
    <g key={id} filter={r === 'p' && lvl > 0.25 ? 'url(#glowCrimson)' : undefined}>
      <path d={d} fill={`rgb(${col})`} stroke="rgba(12,15,24,.65)" strokeWidth=".9" strokeLinejoin="round" />
      <path d={d} fill="url(#metalShade)" />
      {lvl > 0.2 && <path d={d} fill="url(#muscleFibers)" opacity={Math.min(1, lvl) * 0.85} />}
    </g>
  );
}

const sym = (nodes) => (
  <>
    <g>{nodes}</g>
    <g transform="translate(400 0) scale(-1 1)">{nodes}</g>
  </>
);

const absPath = (y) => `M189 ${y} h8 q2 0 2 2 v15 q0 2 -2 2 h-8 q-2 0 -2 -2 v-15 q0 -2 2 -2 Z`;
const LIMB = '#8f96a4', EDGE = 'rgba(12,15,24,.6)';

function renderArm(c, S, E, H) {
  return (
    <>
      <g transform={seg(E, H, 62)}>
        <path d="M-9 0 C-11 18 -8 40 -5 62 L5 62 C8 40 11 18 9 0 Z" fill={LIMB} stroke={EDGE} strokeWidth=".8" />
        {renderMuscle(c, 'forearms', 'M-9 2 C-11 16 -8 34 -5 52 L1 52 C0 34 -1 16 -1 2 Z', 'f1')}
        {renderMuscle(c, 'forearms', 'M1 2 C2 16 1 34 1 52 L5 52 C8 34 10 16 9 2 Z', 'f2')}
      </g>
      <circle cx={E.x} cy={E.y} r="8" fill={LIMB} />
      <g transform={seg(S, E, 70)}>
        <path d="M-12 0 C-14 25 -11 50 -8 70 L8 70 C11 50 14 25 12 0 Z" fill={LIMB} stroke={EDGE} strokeWidth=".8" />
        {renderMuscle(c, 'triceps', 'M-13 22 C-17 38 -14 56 -8 66 L-3 64 C-6 50 -6 36 -4 22 Z', 't')}
        {renderMuscle(c, 'biceps', 'M-3 20 C-8 34 -7 52 -3 62 L5 62 C9 52 10 34 5 20 C2 16 -1 16 -3 20 Z', 'b')}
        {renderMuscle(c, 'delts', 'M-16 -4 C-20 14 -16 30 -8 38 L8 38 C16 30 20 14 16 -4 C8 -14 -8 -14 -16 -4 Z', 'd')}
      </g>
    </>
  );
}

function renderLeg(c, h, k, a, sq) {
  return (
    <>
      <g transform={seg(k, a, 128)}>
        <path d="M-13 0 C-15 20 -10 90 -7 128 L7 128 C10 90 15 20 13 0 Z" fill={LIMB} stroke={EDGE} strokeWidth=".8" />
        {renderMuscle(c, 'calves', 'M3 6 C14 22 13 56 6 88 L3 88 C5 56 4 24 1 8 Z', 'calves')}
        {renderMuscle(c, 'shins', 'M-11 6 C-13 30 -8 80 -5 118 L0 118 C0 80 0 30 0 6 Z', 'shins')}
      </g>
      <ellipse cx={a.x - 2} cy={a.y + 6} rx="15" ry="7" fill="#aeb4bf" stroke={EDGE} />
      <g transform={seg(h, k, 130, 1 + 0.3 * sq)}>
        <path d="M-19 0 C-25 35 -22 95 -13 130 L13 130 C22 95 25 35 19 0 Z" fill={LIMB} stroke={EDGE} strokeWidth=".8" />
        {renderMuscle(c, 'quads', 'M-18 6 C-24 38 -20 88 -11 118 L-4 118 C-6 80 -6 40 -4 8 Z', 'q1')}
        {renderMuscle(c, 'quads', 'M-4 8 C-6 40 -5 85 -3 120 L3 120 C5 85 6 40 4 8 Z', 'q2')}
        {renderMuscle(c, 'quads', 'M4 8 C6 40 6 82 3 118 L11 114 C18 92 22 56 18 12 Z', 'q3')}
      </g>
    </>
  );
}

const Dumbbell = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x="-15" y="-3.5" width="30" height="7" rx="3" fill="#2a2d35" />
    {[-1, 1].map((s) => (
      <g key={s}>
        <rect x={s < 0 ? -25 : 15} y="-17" width="10" height="34" rx="3" fill="#1b1d23" stroke="#4d5362" />
        <rect x={s < 0 ? -30 : 25} y="-11" width="5" height="22" rx="2" fill="#2a2d35" stroke="#4d5362" />
      </g>
    ))}
    <circle r="8" fill="#b4bac6" stroke={EDGE} />
  </g>
);

const Barbell = ({ y, H }) => (
  <g>
    <rect x="-8" y={y - 2.5} width="416" height="5" rx="2" fill="#d3d7de" />
    {[-1, 1].map((s) => (
      <g key={s}>
        <rect x={s < 0 ? 4 : 376} y={y - 36} width="20" height="72" rx="4" fill="#1b1d23" stroke="#4d5362" />
        <rect x={s < 0 ? -6 : 396} y={y - 26} width="10" height="52" rx="3" fill="#2a2d35" stroke="#4d5362" />
      </g>
    ))}
    {[H.x, 400 - H.x].map((x, i) => (
      <circle key={i} cx={x} cy={H.y} r="8" fill="#b4bac6" stroke={EDGE} />
    ))}
  </g>
);

/* ---------- Main WorkoutAvatar Component ---------- */
export default function WorkoutAvatar({
  exerciseName = 'Shoulder press',
  muscle = 'delts',
  isPlaying = true,
  theme = 'forge', // 'forge' (minimal dark-gold container) or 'cyber'
  completedReps = 0,
}) {
  const detectedKey = useMemo(
    () => detectExerciseKey(exerciseName, muscle),
    [exerciseName, muscle]
  );

  const [activeKey, setActiveKey] = useState(detectedKey);
  const [t, setT] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [playing, setPlaying] = useState(isPlaying);
  const [reps, setReps] = useState(completedReps || 0);

  const acc = useRef(0);

  // Sync when prop exercise changes
  useEffect(() => {
    const k = detectExerciseKey(exerciseName, muscle);
    setActiveKey(k);
    acc.current = 0;
    setT(0);
  }, [exerciseName, muscle]);

  useEffect(() => {
    setPlaying(isPlaying);
  }, [isPlaying]);

  const ex = EX[activeKey] || EX.press;

  // Real-time animation loop with high-precision requestAnimationFrame
  useEffect(() => {
    if (!playing) return;
    let raf, last = null;
    const loop = (n) => {
      if (last == null) last = n;
      const dt = Math.min((n - last) / 1000, 0.05);
      last = n;
      acc.current += (dt * speed) / ex.period;
      if (acc.current >= 1) {
        acc.current -= 1;
        setReps((r) => r + 1);
      }
      setT(acc.current);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, ex.period]);

  const p = prog(t);
  const eff = t < 0.5 ? 0.45 + 0.55 * p : 0.3 + 0.4 * p;
  const c = {
    eff,
    role: (k) => (ex.primary.includes(k) ? 'p' : ex.secondary.includes(k) ? 's' : null),
  };
  const P = ex.pose(p);

  return (
    <div className="relative w-full rounded-2xl bg-[#0b0d13] border border-[#2b3142] text-[#e8ebf3] p-4 shadow-sm select-none font-sans overflow-hidden">
      {/* Top Header Bar: Current Movement & Biomechanical Phase */}
      <div className="flex items-center justify-between pb-3 border-b border-[#1f2434] mb-3">
        <div className="flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#ff4a24] animate-pulse" />
          <div>
            <h3 className="text-sm font-extrabold text-[#f4f6fa] tracking-wide">
              {exerciseName || ex.name}
            </h3>
            <p className="text-[11px] text-[#ff8a6a] font-semibold">
              Phase: {phaseOf(t)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-[#1a1f30] border border-[#2e3650] text-[#c29d59]">
            Cyborg Biomechanics
          </span>
        </div>
      </div>

      {/* SVG Canvas for High-Fidelity Cybernetic Avatar */}
      <div className="relative w-full flex items-center justify-center py-1">
        <svg
          viewBox="-30 0 460 620"
          className="w-full h-auto max-h-[360px] drop-shadow-md select-none rounded-xl"
        >
          <defs>
            <radialGradient id="avatarBg" cx="50%" cy="45%" r="65%">
              <stop offset="0%" stopColor="#181d2f" />
              <stop offset="100%" stopColor="#080a0f" />
            </radialGradient>

            <linearGradient id="metalShade" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="#000" stopOpacity=".32" />
              <stop offset="38%" stopColor="#fff" stopOpacity=".22" />
              <stop offset="70%" stopColor="#fff" stopOpacity="0" />
              <stop offset="100%" stopColor="#000" stopOpacity=".38" />
            </linearGradient>

            <linearGradient id="torsoMetal" x1="0" x2="1">
              <stop offset="0%" stopColor="#555b6b" />
              <stop offset="50%" stopColor="#8b91a1" />
              <stop offset="100%" stopColor="#555b6b" />
            </linearGradient>

            <radialGradient id="headSkin" cx="40%" cy="35%" r="70%">
              <stop offset="0%" stopColor="#f4f6fa" />
              <stop offset="100%" stopColor="#8e95a4" />
            </radialGradient>

            <pattern id="muscleFibers" width="4" height="4" patternUnits="userSpaceOnUse">
              <path d="M2 0 V4" stroke="rgba(90,8,0,.55)" strokeWidth=".9" />
            </pattern>

            {/* Glowing Crimson/Amber Filter for Active Contraction - Dynamic Flare */}
            <filter id="glowCrimson" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur in="SourceAlpha" stdDeviation={3.5 + p * 4.5} result="b" />
              <feFlood floodColor="#ff4a24" floodOpacity={0.7 + p * 0.28} />
              <feComposite in2="b" operator="in" result="g" />
              <feMerge>
                <feMergeNode in="g" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            {/* Futuristic Rim-Light Filter */}
            <filter id="rimLight" x="-20%" y="-10%" width="140%" height="125%">
              <feGaussianBlur in="SourceAlpha" stdDeviation="3" result="b" />
              <feFlood floodColor="#7b8cff" floodOpacity=".55" />
              <feComposite in2="b" operator="in" result="g" />
              <feMerge>
                <feMergeNode in="g" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Ambient Platform Base with Kinetic Holographic Forcefield */}
          <rect x="-30" y="0" width="460" height="620" fill="url(#avatarBg)" rx="16" />
          
          {/* Concentric Kinetic Holographic Shockwave Rings */}
          <ellipse cx="200" cy="590" rx={150 + p * 12} ry={16 + p * 2} fill="#080a10" stroke="rgba(120,140,255,0.4)" strokeWidth={1 + p * 0.8} />
          <ellipse cx="200" cy="590" rx={110 + p * 28} ry={12 + p * 3} fill="none" stroke="rgba(255,74,36,0.35)" strokeWidth={1} strokeDasharray="8 6" opacity={0.6 + p * 0.4} />
          <ellipse cx="200" cy="590" rx={65 + p * 45} ry={7 + p * 4.5} fill="none" stroke="rgba(255,180,50,0.5)" strokeWidth={1.5} opacity={p} />
          <circle cx="200" cy="590" r={4 + p * 6} fill="#ff4a24" opacity={0.4 + p * 0.6} />

          {/* Fully Articulated Avatar Mesh */}
          <g filter="url(#rimLight)">
            {/* Lower Body: Legs, Calves & Feet */}
            {sym(
              renderLeg(
                c,
                P.leg.hip || STAND.hip,
                P.leg.knee || STAND.knee,
                P.leg.ankle || STAND.ankle,
                P.sq
              )
            )}

            {/* Midsection: Torso, Scapulae, Abs & Head */}
            <g transform={`translate(0 ${P.dy})`}>
              <path d="M188 104 L188 128 L212 128 L212 104 Z" fill={LIMB} />
              <path
                d="M152 146 C170 134 230 134 248 146 L240 200 C238 230 232 258 228 290 L226 312 L174 312 L172 290 C168 258 162 230 160 200 Z"
                fill="url(#torsoMetal)"
                stroke={EDGE}
              />

              {sym([
                renderMuscle(
                  c,
                  'lats',
                  'M160 166 C156 190 162 214 170 232 L176 200 C170 190 166 178 160 166 Z',
                  'l'
                ),
                renderMuscle(
                  c,
                  'traps',
                  'M190 116 C180 128 166 136 152 146 C168 148 184 144 200 136 L200 120 Z',
                  'tr'
                ),
                renderMuscle(
                  c,
                  'pecs',
                  'M199 152 C190 146 172 146 163 156 C160 172 172 190 199 190 Z',
                  'p'
                ),
                renderMuscle(
                  c,
                  'obliques',
                  'M178 194 L185 198 L185 278 L176 282 C170 250 168 222 178 194 Z',
                  'o'
                ),
                ...[196, 216, 236, 256].map((y) =>
                  renderMuscle(c, 'abs', absPath(y), 'a' + y)
                ),
              ])}

              {/* Compression Shorts & Metallic Head */}
              <path
                d="M166 292 L234 292 L242 352 L204 342 L200 348 L196 342 L158 352 Z"
                fill="#14161c"
                stroke="#2a2e3a"
              />
              <ellipse cx="200" cy="68" rx="27" ry="37" fill="url(#headSkin)" />
            </g>

            {/* Upper Limbs: Deltoids, Biceps, Triceps & Forearms */}
            {sym(renderArm(c, P.S, P.E, P.H))}

            {/* Resistance Gear: Dumbbells / Barbells */}
            {P.gear === 'db' && (
              <>
                <Dumbbell x={P.H.x} y={P.H.y} />
                <Dumbbell x={400 - P.H.x} y={P.H.y} />
              </>
            )}
            {P.gear === 'bar' && <Barbell y={P.barY} H={P.H} />}
            {P.gear === 'back' && <Barbell y={P.barY} H={P.H} />}
          </g>
        </svg>
      </div>

      {/* Dynamic Biomechanical Telemetry & Rep Progress HUD */}
      <div className="mt-2.5 p-2.5 rounded-xl bg-[#141824] border border-[#23293b] space-y-2">
        <div className="flex items-center justify-between text-[11px] font-bold">
          <div className="flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                t < 0.45 ? 'bg-[#ff4a24] animate-pulse' : t < 0.5 ? 'bg-[#fbbf24] animate-ping' : 'bg-[#38bdf8]'
              }`}
            />
            <span className="text-[#f4f6fa]">{phaseOf(t)}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[#aab2c5]">Tension:</span>
            <span className="text-[#ff8a6a] font-extrabold">{Math.round(eff * 100)}%</span>
            <span className="text-[#64748b]">|</span>
            <span className="text-[#e2e8f0] font-mono">{Math.round(t * 100)}% rep</span>
          </div>
        </div>

        {/* Animated Segmented Progress Bar */}
        <div className="w-full h-1.5 bg-[#0b0d13] rounded-full overflow-hidden flex">
          <div
            className={`h-full transition-all duration-75 rounded-full ${
              t < 0.45
                ? 'bg-gradient-to-r from-[#ff4a24] to-[#f97316]'
                : t < 0.5
                ? 'bg-gradient-to-r from-[#f97316] to-[#fbbf24]'
                : 'bg-gradient-to-r from-[#38bdf8] to-[#60a5fa]'
            }`}
            style={{ width: `${Math.round(t * 100)}%` }}
          />
        </div>
      </div>

      {/* 10-Movement Biomechanical Explorer Pills */}
      <div className="mt-2 pt-2 border-t border-[#1f2434] flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        <span className="text-[10px] uppercase font-bold text-[#64748b] shrink-0">Pose:</span>
        {Object.entries(EX).map(([k, v]) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setActiveKey(k);
              acc.current = 0;
              setT(0);
            }}
            className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 cursor-pointer transition-colors ${
              activeKey === k
                ? 'bg-[#ff4a24] text-white shadow-2xs'
                : 'bg-[#141824] text-[#aab2c5] hover:text-white border border-[#2b3142]'
            }`}
          >
            {v.name.split('/')[0]}
          </button>
        ))}
      </div>

      {/* Biomechanical Coaching Cue & Muscle Badges */}
      <div className="mt-3 pt-3 border-t border-[#1f2434] space-y-2">
        <p className="text-xs text-[#aab2c5] italic leading-relaxed">
          {ex.cue}
        </p>

        <div className="flex items-center gap-2 flex-wrap">
          {ex.primary.map((m) => (
            <span
              key={m}
              className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#3a1610] text-[#ff8a6a] border border-[#ff4a24]"
            >
              {MUSCLE_NAMES[m] || m} · Target
            </span>
          ))}
          {ex.secondary.map((m) => (
            <span
              key={m}
              className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#261e12] text-[#fcd34d] border border-[#b8742a]"
            >
              {MUSCLE_NAMES[m] || m} · Assist
            </span>
          ))}
        </div>
      </div>

      {/* Interactive Controls Bar: Play/Pause, Speeds & Rep Counter */}
      <div className="mt-3 flex items-center justify-between pt-2 border-t border-[#1f2434] flex-wrap gap-2 text-xs">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPlaying((v) => !v)}
            className="px-3 py-1.5 rounded-lg bg-[#141824] hover:bg-[#1e2335] border border-[#2b3142] text-[#e8ebf3] font-bold flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all"
          >
            {playing ? <Pause className="w-3.5 h-3.5 text-[#ff8a6a]" /> : <Play className="w-3.5 h-3.5 text-[#ff8a6a]" />}
            <span>{playing ? 'Pause Motion' : 'Play Motion'}</span>
          </button>

          <div className="flex items-center gap-1 bg-[#141824] p-0.5 rounded-lg border border-[#2b3142]">
            {[0.5, 1, 1.5].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSpeed(s)}
                className={`px-2 py-1 rounded text-[11px] font-bold transition-all cursor-pointer ${
                  speed === s ? 'bg-[#ff4a24] text-[#ffffff]' : 'text-[#aab2c5] hover:text-[#ffffff]'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[#aab2c5]">Paced Reps:</span>
          <span className="px-2.5 py-0.5 rounded bg-[#141824] border border-[#2b3142] text-sm font-extrabold text-[#f4f6fa]">
            {reps}
          </span>
        </div>
      </div>
    </div>
  );
}
