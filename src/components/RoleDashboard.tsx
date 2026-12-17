import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Database,
  Edit3,
  FileText,
  Heart,
  Layers,
  LogOut,
  Mail,
  MapPin,
  Plus,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { LocationSelector } from './LocationSelector';
import { NestivaLogo } from './NestivaLogo';
import {
  buildNotificationEmail,
  formatArea,
  formatINR,
  inferFieldProfile,
  validateListingInput,
} from '../utils/marketplace';
import type {
  AgentProfile,
  AuditLogEntry,
  AuthenticatedRole,
  CityItem,
  ListingStatus,
  NotificationTemplateKey,
  PropertyCategory,
  PropertyFieldProfile,
  PropertyImageKey,
  PropertyInquiry,
  PropertyIntent,
  PropertyListing,
  PropertySpecs,
  PropertyTypeItem,
  StateItem,
  UserProfile,
} from '../types/nestiva';

interface RoleDashboardProps {
  currentUser: UserProfile | null;
  demoRole: AuthenticatedRole | null;
  isLiveMode: boolean;
  properties: PropertyListing[];
  inquiries: PropertyInquiry[];
  agents: AgentProfile[];
  users: UserProfile[];
  auditLogs: AuditLogEntry[];
  propertyTypes: PropertyTypeItem[];
  states: StateItem[];
  cities: CityItem[];
  savedIds: string[];
  onBackToStorefront: () => void;
  onSignOut: () => void;
  onSwitchRole: (role: AuthenticatedRole) => void;
  onSelectProperty: (property: PropertyListing) => void;
  onToggleSave: (propertyId: string) => void;
  onCreateListing: (
    draft: Omit<
      PropertyListing,
      'id' | 'status' | 'featured' | 'ownerId' | 'ownerName' | 'createdAt' | 'updatedAt' | 'propertyCategory'
    >,
  ) => Promise<void>;
  onUpdateListingStatus: (propertyId: string, status: ListingStatus, featured?: boolean) => Promise<void>;
  onUpdateInquiryStatus: (inquiryId: string, status: PropertyInquiry['status']) => Promise<void>;
  onVerifyAgent: (agentUid: string, verified: boolean) => Promise<void>;
  onUpdateUserRole: (targetUser: UserProfile, newRole: AuthenticatedRole) => Promise<void>;
  onAddPropertyType: (payload: {
    name: string;
    category: PropertyCategory;
    fieldProfile: PropertyFieldProfile;
    defaultBedrooms?: number | null;
  }) => Promise<void>;
  onUpdatePropertyType: (
    id: number,
    payload: Partial<{
      name: string;
      category: PropertyCategory;
      fieldProfile: PropertyFieldProfile;
      defaultBedrooms: number | null;
      isActive: boolean;
    }>,
  ) => Promise<void>;
  onAddState: (payload: { name: string; code?: string; type?: 'state' | 'union_territory' }) => Promise<void>;
  onToggleStateActive: (id: number, isActive: boolean) => Promise<void>;
  onAddCity: (payload: { stateName: string; name: string }) => Promise<void>;
  onToggleCityActive: (id: number, isActive: boolean) => Promise<void>;
  onSeedFirestore?: () => Promise<void>;
}

const IMAGE_PRESET_OPTIONS: { key: PropertyImageKey; label: string }[] = [
  { key: 'ahmedabad_pavilion', label: 'Travertine Courtyard Residence' },
  { key: 'surat_penthouse', label: 'Riverfront Sky Penthouse' },
  { key: 'vadodara_estate', label: 'Garden Verandah Bungalow' },
  { key: 'gandhinagar_villa', label: 'Modern Cantilever Home / Plot' },
  { key: 'atrium_interior', label: 'Contemporary Interior Suite / Office' },
  { key: 'hero_villa', label: 'Commercial / Industrial Pavilion' },
];

type NavTab =
  | 'overview'
  | 'saved'
  | 'listings'
  | 'create_listing'
  | 'inquiries'
  | 'moderation'
  | 'agents'
  | 'property_types'
  | 'locations'
  | 'governance'
  | 'templates';

const ROLE_LABELS: Record<AuthenticatedRole, string> = {
  buyer: 'Buyer',
  seller: 'Seller',
  agent: 'Agent',
  admin: 'Admin',
  super_admin: 'Super Admin',
};

