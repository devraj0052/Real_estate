import { useMemo } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { BudgetFilterControl } from './BudgetFilterControl';
import { LocationSelector } from './LocationSelector';
import { PropertyCatalog } from './PropertyCatalog';
import { formatBudgetSummary } from '../utils/marketplace';
import type {
  CityItem,
  PropertyListing,
  PropertyTypeItem,
  SearchFilters,
  SortOption,
  StateItem,
} from '../types/nestiva';

interface BuyPropertiesPageProps {
  properties: PropertyListing[];
  totalCount: number;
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
  onOpenAdvancedSearch: () => void;
  onAddCustomLocation?: (stateName: string, cityName: string) => void;
}

export function BuyPropertiesPage({
  properties,
  totalCount,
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
  onOpenAdvancedSearch,
  onAddCustomLocation,
}: BuyPropertiesPageProps) {
  const activeTypes = useMemo(
    () => propertyTypes.filter((t) => t.isActive),
    [propertyTypes],
  );
  const residentialTypes = activeTypes.filter((t) => t.category === 'residential');
  const commercialTypes = activeTypes.filter((t) => t.category === 'commercial_industrial');

  const totalPages = Math.max(1, Math.ceil(totalCount / filters.limit));

  return (
    <div className="bg-[#F8F7F4] min-h-screen">
      {/* Page Header Band */}
      <section className="bg-[#14281D] text-white py-10 border-b border-white/10">
        <div className="max-w-[1360px] mx-auto px-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium tracking-wider uppercase text-[#B5CE4B] mb-2">
              NESTIVA Marketplace · Pan-India Inventory
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
              Buy &amp; Lease Properties Across India
            </h1>
            <p className="text-sm text-white/75 mt-2 max-w-2xl">
              Filter by any Indian State or Union Territory, City, Residential or Commercial &amp;
              Industrial type, and your exact custom INR budget.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAdvancedSearch}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#B5CE4B]" aria-hidden="true" />
            <span>Open Multi-City Advanced Search</span>
          </button>
        </div>
      </section>

      {/* Filter Panel */}
      <section className="max-w-[1360px] mx-auto px-6 pt-8">
        <div className="bg-white border border-black/10 rounded-xl p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Location Selector (State + Cascading City + Custom) */}
            <div className="lg:col-span-5">
              <LocationSelector
                states={states}
                cities={cities}
                stateValue={filters.state}
                cityValue={filters.city}
                allowAllIndia={true}
                allowCustomEntry={true}
                idPrefix="buy"
                onChange={({ state, city }) =>
                  onChangeFilters({
                    ...filters,
                    state,
                    city,
                    selectedStates: [],
                    selectedCities: [],
                    page: 1,
                  })
                }
                onAddCustomLocation={onAddCustomLocation}
              />
            </div>

            {/* Property Type + Intent + BHK + Keyword */}
            <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="buy-type" className="block text-xs font-medium text-[#111814] mb-1">
                  Property Type
                </label>
                <select
                  id="buy-type"
                  value={filters.propertyType}
                  onChange={(e) =>
                    onChangeFilters({
                      ...filters,
                      propertyType: e.target.value,
                      propertyTypes: [],
                      page: 1,
                    })
                  }
                  className="w-full h-10 px-3 rounded-lg bg-[#F8F7F4] border border-black/15 text-sm text-[#111814]"
                >
                  <option value="Any">All Property Types</option>
                  <optgroup label="Residential Properties">
                    {residentialTypes.map((pt) => (
                      <option key={pt.slug} value={pt.name}>
                        {pt.name}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Commercial & Industrial">
                    {commercialTypes.map((pt) => (
                      <option key={pt.slug} value={pt.name}>
                        {pt.name}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              <div>
                <label htmlFor="buy-bhk" className="block text-xs font-medium text-[#111814] mb-1">
                  Bedrooms (BHK)
                </label>
                <select
                  id="buy-bhk"
                  value={filters.bhk}
                  onChange={(e) =>
                    onChangeFilters({ ...filters, bhk: e.target.value, page: 1 })
                  }
                  className="w-full h-10 px-3 rounded-lg bg-[#F8F7F4] border border-black/15 text-sm text-[#111814]"
                >
                  <option value="Any">Any BHK</option>
                  <option value="1">1 BHK</option>
                  <option value="2">2 BHK</option>
                  <option value="3">3 BHK</option>
                  <option value="4">4 BHK</option>
                  <option value="5+">5+ BHK</option>
                </select>
              </div>

              <div>
                <label htmlFor="buy-intent" className="block text-xs font-medium text-[#111814] mb-1">
                  Transaction
                </label>
                <select
                  id="buy-intent"
                  value={filters.intent}
                  onChange={(e) =>
                    onChangeFilters({
                      ...filters,
                      intent: e.target.value as SearchFilters['intent'],
                      page: 1,
                    })
                  }
                  className="w-full h-10 px-3 rounded-lg bg-[#F8F7F4] border border-black/15 text-sm text-[#111814]"
                >
                  <option value="all">Buy &amp; Lease</option>
                  <option value="buy">For Sale (Buy)</option>
                  <option value="lease">For Lease</option>
                </select>
              </div>

              <div>
                <label htmlFor="buy-keyword" className="block text-xs font-medium text-[#111814] mb-1">
                  Keyword / Locality
                </label>
                <input
                  id="buy-keyword"
                  type="text"
                  value={filters.locationQuery}
                  onChange={(e) =>
                    onChangeFilters({ ...filters, locationQuery: e.target.value, page: 1 })
                  }
                  placeholder="Locality, title, RERA..."
                  className="w-full h-10 px-3 rounded-lg bg-[#F8F7F4] border border-black/15 text-sm text-[#111814]"
                />
              </div>
            </div>

            {/* Custom Budget Control */}
            <div className="lg:col-span-3">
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
            </div>
          </div>

          {/* Active Summary Strip */}
          <div className="pt-3 border-t border-black/8 flex flex-wrap items-center justify-between gap-3 text-xs text-[#525E57]">
            <div className="flex flex-wrap items-center gap-4">
              <span>
                Location:{' '}
                <strong className="text-[#111814]">
                  {filters.city !== 'All Cities' ? `${filters.city}, ` : ''}
                  {filters.state}
                </strong>
              </span>
              <span>
                Type: <strong className="text-[#111814]">{filters.propertyType}</strong>
              </span>
              <span>
                Budget:{' '}
                <strong className="text-[#111814]">
                  {formatBudgetSummary(
                    filters.minPriceINR,
                    filters.maxPriceINR,
                    filters.noFixedBudget,
                  )}
                </strong>
              </span>
            </div>

            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#14281D] hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear All Filters</span>
            </button>
          </div>
        </div>
      </section>

      {/* Results Catalog + Sorting */}
      <PropertyCatalog
        properties={properties}
        filters={filters}
        savedIds={savedIds}
        loading={loading}
        headingEyebrow={`Matching Inventory · ${totalCount} Total`}
        headingTitle={
          filters.state === 'All India'
            ? 'Verified Properties Across India'
            : `Verified Properties in ${filters.city !== 'All Cities' ? `${filters.city}, ` : ''}${filters.state}`
        }
        showQuickStateChips={false}
        onChangeSort={(sortBy: SortOption) =>
          onChangeFilters({ ...filters, sortBy, page: 1 })
        }
        onResetFilters={onResetFilters}
        onToggleSave={onToggleSave}
        onSelectProperty={onSelectProperty}
      />

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div className="max-w-[1360px] mx-auto px-6 pb-16 flex items-center justify-between gap-4">
          <p className="text-xs text-[#525E57] tabular-nums">
            Page {filters.page} of {totalPages} · {totalCount} matching properties
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={filters.page <= 1}
              onClick={() =>
                onChangeFilters({ ...filters, page: Math.max(1, filters.page - 1) })
              }
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-black/15 bg-white text-xs font-semibold disabled:opacity-45 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              <span>Previous</span>
            </button>
            <button
              type="button"
              disabled={filters.page >= totalPages}
              onClick={() =>
                onChangeFilters({ ...filters, page: Math.min(totalPages, filters.page + 1) })
              }
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-black/15 bg-white text-xs font-semibold disabled:opacity-45 cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
