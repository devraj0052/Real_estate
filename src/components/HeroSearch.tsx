import { ArrowRight, MapPin, Search, SlidersHorizontal } from 'lucide-react';
import { PropertyImage } from './PropertyImage';
import { normalizeLocationKey } from '../data/indiaLocations';
import { parseBudgetInput, validateBudgetRange } from '../utils/marketplace';
import type {
  CityItem,
  PropertyTypeItem,
  SearchFilters,
  StateItem,
} from '../types/nestiva';

interface HeroSearchProps {
  filters: SearchFilters;
  propertyTypes: PropertyTypeItem[];
  states: StateItem[];
  cities: CityItem[];
  onChangeFilters: (next: SearchFilters) => void;
  onSubmitSearch: () => void;
  onOpenAdvancedSearch: () => void;
  onExploreClick: () => void;
  onStoryClick: () => void;
}

export function HeroSearch({
  filters,
  propertyTypes,
  states,
  cities,
  onChangeFilters,
  onSubmitSearch,
  onOpenAdvancedSearch,
  onExploreClick,
  onStoryClick,
}: HeroSearchProps) {
  const activeTypes = propertyTypes.filter((t) => t.isActive);
  const residentialTypes = activeTypes.filter((t) => t.category === 'residential');
  const commercialTypes = activeTypes.filter((t) => t.category === 'commercial_industrial');

  const activeStates = states.filter((s) => s.isActive);
  const availableCities =
    filters.state === 'All India'
      ? []
      : cities
          .filter(
            (c) =>
              c.isActive &&
              normalizeLocationKey(c.stateName) === normalizeLocationKey(filters.state),
          )
          .sort((a, b) => a.name.localeCompare(b.name, 'en-IN'));

  const budgetCheck = validateBudgetRange(
    filters.minPriceINR,
    filters.maxPriceINR,
    filters.noFixedBudget,
  );

  return (
    <section
      id="top"
      className="relative w-full min-h-[640px] lg:min-h-[700px] flex flex-col justify-between overflow-hidden bg-[#14281D]"
    >
      <PropertyImage
        imageKey="hero_villa"
        alt="Twilight architectural luxury pavilion villa curated by NESTIVA"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/45 to-[#0D1A12]/92"
      />

      {/* Main Hero Copy */}
      <div className="relative z-10 max-w-[1360px] w-full mx-auto px-6 pt-14 pb-8 lg:pt-18">
        <p className="text-xs font-medium tracking-wide text-white/80 mb-4">
          Gujarat &amp; Pan-India Real Estate · Curated by NESTIVA
        </p>

        <h1 className="font-display text-white font-semibold tracking-tight leading-[1.06] text-[clamp(2.5rem,4.5vw,4.25rem)] max-w-2xl [text-wrap:balance]">
          Discover Living
          <span className="block text-[#B5CE4B]">Beyond Ordinary.</span>
        </h1>

        <p className="mt-5 text-base sm:text-lg text-white/85 max-w-xl leading-relaxed">
          Explore RERA-verified residences, villas, plots, commercial offices, and industrial estates
          across Gujarat and all Indian States with custom budget search.
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-5">
          <button
            type="button"
            onClick={onExploreClick}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#B5CE4B] hover:bg-[#A3BE37] text-[#111E16] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Browse All Properties</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onStoryClick}
            className="inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-white/90 hover:text-[#B5CE4B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>About NESTIVA</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Anchored Multi-Filter Search Bar */}
      <div className="relative z-10 max-w-[1360px] w-full mx-auto px-6 pb-8">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!budgetCheck.valid) return;
            onSubmitSearch();
          }}
          className="bg-[#111E16]/88 backdrop-blur-md border border-white/15 rounded-xl p-4 sm:p-5 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
            {/* State Select */}
            <div className="lg:col-span-2">
              <label
                htmlFor="hero-state-select"
                className="block text-[11px] font-medium tracking-wider uppercase text-white/65 mb-1.5"
              >
                State / UT
              </label>
              <select
                id="hero-state-select"
                value={filters.state}
                onChange={(e) =>
                  onChangeFilters({
                    ...filters,
                    state: e.target.value,
                    city: 'All Cities',
                    selectedStates: [],
                    selectedCities: [],
                    page: 1,
                  })
                }
                className="w-full h-11 px-3 rounded-lg bg-[#1A2D22] border border-white/15 text-sm text-white focus:outline-none focus:border-[#B5CE4B]"
              >
                <option value="All India">All India</option>
                {activeStates.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Cascading City Select */}
            <div className="lg:col-span-2">
              <label
                htmlFor="hero-city-select"
                className="block text-[11px] font-medium tracking-wider uppercase text-white/65 mb-1.5"
              >
                City
              </label>
              <select
                id="hero-city-select"
                value={filters.city}
                onChange={(e) =>
                  onChangeFilters({
                    ...filters,
                    city: e.target.value,
                    selectedCities: [],
                    page: 1,
                  })
                }
                className="w-full h-11 px-3 rounded-lg bg-[#1A2D22] border border-white/15 text-sm text-white focus:outline-none focus:border-[#B5CE4B]"
              >
                <option value="All Cities">
                  {filters.state === 'All India' ? 'All Cities' : `All in ${filters.state}`}
                </option>
                {availableCities.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Property Type (All 23 Grouped) */}
            <div className="lg:col-span-2">
              <label
                htmlFor="hero-type-select"
                className="block text-[11px] font-medium tracking-wider uppercase text-white/65 mb-1.5"
              >
                Property Type
              </label>
              <select
                id="hero-type-select"
                value={filters.propertyType}
                onChange={(e) =>
                  onChangeFilters({
                    ...filters,
                    propertyType: e.target.value,
                    propertyTypes: [],
                    page: 1,
                  })
                }
                className="w-full h-11 px-3 rounded-lg bg-[#1A2D22] border border-white/15 text-sm text-white focus:outline-none focus:border-[#B5CE4B]"
              >
                <option value="Any">Any Type</option>
                <optgroup label="Residential Properties">
                  {residentialTypes.map((type) => (
                    <option key={type.slug} value={type.name}>
                      {type.name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Commercial & Industrial">
                  {commercialTypes.map((type) => (
                    <option key={type.slug} value={type.name}>
                      {type.name}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            {/* Custom Min Budget */}
            <div className="lg:col-span-2">
              <label
                htmlFor="hero-min-budget"
                className="block text-[11px] font-medium tracking-wider uppercase text-white/65 mb-1.5"
              >
                Min Budget (₹)
              </label>
              <input
                id="hero-min-budget"
                type="number"
                min={0}
                step={50000}
                disabled={filters.noFixedBudget}
                value={
                  filters.noFixedBudget || filters.minPriceINR === null
                    ? ''
                    : String(filters.minPriceINR)
                }
                onChange={(e) =>
                  onChangeFilters({
                    ...filters,
                    minPriceINR: parseBudgetInput(e.target.value),
                    noFixedBudget: false,
                    page: 1,
                  })
                }
                placeholder="Any Min ₹"
                className="w-full h-11 px-3 rounded-lg bg-white/10 border border-white/15 text-sm text-white placeholder:text-white/50 font-mono tabular-nums focus:outline-none focus:border-[#B5CE4B] disabled:opacity-45"
              />
            </div>

            {/* Custom Max Budget */}
            <div className="lg:col-span-2">
              <label
                htmlFor="hero-max-budget"
                className="block text-[11px] font-medium tracking-wider uppercase text-white/65 mb-1.5"
              >
                Max Budget (₹)
              </label>
              <input
                id="hero-max-budget"
                type="number"
                min={0}
                step={50000}
                disabled={filters.noFixedBudget}
                value={
                  filters.noFixedBudget || filters.maxPriceINR === null
                    ? ''
                    : String(filters.maxPriceINR)
                }
                onChange={(e) =>
                  onChangeFilters({
                    ...filters,
                    maxPriceINR: parseBudgetInput(e.target.value),
                    noFixedBudget: false,
                    page: 1,
                  })
                }
                placeholder="Any Max ₹"
                className="w-full h-11 px-3 rounded-lg bg-white/10 border border-white/15 text-sm text-white placeholder:text-white/50 font-mono tabular-nums focus:outline-none focus:border-[#B5CE4B] disabled:opacity-45"
              />
            </div>

            {/* Submit */}
            <div className="lg:col-span-2">
              <button
                type="submit"
                className="w-full h-11 inline-flex items-center justify-center gap-2 px-4 rounded-lg bg-[#B5CE4B] hover:bg-[#A3BE37] text-[#111E16] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Search className="w-4 h-4" aria-hidden="true" />
                <span>Search</span>
              </button>
            </div>
          </div>

          {/* Secondary Row: Keyword + Intent + No Fixed Budget + Advanced Search Link */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10 text-xs text-white/80">
            <div className="flex flex-wrap items-center gap-4">
              <div className="relative flex items-center min-w-[210px]">
                <MapPin
                  className="w-3.5 h-3.5 text-[#B5CE4B] absolute left-2.5 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="hero-location-input"
                  type="text"
                  value={filters.locationQuery}
                  onChange={(e) =>
                    onChangeFilters({ ...filters, locationQuery: e.target.value, page: 1 })
                  }
                  placeholder="Locality, landmark, or RERA ID..."
                  className="h-8 pl-8 pr-3 rounded-md bg-white/10 border border-white/10 text-xs text-white placeholder:text-white/45 focus:outline-none focus:border-[#B5CE4B]"
                />
              </div>

              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.noFixedBudget}
                  onChange={(e) =>
                    onChangeFilters({
                      ...filters,
                      noFixedBudget: e.target.checked,
                      minPriceINR: e.target.checked ? null : filters.minPriceINR,
                      maxPriceINR: e.target.checked ? null : filters.maxPriceINR,
                      page: 1,
                    })
                  }
                  className="w-3.5 h-3.5 accent-[#B5CE4B]"
                />
                <span>No Fixed Budget</span>
              </label>
            </div>

            <div className="flex items-center gap-4">
              {!budgetCheck.valid && budgetCheck.error && (
                <span role="alert" className="text-red-300 font-medium">
                  {budgetCheck.error}
                </span>
              )}
              <button
                type="button"
                onClick={onOpenAdvancedSearch}
                className="inline-flex items-center gap-1.5 text-[#B5CE4B] hover:text-white font-medium cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Advanced Multi-City Search</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
