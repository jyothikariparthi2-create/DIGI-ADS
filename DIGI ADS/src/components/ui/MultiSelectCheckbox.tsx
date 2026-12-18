import { Check } from 'lucide-react';

interface Option {
  value: string;
  label: string;
  count?: number;
}

interface MultiSelectCheckboxProps {
  options: Option[];
  selected: string[];
  onChange: (selected: string[]) => void;
  label?: string;
  emptyMessage?: string;
}

export function MultiSelectCheckbox({
  options,
  selected,
  onChange,
  label,
  emptyMessage = 'No options available',
}: MultiSelectCheckboxProps) {
  const handleToggle = (value: string) => {
    if (selected.includes(value)) {
      onChange(selected.filter(v => v !== value));
    } else {
      onChange([...selected, value]);
    }
  };

  if (options.length === 0) {
    return (
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-center text-sm text-slate-500">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div>
      {label && (
        <div className="mb-3 text-sm font-bold text-slate-900">{label}</div>
      )}
      <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
        {options.map((option) => {
          const isChecked = selected.includes(option.value);
          
          return (
            <label
              key={option.value}
              className="group flex cursor-pointer items-center gap-2.5 transition-colors hover:text-slate-900"
            >
              {/* Custom checkbox */}
              <div
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-all ${
                  isChecked
                    ? 'border-indigo-600 bg-indigo-600'
                    : 'border-slate-300 bg-white group-hover:border-indigo-300'
                }`}
              >
                {isChecked && <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} />}
              </div>

              {/* Hidden native checkbox for accessibility */}
              <input
                type="checkbox"
                checked={isChecked}
                onChange={() => handleToggle(option.value)}
                className="sr-only"
              />

              {/* Label + count */}
              <span className="flex flex-1 items-center justify-between text-sm font-medium text-slate-700 group-hover:text-slate-900">
                <span>{option.label}</span>
                {typeof option.count === 'number' && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-bold transition-colors ${
                      isChecked
                        ? 'bg-indigo-100 text-indigo-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {option.count}
                  </span>
                )}
              </span>
            </label>
          );
        })}
      </div>

      {/* Select all / Clear all */}
      {options.length > 1 && (
        <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-3">
          {selected.length > 0 ? (
            <button
              type="button"
              onClick={() => onChange([])}
              className="text-xs font-semibold text-red-600 hover:text-red-700 hover:underline"
            >
              Clear all ({selected.length})
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onChange(options.map(o => o.value))}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
            >
              Select all
            </button>
          )}
        </div>
      )}
    </div>
  );
}
