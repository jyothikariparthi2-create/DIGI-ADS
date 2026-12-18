import { useState, useRef, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import { MOCK_COMPANIES } from '@/data/companies';

interface CompanySearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSearch: (query: string) => void;
}

export function CompanySearchBar({ value, onChange, onSearch }: CompanySearchBarProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!value || value.length < 2) {
      setSuggestions([]);
      return;
    }

    const query = value.toLowerCase();
    const matches: string[] = [];

    MOCK_COMPANIES.forEach(company => {
      if (company.name.toLowerCase().includes(query)) {
        matches.push(company.name);
      } else if (company.industry.toLowerCase().includes(query)) {
        matches.push(`${company.name} — ${company.industry}`);
      } else if (company.headquarters.toLowerCase().includes(query)) {
        matches.push(`${company.name} — ${company.headquarters}`);
      }
    });

    setSuggestions(Array.from(new Set(matches)).slice(0, 5));
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev < suggestions.length - 1 ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev > 0 ? prev - 1 : -1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (selectedIndex >= 0) {
        const selected = suggestions[selectedIndex].split(' — ')[0];
        onChange(selected);
        onSearch(selected);
      } else {
        onSearch(value);
      }
      setSuggestions([]);
      setSelectedIndex(-1);
      inputRef.current?.blur();
    } else if (e.key === 'Escape') {
      setSuggestions([]);
      setSelectedIndex(-1);
      inputRef.current?.blur();
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    const name = suggestion.split(' — ')[0];
    onChange(name);
    onSearch(name);
    setSuggestions([]);
    setSelectedIndex(-1);
  };

  const handleClear = () => {
    onChange('');
    onSearch('');
    inputRef.current?.focus();
  };

  return (
    <div className="relative">
      <div
        className={`relative flex items-center gap-3 rounded-2xl border-2 bg-white px-5 py-4 shadow-sm transition-all ${
          isFocused
            ? 'border-emerald-500 ring-4 ring-emerald-500/10 shadow-md'
            : 'border-slate-200 hover:border-emerald-300'
        }`}
      >
        <Search className="h-5 w-5 shrink-0 text-emerald-600" />
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setTimeout(() => setIsFocused(false), 200)}
          placeholder="Search companies by name, industry, or location..."
          className="flex-1 bg-transparent text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
        />
        {value && (
          <button
            onClick={handleClear}
            className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
        <button
          onClick={() => onSearch(value)}
          className="rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-2 text-sm font-bold text-white transition-all hover:from-emerald-700 hover:to-teal-700 active:scale-95"
        >
          Search
        </button>
      </div>

      {/* Autocomplete suggestions */}
      {suggestions.length > 0 && isFocused && (
        <div className="absolute top-full left-0 right-0 z-10 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          {suggestions.map((suggestion, index) => (
            <button
              key={index}
              onClick={() => handleSuggestionClick(suggestion)}
              className={`flex w-full items-center gap-3 px-5 py-3 text-left text-sm transition-colors ${
                index === selectedIndex
                  ? 'bg-emerald-50 text-emerald-900'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Search className="h-4 w-4 shrink-0 text-slate-400" />
              <span className="font-medium">{suggestion}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