export function RoleDashboard({
  currentUser,
  demoRole,
  isLiveMode,
  properties,
  inquiries,
  agents,
  users,
  auditLogs,
  propertyTypes,
  states,
  cities,
  savedIds,
  onBackToStorefront,
  onSignOut,
  onSwitchRole,
  onSelectProperty,
  onToggleSave,
  onCreateListing,
  onUpdateListingStatus,
  onUpdateInquiryStatus,
  onVerifyAgent,
  onUpdateUserRole,
  onAddPropertyType,
  onUpdatePropertyType,
  onAddState,
  onToggleStateActive,
  onAddCity,
  onToggleCityActive,
  onSeedFirestore,
}: RoleDashboardProps) {
  const activeRole: AuthenticatedRole = currentUser?.role || demoRole || 'buyer';
  const activeRoleLabel = ROLE_LABELS[activeRole];
  const activeUserName = currentUser?.displayName || `Demo ${activeRoleLabel}`;
  const activeUserEmail = currentUser?.email || 'sandbox@nestiva.local';

  const [tab, setTab] = useState<NavTab>('overview');
  const [templateKey, setTemplateKey] = useState<NotificationTemplateKey>('viewing_confirmation');
  const [actionToast, setActionToast] = useState<string | null>(null);
  const [adminError, setAdminError] = useState<string | null>(null);

  const activeTypes = useMemo(() => propertyTypes.filter((t) => t.isActive), [propertyTypes]);
  const residentialTypes = activeTypes.filter((t) => t.category === 'residential');
  const commercialTypes = activeTypes.filter((t) => t.category === 'commercial_industrial');

  // New Listing Form State (Pan-India + Dynamic Property Type Fields)
  const [title, setTitle] = useState('');
  const [stateName, setStateName] = useState('Gujarat');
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
  const [workstations, setWorkstations] = useState('');
  const [ceilingHeightFt, setCeilingHeightFt] = useState('');
  const [powerLoadKva, setPowerLoadKva] = useState('');
  const [zoning, setZoning] = useState('');
  const [facing, setFacing] = useState('East Facing');
  const [possession, setPossession] = useState('Ready to Move');
  const [reraId, setReraId] = useState('');
  const [imageKey, setImageKey] = useState<PropertyImageKey>('ahmedabad_pavilion');
  const [description, setDescription] = useState('');
  const [highlightsText, setHighlightsText] = useState('RERA Verified, Clear Title, Covered Parking');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submittingListing, setSubmittingListing] = useState(false);

  // Admin: Property Types Manager State
  const [newTypeName, setNewTypeName] = useState('');
  const [newTypeCategory, setNewTypeCategory] = useState<PropertyCategory>('residential');
  const [newTypeProfile, setNewTypeProfile] = useState<PropertyFieldProfile>('residential_unit');
  const [editingTypeId, setEditingTypeId] = useState<number | null>(null);
  const [editTypeName, setEditTypeName] = useState('');

  // Admin: States & Cities Manager State
  const [newStateName, setNewStateName] = useState('');
  const [newStateCode, setNewStateCode] = useState('');
  const [newStateKind, setNewStateKind] = useState<'state' | 'union_territory'>('state');
  const [cityTargetState, setCityTargetState] = useState('Gujarat');
  const [newCityName, setNewCityName] = useState('');

  const fieldProfile = inferFieldProfile(propertyType);

  const showToast = (msg: string) => {
    setActionToast(msg);
    setAdminError(null);
    window.setTimeout(() => setActionToast(null), 4000);
  };

  const savedProperties = useMemo(
    () => properties.filter((p) => savedIds.includes(p.id)),
    [properties, savedIds],
  );

  const myListings = useMemo(() => {
    if (activeRole === 'admin' || activeRole === 'super_admin') return properties;
    if (currentUser) {
      return properties.filter((p) => p.ownerId === currentUser.uid || p.agentId === currentUser.uid);
    }
    return properties.filter((p) => p.ownerId === 'demo_seller_1' || p.agentId === 'agent_ahm_1');
  }, [properties, currentUser, activeRole]);

  const pendingProperties = useMemo(
    () => properties.filter((p) => p.status === 'pending_review'),
    [properties],
  );

  const scopedInquiries = useMemo(() => {
    if (activeRole === 'admin' || activeRole === 'super_admin') return inquiries;
    if (currentUser) {
      return inquiries.filter(
        (i) =>
          i.buyerId === currentUser.uid ||
          i.sellerId === currentUser.uid ||
          i.agentId === currentUser.uid,
      );
    }
    return inquiries;
  }, [inquiries, currentUser, activeRole]);

  const emailPreview = useMemo(
    () =>
      buildNotificationEmail(templateKey, {
        recipientName: activeUserName,
        recipientEmail: activeUserEmail,
        propertyTitle: properties[0]?.title || 'Amaltas Courtyard Pavilion',
        state: properties[0]?.state || 'Gujarat',
        city: properties[0]?.city || 'Ahmedabad',
        amountINR: properties[0]?.priceINR || 48_500_000,
        preferredDate: '2026-12-24',
        originUrl: typeof window !== 'undefined' ? window.location.origin : undefined,
      }),
    [templateKey, activeUserName, activeUserEmail, properties],
  );

  const navItems: { id: NavTab; label: string; roles: AuthenticatedRole[]; icon: typeof Building2 }[] = [
    { id: 'overview', label: 'Overview', roles: ['buyer', 'seller', 'agent', 'admin', 'super_admin'], icon: Building2 },
    { id: 'saved', label: 'Saved Homes', roles: ['buyer', 'seller', 'agent', 'admin', 'super_admin'], icon: Heart },
    { id: 'inquiries', label: 'Viewings & Offers', roles: ['buyer', 'seller', 'agent', 'admin', 'super_admin'], icon: FileText },
    { id: 'listings', label: 'My Listings', roles: ['seller', 'agent', 'admin', 'super_admin'], icon: Building2 },
    { id: 'create_listing', label: 'Publish Property', roles: ['seller', 'agent', 'admin', 'super_admin'], icon: Plus },
    { id: 'moderation', label: 'Moderation Queue', roles: ['admin', 'super_admin'], icon: ShieldCheck },
    { id: 'agents', label: 'Agent Verification', roles: ['admin', 'super_admin'], icon: Users },
    { id: 'property_types', label: 'Property Types', roles: ['admin', 'super_admin'], icon: Layers },
    { id: 'locations', label: 'States & Cities', roles: ['admin', 'super_admin'], icon: MapPin },
    { id: 'governance', label: 'RBAC & Audit Logs', roles: ['super_admin'], icon: ShieldCheck },
    { id: 'templates', label: 'Email Templates', roles: ['admin', 'super_admin'], icon: Mail },
  ];

  const visibleNav = navItems.filter((item) => item.roles.includes(activeRole));

  const handlePublishListing = async (e: React.FormEvent) => {
    e.preventDefault();
    const highlights = highlightsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const parsedBeds =
      fieldProfile === 'plot' || fieldProfile === 'commercial' || fieldProfile === 'industrial'
        ? 0
        : Math.max(0, Math.round(Number(bedrooms || 0)));
    const parsedBaths =
      fieldProfile === 'plot' ? 0 : Math.max(0, Math.round(Number(bathrooms || 0)));

    const validation = validateListingInput(
      {
        title,
        state: stateName,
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
      setFormErrors(validation.errors);
      return;
    }

    const specs: PropertySpecs = {};
    if (fieldProfile !== 'plot' && fieldProfile !== 'industrial') {
      specs.furnishing = furnishing;
      if (floorInfo.trim()) specs.floorInfo = floorInfo.trim();
    }
    if (plotAreaSqFt && Number(plotAreaSqFt) > 0) specs.plotAreaSqFt = Number(plotAreaSqFt);
    if (workstations && Number(workstations) > 0) specs.workstations = Number(workstations);
    if (ceilingHeightFt && Number(ceilingHeightFt) > 0) specs.ceilingHeightFt = Number(ceilingHeightFt);
    if (powerLoadKva && Number(powerLoadKva) > 0) specs.powerLoadKva = Number(powerLoadKva);
    if (zoning.trim()) specs.zoning = zoning.trim();

    setFormErrors({});
    setSubmittingListing(true);
    try {
      await onCreateListing({
        title: title.trim(),
        state: stateName.trim(),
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
        furnishing: fieldProfile === 'plot' || fieldProfile === 'industrial' ? undefined : furnishing,
        floorInfo: floorInfo.trim() || undefined,
        specs,
        reraId: reraId.trim(),
        imageKey,
        tag: intent === 'lease' ? 'For Lease' : 'For Sale',
        description: description.trim(),
        highlights,
      });
      setTitle('');
      setLocality('');
      setDescription('');
      setTab('listings');
      showToast(
        activeRole === 'admin' || activeRole === 'super_admin'
          ? 'Property published directly to NESTIVA.'
          : 'Listing submitted to NESTIVA moderation queue for RERA verification.',
      );
    } finally {
      setSubmittingListing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#111814] flex flex-col lg:flex-row">
      {/* Left Sidebar (260px on desktop) */}
      <aside className="w-full lg:w-[260px] bg-[#14281D] text-white shrink-0 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-white/10">
        <div>
          <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between">
            <NestivaLogo tone="light" size="sm" />
            <span className="text-[11px] font-mono text-[#B5CE4B]">{activeRoleLabel}</span>
          </div>

          <div className="px-5 py-4 border-b border-white/10">
            <label
              htmlFor="workspace-role-switch"
              className="block text-[11px] text-white/60 uppercase tracking-wider mb-1.5"
            >
              {isLiveMode && currentUser?.role !== 'super_admin' ? 'Account Mode' : 'Workspace Role'}
            </label>
            <select
              id="workspace-role-switch"
              value={activeRole}
              onChange={(e) => {
                setTab('overview');
                setAdminError(null);
                onSwitchRole(e.target.value as AuthenticatedRole);
              }}
              className="w-full h-9 px-2.5 rounded-lg bg-[#1E392A] border border-white/15 text-xs font-medium text-white"
            >
              <option value="buyer">Buyer Portal</option>
              <option value="seller">Seller Portal</option>
              <option value="agent">Agent Portal</option>
              {(!isLiveMode || currentUser?.role === 'admin' || currentUser?.role === 'super_admin') && (
                <option value="admin">Admin Console</option>
              )}
              {(!isLiveMode || currentUser?.role === 'super_admin') && (
                <option value="super_admin">Super Admin Console</option>
              )}
            </select>
          </div>

          <nav aria-label="Workspace Navigation" className="p-3 space-y-1">
            {visibleNav.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    setAdminError(null);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#B5CE4B] text-[#111E16] font-semibold'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10 space-y-2">
          {isLiveMode && (activeRole === 'admin' || activeRole === 'super_admin') && onSeedFirestore && (
            <button
              type="button"
              onClick={async () => {
                await onSeedFirestore();
                showToast('Sample catalog synced to Firestore.');
              }}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-white cursor-pointer"
            >
              <Database className="w-3.5 h-3.5 text-[#B5CE4B]" aria-hidden="true" />
              <span>Sync Seed Catalog</span>
            </button>
          )}

          <button
            type="button"
            onClick={onBackToStorefront}
            className="w-full flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium text-white/85 hover:bg-white/10 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Marketplace</span>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="w-full flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium text-white/70 hover:bg-white/10 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isLiveMode ? 'Sign Out' : 'Exit Sandbox'}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0">
        <header className="bg-white border-b border-black/8 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#525E57]">
              NESTIVA Portal · {isLiveMode ? 'Live Cloud Session' : 'Sandbox Preview'}
            </p>
            <h1 className="font-display text-2xl font-semibold text-[#111814]">
              {activeRoleLabel} Workspace
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-xs font-semibold text-[#111814]">{activeUserName}</p>
              <p className="text-[11px] text-[#525E57]">{activeUserEmail}</p>
            </div>
            {(activeRole === 'seller' ||
              activeRole === 'agent' ||
              activeRole === 'admin' ||
              activeRole === 'super_admin') && (
              <button
                type="button"
                onClick={() => setTab('create_listing')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#14281D] text-white text-xs font-semibold hover:bg-[#1E392A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>List Property</span>
              </button>
            )}
          </div>
        </header>

        <div className="p-6 max-w-6xl space-y-6">
          {actionToast && (
            <div
              role="status"
              className="bg-[#14281D] text-white px-4 py-3 rounded-lg flex items-center gap-2 text-xs font-medium"
            >
              <CheckCircle2 className="w-4 h-4 text-[#B5CE4B] shrink-0" aria-hidden="true" />
              <span>{actionToast}</span>
            </div>
          )}

          {adminError && (
            <div
              role="alert"
              className="bg-red-50 text-[#DC2626] border border-red-200 px-4 py-3 rounded-lg text-xs font-medium"
            >
              {adminError}
            </div>
          )}

          {/* OVERVIEW TAB */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-black/8 rounded-xl p-5">
                  <p className="text-xs text-[#525E57]">Published Listings</p>
                  <p className="font-mono text-2xl font-semibold tabular-nums mt-1">
                    {properties.filter((p) => p.status === 'published').length}
                  </p>
                </div>
                <div className="bg-white border border-black/8 rounded-xl p-5">
                  <p className="text-xs text-[#525E57]">Saved Homes</p>
                  <p className="font-mono text-2xl font-semibold tabular-nums mt-1">
                    {savedProperties.length}
                  </p>
                </div>
                <div className="bg-white border border-black/8 rounded-xl p-5">
                  <p className="text-xs text-[#525E57]">Active Inquiries</p>
                  <p className="font-mono text-2xl font-semibold tabular-nums mt-1">
                    {scopedInquiries.length}
                  </p>
                </div>
                <div className="bg-white border border-black/8 rounded-xl p-5">
                  <p className="text-xs text-[#525E57]">
                    {activeRole === 'admin' || activeRole === 'super_admin'
                      ? 'Active Property Types'
                      : 'Verified Advisors'}
                  </p>
                  <p className="font-mono text-2xl font-semibold tabular-nums mt-1">
                    {activeRole === 'admin' || activeRole === 'super_admin'
                      ? activeTypes.length
                      : agents.filter((a) => a.verified).length}
                  </p>
                </div>
              </div>

              <section className="bg-white border border-black/8 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-black/8 flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold">Recent Viewings &amp; Offers</h2>
                  <button
                    type="button"
                    onClick={() => setTab('inquiries')}
                    className="text-xs font-semibold text-[#14281D] underline cursor-pointer"
                  >
                    Open Full Queue
                  </button>
                </div>
                {scopedInquiries.length === 0 ? (
                  <p className="p-6 text-sm text-[#525E57]">
                    No inquiries recorded yet. Browse properties across India to schedule a viewing
                    or submit an offer.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#F8F7F4] text-[#525E57] border-b border-black/8">
                        <tr>
                          <th className="py-3 px-4 font-semibold">Property</th>
                          <th className="py-3 px-4 font-semibold">Location</th>
                          <th className="py-3 px-4 font-semibold">Type</th>
                          <th className="py-3 px-4 font-semibold">Buyer</th>
                          <th className="py-3 px-4 font-semibold text-right">Amount / Date</th>
                          <th className="py-3 px-4 font-semibold">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-black/6">
                        {scopedInquiries.slice(0, 5).map((inq) => (
                          <tr key={inq.id} className="hover:bg-[#F8F7F4]">
                            <td className="py-3 px-4 font-medium">{inq.propertyTitle}</td>
                            <td className="py-3 px-4 text-[#525E57]">
                              {inq.city}, {inq.state}
                            </td>
                            <td className="py-3 px-4 capitalize">{inq.type}</td>
                            <td className="py-3 px-4 text-[#525E57]">{inq.buyerName}</td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums">
                              {inq.offerAmountINR ? formatINR(inq.offerAmountINR) : inq.preferredDate || '—'}
                            </td>
                            <td className="py-3 px-4 capitalize font-medium">{inq.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* SAVED HOMES TAB */}
          {tab === 'saved' && (
            <section className="bg-white border border-black/8 rounded-xl p-6">
              <h2 className="font-display text-xl font-semibold mb-4">Saved Properties</h2>
              {savedProperties.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="text-sm text-[#525E57] mb-4">
                    You have not saved any properties yet.
                  </p>
                  <button
                    type="button"
                    onClick={onBackToStorefront}
                    className="px-4 py-2 rounded-lg bg-[#14281D] text-white text-xs font-semibold cursor-pointer"
                  >
                    Explore Properties
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-black/8">
                  {savedProperties.map((prop) => (
                    <div key={prop.id} className="py-4 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p className="font-display text-base font-semibold">{prop.title}</p>
                        <p className="text-xs text-[#525E57]">
                          {prop.propertyType} · {prop.locality} · {prop.city}, {prop.state} ·{' '}
                          {formatArea(prop.areaSqFt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-sm font-semibold tabular-nums">
                          {formatINR(prop.priceINR, prop.intent)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onSelectProperty(prop)}
                          className="px-3 py-1.5 rounded-lg bg-[#EFECE6] hover:bg-[#E2DDD4] text-xs font-semibold cursor-pointer"
                        >
                          Inspect
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleSave(prop.id)}
                          className="px-3 py-1.5 rounded-lg border border-black/15 text-xs font-medium text-[#DC2626] hover:bg-red-50 cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* INQUIRIES TAB */}
          {tab === 'inquiries' && (
            <section className="bg-white border border-black/8 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-black/8">
                <h2 className="font-display text-xl font-semibold">Viewings &amp; Purchase Offers</h2>
              </div>
              {scopedInquiries.length === 0 ? (
                <p className="p-6 text-sm text-[#525E57]">No inquiries in this queue yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F8F7F4] text-[#525E57] border-b border-black/8">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Property</th>
                        <th className="py-3 px-4 font-semibold">Location</th>
                        <th className="py-3 px-4 font-semibold">Buyer</th>
                        <th className="py-3 px-4 font-semibold">Type</th>
                        <th className="py-3 px-4 font-semibold text-right">Amount / Date</th>
                        <th className="py-3 px-4 font-semibold">Status</th>
                        {(activeRole === 'seller' ||
                          activeRole === 'agent' ||
                          activeRole === 'admin' ||
                          activeRole === 'super_admin') && (
                          <th className="py-3 px-4 font-semibold text-right">Actions</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/6">
                      {scopedInquiries.map((inq) => (
                        <tr key={inq.id} className="hover:bg-[#F8F7F4]">
                          <td className="py-3.5 px-4">
                            <p className="font-semibold text-[#111814]">{inq.propertyTitle}</p>
                            <p className="text-[11px] text-[#525E57] truncate max-w-xs">{inq.message}</p>
                          </td>
                          <td className="py-3.5 px-4 text-[#525E57]">
                            {inq.city}, {inq.state}
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-medium">{inq.buyerName}</p>
                            <p className="text-[11px] text-[#525E57]">{inq.buyerEmail}</p>
                          </td>
                          <td className="py-3.5 px-4 capitalize">{inq.type}</td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                            {inq.offerAmountINR ? formatINR(inq.offerAmountINR) : inq.preferredDate || '—'}
                          </td>
                          <td className="py-3.5 px-4 capitalize font-semibold">{inq.status}</td>
                          {(activeRole === 'seller' ||
                            activeRole === 'agent' ||
                            activeRole === 'admin' ||
                            activeRole === 'super_admin') && (
                            <td className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                              {inq.status === 'new' && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await onUpdateInquiryStatus(inq.id, 'scheduled');
                                    showToast(`Marked ${inq.propertyTitle} inquiry as scheduled.`);
                                  }}
                                  className="px-2.5 py-1 rounded bg-[#EFECE6] hover:bg-[#E2DDD4] text-[11px] font-semibold cursor-pointer"
                                >
                                  Schedule
                                </button>
                              )}
                              {inq.status !== 'accepted' && inq.status !== 'declined' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await onUpdateInquiryStatus(inq.id, 'accepted');
                                      showToast(`Accepted inquiry for ${inq.propertyTitle}.`);
                                    }}
                                    className="px-2.5 py-1 rounded bg-[#14281D] text-white text-[11px] font-semibold cursor-pointer"
                                  >
                                    Accept
                                  </button>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await onUpdateInquiryStatus(inq.id, 'declined');
                                      showToast(`Declined inquiry for ${inq.propertyTitle}.`);
                                    }}
                                    className="px-2.5 py-1 rounded border border-black/15 text-[11px] font-medium text-[#DC2626] cursor-pointer"
                                  >
                                    Decline
                                  </button>
                                </>
                              )}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* MY LISTINGS TAB */}
          {tab === 'listings' && (
            <section className="bg-white border border-black/8 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-black/8 flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold">Property Inventory</h2>
                <button
                  type="button"
                  onClick={() => setTab('create_listing')}
                  className="px-3.5 py-1.5 rounded-lg bg-[#B5CE4B] text-[#111E16] text-xs font-semibold cursor-pointer"
                >
                  New Listing
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8F7F4] text-[#525E57] border-b border-black/8">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Property</th>
                      <th className="py-3 px-4 font-semibold">Type</th>
                      <th className="py-3 px-4 font-semibold">City, State</th>
                      <th className="py-3 px-4 font-semibold text-right">Price</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/6">
                    {myListings.map((prop) => (
                      <tr key={prop.id} className="hover:bg-[#F8F7F4]">
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-[#111814]">{prop.title}</p>
                          <p className="font-mono text-[11px] text-[#525E57]">{prop.reraId}</p>
                        </td>
                        <td className="py-3.5 px-4">{prop.propertyType}</td>
                        <td className="py-3.5 px-4">
                          {prop.city}, {prop.state}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                          {formatINR(prop.priceINR, prop.intent)}
                        </td>
                        <td className="py-3.5 px-4 capitalize font-medium">
                          {prop.status.replace('_', ' ')}
                        </td>
                        <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onSelectProperty(prop)}
                            className="px-2.5 py-1 rounded bg-[#EFECE6] text-[11px] font-semibold cursor-pointer"
                          >
                            View
                          </button>
                          {prop.status === 'published' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await onUpdateListingStatus(prop.id, 'sold');
                                showToast(`${prop.title} marked as Sold.`);
                              }}
                              className="px-2.5 py-1 rounded border border-black/15 text-[11px] font-semibold cursor-pointer"
                            >
                              Mark Sold
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* CREATE LISTING TAB */}
          {tab === 'create_listing' && (
            <section className="bg-white border border-black/8 rounded-xl p-6 sm:p-8 max-w-3xl">
              <h2 className="font-display text-2xl font-semibold mb-1">Publish Property on NESTIVA</h2>
              <p className="text-xs text-[#525E57] mb-6">
                Fields adjust dynamically to the selected Residential, Commercial, or Industrial type.
              </p>

              <form onSubmit={handlePublishListing} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label htmlFor="prop-title" className="block text-xs font-medium mb-1">
                      Property Title
                    </label>
                    <input
                      id="prop-title"
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Neem Courtyard Villa"
                      className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                    />
                    {formErrors.title && <p className="text-xs text-[#DC2626] mt-1">{formErrors.title}</p>}
                  </div>

                  <div>
                    <label htmlFor="prop-type" className="block text-xs font-medium mb-1">
                      Property Type
                    </label>
                    <select
                      id="prop-type"
                      value={propertyType}
                      onChange={(e) => {
                        const next = e.target.value;
                        setPropertyType(next);
                        const meta = activeTypes.find((t) => t.name === next);
                        if (meta?.defaultBedrooms !== undefined && meta?.defaultBedrooms !== null) {
                          setBedrooms(String(meta.defaultBedrooms));
                        }
                      }}
                      className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                    >
                      <optgroup label="Residential Properties">
                        {residentialTypes.map((t) => (
                          <option key={t.slug} value={t.name}>
                            {t.name}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Commercial & Industrial">
                        {commercialTypes.map((t) => (
                          <option key={t.slug} value={t.name}>
                            {t.name}
                          </option>
                        ))}
                      </optgroup>
                    </select>
                    {formErrors.propertyType && (
                      <p className="text-xs text-[#DC2626] mt-1">{formErrors.propertyType}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="prop-intent" className="block text-xs font-medium mb-1">
                      Listing Intent
                    </label>
                    <select
                      id="prop-intent"
                      value={intent}
                      onChange={(e) => setIntent(e.target.value as PropertyIntent)}
                      className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                    >
                      <option value="buy">For Sale (Buy)</option>
                      <option value="lease">For Lease</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <LocationSelector
                      states={states}
                      cities={cities}
                      stateValue={stateName}
                      cityValue={city}
                      allowAllIndia={false}
                      allowCustomEntry={true}
                      idPrefix="dash-prop"
                      onChange={({ state: s, city: c }) => {
                        setStateName(s);
                        setCity(c);
                      }}
                    />
                  </div>

                  <div>
                    <label htmlFor="prop-locality" className="block text-xs font-medium mb-1">
                      Locality / Corridor
                    </label>
                    <input
                      id="prop-locality"
                      type="text"
                      value={locality}
                      onChange={(e) => setLocality(e.target.value)}
                      placeholder="e.g. Sindhu Bhavan Road"
                      className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                    />
                    {formErrors.locality && <p className="text-xs text-[#DC2626] mt-1">{formErrors.locality}</p>}
                  </div>

                  <div>
                    <label htmlFor="prop-pincode" className="block text-xs font-medium mb-1">
                      PIN Code (Optional)
                    </label>
                    <input
                      id="prop-pincode"
                      type="text"
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      placeholder="e.g. 380054"
                      className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm font-mono"
                    />
                  </div>

                  <div>
                    <label htmlFor="prop-price" className="block text-xs font-medium mb-1">
                      {intent === 'lease' ? 'Monthly Lease (INR)' : 'Price (INR)'}
                    </label>
                    <input
                      id="prop-price"
                      type="number"
                      value={priceINR}
                      onChange={(e) => setPriceINR(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm font-mono tabular-nums"
                    />
                    {formErrors.priceINR && <p className="text-xs text-[#DC2626] mt-1">{formErrors.priceINR}</p>}
                  </div>

                  <div>
                    <label htmlFor="prop-area" className="block text-xs font-medium mb-1">
                      {fieldProfile === 'plot' ? 'Plot Area (sq. ft.)' : 'Built-Up Area (sq. ft.)'}
                    </label>
                    <input
                      id="prop-area"
                      type="number"
                      value={areaSqFt}
                      onChange={(e) => setAreaSqFt(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm font-mono tabular-nums"
                    />
                    {formErrors.areaSqFt && <p className="text-xs text-[#DC2626] mt-1">{formErrors.areaSqFt}</p>}
                  </div>

                  {(fieldProfile === 'residential_unit' || fieldProfile === 'residential_house') && (
                    <>
                      <div>
                        <label htmlFor="prop-beds" className="block text-xs font-medium mb-1">
                          Bedrooms
                        </label>
                        <input
                          id="prop-beds"
                          type="number"
                          value={bedrooms}
                          onChange={(e) => setBedrooms(e.target.value)}
                          className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm font-mono tabular-nums"
                        />
                      </div>
                      <div>
                        <label htmlFor="prop-baths" className="block text-xs font-medium mb-1">
                          Bathrooms
                        </label>
                        <input
                          id="prop-baths"
                          type="number"
                          value={bathrooms}
                          onChange={(e) => setBathrooms(e.target.value)}
                          className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm font-mono tabular-nums"
                        />
                      </div>
                      <div>
                        <label htmlFor="prop-furn" className="block text-xs font-medium mb-1">
                          Furnishing
                        </label>
                        <select
                          id="prop-furn"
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
                        <label htmlFor="prop-extra" className="block text-xs font-medium mb-1">
                          {fieldProfile === 'residential_house' ? 'Plot Area (sq. ft.)' : 'Floor Info'}
                        </label>
                        {fieldProfile === 'residential_house' ? (
                          <input
                            id="prop-extra"
                            type="number"
                            value={plotAreaSqFt}
                            onChange={(e) => setPlotAreaSqFt(e.target.value)}
                            className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm font-mono"
                          />
                        ) : (
                          <input
                            id="prop-extra"
                            type="text"
                            value={floorInfo}
                            onChange={(e) => setFloorInfo(e.target.value)}
                            placeholder="e.g. 12th of 18"
                            className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                          />
                        )}
                      </div>
                    </>
                  )}

                  {fieldProfile === 'commercial' && (
                    <>
                      <div>
                        <label htmlFor="prop-ws" className="block text-xs font-medium mb-1">
                          Workstations
                        </label>
                        <input
                          id="prop-ws"
                          type="number"
                          value={workstations}
                          onChange={(e) => setWorkstations(e.target.value)}
                          className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm font-mono"
                        />
                      </div>
                      <div>
                        <label htmlFor="prop-floor" className="block text-xs font-medium mb-1">
                          Floor / Frontage
                        </label>
                        <input
                          id="prop-floor"
                          type="text"
                          value={floorInfo}
                          onChange={(e) => setFloorInfo(e.target.value)}
                          className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                        />
                      </div>
                    </>
                  )}

                  {fieldProfile === 'industrial' && (
                    <>
                      <div>
                        <label htmlFor="prop-ceil" className="block text-xs font-medium mb-1">
                          Ceiling Height (ft.)
                        </label>
                        <input
                          id="prop-ceil"
                          type="number"
                          value={ceilingHeightFt}
                          onChange={(e) => setCeilingHeightFt(e.target.value)}
                          className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm font-mono"
                        />
                      </div>
                      <div>
                        <label htmlFor="prop-kva" className="block text-xs font-medium mb-1">
                          Power Load (kVA)
                        </label>
                        <input
                          id="prop-kva"
                          type="number"
                          value={powerLoadKva}
                          onChange={(e) => setPowerLoadKva(e.target.value)}
                          className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm font-mono"
                        />
                      </div>
                    </>
                  )}

                  {fieldProfile === 'plot' && (
                    <div className="sm:col-span-2">
                      <label htmlFor="prop-zoning" className="block text-xs font-medium mb-1">
                        Zoning / NA Approval Status
                      </label>
                      <input
                        id="prop-zoning"
                        type="text"
                        value={zoning}
                        onChange={(e) => setZoning(e.target.value)}
                        placeholder="e.g. Residential NA Clear / Industrial GIDC"
                        className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                      />
                    </div>
                  )}

                  <div>
                    <label htmlFor="prop-rera" className="block text-xs font-medium mb-1">
                      RERA / NA Registration ID
                    </label>
                    <input
                      id="prop-rera"
                      type="text"
                      value={reraId}
                      onChange={(e) => setReraId(e.target.value)}
                      placeholder="e.g. PR/GJ/AHMEDABAD/00991/2026"
                      className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm font-mono"
                    />
                    {formErrors.reraId && <p className="text-xs text-[#DC2626] mt-1">{formErrors.reraId}</p>}
                  </div>

                  <div>
                    <label htmlFor="prop-image" className="block text-xs font-medium mb-1">
                      Photography Preset
                    </label>
                    <select
                      id="prop-image"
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
                    <label htmlFor="prop-facing" className="block text-xs font-medium mb-1">
                      Orientation
                    </label>
                    <input
                      id="prop-facing"
                      type="text"
                      value={facing}
                      onChange={(e) => setFacing(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                    />
                  </div>

                  <div>
                    <label htmlFor="prop-possession" className="block text-xs font-medium mb-1">
                      Possession Status
                    </label>
                    <input
                      id="prop-possession"
                      type="text"
                      value={possession}
                      onChange={(e) => setPossession(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="prop-highlights" className="block text-xs font-medium mb-1">
                      Key Highlights (comma-separated)
                    </label>
                    <input
                      id="prop-highlights"
                      type="text"
                      value={highlightsText}
                      onChange={(e) => setHighlightsText(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                    />
                    {formErrors.highlights && <p className="text-xs text-[#DC2626] mt-1">{formErrors.highlights}</p>}
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="prop-desc" className="block text-xs font-medium mb-1">
                      Property Description
                    </label>
                    <textarea
                      id="prop-desc"
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe layout, natural light, materials, and neighborhood access..."
                      className="w-full p-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                    />
                    {formErrors.description && <p className="text-xs text-[#DC2626] mt-1">{formErrors.description}</p>}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submittingListing}
                  className="px-6 py-3 rounded-lg bg-[#B5CE4B] hover:bg-[#A3BE37] disabled:opacity-60 text-[#111E16] text-sm font-semibold cursor-pointer"
                >
                  {submittingListing ? 'Publishing...' : 'Submit Property Listing'}
                </button>
              </form>
            </section>
          )}

          {/* ADMIN MODERATION QUEUE */}
          {tab === 'moderation' && (
            <section className="bg-white border border-black/8 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-black/8">
                <h2 className="font-display text-xl font-semibold">NESTIVA Listing Moderation Queue</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8F7F4] text-[#525E57] border-b border-black/8">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Property</th>
                      <th className="py-3 px-4 font-semibold">Type</th>
                      <th className="py-3 px-4 font-semibold">City, State</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold text-right">Moderation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/6">
                    {properties.map((prop) => (
                      <tr key={prop.id} className="hover:bg-[#F8F7F4]">
                        <td className="py-3.5 px-4">
                          <p className="font-semibold">{prop.title}</p>
                          <p className="font-mono text-[11px] text-[#525E57]">{prop.reraId}</p>
                        </td>
                        <td className="py-3.5 px-4">{prop.propertyType}</td>
                        <td className="py-3.5 px-4">
                          {prop.city}, {prop.state}
                        </td>
                        <td className="py-3.5 px-4 capitalize font-semibold">
                          {prop.status.replace('_', ' ')}
                        </td>
                        <td className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                          {prop.status !== 'published' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await onUpdateListingStatus(prop.id, 'published', true);
                                showToast(`Approved & published ${prop.title}.`);
                              }}
                              className="px-2.5 py-1 rounded bg-[#14281D] text-white text-[11px] font-semibold cursor-pointer"
                            >
                              Approve &amp; Publish
                            </button>
                          )}
                          {prop.status !== 'archived' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await onUpdateListingStatus(prop.id, 'archived', false);
                                showToast(`Archived ${prop.title}.`);
                              }}
                              className="px-2.5 py-1 rounded border border-black/15 text-[11px] font-medium text-[#DC2626] cursor-pointer"
                            >
                              Archive
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* AGENT VERIFICATION TAB */}
          {tab === 'agents' && (
            <section className="bg-white border border-black/8 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-black/8">
                <h2 className="font-display text-xl font-semibold">NESTIVA Advisor Verification</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8F7F4] text-[#525E57] border-b border-black/8">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Advisor</th>
                      <th className="py-3 px-4 font-semibold">City, State</th>
                      <th className="py-3 px-4 font-semibold">RERA License</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/6">
                    {agents.map((ag) => (
                      <tr key={ag.uid} className="hover:bg-[#F8F7F4]">
                        <td className="py-3.5 px-4 font-semibold">{ag.name}</td>
                        <td className="py-3.5 px-4">
                          {ag.city}, {ag.state}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-[11px]">{ag.reraLicense}</td>
                        <td className="py-3.5 px-4 font-semibold">
                          {ag.verified ? 'Verified' : 'Pending Review'}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={async () => {
                              await onVerifyAgent(ag.uid, !ag.verified);
                              showToast(
                                !ag.verified
                                  ? `Verified ${ag.name} as a NESTIVA Advisor.`
                                  : `Set ${ag.name} back to pending review.`,
                              );
                            }}
                            className={`px-3 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                              ag.verified
                                ? 'border border-black/15 text-[#525E57]'
                                : 'bg-[#14281D] text-white'
                            }`}
                          >
                            {ag.verified ? 'Revoke' : 'Verify Advisor'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* ADMIN: PROPERTY TYPES MANAGER */}
          {tab === 'property_types' && (
            <div className="space-y-6">
              <section className="bg-white border border-black/8 rounded-xl p-6">
                <h2 className="font-display text-xl font-semibold mb-1">
                  Add Property Type
                </h2>
                <p className="text-xs text-[#525E57] mb-4">
                  Manage Residential and Commercial &amp; Industrial property types stored in PostgreSQL.
                </p>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (newTypeName.trim().length < 2) {
                      setAdminError('Property type name must be at least 2 characters.');
                      return;
                    }
                    try {
                      await onAddPropertyType({
                        name: newTypeName.trim(),
                        category: newTypeCategory,
                        fieldProfile: newTypeProfile,
                      });
                      showToast(`Added property type "${newTypeName.trim()}".`);
                      setNewTypeName('');
                    } catch (err) {
                      setAdminError(err instanceof Error ? err.message : 'Failed to add property type.');
                    }
                  }}
                  className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
                >
                  <div>
                    <label htmlFor="pt-new-name" className="block text-xs font-medium mb-1">
                      Type Name
                    </label>
                    <input
                      id="pt-new-name"
                      type="text"
                      value={newTypeName}
                      onChange={(e) => setNewTypeName(e.target.value)}
                      placeholder="e.g. Logistics Park"
                      className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="pt-new-cat" className="block text-xs font-medium mb-1">
                      Segment
                    </label>
                    <select
                      id="pt-new-cat"
                      value={newTypeCategory}
                      onChange={(e) => setNewTypeCategory(e.target.value as PropertyCategory)}
                      className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                    >
                      <option value="residential">Residential</option>
                      <option value="commercial_industrial">Commercial &amp; Industrial</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="pt-new-prof" className="block text-xs font-medium mb-1">
                      Form Field Profile
                    </label>
                    <select
                      id="pt-new-prof"
                      value={newTypeProfile}
                      onChange={(e) => setNewTypeProfile(e.target.value as PropertyFieldProfile)}
                      className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                    >
                      <option value="residential_unit">Residential Unit (BHK/Floor)</option>
                      <option value="residential_house">House / Villa / Bungalow</option>
                      <option value="plot">Plot (Road Width / Zoning)</option>
                      <option value="commercial">Commercial (Workstations / Fit-Out)</option>
                      <option value="industrial">Industrial (Ceiling / kVA / Docks)</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="h-10 px-4 rounded-lg bg-[#B5CE4B] hover:bg-[#A3BE37] text-[#111E16] text-xs font-semibold cursor-pointer"
                  >
                    Add Property Type
                  </button>
                </form>
              </section>

              <section className="bg-white border border-black/8 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-black/8 flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold">
                    Configured Property Types ({propertyTypes.length})
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F8F7F4] text-[#525E57] border-b border-black/8">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Name</th>
                        <th className="py-3 px-4 font-semibold">Category</th>
                        <th className="py-3 px-4 font-semibold">Field Profile</th>
                        <th className="py-3 px-4 font-semibold">Status</th>
                        <th className="py-3 px-4 font-semibold text-right">Manage</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/6">
                      {propertyTypes.map((pt) => (
                        <tr key={pt.id} className="hover:bg-[#F8F7F4]">
                          <td className="py-3 px-4 font-semibold">
                            {editingTypeId === pt.id ? (
                              <div className="flex items-center gap-2">
                                <input
                                  type="text"
                                  aria-label={`Edit name for ${pt.name}`}
                                  value={editTypeName}
                                  onChange={(e) => setEditTypeName(e.target.value)}
                                  className="h-8 px-2 rounded border border-black/20 bg-white text-xs"
                                />
                                <button
                                  type="button"
                                  onClick={async () => {
                                    if (editTypeName.trim().length < 2) return;
                                    try {
                                      await onUpdatePropertyType(pt.id, {
                                        name: editTypeName.trim(),
                                      });
                                      setEditingTypeId(null);
                                      showToast(`Renamed property type to ${editTypeName.trim()}.`);
                                    } catch (err) {
                                      setAdminError(err instanceof Error ? err.message : 'Rename failed.');
                                    }
                                  }}
                                  className="px-2 py-1 rounded bg-[#14281D] text-white text-[11px]"
                                >
                                  Save
                                </button>
                              </div>
                            ) : (
                              pt.name
                            )}
                          </td>
                          <td className="py-3 px-4 capitalize">
                            {pt.category === 'commercial_industrial' ? 'Commercial & Industrial' : 'Residential'}
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] text-[#525E57]">
                            {pt.fieldProfile}
                          </td>
                          <td className="py-3 px-4 font-semibold">
                            {pt.isActive ? 'Active' : 'Inactive'}
                          </td>
                          <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTypeId(pt.id);
                                setEditTypeName(pt.name);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#EFECE6] text-[11px] font-semibold cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await onUpdatePropertyType(pt.id, { isActive: !pt.isActive });
                                  showToast(
                                    `${pt.name} ${!pt.isActive ? 'activated' : 'deactivated'}.`,
                                  );
                                } catch (err) {
                                  setAdminError(err instanceof Error ? err.message : 'Update failed.');
                                }
                              }}
                              className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                                pt.isActive
                                  ? 'border border-black/15 text-[#DC2626]'
                                  : 'bg-[#14281D] text-white'
                              }`}
                            >
                              {pt.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {/* ADMIN: STATES & CITIES MANAGER */}
          {tab === 'locations' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <section className="bg-white border border-black/8 rounded-xl p-6 space-y-4">
                  <h2 className="font-display text-lg font-semibold">Add Indian State / UT</h2>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (newStateName.trim().length < 2) {
                        setAdminError('State name must be at least 2 characters.');
                        return;
                      }
                      try {
                        await onAddState({
                          name: newStateName.trim(),
                          code: newStateCode.trim() || undefined,
                          type: newStateKind,
                        });
                        showToast(`Added "${newStateName.trim()}" to Indian States.`);
                        setNewStateName('');
                        setNewStateCode('');
                      } catch (err) {
                        setAdminError(err instanceof Error ? err.message : 'Duplicate or invalid state.');
                      }
                    }}
                    className="space-y-3"
                  >
                    <div>
                      <label htmlFor="loc-add-state" className="block text-xs font-medium mb-1">
                        State or Union Territory Name
                      </label>
                      <input
                        id="loc-add-state"
                        type="text"
                        value={newStateName}
                        onChange={(e) => setNewStateName(e.target.value)}
                        placeholder="e.g. Telangana"
                        className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="loc-add-code" className="block text-xs font-medium mb-1">
                          Code (2–4 chars)
                        </label>
                        <input
                          id="loc-add-code"
                          type="text"
                          value={newStateCode}
                          onChange={(e) => setNewStateCode(e.target.value)}
                          placeholder="TS"
                          className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm font-mono uppercase"
                        />
                      </div>
                      <div>
                        <label htmlFor="loc-add-kind" className="block text-xs font-medium mb-1">
                          Classification
                        </label>
                        <select
                          id="loc-add-kind"
                          value={newStateKind}
                          onChange={(e) =>
                            setNewStateKind(e.target.value as 'state' | 'union_territory')
                          }
                          className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                        >
                          <option value="state">State</option>
                          <option value="union_territory">Union Territory</option>
                        </select>
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-[#14281D] text-white text-xs font-semibold cursor-pointer"
                    >
                      Save State / UT
                    </button>
                  </form>
                </section>

                <section className="bg-white border border-black/8 rounded-xl p-6 space-y-4">
                  <h2 className="font-display text-lg font-semibold">Add City to State</h2>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (newCityName.trim().length < 2) {
                        setAdminError('City name must be at least 2 characters.');
                        return;
                      }
                      try {
                        await onAddCity({
                          stateName: cityTargetState,
                          name: newCityName.trim(),
                        });
                        showToast(`Added city "${newCityName.trim()}" under ${cityTargetState}.`);
                        setNewCityName('');
                      } catch (err) {
                        setAdminError(err instanceof Error ? err.message : 'Duplicate or invalid city.');
                      }
                    }}
                    className="space-y-3"
                  >
                    <div>
                      <label htmlFor="loc-city-state" className="block text-xs font-medium mb-1">
                        Select Parent State / UT
                      </label>
                      <select
                        id="loc-city-state"
                        value={cityTargetState}
                        onChange={(e) => setCityTargetState(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                      >
                        {states.map((s) => (
                          <option key={s.id} value={s.name}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="loc-add-city" className="block text-xs font-medium mb-1">
                        City Name
                      </label>
                      <input
                        id="loc-add-city"
                        type="text"
                        value={newCityName}
                        onChange={(e) => setNewCityName(e.target.value)}
                        placeholder="e.g. Gandhidham"
                        className="w-full h-10 px-3 rounded-lg border border-black/15 bg-[#F8F7F4] text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-[#B5CE4B] text-[#111E16] text-xs font-semibold cursor-pointer"
                    >
                      Save City
                    </button>
                  </form>
                </section>
              </div>

              <section className="bg-white border border-black/8 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-black/8">
                  <h2 className="font-display text-lg font-semibold">
                    Indian States &amp; Cities Directory ({states.length} States/UTs · {cities.length}{' '}
                    Cities)
                  </h2>
                </div>
                <div className="overflow-x-auto max-h-[420px]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F8F7F4] text-[#525E57] border-b border-black/8 sticky top-0">
                      <tr>
                        <th className="py-3 px-4 font-semibold">State / UT</th>
                        <th className="py-3 px-4 font-semibold">Type</th>
                        <th className="py-3 px-4 font-semibold">Configured Cities</th>
                        <th className="py-3 px-4 font-semibold text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/6">
                      {states.map((st) => {
                        const stCities = cities.filter((c) => c.stateName === st.name);
                        return (
                          <tr key={st.id} className="hover:bg-[#F8F7F4]">
                            <td className="py-3 px-4 font-semibold">
                              {st.name} <span className="font-mono text-[11px] text-[#525E57]">({st.code})</span>
                            </td>
                            <td className="py-3 px-4 capitalize">{st.type.replace('_', ' ')}</td>
                            <td className="py-3 px-4 text-[#525E57]">
                              <div className="flex flex-wrap gap-1">
                                {stCities.map((c) => (
                                  <button
                                    key={c.id}
                                    type="button"
                                    onClick={() => onToggleCityActive(c.id, !c.isActive)}
                                    title="Click to toggle active status"
                                    className={`px-2 py-0.5 rounded border text-[11px] cursor-pointer ${
                                      c.isActive
                                        ? 'bg-white border-black/15 text-[#111814]'
                                        : 'bg-gray-100 border-gray-200 text-gray-400 line-through'
                                    }`}
                                  >
                                    {c.name}
                                  </button>
                                ))}
                              </div>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => onToggleStateActive(st.id, !st.isActive)}
                                className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                                  st.isActive
                                    ? 'border border-black/15 text-[#111814]'
                                    : 'bg-[#14281D] text-white'
                                }`}
                              >
                                {st.isActive ? 'Active' : 'Activate'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {/* SUPER ADMIN GOVERNANCE & AUDIT LOGS */}
          {tab === 'governance' && (
            <div className="space-y-6">
              <section className="bg-white border border-black/8 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-black/8">
                  <h2 className="font-display text-xl font-semibold">
                    NESTIVA Super Admin — Role Governance
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F8F7F4] text-[#525E57] border-b border-black/8">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Member</th>
                        <th className="py-3 px-4 font-semibold">Email</th>
                        <th className="py-3 px-4 font-semibold">Current Role</th>
                        <th className="py-3 px-4 font-semibold text-right">Assign Role</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/6">
                      {users.map((u) => (
                        <tr key={u.uid} className="hover:bg-[#F8F7F4]">
                          <td className="py-3 px-4 font-semibold">{u.displayName}</td>
                          <td className="py-3 px-4 text-[#525E57]">{u.email}</td>
                          <td className="py-3 px-4 font-mono uppercase">{u.role}</td>
                          <td className="py-3 px-4 text-right">
                            <select
                              aria-label={`Assign role for ${u.displayName}`}
                              value={u.role}
                              onChange={async (e) => {
                                const next = e.target.value as AuthenticatedRole;
                                await onUpdateUserRole(u, next);
                                showToast(`Updated ${u.displayName} role to ${next}.`);
                              }}
                              className="h-8 px-2 rounded border border-black/15 bg-[#F8F7F4] text-xs"
                            >
                              <option value="buyer">buyer</option>
                              <option value="seller">seller</option>
                              <option value="agent">agent</option>
                              <option value="admin">admin</option>
                              <option value="super_admin">super_admin</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="bg-white border border-black/8 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-black/8">
                  <h2 className="font-display text-lg font-semibold">Audit Trail</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F8F7F4] text-[#525E57] border-b border-black/8">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Action</th>
                        <th className="py-3 px-4 font-semibold">Actor</th>
                        <th className="py-3 px-4 font-semibold">Summary</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/6">
                      {auditLogs.map((log) => (
                        <tr key={log.id}>
                          <td className="py-3 px-4 font-mono font-medium">{log.action}</td>
                          <td className="py-3 px-4 text-[#525E57]">{log.actorEmail}</td>
                          <td className="py-3 px-4">{log.summary}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {/* EMAIL & NOTIFICATION TEMPLATES */}
          {tab === 'templates' && (
            <section className="bg-white border border-black/8 rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-semibold">
                    NESTIVA Notification &amp; Email Templates
                  </h2>
                  <p className="text-xs text-[#525E57] mt-1">
                    Dynamic origin-bound templates using NESTIVA branding exclusively.
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'viewing_confirmation', label: 'Viewing Confirmed' },
                      { id: 'offer_received', label: 'Offer Received' },
                      { id: 'listing_approved', label: 'Listing Approved' },
                      { id: 'agent_verified', label: 'Agent Verified' },
                    ] as const
                  ).map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setTemplateKey(tpl.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        templateKey === tpl.id
                          ? 'bg-[#14281D] text-white'
                          : 'bg-[#EFECE6] text-[#111814]'
                      }`}
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-[#F8F7F4] border border-black/10 rounded-xl overflow-hidden max-w-2xl">
                <div className="bg-[#14281D] text-white px-6 py-4 flex items-center justify-between">
                  <NestivaLogo tone="light" size="sm" />
                  <span className="text-[11px] text-[#B5CE4B]">Notification Preview</span>
                </div>
                <div className="p-6 space-y-3 text-sm">
                  <p className="text-xs text-[#525E57]">
                    <strong>Subject:</strong> {emailPreview.subject}
                  </p>
                  <p className="text-xs text-[#525E57]">
                    <strong>To:</strong> {emailPreview.recipientEmail}
                  </p>
                  <div className="pt-3 border-t border-black/10 space-y-2 text-[#111814]">
                    {emailPreview.bodyLines.map((line, i) => (
                      <p key={i}>{line}</p>
                    ))}
                  </div>
                  <div className="pt-3">
                    <span className="inline-block px-4 py-2 rounded-lg bg-[#B5CE4B] text-[#111E16] text-xs font-semibold">
                      {emailPreview.ctaLabel}
                    </span>
                  </div>
                  <p className="pt-4 border-t border-black/8 text-xs text-[#525E57]">
                    {emailPreview.brandFooter} · {emailPreview.ctaUrl}
                  </p>
                </div>
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
