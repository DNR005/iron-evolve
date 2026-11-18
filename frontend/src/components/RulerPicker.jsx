import React, { useRef, useEffect } from 'react';
import { ChevronLeft, ChevronRight, ChevronUp, ChevronDown } from 'lucide-react';

/**
 * Interactive Ruler / Number Ticker component.
 * Inspired by modern fitness apps (Gofit, Fitbod).
 * Supports horizontal (weight) and vertical (height/age) ticker modes with smooth scrolling,
 * snap alignment, and manual quick-adjust controls.
 */
export default function RulerPicker({
  value = 70,
  min = 20,
  max = 250,
  step = 1,
  unit = 'kg',
  orientation = 'horizontal', // 'horizontal' | 'vertical'
  onChange,
  label = '',
}) {
  const containerRef = useRef(null);
  const isDragging = useRef(false);
  const startPos = useRef(0);
  const startVal = useRef(value);

  const values = [];
  for (let i = min; i <= max; i += step) {
    values.push(i);
  }

  // Scroll active item into view on value change (if not actively dragging)
  useEffect(() => {
    if (!containerRef.current || isDragging.current) return;
    const activeEl = containerRef.current.querySelector(`[data-val="${value}"]`);
    if (activeEl) {
      activeEl.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
        inline: 'center',
      });
    }
  }, [value, orientation]);

  const handleSelect = (v) => {
    if (v >= min && v <= max && v !== value) {
      onChange?.(v);
    }
  };

  const handleStep = (delta) => {
    const nextVal = Math.min(max, Math.max(min, value + delta * step));
    handleSelect(nextVal);
  };

  if (orientation === 'vertical') {
    return (
      <div className="flex flex-col items-center select-none w-full max-w-xs mx-auto">
        {label && <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold mb-2">{label}</span>}
        
        {/* Value Display */}
        <div className="flex items-baseline space-x-1 mb-2">
          <span className="text-4xl font-extrabold text-red-500 tracking-tight">{value}</span>
          <span className="text-sm font-medium text-slate-400">{unit}</span>
        </div>

        {/* Quick Stepper Up */}
        <button
          type="button"
          onClick={() => handleStep(-1)}
          className="p-1 text-slate-400 hover:text-white transition-colors"
          title="Decrease"
        >
          <ChevronUp className="w-5 h-5" />
        </button>

        {/* Vertical Ticker Container */}
        <div className="relative h-44 w-full bg-slate-900/80 rounded-2xl border border-slate-800 overflow-hidden flex items-center justify-center shadow-inner">
          {/* Top & Bottom Fade Overlays */}
          <div className="absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-slate-900 via-slate-900/60 to-transparent pointer-events-none z-10" />
          <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-slate-900 via-slate-900/60 to-transparent pointer-events-none z-10" />

          {/* Center Target Indicator */}
          <div className="absolute inset-x-4 top-1/2 -translate-y-1/2 h-10 border-y border-red-500/40 bg-red-500/10 rounded-lg pointer-events-none z-10 flex items-center justify-between px-3">
            <div className="w-1.5 h-1.5 rounded-full bg-red-500" />
            <div className="w-1.5 h-1.5 rounded-full bg-red-500" />
          </div>

          {/* Scroll List */}
          <div
            ref={containerRef}
            className="h-full w-full overflow-y-auto overflow-x-hidden py-16 scrollbar-none flex flex-col items-center space-y-3 cursor-grab active:cursor-grabbing"
            style={{ scrollSnapType: 'y mandatory' }}
          >
            {values.map((v) => {
              const isSelected = v === value;
              const isMajor = v % 5 === 0;
              return (
                <div
                  key={v}
                  data-val={v}
                  onClick={() => handleSelect(v)}
                  style={{ scrollSnapAlign: 'center' }}
                  className={`flex items-center justify-center transition-all duration-150 cursor-pointer ${
                    isSelected
                      ? 'text-white text-2xl font-black scale-110 tracking-tight'
                      : isMajor
                      ? 'text-slate-400 text-base font-semibold hover:text-slate-200'
                      : 'text-slate-600 text-sm font-medium hover:text-slate-400'
                  }`}
                >
                  <span className="w-12 text-center">{v}</span>
                  <div
                    className={`ml-2 h-0.5 rounded transition-all ${
                      isSelected
                        ? 'w-6 bg-red-500'
                        : isMajor
                        ? 'w-4 bg-slate-600'
                        : 'w-2 bg-slate-800'
                    }`}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Quick Stepper Down */}
        <button
          type="button"
          onClick={() => handleStep(1)}
          className="p-1 text-slate-400 hover:text-white transition-colors"
          title="Increase"
        >
          <ChevronDown className="w-5 h-5" />
        </button>
      </div>
    );
  }

  // Horizontal Mode (e.g. Weight)
  return (
    <div className="flex flex-col items-center select-none w-full max-w-md mx-auto">
      {label && <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold mb-2">{label}</span>}
      
      {/* Big Value Header */}
      <div className="flex items-baseline space-x-1.5 mb-3">
        <span className="text-5xl font-black text-red-500 tracking-tight">{value}</span>
        <span className="text-base font-semibold text-slate-400">{unit}</span>
      </div>

      {/* Ticker Box */}
      <div className="relative w-full bg-slate-900/80 rounded-2xl border border-slate-800 px-2 py-4 shadow-inner overflow-hidden">
        {/* Left & Right Gradient Mask */}
        <div className="absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-slate-900 via-slate-900/70 to-transparent pointer-events-none z-10" />
        <div className="absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-slate-900 via-slate-900/70 to-transparent pointer-events-none z-10" />

        {/* Center Indicator Needle */}
        <div className="absolute left-1/2 -translate-x-1/2 top-2 bottom-2 w-0.5 bg-red-500 shadow-[0_0_12px_rgba(239,68,68,0.8)] pointer-events-none z-20 flex flex-col justify-between items-center">
          <div className="w-2 h-2 rounded-full bg-red-500 -mt-0.5" />
          <div className="w-2.5 h-1.5 bg-red-500 clip-arrow mb-0" style={{ clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)' }} />
        </div>

        {/* Horizontal Scroll Area */}
        <div
          ref={containerRef}
          className="flex items-end space-x-4 overflow-x-auto scrollbar-none py-2 px-[45%] cursor-grab active:cursor-grabbing"
          style={{ scrollSnapType: 'x mandatory' }}
        >
          {values.map((v) => {
            const isSelected = v === value;
            const isMajor = v % 5 === 0;
            return (
              <div
                key={v}
                data-val={v}
                onClick={() => handleSelect(v)}
                style={{ scrollSnapAlign: 'center' }}
                className="flex flex-col items-center space-y-1.5 shrink-0 cursor-pointer group"
              >
                <span
                  className={`text-xs transition-colors ${
                    isSelected
                      ? 'text-red-400 font-bold text-sm'
                      : isMajor
                      ? 'text-slate-400 group-hover:text-slate-200'
                      : 'text-transparent'
                  }`}
                >
                  {isMajor || isSelected ? v : ''}
                </span>
                <div
                  className={`w-0.5 rounded-full transition-all duration-150 ${
                    isSelected
                      ? 'h-8 bg-red-500 w-1'
                      : isMajor
                      ? 'h-6 bg-slate-500 group-hover:bg-slate-400'
                      : 'h-3.5 bg-slate-700 group-hover:bg-slate-500'
                  }`}
                />
              </div>
            );
          })}
        </div>

        {/* Stepper Buttons on Ends */}
        <div className="flex justify-between items-center px-4 mt-2 pt-2 border-t border-slate-800/80">
          <button
            type="button"
            onClick={() => handleStep(-1)}
            className="flex items-center space-x-1 text-xs text-slate-400 hover:text-white px-2 py-1 rounded bg-slate-800/60 hover:bg-slate-800 transition"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>-1 {unit}</span>
          </button>
          <span className="text-[11px] text-slate-500">Drag or click to dial</span>
          <button
            type="button"
            onClick={() => handleStep(1)}
            className="flex items-center space-x-1 text-xs text-slate-400 hover:text-white px-2 py-1 rounded bg-slate-800/60 hover:bg-slate-800 transition"
          >
            <span>+1 {unit}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
