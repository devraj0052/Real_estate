import { useMemo, useState } from 'react';
import { Check, Plus, RotateCcw, Search } from 'lucide-react';
import { BudgetFilterControl } from './BudgetFilterControl';
import { PropertyCatalog } from './PropertyCatalog';
import { normalizeLocationKey } from '../data/indiaLocations';
import { SORT_OPTIONS, validateBudgetRange } from '../utils/marketplace';
import type {
  CityItem,
  PropertyListing,
  PropertyTypeItem,
  SearchFilters,
  SortOption,
  StateItem,
} from '../types/nestiva';

interface AdvancedSearchPageProps {
  properties: PropertyListing[];
  loading: boolean;
  filters: SearchFilters;
  propertyTypes: PropertyTypeItem[];
  states: StateItem[];
  cities: CityItem[];
  savedIds: string[];
  onChangeFilters: (next: SearchFilters) => void;
  onResetFilters: () => void;
  onToggleSave: (propertyId: string) => void;
  onSelectProperty: (property: PropertyListing) => void;
}

export function AdvancedSearchPage({
  properties,
  loading,
  filters,
  propertyTypes,
  states,
  cities,
  savedIds,
  onChangeFilters,
  onResetFilters,
  onToggleSave,
  onSelectProperty,
}: AdvancedSearchPageProps) {
  const [statePick, setStatePick] = useState('Gujarat');
  const [cityPick, setCityPick] = useState('');

  const activeTypes = useMemo(() => propertyTypes.filter((t) => t.isActive), [propertyTypes]);
  const residentialTypes = activeTypes.filter((t) => t.category === 'residential');
  const commercialTypes = activeTypes.filter((t) => t.category === 'commercial_industrial');
  const activeStates = useMemo(() => states.filter((s) => s.isActive), [states]);

  const citiesForPickedState = useMemo(() => {
    const norm = normalizeLocationKey(statePick);
    return cities
      .filter((c) => c.isActive && normalizeLocationKey(c.stateName) === norm)
      .sort((a, b) => a.name.localeCompare(b.name, 'en-IN'));
  }, [cities, statePick]);

  const toggleMultiState = (stateName: string) => {
    const exists = filters.selectedStates.includes(stateName);
    const nextStates = exists
      ? filters.selectedStates.filter((s) => s !== stateName)
      : [...filters.selectedStates, stateName];
    onChangeFilters({
      ...filters,
      state: 'All India',
      selectedStates: nextStates,
      page: 1,
    });
  };

  const toggleMultiCity = (cityName: string) => {
    const exists = filters.selectedCities.includes(cityName);
    const nextCities = exists
      ? filters.selectedCities.filter((c) => c !== cityName)
      : [...filters.selectedCities, cityName];
    onChangeFilters({
      ...filters,
      city: 'All Cities',
      selectedCities: nextCities,
      page: 1,
    });
  };

  const togglePropertyType = (typeName: string) => {
    const exists = filters.propertyTypes.includes(typeName);
    const nextTypes = exists
      ? filters.propertyTypes.filter((t) => t !== typeName)
      : [...filters.propertyTypes, typeName];
    onChangeFilters({
      ...filters,
      propertyType: 'Any',
      propertyTypes: nextTypes,
      page: 1,
    });
  };

  const budgetCheck = validateBudgetRange(
    filters.minPriceINR,
    filters.maxPriceINR,
    filters.noFixedBudget,
  );

  return (
    <div className="bg-[#F8F7F4] min-h-screen">
      <section className="bg-[#14281D] text-white py-10 border-b border-white/10">
        <div className="max-w-[1360px] mx-auto px-6">
          <p className="text-xs font-medium tracking-wider uppercase text-[#B5CE4B] mb-2">
            NESTIVA Precision Discovery
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
            Advanced Multi-State, Property Type &amp; Budget Search
          </h1>
          <p className="text-sm text-white/75 mt-2 max-w-2xl">
            Combine multiple Indian States and Cities, select multiple Residential or Commercial &amp;
            Industrial property types, and set any custom INR budget range.
          </p>
        </div>
      </section>

      <section className="max-w-[1360px] mx-auto px-6 pt-8">
        <div className="bg-white border border-black/10 rounded-xl p-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Multi-State & Multi-City Builder */}
            <div className="lg:col-span-5 space-y-4">
              <h2 className="font-display text-lg font-semibold text-[#111814]">
                1. States &amp; Cities (Multi-Select)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="adv-state-pick" className="block text-xs font-medium mb-1">
                    Add Indian State / UT
                  </label>
                  <div className="flex gap-1.5">
                    <select
                      id="adv-state-pick"
                      value={statePick}
                      onChange={(e) => {
                        setStatePick(e.target.value);
                        setCityPick('');
                      }}
                      className="flex-1 h-10 px-2.5 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                    >
                      {activeStates.map((s) => (
                        <option key={s.id} value={s.name}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        if (!filters.selectedStates.includes(statePick)) {
                          toggleMultiState(statePick);
                        }
                      }}
                      aria-label={`Add ${statePick}`}
                      className="h-10 px-3 rounded-lg bg-[#14281D] text-white text-xs font-semibold cursor-pointer"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="adv-city-pick" className="block text-xs font-medium mb-1">
                    Add City in {statePick}
                  </label>
                  <div className="flex gap-1.5">
                    <select
                      id="adv-city-pick"
                      value={cityPick}
                      onChange={(e) => setCityPick(e.target.value)}
                      className="flex-1 h-10 px-2.5 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                    >
                      <option value="">Select City...</option>
                      {citiesForPickedState.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!cityPick}
                      onClick={() => {
                        if (cityPick && !filters.selectedCities.includes(cityPick)) {
                          toggleMultiCity(cityPick);
                          setCityPick('');
                        }
                      }}
                      aria-label="Add City"
                      className="h-10 px-3 rounded-lg bg-[#B5CE4B] text-[#111E16] text-xs font-semibold disabled:opacity-45 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>

              {(filters.selectedStates.length > 0 || filters.selectedCities.length > 0) && (
                <div className="flex flex-wrap gap-1.5">
                  {filters.selectedStates.map((st) => (
                    <button
                      key={`st-${st}`}
                      type="button"
                      onClick={() => toggleMultiState(st)}
                      className="px-2.5 py-1 rounded-md bg-[#14281D] text-white text-xs font-medium cursor-pointer"
                    >
                      State: {st} ×
                    </button>
                  ))}
                  {filters.selectedCities.map((ct) => (
                    <button
                      key={`ct-${ct}`}
                      type="button"
                      onClick={() => toggleMultiCity(ct)}
                      className="px-2.5 py-1 rounded-md bg-[#EFECE6] border border-black/15 text-[#111814] text-xs font-medium cursor-pointer"
                    >
                      City: {ct} ×
                    </button>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label htmlFor="adv-intent" className="block text-xs font-medium mb-1">
                    Intent
                  </label>
                  <select
                    id="adv-intent"
                    value={filters.intent}
                    onChange={(e) =>
                      onChangeFilters({
                        ...filters,
                        intent: e.target.value as SearchFilters['intent'],
                        page: 1,
                      })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                  >
                    <option value="all">Buy &amp; Lease</option>
                    <option value="buy">Buy Only</option>
                    <option value="lease">Lease Only</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="adv-bhk" className="block text-xs font-medium mb-1">
                    Bedrooms
                  </label>
                  <select
                    id="adv-bhk"
                    value={filters.bhk}
                    onChange={(e) =>
                      onChangeFilters({ ...filters, bhk: e.target.value, page: 1 })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                  >
                    <option value="Any">Any BHK</option>
                    <option value="1">1 BHK</option>
                    <option value="2">2 BHK</option>
                    <option value="3">3 BHK</option>
                    <option value="4">4 BHK</option>
                    <option value="5+">5+ BHK</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Custom Budget + Sort + Keyword */}
            <div className="lg:col-span-4 space-y-4">
              <h2 className="font-display text-lg font-semibold text-[#111814]">
                2. Custom Budget &amp; Sorting
              </h2>
              <BudgetFilterControl
                minPriceINR={filters.minPriceINR}
                maxPriceINR={filters.maxPriceINR}
                noFixedBudget={filters.noFixedBudget}
                onChange={({ minPriceINR, maxPriceINR, noFixedBudget }) =>
                  onChangeFilters({
                    ...filters,
                    minPriceINR,
                    maxPriceINR,
                    noFixedBudget,
                    page: 1,
                  })
                }
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label htmlFor="adv-keyword" className="block text-xs font-medium mb-1">
                    Keyword / Locality
                  </label>
                  <div className="relative flex items-center">
                    <Search className="w-3.5 h-3.5 text-[#525E57] absolute left-3 pointer-events-none" />
                    <input
                      id="adv-keyword"
                      type="text"
                      value={filters.locationQuery}
                      onChange={(e) =>
                        onChangeFilters({ ...filters, locationQuery: e.target.value, page: 1 })
                      }
                      placeholder="Locality, RERA..."
                      className="w-full h-10 pl-8 pr-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="adv-sort" className="block text-xs font-medium mb-1">
                    Sort Results By
                  </label>
                  <select
                    id="adv-sort"
                    value={filters.sortBy}
                    onChange={(e) =>
                      onChangeFilters({ ...filters, sortBy: e.target.value as SortOption, page: 1 })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                  >
                    {SORT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Reset & Status Summary */}
            <div className="lg:col-span-3 flex flex-col justify-between bg-[#EFECE6] rounded-xl p-4 space-y-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#525E57]">
                  Active Criteria
                </p>
                <p className="text-sm font-medium text-[#111814] mt-1">
                  {filters.selectedStates.length > 0
                    ? `${filters.selectedStates.length} State(s)`
                    : 'All India'}
                  {filters.selectedCities.length > 0
                    ? ` · ${filters.selectedCities.length} City(ies)`
                    : ''}
                </p>
                <p className="text-xs text-[#525E57] mt-1">
                  {filters.propertyTypes.length > 0
                    ? `${filters.propertyTypes.length} Property Type(s) selected`
                    : 'All Residential, Commercial & Industrial types'}
                </p>
                {!budgetCheck.valid && (
                  <p role="alert" className="text-xs text-[#DC2626] font-medium mt-2">
                    {budgetCheck.error}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={onResetFilters}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-[#14281D] text-white text-xs font-semibold hover:bg-[#1E392A] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset All Criteria</span>
              </button>
            </div>
          </div>

          {/* 3. Multi-Property Type Matrix */}
          <div className="pt-5 border-t border-black/8 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#111814]">
              3. Property Types (Residential &amp; Commercial / Industrial)
            </h2>

            <div className="space-y-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#525E57] mb-2">
                  Residential Properties ({residentialTypes.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {residentialTypes.map((pt) => {
                    const selected = filters.propertyTypes.includes(pt.name);
                    return (
                      <button
                        key={pt.slug}
                        type="button"
                        onClick={() => togglePropertyType(pt.name)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#14281D] text-white border-[#14281D]'
                            : 'bg-[#F8F7F4] text-[#111814] border-black/10 hover:bg-[#EFECE6]'
                        }`}
                      >
                        {selected && <Check className="w-3 h-3 text-[#B5CE4B]" aria-hidden="true" />}
                        <span>{pt.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#525E57] mb-2">
                  Commercial &amp; Industrial Properties ({commercialTypes.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {commercialTypes.map((pt) => {
                    const selected = filters.propertyTypes.includes(pt.name);
                    return (
                      <button
                        key={pt.slug}
                        type="button"
                        onClick={() => togglePropertyType(pt.name)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#14281D] text-white border-[#14281D]'
                            : 'bg-[#F8F7F4] text-[#111814] border-black/10 hover:bg-[#EFECE6]'
                        }`}
                      >
                        {selected && <Check className="w-3 h-3 text-[#B5CE4B]" aria-hidden="true" />}
                        <span>{pt.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <PropertyCatalog
        properties={properties}
        filters={filters}
        savedIds={savedIds}
        loading={loading}
        headingEyebrow="Advanced Search Results"
        headingTitle={`${properties.length} Matching ${properties.length === 1 ? 'Property' : 'Properties'}`}
        showQuickStateChips={false}
        onResetFilters={onResetFilters}
        onToggleSave={onToggleSave}
        onSelectProperty={onSelectProperty}
      />
    </div>
  );
}
