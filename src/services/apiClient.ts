import { authFetch } from '../firebase';
import type {
  AgentProfile,
  AuditLogEntry,
  AuthenticatedRole,
  CityItem,
  ListingStatus,
  PropertyInquiry,
  PropertyListing,
  PropertyTypeItem,
  SearchFilters,
  StateItem,
  UserProfile,
} from '../types/nestiva';

export interface MarketplaceMetaResponse {
  propertyTypes: PropertyTypeItem[];
  states: StateItem[];
  cities: CityItem[];
}

export interface PaginatedPropertiesResponse {
  items: PropertyListing[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = (data as { error?: string }).error || `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export async function syncBackendUser(payload: {
  displayName?: string;
  preferredRole?: 'buyer' | 'seller' | 'agent';
  state?: string;
  city?: string;
  reraLicense?: string;
  photoURL?: string;
}): Promise<UserProfile> {
  const res = await authFetch('/api/auth/sync', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ user: UserProfile }>(res);
  return data.user;
}

export async function fetchMarketplaceMeta(includeInactive = false): Promise<MarketplaceMetaResponse> {
  const url = includeInactive ? '/api/meta?includeInactive=1' : '/api/meta';
  const res = includeInactive ? await authFetch(url) : await fetch(url);
  return parseJsonOrThrow<MarketplaceMetaResponse>(res);
}

export async function fetchPropertiesApi(
  filters: SearchFilters,
  options?: { includeAll?: boolean; ownerUid?: string; authenticated?: boolean },
): Promise<PaginatedPropertiesResponse> {
  const params = new URLSearchParams();
  if (filters.locationQuery.trim()) params.set('q', filters.locationQuery.trim());
  if (filters.state && filters.state !== 'All India') params.set('state', filters.state);
  if (filters.city && filters.city !== 'All Cities') params.set('city', filters.city);
  if (filters.selectedStates.length > 0) params.set('states', filters.selectedStates.join(','));
  if (filters.selectedCities.length > 0) params.set('cities', filters.selectedCities.join(','));
  if (filters.intent !== 'all') params.set('intent', filters.intent);
  if (filters.propertyType && filters.propertyType !== 'Any') {
    params.set('propertyType', filters.propertyType);
  }
  if (filters.propertyTypes.length > 0) params.set('propertyTypes', filters.propertyTypes.join(','));
  if (filters.bhk && filters.bhk !== 'Any') params.set('bhk', filters.bhk);
  if (!filters.noFixedBudget) {
    if (filters.minPriceINR !== null && filters.minPriceINR > 0) {
      params.set('minBudget', String(filters.minPriceINR));
    }
    if (filters.maxPriceINR !== null && filters.maxPriceINR > 0) {
      params.set('maxBudget', String(filters.maxPriceINR));
    }
  } else {
    params.set('noFixedBudget', '1');
  }
  params.set('sort', filters.sortBy);
  params.set('page', String(filters.page));
  params.set('limit', String(filters.limit));
  if (options?.includeAll) params.set('includeAll', '1');
  if (options?.ownerUid) params.set('ownerUid', options.ownerUid);

  const url = `/api/properties?${params.toString()}`;
  const res = options?.authenticated ? await authFetch(url) : await fetch(url);
  return parseJsonOrThrow<PaginatedPropertiesResponse>(res);
}

export async function fetchPropertyDetailApi(idOrSlug: string): Promise<PropertyListing> {
  const res = await fetch(`/api/properties/${encodeURIComponent(idOrSlug)}`);
  const data = await parseJsonOrThrow<{ property: PropertyListing }>(res);
  return data.property;
}

export async function createPropertyApi(
  payload: Omit<
    PropertyListing,
    'id' | 'status' | 'featured' | 'ownerId' | 'ownerName' | 'createdAt' | 'updatedAt' | 'propertyCategory'
  >,
): Promise<PropertyListing> {
  const res = await authFetch('/api/properties', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ property: PropertyListing }>(res);
  return data.property;
}

export async function updatePropertyStatusApi(
  idOrSlug: string,
  status: ListingStatus,
  featured?: boolean,
): Promise<PropertyListing> {
  const res = await authFetch(`/api/properties/${encodeURIComponent(idOrSlug)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status, featured }),
  });
  const data = await parseJsonOrThrow<{ property: PropertyListing }>(res);
  return data.property;
}

export async function fetchAgentsApi(includeUnverified = false): Promise<AgentProfile[]> {
  const url = includeUnverified ? '/api/agents?includeUnverified=1' : '/api/agents';
  const res = includeUnverified ? await authFetch(url) : await fetch(url);
  const data = await parseJsonOrThrow<{ agents: AgentProfile[] }>(res);
  return data.agents;
}

