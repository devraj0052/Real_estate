export type UserRole = 'guest' | 'buyer' | 'seller' | 'agent' | 'admin' | 'super_admin';

export type AuthenticatedRole = Exclude<UserRole, 'guest'>;

export type AgentStatus = 'none' | 'pending' | 'verified';

export type PropertyIntent = 'buy' | 'lease';

export type PropertyCategory = 'residential' | 'commercial_industrial';

export type PropertyFieldProfile =
  | 'residential_unit'
  | 'residential_house'
  | 'plot'
  | 'commercial'
  | 'industrial';

export const RESIDENTIAL_PROPERTY_TYPES = [
  'Apartment',
  'Flat',
  'Studio Apartment',
  '1 BHK',
  '2 BHK',
  '3 BHK',
  '4 BHK',
  '5+ BHK',
  'Independent House',
  'Villa',
  'Bungalow',
  'Duplex',
  'Penthouse',
  'Row House',
  'Residential Plot',
  'Farmhouse',
] as const;

export const COMMERCIAL_INDUSTRIAL_PROPERTY_TYPES = [
  'Commercial Office',
  'Office Space',
  'Shop',
  'Godown',
  'Industrial Property',
  'Factory',
  'Industrial Plot',
] as const;

export const ALLOWED_PROPERTY_TYPES = [
  ...RESIDENTIAL_PROPERTY_TYPES,
  ...COMMERCIAL_INDUSTRIAL_PROPERTY_TYPES,
] as const;

export type BuiltInPropertyType = (typeof ALLOWED_PROPERTY_TYPES)[number];
export type PropertyType = BuiltInPropertyType | string;

export type ListingStatus = 'pending_review' | 'published' | 'sold' | 'archived';

export type InquiryType = 'viewing' | 'offer';

export type InquiryStatus = 'new' | 'scheduled' | 'accepted' | 'declined';

export type SortOption =
  | 'relevance'
  | 'latest'
  | 'oldest'
  | 'price_asc'
  | 'price_desc'
  | 'state_asc'
  | 'state_desc'
  | 'city_asc'
  | 'city_desc';

export type PropertyImageKey =
  | 'hero_villa'
  | 'ahmedabad_pavilion'
  | 'surat_penthouse'
  | 'vadodara_estate'
  | 'gandhinagar_villa'
  | 'atrium_interior';

export interface PropertyTypeItem {
  id: number;
  name: string;
  slug: string;
  category: PropertyCategory;
  fieldProfile: PropertyFieldProfile;
  defaultBedrooms?: number | null;
  isActive: boolean;
  sortOrder: number;
}

export interface StateItem {
  id: number;
  name: string;
  code: string;
  type: 'state' | 'union_territory';
  isActive: boolean;
  isCustom: boolean;
}

export interface CityItem {
  id: number;
  stateId: number;
  stateName: string;
  name: string;
  isActive: boolean;
  isCustom: boolean;
}

export interface PropertySpecs {
  furnishing?: 'Unfurnished' | 'Semi-Furnished' | 'Fully Furnished';
  floorInfo?: string;
  balconies?: number;
  parkingSpaces?: number;
  plotAreaSqFt?: number;
  frontageFt?: number;
  roadWidthFt?: number;
  boundaryWall?: boolean;
  ceilingHeightFt?: number;
  powerLoadKva?: number;
  loadingDocks?: number;
  workstations?: number;
  cabins?: number;
  washrooms?: number;
  waterSource?: string;
  zoning?: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  role: AuthenticatedRole;
  agentStatus: AgentStatus;
  state?: string;
  city?: string;
  phone?: string;
  reraLicense?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AgentProfile {
  uid: string;
  name: string;
  state: string;
  city: string;
  specialty: string;
  reraLicense: string;
  bio?: string;
  verified: boolean;
  activeListingsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PropertyListing {
  id: string;
  numericId?: number;
  title: string;
  state: string;
  city: string;
  locality: string;
  pincode?: string;
  intent: PropertyIntent;
  propertyType: PropertyType;
  propertyCategory: PropertyCategory;
  priceINR: number;
  areaSqFt: number;
  plotAreaSqFt?: number;
  bedrooms: number;
  bathrooms: number;
  bhkLabel?: string;
  facing?: string;
  possession?: string;
  furnishing?: string;
  floorInfo?: string;
  specs?: PropertySpecs;
  reraId: string;
  status: ListingStatus;
  featured: boolean;
  tag?: string;
  ownerId: string;
  ownerName: string;
  agentId?: string;
  imageKey: PropertyImageKey;
  description: string;
  highlights: string[];
  createdAt: string;
  updatedAt: string;
}

export interface PropertyInquiry {
  id: string;
  propertyId: string;
  propertyTitle: string;
  state: string;
  city: string;
  buyerId: string;
  buyerName: string;
  buyerEmail: string;
  sellerId: string;
  agentId?: string;
  type: InquiryType;
  offerAmountINR?: number;
  preferredDate?: string;
  message: string;
  status: InquiryStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorEmail: string;
  actorRole: 'admin' | 'super_admin';
  action: string;
  targetType: 'property' | 'user' | 'agent' | 'inquiry' | 'property_type' | 'location';
  targetId: string;
  summary: string;
  createdAt: string;
}

export interface SearchFilters {
  locationQuery: string;
  state: string; // 'All India' or state name
  city: string; // 'All Cities' or single city
  selectedStates: string[]; // optional multi-state for Advanced Search
  selectedCities: string[]; // optional multi-city for Advanced Search
  intent: PropertyIntent | 'all';
  propertyType: PropertyType | 'Any';
  propertyTypes: string[]; // optional multi-type in Advanced Search
  bhk: string; // 'Any' | '1' | '2' | '3' | '4' | '5+'
  minPriceINR: number | null;
  maxPriceINR: number | null;
  noFixedBudget: boolean;
  sortBy: SortOption;
  page: number;
  limit: number;
}

export type NotificationTemplateKey =
  | 'viewing_confirmation'
  | 'offer_received'
  | 'listing_approved'
  | 'agent_verified';

export interface EmailNotificationPreview {
  templateKey: NotificationTemplateKey;
  subject: string;
  recipientEmail: string;
  preheader: string;
  bodyLines: string[];
  ctaLabel: string;
  ctaUrl: string;
  brandFooter: string;
}
