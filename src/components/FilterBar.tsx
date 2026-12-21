import { Search, X } from 'lucide-react';
import { CATEGORIES, STATUSES, type Category, type ProblemStatus, type SortOption } from '../lib/types';

interface FilterBarProps {
  search: string;
  category: Category | 'All';
  status: ProblemStatus | 'All';
  sort: SortOption;
  countsByStatus: Record<ProblemStatus, number>;
  totalCount: number;
  onSearchChange: (value: string) => void;
  onCategoryChange: (value: Category | 'All') => void;
  onStatusChange: (value: ProblemStatus | 'All') => void;
  onSortChange: (value: SortOption) => void;
  onReset: () => void;
}

export function FilterBar({
  search,
  category,
  status,
  sort,
  countsByStatus,
  totalCount,
  onSearchChange,
  onCategoryChange,
  onStatusChange,
  onSortChange,
  onReset,
}: FilterBarProps) {
  const hasActiveFilters = Boolean(search.trim()) || category !== 'All' || status !== 'All' || sort !== 'newest';

  return (
    <section aria-label="Search and filter problems" className="space-y-3">
      <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter by status">
        <button
          type="button"
          role="tab"
          aria-selected={status === 'All'}
          onClick={() => onStatusChange('All')}
          className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
            status === 'All'
              ? 'border-ink bg-ink text-white'
              : 'border-stone-line bg-surface text-ink-muted hover:border-ink-subtle hover:text-ink'
          }`}
        >
          All <span className="ml-1 opacity-75">{totalCount}</span>
        </button>

        {STATUSES.map((item) => {
          const active = status === item;
          return (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onStatusChange(item)}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? 'border-ink bg-ink text-white'
                  : 'border-stone-line bg-surface text-ink-muted hover:border-ink-subtle hover:text-ink'
              }`}
            >
              {item} <span className="ml-1 opacity-75">{countsByStatus[item] ?? 0}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_auto_auto]">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
            aria-hidden="true"
          />
          <label htmlFor="problem-search" className="sr-only">
            Search reported problems
          </label>
          <input
            id="problem-search"
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by title, description, or location..."
            className="w-full rounded-lg border border-stone-line bg-surface py-2 pl-9 pr-9 text-sm text-ink placeholder:text-ink-subtle focus:border-forest focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-ink-subtle hover:bg-stone-soft hover:text-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="category-filter" className="sr-only">
            Filter by category
          </label>
          <select
            id="category-filter"
            value={category}
            onChange={(e) => onCategoryChange(e.target.value as Category | 'All')}
            className="w-full rounded-lg border border-stone-line bg-surface px-3 py-2 text-sm text-ink focus:border-forest focus:outline-none sm:w-44"
          >
            <option value="All">All categories</option>
            {CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="sort-order" className="sr-only">
            Sort problems
          </label>
          <select
            id="sort-order"
            value={sort}
            onChange={(e) => onSortChange(e.target.value as SortOption)}
            className="w-full rounded-lg border border-stone-line bg-surface px-3 py-2 text-sm text-ink focus:border-forest focus:outline-none sm:w-44"
          >
            <option value="newest">Newest first</option>
            <option value="recently_updated">Recently updated</option>
            <option value="most_solutions">Most solutions</option>
          </select>
        </div>
      </div>

      {hasActiveFilters && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onReset}
            className="text-xs font-medium text-forest hover:underline"
          >
            Reset filters
          </button>
        </div>
      )}
    </section>
  );
}
