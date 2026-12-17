import {
  ALLOWED_PROPERTY_TYPES,
  COMMERCIAL_INDUSTRIAL_PROPERTY_TYPES,
  RESIDENTIAL_PROPERTY_TYPES,
  type EmailNotificationPreview,
  type NotificationTemplateKey,
  type PropertyIntent,
  type PropertyListing,
  type SearchFilters,
  type SortOption,
} from '../types/nestiva';
import { inferFieldProfile, inferPropertyCategory } from '../data/propertyTypesSeed';

export {
  ALLOWED_PROPERTY_TYPES,
  COMMERCIAL_INDUSTRIAL_PROPERTY_TYPES,
  RESIDENTIAL_PROPERTY_TYPES,
  inferFieldProfile,
  inferPropertyCategory,
};

export const DEFAULT_SEARCH_FILTERS: SearchFilters = {
  locationQuery: '',
  state: 'All India',
  city: 'All Cities',
  selectedStates: [],
  selectedCities: [],
  intent: 'all',
  propertyType: 'Any',
  propertyTypes: [],
  bhk: 'Any',
  minPriceINR: null,
  maxPriceINR: null,
  noFixedBudget: false,
  sortBy: 'relevance',
  page: 1,
  limit: 12,
};

export const BUDGET_PRESETS: {
  label: string;
  minINR: number | null;
  maxINR: number | null;
}[] = [
  { label: 'Under ₹25 Lakh', minINR: null, maxINR: 2_500_000 },
  { label: '₹25 Lakh – ₹50 Lakh', minINR: 2_500_000, maxINR: 5_000_000 },
  { label: '₹50 Lakh – ₹1 Crore', minINR: 5_000_000, maxINR: 10_000_000 },
  { label: '₹1 Crore – ₹5 Crore', minINR: 10_000_000, maxINR: 50_000_000 },
  { label: '₹5 Crore+', minINR: 50_000_000, maxINR: null },
];

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'relevance', label: 'Most Relevant' },
  { value: 'latest', label: 'Latest' },
  { value: 'oldest', label: 'Oldest' },
  { value: 'price_asc', label: 'Price Low to High' },
  { value: 'price_desc', label: 'Price High to Low' },
  { value: 'state_asc', label: 'State (A–Z)' },
  { value: 'state_desc', label: 'State (Z–A)' },
  { value: 'city_asc', label: 'City (A–Z)' },
  { value: 'city_desc', label: 'City (Z–A)' },
];

export function formatINR(amountINR: number, intent: PropertyIntent = 'buy'): string {
  if (!Number.isFinite(amountINR) || amountINR <= 0) {
    return 'Price on Request';
  }
  const suffix = intent === 'lease' ? ' / mo' : '';
  if (amountINR >= 10_000_000) {
    const crores = amountINR / 10_000_000;
    return `₹${crores.toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1')} Cr${suffix}`;
  }
  if (amountINR >= 100_000) {
    const lakhs = amountINR / 100_000;
    return `₹${lakhs.toFixed(lakhs >= 10 ? 1 : 2).replace(/\.0+$/, '').replace(/(\.\d)0$/, '$1')} L${suffix}`;
  }
  return `₹${Math.round(amountINR).toLocaleString('en-IN')}${suffix}`;
}

export function formatINRVerbose(amountINR: number): string {
  if (!Number.isFinite(amountINR) || amountINR <= 0) return '₹0';
  if (amountINR >= 10_000_000) {
    const crores = amountINR / 10_000_000;
    return `₹${crores.toFixed(2).replace(/\.00$/, '')} Crore`;
  }
  if (amountINR >= 100_000) {
    const lakhs = amountINR / 100_000;
    return `₹${lakhs.toFixed(lakhs >= 10 ? 1 : 2).replace(/\.0+$/, '')} Lakh`;
  }
  return `₹${Math.round(amountINR).toLocaleString('en-IN')}`;
}

export function parseBudgetInput(raw: string): number | null {
  const cleaned = raw.replace(/[^0-9.]/g, '').trim();
  if (!cleaned) return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.round(num);
}

export function validateBudgetRange(
  minPriceINR: number | null,
  maxPriceINR: number | null,
  noFixedBudget = false,
): { valid: boolean; error: string | null } {
  if (noFixedBudget) {
    return { valid: true, error: null };
  }
  if (minPriceINR !== null && minPriceINR < 0) {
    return { valid: false, error: 'Minimum budget cannot be negative.' };
  }
  if (maxPriceINR !== null && maxPriceINR < 0) {
    return { valid: false, error: 'Maximum budget cannot be negative.' };
  }
  if (minPriceINR !== null && maxPriceINR !== null && minPriceINR > maxPriceINR) {
    return {
      valid: false,
      error: 'Minimum budget cannot be greater than maximum budget.',
    };
  }
  return { valid: true, error: null };
}

