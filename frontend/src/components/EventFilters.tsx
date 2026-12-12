export interface EventFiltersState {
  name: string
  venue: string
  category: string
  from: string
  to: string
  minPrice: string
  maxPrice: string
}

interface EventFiltersProps {
  filters: EventFiltersState
  hasActiveFilters: boolean
  onFilterChange: (field: keyof EventFiltersState, value: string) => void
  onClear: () => void
}

const inputClassName =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100'

export function EventFilters({
  filters,
  hasActiveFilters,
  onFilterChange,
  onClear,
}: EventFiltersProps) {
  return (
    <section
      aria-label="Event filters"
      className="mb-8 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:p-5"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-semibold text-slate-900">Filter events</h2>
        {hasActiveFilters && (
          <button
            className="rounded-lg px-3 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            onClick={onClear}
            type="button"
          >
            Clear filters
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block text-sm font-medium text-slate-700">
          Name
          <input
            className={`${inputClassName} mt-1.5`}
            onChange={(event) => onFilterChange('name', event.target.value)}
            type="search"
            value={filters.name}
          />
        </label>

        <label className="block text-sm font-medium text-slate-700">
          Venue
          <input
            className={`${inputClassName} mt-1.5`}
            onChange={(event) => onFilterChange('venue', event.target.value)}
            type="search"
            value={filters.venue}
          />
        </label>

        <label className="block text-sm font-medium text-slate-700">
          Category
          <select
            className={`${inputClassName} mt-1.5`}
            onChange={(event) => onFilterChange('category', event.target.value)}
            value={filters.category}
          >
            <option value="">All categories</option>
            <option value="concert">Concert</option>
            <option value="conference">Conference</option>
            <option value="sports">Sports</option>
            <option value="theatre">Theatre</option>
          </select>
        </label>

        <label className="block text-sm font-medium text-slate-700">
          From
          <input
            className={`${inputClassName} mt-1.5`}
            onChange={(event) => onFilterChange('from', event.target.value)}
            type="date"
            value={filters.from}
          />
        </label>

        <label className="block text-sm font-medium text-slate-700">
          To
          <input
            className={`${inputClassName} mt-1.5`}
            onChange={(event) => onFilterChange('to', event.target.value)}
            type="date"
            value={filters.to}
          />
        </label>

        <label className="block text-sm font-medium text-slate-700">
          Minimum price
          <input
            className={`${inputClassName} mt-1.5`}
            min="0"
            onChange={(event) => onFilterChange('minPrice', event.target.value)}
            placeholder="0.00"
            step="0.01"
            type="number"
            value={filters.minPrice}
          />
        </label>

        <label className="block text-sm font-medium text-slate-700">
          Maximum price
          <input
            className={`${inputClassName} mt-1.5`}
            min="0"
            onChange={(event) => onFilterChange('maxPrice', event.target.value)}
            placeholder="0.00"
            step="0.01"
            type="number"
            value={filters.maxPrice}
          />
        </label>
      </div>
    </section>
  )
}
