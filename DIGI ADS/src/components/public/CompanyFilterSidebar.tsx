import { Filter, Building2, MapPin, Users, Briefcase } from 'lucide-react';

export type CompanyHiringStatus = 'hiring' | 'not-hiring' | '';

interface CompanyFilters {
  industry: string;
  location: string;
  size: string;
  hiringStatus: CompanyHiringStatus;
}

interface CompanyFilterSidebarProps {
  filters: CompanyFilters;
  onChange: (filters: CompanyFilters) => void;
  onClear: () => void;
  activeFilterCount: number;
}

const INDUSTRIES = [
  'Cloud Infrastructure & SaaS',
  'Artificial Intelligence & ML',
  'FinTech & Digital Payments',
  'MarTech & Growth',
  'Industrial & Embedded Systems',
  'Enterprise IT & Operations',
  'EdTech & eLearning',
  'HealthTech & Digital Health',
  'Supply Chain & Logistics',
  'Management Consulting & Advisory',
];

const LOCATIONS = [
  'Hyderabad',
  'Bengaluru',
  'Chennai',
  'Mumbai',
  'Pune',
  'Delhi NCR',
  'Remote',
];

const SIZES = [
  '1–50 employees',
  '51–200 employees',
  '201–500 employees',
  '501–1,000 employees',
  '1,000–5,000 employees',
  '5,000+ employees',
];

export function CompanyFilterSidebar({
  filters,
  onChange,
  onClear,
  activeFilterCount,
}: CompanyFilterSidebarProps) {
  const update = (key: keyof CompanyFilters, value: string) => {
    onChange({
      ...filters,
      [key]: filters[key] === value ? '' : value,
    });
  };

  const RadioGroup = ({
    fieldKey,
    options,
    color = 'emerald',
  }: {
    fieldKey: keyof CompanyFilters;
    options: string[];
    color?: string;
  }) => (
    <div className="space-y-2.5">
      {options.map(opt => (
        <label key={opt} className="flex cursor-pointer items-center gap-2.5 group">
          <input
            type="radio"
            checked={filters[fieldKey] === opt}
            onChange={() => update(fieldKey, opt)}
            className={`h-4 w-4 border-slate-300 text-${color}-600 focus:ring-${color}-500`}
          />
          <span className="text-sm font-medium text-slate-700 group-hover:text-slate-900 transition-colors">
            {opt}
          </span>
        </label>
      ))}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Filter header */}
      <div className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50/80 to-teal-50/60 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-600 to-teal-600 shadow-md">
              <Filter className="h-4 w-4 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Filters</h3>
              {activeFilterCount > 0 && (
                <p className="text-xs text-slate-500">{activeFilterCount} active</p>
              )}
            </div>
          </div>
          {activeFilterCount > 0 && (
            <button
              onClick={onClear}
              className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-emerald-600 shadow-sm hover:bg-emerald-50 transition-colors"
            >
              Clear All
            </button>
          )}
        </div>
      </div>

      {/* Hiring Status */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
        <label className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
          <Briefcase className="h-4 w-4 text-emerald-600" />
          Hiring Status
        </label>
        <div className="space-y-2.5">
          {[
            { value: 'hiring', label: 'Currently Hiring' },
            { value: 'not-hiring', label: 'Not Currently Hiring' },
          ].map(opt => (
            <label key={opt.value} className="flex cursor-pointer items-center gap-2.5 group">
              <input
                type="radio"
                checked={filters.hiringStatus === opt.value}
                onChange={() =>
                  onChange({
                    ...filters,
                    hiringStatus:
                      filters.hiringStatus === (opt.value as CompanyHiringStatus)
                        ? ''
                        : (opt.value as CompanyHiringStatus),
                  })
                }
                className="h-4 w-4 border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="text-sm font-medium text-slate-700 group-hover:text-slate-900 transition-colors">
                {opt.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Industry */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
        <label className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
          <Building2 className="h-4 w-4 text-indigo-600" />
          Industry
        </label>
        <div className="max-h-56 overflow-y-auto pr-1 space-y-2.5">
          {INDUSTRIES.map(ind => (
            <label key={ind} className="flex cursor-pointer items-center gap-2.5 group">
              <input
                type="radio"
                checked={filters.industry === ind}
                onChange={() => update('industry', ind)}
                className="h-4 w-4 border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-sm font-medium text-slate-700 group-hover:text-indigo-700 transition-colors">
                {ind}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Location */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
        <label className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
          <MapPin className="h-4 w-4 text-rose-600" />
          City / Location
        </label>
        <RadioGroup fieldKey="location" options={LOCATIONS} color="rose" />
      </div>

      {/* Company Size */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
        <label className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
          <Users className="h-4 w-4 text-sky-600" />
          Company Size
        </label>
        <RadioGroup fieldKey="size" options={SIZES} color="sky" />
      </div>
    </div>
  );
}