export function formatBudgetSummary(
  minPriceINR: number | null,
  maxPriceINR: number | null,
  noFixedBudget = false,
): string {
  if (noFixedBudget) return 'No Fixed Budget';
  if (minPriceINR && maxPriceINR) {
    return `${formatINR(minPriceINR)} – ${formatINR(maxPriceINR)}`;
  }
  if (minPriceINR) return `From ${formatINR(minPriceINR)}`;
  if (maxPriceINR) return `Up to ${formatINR(maxPriceINR)}`;
  return 'Any Budget';
}

export function formatArea(areaSqFt: number): string {
  if (!Number.isFinite(areaSqFt) || areaSqFt <= 0) return '—';
  return `${Math.round(areaSqFt).toLocaleString('en-IN')} sq. ft.`;
}

export function estimateMonthlyEMI(
  priceINR: number,
  downPaymentPct = 20,
  annualRatePct = 8.65,
  tenureYears = 20,
): number {
  if (priceINR <= 0 || tenureYears <= 0) return 0;
  const clampedDown = Math.min(Math.max(downPaymentPct, 0), 90);
  const principal = priceINR * (1 - clampedDown / 100);
  const monthlyRate = annualRatePct / 12 / 100;
  const months = tenureYears * 12;
  if (monthlyRate <= 0) return Math.round(principal / months);
  const factor = Math.pow(1 + monthlyRate, months);
  return Math.round((principal * monthlyRate * factor) / (factor - 1));
}

export function getStateStampDutyRate(stateName: string): number {
  const s = stateName.trim().toLowerCase();
  if (s.includes('gujarat')) return 0.049;
  if (s.includes('maharashtra')) return 0.06;
  if (s.includes('karnataka')) return 0.056;
  if (s.includes('delhi')) return 0.06;
  if (s.includes('rajasthan')) return 0.06;
  if (s.includes('tamil nadu')) return 0.07;
  if (s.includes('telangana')) return 0.055;
  return 0.05;
}

export function estimateStateStampDuty(
  priceINR: number,
  stateName = 'Gujarat',
): {
  ratePct: number;
  stampDutyINR: number;
  registrationINR: number;
  totalClosingINR: number;
} {
  if (!Number.isFinite(priceINR) || priceINR <= 0) {
    return { ratePct: 4.9, stampDutyINR: 0, registrationINR: 0, totalClosingINR: 0 };
  }
  const rate = getStateStampDutyRate(stateName);
  const stampDutyINR = Math.round(priceINR * rate);
  const registrationINR = Math.round(priceINR * 0.01);
  return {
    ratePct: Number((rate * 100).toFixed(1)),
    stampDutyINR,
    registrationINR,
    totalClosingINR: stampDutyINR + registrationINR,
  };
}

export function sortProperties(
  properties: PropertyListing[],
  sortBy: SortOption,
): PropertyListing[] {
  const list = [...properties];
  switch (sortBy) {
    case 'latest':
      return list.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    case 'oldest':
      return list.sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
    case 'price_asc':
      return list.sort((a, b) => a.priceINR - b.priceINR);
    case 'price_desc':
      return list.sort((a, b) => b.priceINR - a.priceINR);
    case 'state_asc':
      return list.sort(
        (a, b) =>
          a.state.localeCompare(b.state, 'en-IN') || a.city.localeCompare(b.city, 'en-IN'),
      );
    case 'state_desc':
      return list.sort(
        (a, b) =>
          b.state.localeCompare(a.state, 'en-IN') || a.city.localeCompare(b.city, 'en-IN'),
      );
    case 'city_asc':
      return list.sort(
        (a, b) =>
          a.city.localeCompare(b.city, 'en-IN') || a.state.localeCompare(b.state, 'en-IN'),
      );
    case 'city_desc':
      return list.sort(
        (a, b) =>
          b.city.localeCompare(a.city, 'en-IN') || a.state.localeCompare(b.state, 'en-IN'),
      );
    case 'relevance':
    default:
      return list.sort((a, b) => {
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        return Date.parse(b.createdAt) - Date.parse(a.createdAt);
      });
  }
}

