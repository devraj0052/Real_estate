import { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Shield } from 'lucide-react';
import { LocationSelector } from './LocationSelector';
import { formatINR, inferFieldProfile, validateListingInput } from '../utils/marketplace';
import type {
  CityItem,
  PropertyImageKey,
  PropertyIntent,
  PropertyListing,
  PropertySpecs,
  PropertyTypeItem,
  StateItem,
  UserProfile,
} from '../types/nestiva';

interface ListPropertyPageProps {
  currentUser: UserProfile | null;
  demoRole: string | null;
  propertyTypes: PropertyTypeItem[];
  states: StateItem[];
  cities: CityItem[];
  onBack: () => void;
  onOpenAuth: () => void;
  onAddCustomLocation?: (stateName: string, cityName: string) => void;
  onCreateListing: (
    draft: Omit<
      PropertyListing,
      'id' | 'status' | 'featured' | 'ownerId' | 'ownerName' | 'createdAt' | 'updatedAt' | 'propertyCategory'
    >,
  ) => Promise<void>;
}

const IMAGE_PRESET_OPTIONS: { key: PropertyImageKey; label: string }[] = [
  { key: 'ahmedabad_pavilion', label: 'Travertine Courtyard Residence' },
  { key: 'surat_penthouse', label: 'Riverfront Sky Penthouse' },
  { key: 'vadodara_estate', label: 'Garden Verandah Bungalow' },
  { key: 'gandhinagar_villa', label: 'Modern Cantilever Home / Plot' },
  { key: 'atrium_interior', label: 'Contemporary Interior Suite / Office' },
  { key: 'hero_villa', label: 'Commercial / Industrial Pavilion' },
];