export async function setAgentVerifiedApi(uid: string, verified: boolean): Promise<void> {
  const res = await authFetch(`/api/agents/${encodeURIComponent(uid)}/verify`, {
    method: 'PATCH',
    body: JSON.stringify({ verified }),
  });
  await parseJsonOrThrow<{ ok: boolean }>(res);
}

export async function fetchInquiriesApi(): Promise<PropertyInquiry[]> {
  const res = await authFetch('/api/inquiries');
  const data = await parseJsonOrThrow<{ inquiries: PropertyInquiry[] }>(res);
  return data.inquiries;
}

export async function createInquiryApi(payload: {
  propertyId: string;
  buyerName: string;
  buyerEmail: string;
  type: 'viewing' | 'offer';
  offerAmountINR?: number;
  preferredDate?: string;
  message: string;
}): Promise<PropertyInquiry> {
  const res = await authFetch('/api/inquiries', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ inquiry: PropertyInquiry }>(res);
  return data.inquiry;
}

export async function updateInquiryStatusApi(
  inquiryId: string,
  status: PropertyInquiry['status'],
): Promise<void> {
  const res = await authFetch(`/api/inquiries/${encodeURIComponent(inquiryId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
  await parseJsonOrThrow<{ ok: boolean }>(res);
}

export async function fetchSavedPropertyIdsApi(): Promise<string[]> {
  const res = await authFetch('/api/saved');
  const data = await parseJsonOrThrow<{ propertyIds: string[] }>(res);
  return data.propertyIds;
}

export async function toggleSavedPropertyApi(propertyId: string): Promise<boolean> {
  const res = await authFetch('/api/saved/toggle', {
    method: 'POST',
    body: JSON.stringify({ propertyId }),
  });
  const data = await parseJsonOrThrow<{ saved: boolean }>(res);
  return data.saved;
}

export async function createConsultationApi(payload: {
  name: string;
  email: string;
  state: string;
  city: string;
  message: string;
}): Promise<void> {
  const res = await fetch('/api/consultations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  await parseJsonOrThrow<{ ok: boolean }>(res);
}

export async function createPropertyTypeApi(payload: {
  name: string;
  category: 'residential' | 'commercial_industrial';
  fieldProfile: string;
  defaultBedrooms?: number | null;
}): Promise<PropertyTypeItem> {
  const res = await authFetch('/api/admin/property-types', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ propertyType: PropertyTypeItem }>(res);
  return data.propertyType;
}

export async function updatePropertyTypeApi(
  id: number,
  payload: Partial<{
    name: string;
    category: 'residential' | 'commercial_industrial';
    fieldProfile: string;
    defaultBedrooms: number | null;
    isActive: boolean;
  }>,
): Promise<PropertyTypeItem> {
  const res = await authFetch(`/api/admin/property-types/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ propertyType: PropertyTypeItem }>(res);
  return data.propertyType;
}

export async function createStateApi(payload: {
  name: string;
  code?: string;
  type?: 'state' | 'union_territory';
}): Promise<StateItem> {
  const res = await authFetch('/api/admin/states', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ state: StateItem }>(res);
  return data.state;
}

export async function updateStateApi(
  id: number,
  payload: { name?: string; isActive?: boolean },
): Promise<StateItem> {
  const res = await authFetch(`/api/admin/states/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ state: StateItem }>(res);
  return data.state;
}

export async function createCityApi(payload: {
  stateName: string;
  name: string;
}): Promise<CityItem> {
  const res = await authFetch('/api/admin/cities', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ city: CityItem }>(res);
  return data.city;
}

export async function updateCityApi(
  id: number,
  payload: { name?: string; isActive?: boolean },
): Promise<CityItem> {
  const res = await authFetch(`/api/admin/cities/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ city: CityItem }>(res);
  return data.city;
}

export async function fetchAdminUsersApi(): Promise<UserProfile[]> {
  const res = await authFetch('/api/admin/users');
  const data = await parseJsonOrThrow<{ users: UserProfile[] }>(res);
  return data.users;
}

export async function updateUserRoleApi(uid: string, role: AuthenticatedRole): Promise<UserProfile> {
  const res = await authFetch(`/api/admin/users/${encodeURIComponent(uid)}/role`, {
    method: 'PATCH',
    body: JSON.stringify({ role }),
  });
  const data = await parseJsonOrThrow<{ user: UserProfile }>(res);
  return data.user;
}

export async function fetchAuditLogsApi(): Promise<AuditLogEntry[]> {
  const res = await authFetch('/api/admin/audit-logs');
  const data = await parseJsonOrThrow<{ auditLogs: AuditLogEntry[] }>(res);
  return data.auditLogs;
}
