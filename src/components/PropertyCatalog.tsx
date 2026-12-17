import { ArrowRight, Heart, MapPin, RotateCcw } from 'lucide-react';
import { PropertyImage } from './PropertyImage';
import { formatArea, formatINR, SORT_OPTIONS } from '../utils/marketplace';
import type { PropertyListing, SearchFilters, SortOption } from '../types/nestiva';

interface PropertyCatalogProps {
  properties: PropertyListing[];
  filters: SearchFilters;
  savedIds: string[];
  loading: boolean;
  headingEyebrow?: string;
  headingTitle?: string;
  showQuickStateChips?: boolean;
  onSelectStateChip?: (state: string) => void;
  onChangeSort?: (sortBy: SortOption) => void;
  onResetFilters: () => void;
  onToggleSave: (propertyId: string) => void;
  onSelectProperty: (property: PropertyListing) => void;
  onViewAllBuy?: () => void;
}

const FEATURED_STATE_CHIPS = [
  'All India',
  'Gujarat',
  'Maharashtra',
  'Karnataka',
  'Delhi (NCT)',
  'Rajasthan',
  'Telangana',
] as const;

export function PropertyCatalog({
  properties,
  filters,
  savedIds,
  loading,
  headingEyebrow = 'Curated Portfolio · India',
  headingTitle = 'Exceptional Homes & Commercial Estates',
  showQuickStateChips = true,
  onSelectStateChip,
  onChangeSort,
  onResetFilters,
  onToggleSave,
  onSelectProperty,
  onViewAllBuy,
}: PropertyCatalogProps) {
  const hasActiveFilter =
    filters.state !== 'All India' ||
    filters.city !== 'All Cities' ||
    filters.selectedStates.length > 0 ||
    filters.selectedCities.length > 0 ||
    filters.intent !== 'all' ||
    filters.propertyType !== 'Any' ||
    filters.propertyTypes.length > 0 ||
    filters.bhk !== 'Any' ||
    filters.minPriceINR !== null ||
    filters.maxPriceINR !== null ||
    filters.noFixedBudget ||
    filters.locationQuery.trim().length > 0;

  return (
    <section id="properties" className="max-w-[1360px] mx-auto px-6 py-14 sm:py-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-7">
        <div>
          <p className="text-xs font-medium tracking-wider uppercase text-[#525E57] mb-2">
            {headingEyebrow}
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#111814] tracking-tight [text-wrap:balance]">
            {headingTitle}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {onChangeSort && (
            <div className="flex items-center gap-2">
              <label htmlFor="catalog-sort" className="text-xs font-medium text-[#525E57]">
                Sort:
              </label>
              <select
                id="catalog-sort"
                value={filters.sortBy}
                onChange={(e) => onChangeSort(e.target.value as SortOption)}
                className="h-9 px-3 rounded-lg border border-black/15 bg-white text-xs font-medium text-[#111814]"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {hasActiveFilter && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#14281D] hover:text-[#525E57] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Reset Filters</span>
            </button>
          )}

          <span className="text-sm text-[#525E57] tabular-nums whitespace-nowrap shrink-0">
            {properties.length} {properties.length === 1 ? 'listing' : 'listings'}
          </span>

          {onViewAllBuy && (
            <button
              type="button"
              onClick={onViewAllBuy}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#14281D] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>View All Properties</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {showQuickStateChips && onSelectStateChip && (
        <div
          role="group"
          aria-label="Filter by Indian State"
          className="flex flex-wrap items-center gap-2 mb-9 pb-4 border-b border-black/8"
        >
          {FEATURED_STATE_CHIPS.map((st) => {
            const active = filters.state === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => onSelectStateChip(st)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#14281D] text-white'
                    : 'bg-[#EFECE6] text-[#111814] hover:bg-[#E4E0D8]'
                }`}
              >
                {st}
              </button>
            );
          })}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="rounded-xl overflow-hidden bg-white border border-black/8 animate-pulse"
            >
              <div className="aspect-[4/3] bg-[#EFECE6]" />
              <div className="p-5 space-y-3">
                <div className="h-3 w-1/3 bg-[#EFECE6] rounded" />
                <div className="h-5 w-3/4 bg-[#EFECE6] rounded" />
                <div className="h-4 w-1/2 bg-[#EFECE6] rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : properties.length === 0 ? (
        <div className="bg-white border border-black/10 rounded-xl p-12 text-center">
          <h3 className="font-display text-2xl font-semibold text-[#111814] mb-2">
            No properties match your selected budget and filters
          </h3>
          <p className="text-sm text-[#525E57] max-w-lg mx-auto mb-6">
            Try expanding your minimum/maximum budget range, selecting &ldquo;No Fixed Budget&rdquo;,
            or switching to All India to view verified Residential, Commercial, and Industrial
            listings.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#14281D] text-white text-sm font-medium hover:bg-[#1E392A] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Reset Search Filters</span>
          </button>
        </div>
      ) : (
        <div
          data-testid="property-grid"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7"
        >
          {properties.map((property) => {
            const isSaved = savedIds.includes(property.id);
            const label =
              property.tag || (property.intent === 'lease' ? 'For Lease' : 'For Sale');

            return (
              <article
                key={property.id}
                className="group bg-white border border-black/10 rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 flex flex-col"
              >
                <div
                  onClick={() => onSelectProperty(property)}
                  className="relative aspect-[4/3] overflow-hidden bg-[#14281D] cursor-pointer"
                >
                  <PropertyImage
                    imageKey={property.imageKey}
                    alt={`${property.title} in ${property.city}, ${property.state}`}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/82 via-black/20 to-black/10"
                  />

                  <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-md bg-[#B5CE4B] text-[#111E16] text-[11px] font-semibold tracking-tight">
                      {label}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleSave(property.id);
                      }}
                      aria-label={
                        isSaved
                          ? `Remove ${property.title} from saved`
                          : `Save ${property.title}`
                      }
                      aria-pressed={isSaved}
                      className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                        isSaved
                          ? 'bg-[#B5CE4B] text-[#111E16]'
                          : 'bg-black/45 text-white hover:bg-black/70'
                      }`}
                    >
                      <Heart
                        className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  <div className="absolute bottom-3.5 left-4 right-4 text-white">
                    <p className="flex items-center gap-1.5 text-xs text-white/85 mb-1">
                      <MapPin className="w-3.5 h-3.5 text-[#B5CE4B] shrink-0" aria-hidden="true" />
                      <span className="truncate">
                        {property.locality} · {property.city}, {property.state}
                      </span>
                    </p>
                    <h3 className="font-display text-xl font-semibold leading-snug text-white truncate">
                      {property.title}
                    </h3>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-3.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-mono text-lg font-medium text-[#111814] tabular-nums">
                      {formatINR(property.priceINR, property.intent)}
                    </span>
                    <span className="text-xs text-[#525E57] tabular-nums whitespace-nowrap">
                      {property.bedrooms > 0 ? `${property.bedrooms} BHK · ` : ''}
                      {formatArea(property.areaSqFt)}
                    </span>
                  </div>

                  <p className="text-xs text-[#525E57] truncate">
                    {property.propertyType} · {property.city}, {property.state}
                  </p>

                  <div className="pt-3 border-t border-black/8 flex items-center justify-between gap-3">
                    <span className="font-mono text-[11px] text-[#525E57] truncate">
                      {property.reraId}
                    </span>

                    <button
                      type="button"
                      onClick={() => onSelectProperty(property)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#14281D] hover:text-[#3A5A46] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>View Property</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
