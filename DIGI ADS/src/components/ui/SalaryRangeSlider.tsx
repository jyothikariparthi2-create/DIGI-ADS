import { useRef, useCallback } from 'react';
import { IndianRupee } from 'lucide-react';

interface SalaryRangeSliderProps {
  min: number;
  max: number;
  step?: number;
  value: [number, number];
  onChange: (value: [number, number]) => void;
}

const SCALE_MIN = 0;
const SCALE_MAX = 50;

export function SalaryRangeSlider({
  min = SCALE_MIN,
  max = SCALE_MAX,
  step = 1,
  value,
  onChange,
}: SalaryRangeSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  const leftPct = ((value[0] - min) / (max - min)) * 100;
  const rightPct = ((value[1] - min) / (max - min)) * 100;

  const handleMinChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const newMin = Math.min(Number(e.target.value), value[1] - step);
      onChange([newMin, value[1]]);
    },
    [value, step, onChange]
  );

  const handleMaxChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const newMax = Math.max(Number(e.target.value), value[0] + step);
      onChange([value[0], newMax]);
    },
    [value, step, onChange]
  );

  return (
    <div className="select-none">
      {/* Value display */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-1 rounded-lg bg-green-50 border border-green-200 px-3 py-1.5">
          <IndianRupee className="h-3 w-3 text-green-600" />
          <span className="text-sm font-bold text-green-700">
            {value[0]} LPA
          </span>
        </div>
        <div className="h-px flex-1 mx-3 bg-slate-200" />
        <div className="flex items-center gap-1 rounded-lg bg-green-50 border border-green-200 px-3 py-1.5">
          <IndianRupee className="h-3 w-3 text-green-600" />
          <span className="text-sm font-bold text-green-700">
            {value[1] >= SCALE_MAX ? '50+' : value[1]} LPA
          </span>
        </div>
      </div>

      {/* Slider track */}
      <div ref={trackRef} className="relative mx-1">
        {/* Background track */}
        <div className="h-2 w-full rounded-full bg-slate-200" />

        {/* Active range highlight */}
        <div
          className="absolute top-0 h-2 rounded-full bg-gradient-to-r from-green-500 to-emerald-500"
          style={{
            left: `${leftPct}%`,
            width: `${rightPct - leftPct}%`,
          }}
        />

        {/* Min thumb */}
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value[0]}
          onChange={handleMinChange}
          aria-label="Minimum salary"
          className="
            absolute inset-0 h-full w-full cursor-pointer opacity-0
            [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:appearance-none
          "
          style={{ zIndex: leftPct > 50 ? 5 : 3 }}
        />

        {/* Max thumb */}
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value[1]}
          onChange={handleMaxChange}
          aria-label="Maximum salary"
          className="
            absolute inset-0 h-full w-full cursor-pointer opacity-0
            [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:appearance-none
          "
          style={{ zIndex: leftPct > 50 ? 3 : 5 }}
        />

        {/* Visible thumb — min */}
        <div
          className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-green-500 shadow-md ring-4 ring-green-500/20 pointer-events-none transition-all"
          style={{ left: `${leftPct}%`, zIndex: 6 }}
        />

        {/* Visible thumb — max */}
        <div
          className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-emerald-500 shadow-md ring-4 ring-emerald-500/20 pointer-events-none transition-all"
          style={{ left: `${rightPct}%`, zIndex: 6 }}
        />
      </div>

      {/* Scale ticks */}
      <div className="mt-3 flex justify-between px-1">
        {[0, 10, 20, 30, 40, 50].map(tick => (
          <span key={tick} className="text-[10px] font-medium text-slate-400">
            {tick === 50 ? '50+' : tick}
          </span>
        ))}
      </div>

      {/* Quick presets */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {[
          { label: 'Any', range: [0, 50] as [number, number] },
          { label: '5–10L', range: [5, 10] as [number, number] },
          { label: '10–20L', range: [10, 20] as [number, number] },
          { label: '20–30L', range: [20, 30] as [number, number] },
          { label: '30L+', range: [30, 50] as [number, number] },
        ].map(preset => {
          const isActive = value[0] === preset.range[0] && value[1] === preset.range[1];
          return (
            <button
              key={preset.label}
              type="button"
              onClick={() => onChange(preset.range)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                isActive
                  ? 'bg-green-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-green-50 hover:text-green-700'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
