import {
  useState,
  useRef,
  useEffect,
  useCallback,
  type KeyboardEvent,
} from 'react';
import {
  Search,
  X,
  Clock,
  TrendingUp,
  Briefcase,
  Building2,
  MapPin,
  Tag,
  Layers,
} from 'lucide-react';
import { generateSearchSuggestions, POPULAR_SEARCHES, type SearchSuggestion } from '@/utils/jobSearchUtils';
import { MOCK_JOBS } from '@/data/jobs';
import { useJobCategories } from '@/context/JobCategoriesContext';

interface SmartSearchInputProps {
  value: string;
  onChange: (value: string) => void;
  onSearch: (value: string) => void;
  placeholder?: string;
  className?: string;
}

const SUGGESTION_ICONS: Record<SearchSuggestion['type'], React.ElementType> = {
  title: Briefcase,
  company: Building2,
  location: MapPin,
  skill: Tag,
  category: Layers,
};

const RECENT_SEARCHES_KEY = 'da_recent_searches';
const MAX_RECENT = 5;

function getRecentSearches(): string[] {
  try {
    const stored = localStorage.getItem(RECENT_SEARCHES_KEY);
    return stored ? (JSON.parse(stored) as string[]) : [];
  } catch {
    return [];
  }
}

function saveRecentSearch(term: string): void {
  if (!term.trim()) return;
  try {
    const recent = getRecentSearches().filter(s => s !== term);
    const updated = [term, ...recent].slice(0, MAX_RECENT);
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage errors
  }
}