export function ListPropertyPage({
  currentUser,
  demoRole,
  propertyTypes,
  states,
  cities,
  onBack,
  onOpenAuth,
  onAddCustomLocation,
  onCreateListing,
}: ListPropertyPageProps) {
  const activeTypes = useMemo(() => propertyTypes.filter((t) => t.isActive), [propertyTypes]);
  const residentialTypes = activeTypes.filter((t) => t.category === 'residential');
  const commercialTypes = activeTypes.filter((t) => t.category === 'commercial_industrial');

  const [title, setTitle] = useState('');
  const [state, setState] = useState('Gujarat');
  const [city, setCity] = useState('Ahmedabad');
  const [locality, setLocality] = useState('');
  const [pincode, setPincode] = useState('');
  const [intent, setIntent] = useState<PropertyIntent>('buy');
  const [propertyType, setPropertyType] = useState('Villa');
  const [priceINR, setPriceINR] = useState('25000000');
  const [areaSqFt, setAreaSqFt] = useState('3200');
  const [plotAreaSqFt, setPlotAreaSqFt] = useState('');
  const [bedrooms, setBedrooms] = useState('4');
  const [bathrooms, setBathrooms] = useState('4');
  const [furnishing, setFurnishing] = useState<'Unfurnished' | 'Semi-Furnished' | 'Fully Furnished'>('Semi-Furnished');
  const [floorInfo, setFloorInfo] = useState('');
  const [frontageFt, setFrontageFt] = useState('');
  const [roadWidthFt, setRoadWidthFt] = useState('');
  const [ceilingHeightFt, setCeilingHeightFt] = useState('');
  const [powerLoadKva, setPowerLoadKva] = useState('');
  const [loadingDocks, setLoadingDocks] = useState('');
  const [workstations, setWorkstations] = useState('');
  const [zoning, setZoning] = useState('');
  const [facing, setFacing] = useState('East Facing');
  const [possession, setPossession] = useState('Ready to Move');
  const [reraId, setReraId] = useState('');
  const [imageKey, setImageKey] = useState<PropertyImageKey>('ahmedabad_pavilion');
  const [highlightsText, setHighlightsText] = useState('RERA Verified, Clear Title, Covered Parking');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedTitle, setSubmittedTitle] = useState<string | null>(null);

  const profile = inferFieldProfile(propertyType);

  const handlePropertyTypeChange = (nextType: string) => {
    setPropertyType(nextType);
    const meta = activeTypes.find((t) => t.name === nextType);
    if (meta?.defaultBedrooms !== undefined && meta?.defaultBedrooms !== null) {
      setBedrooms(String(meta.defaultBedrooms));
      if (meta.defaultBedrooms === 0) {
        setBathrooms(nextType.includes('Plot') ? '0' : '2');
      } else {
        setBathrooms(String(Math.max(1, meta.defaultBedrooms)));
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const highlights = highlightsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const parsedBeds = profile === 'plot' || profile === 'commercial' || profile === 'industrial'
      ? 0
      : Math.max(0, Math.round(Number(bedrooms || 0)));
    const parsedBaths = profile === 'plot' ? 0 : Math.max(0, Math.round(Number(bathrooms || 0)));

    const validation = validateListingInput(
      {
        title,
        state,
        city,
        locality,
        intent,
        propertyType,
        priceINR: Number(priceINR),
        areaSqFt: Number(areaSqFt),
        bedrooms: parsedBeds,
        bathrooms: parsedBaths,
        facing,
        possession,
        reraId,
        description,
        highlights,
      },
      activeTypes.map((t) => t.name),
    );

    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    const specs: PropertySpecs = {};
    if (profile === 'residential_unit' || profile === 'residential_house' || profile === 'commercial') {
      specs.furnishing = furnishing;
      if (floorInfo.trim()) specs.floorInfo = floorInfo.trim();
    }
    if (plotAreaSqFt && Number(plotAreaSqFt) > 0) specs.plotAreaSqFt = Number(plotAreaSqFt);
    if (frontageFt && Number(frontageFt) > 0) specs.frontageFt = Number(frontageFt);
    if (roadWidthFt && Number(roadWidthFt) > 0) specs.roadWidthFt = Number(roadWidthFt);
    if (ceilingHeightFt && Number(ceilingHeightFt) > 0) specs.ceilingHeightFt = Number(ceilingHeightFt);
    if (powerLoadKva && Number(powerLoadKva) > 0) specs.powerLoadKva = Number(powerLoadKva);
    if (loadingDocks && Number(loadingDocks) >= 0) specs.loadingDocks = Number(loadingDocks);
    if (workstations && Number(workstations) > 0) specs.workstations = Number(workstations);
    if (zoning.trim()) specs.zoning = zoning.trim();

    setErrors({});
    setSubmitting(true);
    try {
      await onCreateListing({
        title: title.trim(),
        state: state.trim(),
        city: city.trim(),
        locality: locality.trim(),
        pincode: pincode.trim() || undefined,
        intent,
        propertyType,
        priceINR: Number(priceINR),
        areaSqFt: Number(areaSqFt),
        plotAreaSqFt: plotAreaSqFt ? Number(plotAreaSqFt) : undefined,
        bedrooms: parsedBeds,
        bathrooms: parsedBaths,
        bhkLabel: parsedBeds >= 5 ? '5+ BHK' : parsedBeds > 0 ? `${parsedBeds} BHK` : undefined,
        facing: facing.trim(),
        possession: possession.trim(),
        furnishing: profile === 'plot' || profile === 'industrial' ? undefined : furnishing,
        floorInfo: floorInfo.trim() || undefined,
        specs,
        reraId: reraId.trim(),
        imageKey,
        tag: intent === 'lease' ? 'For Lease' : 'For Sale',
        description: description.trim(),
        highlights,
      });
      setSubmittedTitle(title.trim());
      setTitle('');
      setLocality('');
      setDescription('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F8F7F4] min-h-screen pb-16">
      <section className="bg-[#14281D] text-white py-10 border-b border-white/10">
        <div className="max-w-[960px] mx-auto px-6">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs text-white/80 hover:text-[#B5CE4B] mb-4 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Marketplace</span>
          </button>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
            List a Property on NESTIVA
          </h1>
          <p className="text-sm text-white/75 mt-2">
            Publish Residential, Commercial, or Industrial properties in any Indian State &amp; City.
            Fields automatically adapt to your selected property type.
          </p>
        </div>
      </section>

      <div className="max-w-[960px] mx-auto px-6 pt-8">
        {!currentUser && !demoRole && (
          <div className="bg-[#EFECE6] border border-black/10 rounded-xl p-5 mb-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Shield className="w-5 h-5 text-[#14281D] shrink-0" aria-hidden="true" />
              <p className="text-xs sm:text-sm text-[#111814]">
                Sign in with Google or open a Seller/Agent sandbox to publish directly to your
                account.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-4 py-2 rounded-lg bg-[#14281D] text-white text-xs font-semibold cursor-pointer"
            >
              Sign In / Switch Role
            </button>
          </div>
        )}

        {submittedTitle ? (
          <div className="bg-white border border-black/10 rounded-xl p-8 text-center space-y-4">
            <CheckCircle2 className="w-10 h-10 text-[#16A34A] mx-auto" aria-hidden="true" />
            <h2 className="font-display text-2xl font-semibold text-[#111814]">
              Submitted: {submittedTitle}
            </h2>
            <p className="text-sm text-[#525E57] max-w-md mx-auto">
              Your property has been logged with NESTIVA. Seller/Agent submissions enter our RERA
              verification queue; Admin submissions publish immediately.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSubmittedTitle(null)}
                className="px-5 py-2.5 rounded-lg bg-[#B5CE4B] text-[#111E16] text-xs font-semibold cursor-pointer"
              >
                Publish Another Property
              </button>
              <button
                type="button"
                onClick={onBack}
                className="px-5 py-2.5 rounded-lg border border-black/15 text-xs font-semibold cursor-pointer"
              >
                Browse Properties
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="bg-white border border-black/10 rounded-xl p-6 sm:p-8 space-y-6"
          >
            {/* 1. Core Identity & Property Type */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="list-title" className="block text-xs font-medium mb-1">
                  Property Title
                </label>
                <input
                  id="list-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Neem Courtyard Villa or Hazira Logistics Godown"
                  className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                />
                {errors.title && <p className="text-xs text-[#DC2626] mt-1">{errors.title}</p>}
              </div>

              <div>
                <label htmlFor="list-type" className="block text-xs font-medium mb-1">
                  Property Type
                </label>
                <select
                  id="list-type"
                  value={propertyType}
                  onChange={(e) => handlePropertyTypeChange(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                >
                  <optgroup label="Residential Properties">
                    {residentialTypes.map((pt) => (
                      <option key={pt.slug} value={pt.name}>
                        {pt.name}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Commercial & Industrial Properties">
                    {commercialTypes.map((pt) => (
                      <option key={pt.slug} value={pt.name}>
                        {pt.name}
                      </option>
                    ))}
                  </optgroup>
                </select>
                {errors.propertyType && (
                  <p className="text-xs text-[#DC2626] mt-1">{errors.propertyType}</p>
                )}
              </div>

              <div>
                <label htmlFor="list-intent" className="block text-xs font-medium mb-1">
                  Listing Intent
                </label>
                <select
                  id="list-intent"
                  value={intent}
                  onChange={(e) => setIntent(e.target.value as PropertyIntent)}
                  className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                >
                  <option value="buy">For Sale (Buy)</option>
                  <option value="lease">For Lease</option>
                </select>
              </div>
            </div>

            {/* 2. Pan-India State & City + Custom Location */}
            <div className="pt-4 border-t border-black/8 space-y-4">
              <LocationSelector
                states={states}
                cities={cities}
                stateValue={state}
                cityValue={city}
                allowAllIndia={false}
                allowCustomEntry={true}
                idPrefix="list"
                onChange={({ state: s, city: c }) => {
                  setState(s);
                  setCity(c);
                }}
                onAddCustomLocation={onAddCustomLocation}
              />
              {errors.state && <p className="text-xs text-[#DC2626]">{errors.state}</p>}
              {errors.city && <p className="text-xs text-[#DC2626]">{errors.city}</p>}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="list-locality" className="block text-xs font-medium mb-1">
                    Locality / Industrial Area / Sector
                  </label>
                  <input
                    id="list-locality"
                    type="text"
                    value={locality}
                    onChange={(e) => setLocality(e.target.value)}
                    placeholder="e.g. Sindhu Bhavan Road or Worli Sea Face"
                    className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                  />
                  {errors.locality && (
                    <p className="text-xs text-[#DC2626] mt-1">{errors.locality}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="list-pincode" className="block text-xs font-medium mb-1">
                    PIN Code (Optional)
                  </label>
                  <input
                    id="list-pincode"
                    type="text"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    placeholder="e.g. 380054"
                    className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm font-mono"
                  />
                </div>
              </div>
            </div>

            {/* 3. Pricing & Dynamic Fields Based on Property Type */}
            <div className="pt-4 border-t border-black/8 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#525E57]">
                Specifications for {propertyType}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="list-price" className="block text-xs font-medium mb-1">
                    {intent === 'lease' ? 'Monthly Lease Rent (INR)' : 'Asking Price (INR)'}
                  </label>
                  <input
                    id="list-price"
                    type="number"
                    value={priceINR}
                    onChange={(e) => setPriceINR(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm font-mono tabular-nums"
                  />
                  {Number(priceINR) > 0 && (
                    <p className="text-[11px] text-[#525E57] mt-1">
                      Preview: {formatINR(Number(priceINR), intent)}
                    </p>
                  )}
                  {errors.priceINR && (
                    <p className="text-xs text-[#DC2626] mt-1">{errors.priceINR}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="list-area" className="block text-xs font-medium mb-1">
                    {profile === 'plot' ? 'Total Plot Area (sq. ft.)' : 'Built-Up / Carpet Area (sq. ft.)'}
                  </label>
                  <input
                    id="list-area"
                    type="number"
                    value={areaSqFt}
                    onChange={(e) => setAreaSqFt(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm font-mono tabular-nums"
                  />
                  {errors.areaSqFt && (
                    <p className="text-xs text-[#DC2626] mt-1">{errors.areaSqFt}</p>
                  )}
                </div>

                {/* Residential Unit & House Fields */}
                {(profile === 'residential_unit' || profile === 'residential_house') && (
                  <>
                    <div>
                      <label htmlFor="list-beds" className="block text-xs font-medium mb-1">
                        Bedrooms
                      </label>
                      <input
                        id="list-beds"
                        type="number"
                        min={0}
                        max={30}
                        value={bedrooms}
                        onChange={(e) => setBedrooms(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label htmlFor="list-baths" className="block text-xs font-medium mb-1">
                        Bathrooms
                      </label>
                      <input
                        id="list-baths"
                        type="number"
                        min={0}
                        max={30}
                        value={bathrooms}
                        onChange={(e) => setBathrooms(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label htmlFor="list-furnishing" className="block text-xs font-medium mb-1">
                        Furnishing Status
                      </label>
                      <select
                        id="list-furnishing"
                        value={furnishing}
                        onChange={(e) =>
                          setFurnishing(
                            e.target.value as 'Unfurnished' | 'Semi-Furnished' | 'Fully Furnished',
                          )
                        }
                        className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                      >
                        <option value="Unfurnished">Unfurnished</option>
                        <option value="Semi-Furnished">Semi-Furnished</option>
                        <option value="Fully Furnished">Fully Furnished</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="list-floor" className="block text-xs font-medium mb-1">
                        {profile === 'residential_house' ? 'Plot Area (sq. ft.)' : 'Floor Info'}
                      </label>
                      {profile === 'residential_house' ? (
                        <input
                          id="list-floor"
                          type="number"
                          value={plotAreaSqFt}
                          onChange={(e) => setPlotAreaSqFt(e.target.value)}
                          placeholder="e.g. 6000"
                          className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm font-mono"
                        />
                      ) : (
                        <input
                          id="list-floor"
                          type="text"
                          value={floorInfo}
                          onChange={(e) => setFloorInfo(e.target.value)}
                          placeholder="e.g. 12th Floor of 18"
                          className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                        />
                      )}
                    </div>
                  </>
                )}

                {/* Plot Fields */}
                {profile === 'plot' && (
                  <>
                    <div>
                      <label htmlFor="list-frontage" className="block text-xs font-medium mb-1">
                        Frontage Width (ft.)
                      </label>
                      <input
                        id="list-frontage"
                        type="number"
                        value={frontageFt}
                        onChange={(e) => setFrontageFt(e.target.value)}
                        placeholder="e.g. 60"
                        className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label htmlFor="list-road" className="block text-xs font-medium mb-1">
                        Approach Road Width (ft.)
                      </label>
                      <input
                        id="list-road"
                        type="number"
                        value={roadWidthFt}
                        onChange={(e) => setRoadWidthFt(e.target.value)}
                        placeholder="e.g. 40"
                        className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm font-mono"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="list-zoning" className="block text-xs font-medium mb-1">
                        NA / Zoning Classification
                      </label>
                      <input
                        id="list-zoning"
                        type="text"
                        value={zoning}
                        onChange={(e) => setZoning(e.target.value)}
                        placeholder="e.g. Residential NA-NOC Clear / Industrial GIDC Zone"
                        className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                      />
                    </div>
                  </>
                )}

                {/* Commercial Fields */}
                {profile === 'commercial' && (
                  <>
                    <div>
                      <label htmlFor="list-ws" className="block text-xs font-medium mb-1">
                        Workstations / Seating Capacity
                      </label>
                      <input
                        id="list-ws"
                        type="number"
                        value={workstations}
                        onChange={(e) => setWorkstations(e.target.value)}
                        placeholder="e.g. 40"
                        className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label htmlFor="list-comm-wc" className="block text-xs font-medium mb-1">
                        Washrooms
                      </label>
                      <input
                        id="list-comm-wc"
                        type="number"
                        value={bathrooms}
                        onChange={(e) => setBathrooms(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label htmlFor="list-comm-furn" className="block text-xs font-medium mb-1">
                        Fit-Out Status
                      </label>
                      <select
                        id="list-comm-furn"
                        value={furnishing}
                        onChange={(e) =>
                          setFurnishing(
                            e.target.value as 'Unfurnished' | 'Semi-Furnished' | 'Fully Furnished',
                          )
                        }
                        className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                      >
                        <option value="Unfurnished">Bare Shell / Unfurnished</option>
                        <option value="Semi-Furnished">Warm Shell / Semi-Furnished</option>
                        <option value="Fully Furnished">Plug &amp; Play / Furnished</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="list-comm-floor" className="block text-xs font-medium mb-1">
                        Floor / Frontage
                      </label>
                      <input
                        id="list-comm-floor"
                        type="text"
                        value={floorInfo}
                        onChange={(e) => setFloorInfo(e.target.value)}
                        placeholder="e.g. Ground Floor Main Road"
                        className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                      />
                    </div>
                  </>
                )}

                {/* Industrial Fields */}
                {profile === 'industrial' && (
                  <>
                    <div>
                      <label htmlFor="list-ceil" className="block text-xs font-medium mb-1">
                        Clear Ceiling / Eaves Height (ft.)
                      </label>
                      <input
                        id="list-ceil"
                        type="number"
                        value={ceilingHeightFt}
                        onChange={(e) => setCeilingHeightFt(e.target.value)}
                        placeholder="e.g. 32"
                        className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label htmlFor="list-kva" className="block text-xs font-medium mb-1">
                        Sanctioned Power Load (kVA)
                      </label>
                      <input
                        id="list-kva"
                        type="number"
                        value={powerLoadKva}
                        onChange={(e) => setPowerLoadKva(e.target.value)}
                        placeholder="e.g. 250"
                        className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label htmlFor="list-docks" className="block text-xs font-medium mb-1">
                        Loading Docks
                      </label>
                      <input
                        id="list-docks"
                        type="number"
                        value={loadingDocks}
                        onChange={(e) => setLoadingDocks(e.target.value)}
                        placeholder="e.g. 4"
                        className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label htmlFor="list-ind-zoning" className="block text-xs font-medium mb-1">
                        Industrial Zoning / GIDC Status
                      </label>
                      <input
                        id="list-ind-zoning"
                        type="text"
                        value={zoning}
                        onChange={(e) => setZoning(e.target.value)}
                        placeholder="e.g. GIDC / Non-Polluting NA"
                        className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label htmlFor="list-rera" className="block text-xs font-medium mb-1">
                    RERA / NA Registration ID
                  </label>
                  <input
                    id="list-rera"
                    type="text"
                    value={reraId}
                    onChange={(e) => setReraId(e.target.value)}
                    placeholder="e.g. PR/GJ/AHMEDABAD/00991/2026"
                    className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm font-mono"
                  />
                  {errors.reraId && <p className="text-xs text-[#DC2626] mt-1">{errors.reraId}</p>}
                </div>

                <div>
                  <label htmlFor="list-image" className="block text-xs font-medium mb-1">
                    Photography Preset
                  </label>
                  <select
                    id="list-image"
                    value={imageKey}
                    onChange={(e) => setImageKey(e.target.value as PropertyImageKey)}
                    className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                  >
                    {IMAGE_PRESET_OPTIONS.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="list-facing" className="block text-xs font-medium mb-1">
                    Orientation / Facing
                  </label>
                  <input
                    id="list-facing"
                    type="text"
                    value={facing}
                    onChange={(e) => setFacing(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="list-possession" className="block text-xs font-medium mb-1">
                    Possession Status
                  </label>
                  <input
                    id="list-possession"
                    type="text"
                    value={possession}
                    onChange={(e) => setPossession(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="list-highlights" className="block text-xs font-medium mb-1">
                    Key Highlights (comma-separated)
                  </label>
                  <input
                    id="list-highlights"
                    type="text"
                    value={highlightsText}
                    onChange={(e) => setHighlightsText(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                  />
                  {errors.highlights && (
                    <p className="text-xs text-[#DC2626] mt-1">{errors.highlights}</p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="list-desc" className="block text-xs font-medium mb-1">
                    Property Description
                  </label>
                  <textarea
                    id="list-desc"
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe architecture, materials, road connectivity, and neighborhood access..."
                    className="w-full p-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                  />
                  {errors.description && (
                    <p className="text-xs text-[#DC2626] mt-1">{errors.description}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 rounded-lg bg-[#B5CE4B] hover:bg-[#A3BE37] disabled:opacity-60 text-[#111E16] text-sm font-semibold cursor-pointer"
              >
                {submitting ? 'Submitting Property...' : 'Submit Property to NESTIVA'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