export function filterProperties(
  properties: PropertyListing[],
  filters: SearchFilters,
  includeNonPublished = false,
): PropertyListing[] {
  const query = filters.locationQuery.trim().toLowerCase();
  const stateFilters =
    filters.selectedStates.length > 0
      ? filters.selectedStates.map((s) => s.toLowerCase())
      : filters.state && filters.state !== 'All India'
        ? [filters.state.toLowerCase()]
        : [];
  const cityFilters =
    filters.selectedCities.length > 0
      ? filters.selectedCities.map((c) => c.toLowerCase())
      : filters.city && filters.city !== 'All Cities' && filters.city !== 'All'
        ? [filters.city.toLowerCase()]
        : [];
  const typeFilters =
    filters.propertyTypes.length > 0
      ? filters.propertyTypes.map((t) => t.toLowerCase())
      : filters.propertyType && filters.propertyType !== 'Any'
        ? [filters.propertyType.toLowerCase()]
        : [];

  const filtered = properties.filter((item) => {
    if (!includeNonPublished && item.status !== 'published') {
      return false;
    }
    if (stateFilters.length > 0 && !stateFilters.includes(item.state.toLowerCase())) {
      return false;
    }
    if (cityFilters.length > 0 && !cityFilters.includes(item.city.toLowerCase())) {
      return false;
    }
    if (filters.intent !== 'all' && item.intent !== filters.intent) {
      return false;
    }
    if (typeFilters.length > 0 && !typeFilters.includes(item.propertyType.toLowerCase())) {
      return false;
    }
    if (filters.bhk && filters.bhk !== 'Any') {
      if (filters.bhk === '5+') {
        if (item.bedrooms < 5) return false;
      } else {
        const bhkNum = Number(filters.bhk);
        if (Number.isInteger(bhkNum) && item.bedrooms !== bhkNum) return false;
      }
    }
    if (!filters.noFixedBudget) {
      if (filters.minPriceINR !== null && item.priceINR < filters.minPriceINR) {
        return false;
      }
      if (filters.maxPriceINR !== null && item.priceINR > filters.maxPriceINR) {
        return false;
      }
    }
    if (query.length > 0) {
      const haystack =
        `${item.title} ${item.state} ${item.city} ${item.locality} ${item.propertyType} ${item.reraId}`.toLowerCase();
      if (!haystack.includes(query)) {
        return false;
      }
    }
    return true;
  });

  return sortProperties(filtered, filters.sortBy || 'relevance');
}

export function sanitizeId(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 128);
  return cleaned || `id_${Date.now()}`;
}

export interface ListingDraftInput {
  title: string;
  state: string;
  city: string;
  locality: string;
  intent: string;
  propertyType: string;
  priceINR: number;
  areaSqFt: number;
  bedrooms: number;
  bathrooms: number;
  facing?: string;
  possession?: string;
  reraId: string;
  description: string;
  highlights: string[];
}

export function validateListingInput(
  input: ListingDraftInput,
  allowedTypes: readonly string[] = ALLOWED_PROPERTY_TYPES,
): {
  valid: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};

  const title = input.title.trim();
  if (title.length < 4 || title.length > 140) {
    errors.title = 'Title must be between 4 and 140 characters.';
  }
  const state = input.state.trim();
  if (state.length < 2 || state.length > 80) {
    errors.state = 'Select or enter a valid Indian State or Union Territory.';
  }
  const city = input.city.trim();
  if (city.length < 2 || city.length > 80) {
    errors.city = 'Select or enter a valid city (2–80 characters).';
  }
  const locality = input.locality.trim();
  if (locality.length < 2 || locality.length > 100) {
    errors.locality = 'Locality must be between 2 and 100 characters.';
  }
  if (input.intent !== 'buy' && input.intent !== 'lease') {
    errors.intent = 'Intent must be Buy or Lease.';
  }
  const normalizedAllowed = allowedTypes.map((t) => t.toLowerCase());
  if (!normalizedAllowed.includes(input.propertyType.trim().toLowerCase())) {
    errors.propertyType = 'Select a valid active NESTIVA property type.';
  }
  if (!Number.isFinite(input.priceINR) || input.priceINR <= 0) {
    errors.priceINR = 'Enter a positive price in INR.';
  }
  if (!Number.isFinite(input.areaSqFt) || input.areaSqFt <= 0) {
    errors.areaSqFt = 'Enter a valid area in sq. ft.';
  }
  if (!Number.isInteger(input.bedrooms) || input.bedrooms < 0 || input.bedrooms > 30) {
    errors.bedrooms = 'Bedrooms must be an integer between 0 and 30.';
  }
  if (!Number.isInteger(input.bathrooms) || input.bathrooms < 0 || input.bathrooms > 30) {
    errors.bathrooms = 'Bathrooms must be an integer between 0 and 30.';
  }
  const rera = input.reraId.trim();
  if (rera.length < 4 || rera.length > 64) {
    errors.reraId = 'Provide a valid RERA / Registration ID (4–64 chars).';
  }
  const desc = input.description.trim();
  if (desc.length < 10 || desc.length > 2000) {
    errors.description = 'Description must be between 10 and 2000 characters.';
  }
  const validHighlights = input.highlights
    .map((h) => h.trim())
    .filter((h) => h.length > 0 && h.length <= 80);
  if (validHighlights.length < 1 || validHighlights.length > 8) {
    errors.highlights = 'Provide 1 to 8 concise highlights (max 80 chars each).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export interface InquiryDraftInput {
  buyerName: string;
  buyerEmail: string;
  type: 'viewing' | 'offer';
  offerAmountINR?: number;
  preferredDate?: string;
  message: string;
}