export function SmartSearchInput({
  value,
  onChange,
  onSearch,
  placeholder = 'Search job title, company, skill…',
  className = '',
}: SmartSearchInputProps) {
  const { categories } = useJobCategories();
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Live suggestions from query
  const suggestions = generateSearchSuggestions(value, MOCK_JOBS, categories);

  // Decide what list to show
  const showSuggestions = isOpen && value.length >= 2 && suggestions.length > 0;
  const showRecents = isOpen && value.length < 2 && recentSearches.length > 0;
  const showPopular = isOpen && value.length < 2;
  const hasDropdown = showSuggestions || showRecents || showPopular;

  // Build the flattened list for keyboard navigation
  const navItems: { kind: 'suggestion' | 'recent' | 'popular'; value: string }[] = [];
  if (showSuggestions) {
    suggestions.forEach(s => navItems.push({ kind: 'suggestion', value: s.value }));
  } else {
    if (showRecents) {
      recentSearches.forEach(s => navItems.push({ kind: 'recent', value: s }));
    }
    if (showPopular) {
      POPULAR_SEARCHES.forEach(s => navItems.push({ kind: 'popular', value: s }));
    }
  }

  // Reload recent searches whenever dropdown opens
  useEffect(() => {
    if (isOpen) setRecentSearches(getRecentSearches());
  }, [isOpen]);

  // Close on outside click
  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSelect = useCallback(
    (term: string) => {
      onChange(term);
      saveRecentSearch(term);
      onSearch(term);
      setIsOpen(false);
      setActiveIndex(-1);
      inputRef.current?.blur();
    },
    [onChange, onSearch]
  );

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!hasDropdown) {
      if (e.key === 'Enter') {
        saveRecentSearch(value);
        onSearch(value);
        setIsOpen(false);
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActiveIndex(i => Math.min(i + 1, navItems.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActiveIndex(i => Math.max(i - 1, -1));
        break;
      case 'Enter':
        e.preventDefault();
        if (activeIndex >= 0 && navItems[activeIndex]) {
          handleSelect(navItems[activeIndex].value);
        } else {
          saveRecentSearch(value);
          onSearch(value);
          setIsOpen(false);
          setActiveIndex(-1);
        }
        break;
      case 'Escape':
        setIsOpen(false);
        setActiveIndex(-1);
        inputRef.current?.blur();
        break;
    }
  };

  const handleClear = () => {
    onChange('');
    onSearch('');
    setActiveIndex(-1);
    inputRef.current?.focus();
  };

  const removeRecent = (term: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const updated = getRecentSearches().filter(s => s !== term);
      localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
      setRecentSearches(updated);
    } catch {
      // ignore
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {/* Input */}
      <div className="relative flex items-center">
        <Search className="absolute left-4 h-5 w-5 text-indigo-400 pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={e => { onChange(e.target.value); setIsOpen(true); setActiveIndex(-1); }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
          aria-label="Search jobs"
          aria-autocomplete="list"
          aria-expanded={hasDropdown}
          aria-controls={hasDropdown ? 'search-dropdown' : undefined}
          aria-activedescendant={activeIndex >= 0 ? `search-item-${activeIndex}` : undefined}
          className="h-12 w-full rounded-2xl border-2 border-slate-200 bg-white pl-11 pr-10 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition-all focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/15 focus:shadow-lg"
        />
        {value && (
          <button
            onClick={handleClear}
            aria-label="Clear search"
            className="absolute right-3 flex h-6 w-6 items-center justify-center rounded-full bg-slate-200 text-slate-500 hover:bg-slate-300 transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Dropdown */}
      {hasDropdown && (
        <div
          id="search-dropdown"
          ref={dropdownRef}
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-indigo-500/10"
        >
          {/* Live suggestions */}
          {showSuggestions && (
            <div>
              <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-2.5">
                <Search className="h-3.5 w-3.5 text-slate-400" />
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Suggestions
                </span>
              </div>
              {suggestions.map((s, idx) => {
                const Icon = SUGGESTION_ICONS[s.type];
                const isActive = activeIndex === idx;
                return (
                  <button
                    key={`${s.type}-${s.value}`}
                    id={`search-item-${idx}`}
                    role="option"
                    aria-selected={isActive}
                    onMouseDown={e => { e.preventDefault(); handleSelect(s.value); }}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors ${
                      isActive ? 'bg-indigo-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100">
                      <Icon className="h-3.5 w-3.5 text-slate-500" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-slate-800 truncate">
                        {s.value}
                      </span>
                      <span className="text-xs text-slate-400 capitalize">{s.type}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Recent + Popular (shown when query is short) */}
          {!showSuggestions && (
            <>
              {showRecents && recentSearches.length > 0 && (
                <div>
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Recent
                      </span>
                    </div>
                  </div>
                  {recentSearches.map((term, idx) => {
                    const isActive = activeIndex === idx;
                    return (
                      <button
                        key={`recent-${term}`}
                        id={`search-item-${idx}`}
                        role="option"
                        aria-selected={isActive}
                        onMouseDown={e => { e.preventDefault(); handleSelect(term); }}
                        onMouseEnter={() => setActiveIndex(idx)}
                        className={`group flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors ${
                          isActive ? 'bg-indigo-50' : 'hover:bg-slate-50'
                        }`}
                      >
                        <Clock className="h-4 w-4 shrink-0 text-slate-400" />
                        <span className="flex-1 text-sm text-slate-700 truncate">{term}</span>
                        <span
                          role="button"
                          tabIndex={-1}
                          onClick={e => removeRecent(term, e)}
                          className="ml-auto flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-slate-400 opacity-0 hover:bg-slate-200 hover:text-slate-600 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="h-3 w-3" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {showPopular && (
                <div>
                  <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-2.5">
                    <TrendingUp className="h-3.5 w-3.5 text-slate-400" />
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Popular Searches
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2 p-3">
                    {POPULAR_SEARCHES.map((term, idx) => {
                      const navIdx = (showRecents ? recentSearches.length : 0) + idx;
                      const isActive = activeIndex === navIdx;
                      return (
                        <button
                          key={`pop-${term}`}
                          id={`search-item-${navIdx}`}
                          role="option"
                          aria-selected={isActive}
                          onMouseDown={e => { e.preventDefault(); handleSelect(term); }}
                          onMouseEnter={() => setActiveIndex(navIdx)}
                          className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-all ${
                            isActive
                              ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                              : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700'
                          }`}
                        >
                          {term}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