export function validateInquiryInput(input: InquiryDraftInput): {
  valid: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};

  if (input.buyerName.trim().length < 2 || input.buyerName.trim().length > 120) {
    errors.buyerName = 'Enter your full name (2-120 characters).';
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(input.buyerEmail.trim()) || input.buyerEmail.trim().length > 180) {
    errors.buyerEmail = 'Enter a valid email address.';
  }
  if (input.type === 'offer') {
    if (!input.offerAmountINR || !Number.isFinite(input.offerAmountINR) || input.offerAmountINR <= 0) {
      errors.offerAmountINR = 'Enter a valid offer amount in INR.';
    }
  } else if (input.preferredDate && input.preferredDate.trim().length > 40) {
    errors.preferredDate = 'Preferred date is too long.';
  }
  const msg = input.message.trim();
  if (msg.length < 2 || msg.length > 1000) {
    errors.message = 'Message must be between 2 and 1000 characters.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function buildNotificationEmail(
  templateKey: NotificationTemplateKey,
  params: {
    recipientName: string;
    recipientEmail: string;
    propertyTitle?: string;
    state?: string;
    city?: string;
    amountINR?: number;
    preferredDate?: string;
    originUrl?: string;
  },
): EmailNotificationPreview {
  const baseUrl = (params.originUrl || 'https://app.nestiva.local').replace(/\/+$/, '');
  const propLabel = params.propertyTitle || 'Curated NESTIVA Property';
  const locLabel = [params.city, params.state || 'Gujarat'].filter(Boolean).join(', ');

  switch (templateKey) {
    case 'viewing_confirmation':
      return {
        templateKey,
        subject: `NESTIVA Viewing Confirmed — ${propLabel}`,
        recipientEmail: params.recipientEmail,
        preheader: `Your private walkthrough in ${locLabel} is logged with NESTIVA.`,
        bodyLines: [
          `Hello ${params.recipientName},`,
          `Your private viewing request for ${propLabel} (${locLabel}) has been registered with our advisory desk.`,
          params.preferredDate
            ? `Requested Slot: ${params.preferredDate}`
            : 'Our regional advisor will coordinate your preferred walkthrough slot shortly.',
          'You can track status updates anytime inside your NESTIVA Buyer Portal.',
        ],
        ctaLabel: 'Open Buyer Portal',
        ctaUrl: `${baseUrl}/dashboard`,
        brandFooter: 'NESTIVA Real Estate Marketplace · India',
      };
    case 'offer_received':
      return {
        templateKey,
        subject: `NESTIVA Purchase Offer Alert — ${propLabel}`,
        recipientEmail: params.recipientEmail,
        preheader: `A formal buyer offer has been submitted via NESTIVA.`,
        bodyLines: [
          `Hello ${params.recipientName},`,
          `A verified offer of ${params.amountINR ? formatINR(params.amountINR) : 'undisclosed value'} has been recorded for ${propLabel} (${locLabel}).`,
          'Review buyer credentials and respond directly inside your NESTIVA Seller & Agent Console.',
        ],
        ctaLabel: 'Review Offer in NESTIVA',
        ctaUrl: `${baseUrl}/dashboard`,
        brandFooter: 'NESTIVA Real Estate Marketplace · India',
      };
    case 'listing_approved':
      return {
        templateKey,
        subject: `NESTIVA Listing Published — ${propLabel}`,
        recipientEmail: params.recipientEmail,
        preheader: `Your property is now live on NESTIVA across India.`,
        bodyLines: [
          `Hello ${params.recipientName},`,
          `Our moderation team has verified the RERA details and published ${propLabel} (${locLabel}) to the NESTIVA marketplace.`,
          'Buyers across India can now discover, filter, schedule viewings, and submit formal offers.',
        ],
        ctaLabel: 'View Live Listings',
        ctaUrl: `${baseUrl}/buy`,
        brandFooter: 'NESTIVA Real Estate Marketplace · India',
      };
    case 'agent_verified':
      return {
        templateKey,
        subject: `NESTIVA Advisor Credentials Verified`,
        recipientEmail: params.recipientEmail,
        preheader: `Welcome to the verified NESTIVA advisor network.`,
        bodyLines: [
          `Hello ${params.recipientName},`,
          `Your RERA advisor profile has been verified by the NESTIVA Admin team for ${locLabel}.`,
          'You now appear in the public NESTIVA Advisors directory and can manage assigned client tours.',
        ],
        ctaLabel: 'Open Agent Workspace',
        ctaUrl: `${baseUrl}/dashboard`,
        brandFooter: 'NESTIVA Real Estate Marketplace · India',
      };
  }
}
