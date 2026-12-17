import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALLOWED_PROPERTY_TYPES,
  buildNotificationEmail,
  COMMERCIAL_INDUSTRIAL_PROPERTY_TYPES,
  DEFAULT_SEARCH_FILTERS,
  estimateMonthlyEMI,
  estimateStateStampDuty,
  filterProperties,
  formatArea,
  formatINR,
  formatINRVerbose,
  RESIDENTIAL_PROPERTY_TYPES,
  sanitizeId,
  sortProperties,
  validateBudgetRange,
  validateInquiryInput,
  validateListingInput,
} from './marketplace';
import { normalizeLocationKey, INDIA_STATES_AND_CITIES } from '../data/indiaLocations';
import type { PropertyListing, SearchFilters } from '../types/nestiva';

const SAMPLE_LISTINGS: PropertyListing[] = [
  {
    id: 'prop_ahm_1',
    title: 'Amaltas Courtyard Villa',
    state: 'Gujarat',
    city: 'Ahmedabad',
    locality: 'Sindhu Bhavan Road',
    intent: 'buy',
    propertyType: 'Villa',
    propertyCategory: 'residential',
    priceINR: 42_500_000,
    areaSqFt: 4800,
    bedrooms: 4,
    bathrooms: 5,
    reraId: 'PR/GJ/AHMEDABAD/00124/2026',
    status: 'published',
    featured: true,
    ownerId: 'seller_1',
    ownerName: 'Aarav Patel',
    imageKey: 'ahmedabad_pavilion',
    description: 'Architectural courtyard villa off Sindhu Bhavan Road.',
    highlights: ['Private Lap Pool', 'GujRERA Verified'],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'prop_mum_2',
    title: 'Worli Sea Face 3 BHK',
    state: 'Maharashtra',
    city: 'Mumbai',
    locality: 'Worli',
    intent: 'buy',
    propertyType: '3 BHK',
    propertyCategory: 'residential',
    priceINR: 82_000_000,
    areaSqFt: 2400,
    bedrooms: 3,
    bathrooms: 3,
    reraId: 'P51900041208',
    status: 'published',
    featured: false,
    ownerId: 'seller_2',
    ownerName: 'Meera Kulkarni',
    imageKey: 'surat_penthouse',
    description: 'Arabian sea view 3 BHK apartment in Worli.',
    highlights: ['Sea Frontage', 'MahaRERA Verified'],
    createdAt: '2026-03-01T00:00:00Z',
    updatedAt: '2026-03-01T00:00:00Z',
  },
  {
    id: 'prop_pun_3',
    title: 'Baner Studio Apartment',
    state: 'Maharashtra',
    city: 'Pune',
    locality: 'Baner',
    intent: 'buy',
    propertyType: 'Studio Apartment',
    propertyCategory: 'residential',
    priceINR: 5_200_000,
    areaSqFt: 620,
    bedrooms: 1,
    bathrooms: 1,
    reraId: 'P52100038910',
    status: 'published',
    featured: false,
    ownerId: 'seller_2',
    ownerName: 'Meera Kulkarni',
    imageKey: 'atrium_interior',
    description: 'Minimalist studio apartment in Baner high street.',
    highlights: ['Turnkey Furnished'],
    createdAt: '2026-02-01T00:00:00Z',
    updatedAt: '2026-02-01T00:00:00Z',
  },
  {
    id: 'prop_pending_4',
    title: 'Pending Hazira Godown',
    state: 'Gujarat',
    city: 'Surat',
    locality: 'Hazira',
    intent: 'buy',
    propertyType: 'Godown',
    propertyCategory: 'commercial_industrial',
    priceINR: 18_000_000,
    areaSqFt: 9400,
    bedrooms: 0,
    bathrooms: 2,
    reraId: 'GIDC/SRT/2026/01',
    status: 'pending_review',
    featured: false,
    ownerId: 'seller_1',
    ownerName: 'Aarav Patel',
    imageKey: 'vadodara_estate',
    description: 'Logistics godown near Hazira port.',
    highlights: ['4 Loading Docks'],
    createdAt: '2026-04-01T00:00:00Z',
    updatedAt: '2026-04-01T00:00:00Z',
  },
];

test('Property taxonomy contains exact 16 Residential + 7 Commercial/Industrial types', () => {
  assert.equal(RESIDENTIAL_PROPERTY_TYPES.length, 16);
  assert.equal(COMMERCIAL_INDUSTRIAL_PROPERTY_TYPES.length, 7);
  assert.equal(ALLOWED_PROPERTY_TYPES.length, 23);
  assert.ok(ALLOWED_PROPERTY_TYPES.includes('5+ BHK'));
  assert.ok(ALLOWED_PROPERTY_TYPES.includes('Godown'));
  assert.ok(ALLOWED_PROPERTY_TYPES.includes('Industrial Plot'));
  assert.equal((ALLOWED_PROPERTY_TYPES as readonly string[]).includes('Castle'), false);
});

test('India locations seed includes all 36 States & Union Territories with duplicate-safe normalization', () => {
  assert.equal(INDIA_STATES_AND_CITIES.length, 36);
  assert.equal(normalizeLocationKey('  Gujarat  '), normalizeLocationKey('gujarat'));
  assert.equal(normalizeLocationKey('New   Delhi'), 'new delhi');
});

test('formatINR and formatINRVerbose format Crores, Lakhs, and custom high values cleanly', () => {
  assert.equal(formatINR(500_000, 'buy'), '₹5 L');
  assert.equal(formatINR(2_500_000, 'buy'), '₹25 L');
  assert.equal(formatINR(5_000_000, 'buy'), '₹50 L');
  assert.equal(formatINR(10_000_000, 'buy'), '₹1 Cr');
  assert.equal(formatINR(50_000_000, 'buy'), '₹5 Cr');
  assert.equal(formatINR(165_000, 'lease'), '₹1.65 L / mo');
  assert.equal(formatINRVerbose(2_500_000), '₹25 Lakh');
  assert.equal(formatINRVerbose(50_000_000), '₹5 Crore');
});

test('validateBudgetRange catches min > max and permits noFixedBudget', () => {
  assert.equal(validateBudgetRange(5_000_000, 10_000_000, false).valid, true);
  assert.equal(validateBudgetRange(null, 50_000_000, false).valid, true);
  const invalid = validateBudgetRange(20_000_000, 10_000_000, false);
  assert.equal(invalid.valid, false);
  assert.ok(invalid.error?.includes('Minimum budget'));
  assert.equal(validateBudgetRange(20_000_000, 10_000_000, true).valid, true);
});

test('formatArea, EMI and state stamp duty compute accurate figures', () => {
  assert.equal(formatArea(4800), '4,800 sq. ft.');
  const emi = estimateMonthlyEMI(10_000_000, 20, 8.65, 20);
  assert.ok(emi > 68_000 && emi < 73_000);
  const gjDuty = estimateStateStampDuty(10_000_000, 'Gujarat');
  assert.equal(gjDuty.stampDutyINR, 490_000);
  const mhDuty = estimateStateStampDuty(10_000_000, 'Maharashtra');
  assert.equal(mhDuty.stampDutyINR, 600_000);
});

test('filterProperties handles Pan-India multi-state, multi-city, custom budget, and noFixedBudget', () => {
  const mhOnly = filterProperties(SAMPLE_LISTINGS, {
    ...DEFAULT_SEARCH_FILTERS,
    state: 'Maharashtra',
  });
  assert.equal(mhOnly.length, 2);

  const customBudget = filterProperties(SAMPLE_LISTINGS, {
    ...DEFAULT_SEARCH_FILTERS,
    minPriceINR: 4_000_000,
    maxPriceINR: 50_000_000,
  });
  assert.equal(customBudget.length, 2);
  assert.ok(customBudget.every((p) => p.priceINR >= 4_000_000 && p.priceINR <= 50_000_000));

  const ignoreBudgetWhenNoFixed = filterProperties(SAMPLE_LISTINGS, {
    ...DEFAULT_SEARCH_FILTERS,
    minPriceINR: 5_000_000,
    maxPriceINR: 6_000_000,
    noFixedBudget: true,
  });
  assert.equal(ignoreBudgetWhenNoFixed.length, 3);

  const multiType = filterProperties(SAMPLE_LISTINGS, {
    ...DEFAULT_SEARCH_FILTERS,
    propertyTypes: ['Villa', 'Studio Apartment'],
  });
  assert.equal(multiType.length, 2);
});

test('sortProperties implements all 9 sort options accurately', () => {
  const pub = SAMPLE_LISTINGS.filter((p) => p.status === 'published');
  assert.deepEqual(
    sortProperties(pub, 'price_asc').map((p) => p.id),
    ['prop_pun_3', 'prop_ahm_1', 'prop_mum_2'],
  );
  assert.deepEqual(
    sortProperties(pub, 'price_desc').map((p) => p.id),
    ['prop_mum_2', 'prop_ahm_1', 'prop_pun_3'],
  );
  assert.deepEqual(
    sortProperties(pub, 'latest').map((p) => p.id),
    ['prop_mum_2', 'prop_pun_3', 'prop_ahm_1'],
  );
  assert.deepEqual(
    sortProperties(pub, 'oldest').map((p) => p.id),
    ['prop_ahm_1', 'prop_pun_3', 'prop_mum_2'],
  );
  assert.equal(sortProperties(pub, 'state_asc')[0].state, 'Gujarat');
  assert.equal(sortProperties(pub, 'state_desc')[0].state, 'Maharashtra');
  assert.equal(sortProperties(pub, 'city_asc')[0].city, 'Ahmedabad');
  assert.equal(sortProperties(pub, 'city_desc')[0].city, 'Pune');
  assert.equal(sortProperties(pub, 'relevance')[0].featured, true);
});

test('validateListingInput supports Pan-India locations and all 23 property types', () => {
  const good = validateListingInput({
    title: 'Worli Sea-View Penthouse',
    state: 'Maharashtra',
    city: 'Mumbai',
    locality: 'Worli',
    intent: 'buy',
    propertyType: 'Industrial Plot',
    priceINR: 34_000_000,
    areaSqFt: 4200,
    bedrooms: 0,
    bathrooms: 0,
    reraId: 'P51900041208',
    description: 'Clear NA industrial plot near Mumbai port corridor.',
    highlights: ['Clear Title', 'Highway Access'],
  });
  assert.equal(good.valid, true);

  const bad = validateListingInput({
    title: 'No',
    state: '',
    city: '',
    locality: '',
    intent: 'swap',
    propertyType: 'Castle',
    priceINR: -100,
    areaSqFt: 0,
    bedrooms: 45,
    bathrooms: -1,
    reraId: '12',
    description: 'short',
    highlights: [],
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.state);
  assert.ok(bad.errors.propertyType);
});

test('validateInquiryInput, sanitizeId, and buildNotificationEmail maintain NESTIVA invariants', () => {
  const invalidOffer = validateInquiryInput({
    buyerName: 'Riya Shah',
    buyerEmail: 'bad-email',
    type: 'offer',
    offerAmountINR: 0,
    message: 'Interested',
  });
  assert.equal(invalidOffer.valid, false);
  assert.match(sanitizeId('Mumbai Villa #1'), /^[a-zA-Z0-9_-]+$/);

  const email = buildNotificationEmail('viewing_confirmation', {
    recipientName: 'Karan Mehta',
    recipientEmail: 'karan@example.com',
    propertyTitle: 'Amaltas Courtyard Villa',
    state: 'Gujarat',
    city: 'Ahmedabad',
    preferredDate: '2026-12-22',
    originUrl: 'https://portal.example-nestiva.in',
  });
  const combined = `${email.subject} ${email.preheader} ${email.bodyLines.join(' ')} ${email.brandFooter}`;
  assert.ok(combined.includes('NESTIVA'));
  assert.equal(/urbansetu/i.test(combined), false);
});

test('SearchFilters contract keeps backward compatibility with helper usage', () => {
  const f: SearchFilters = { ...DEFAULT_SEARCH_FILTERS, noFixedBudget: true };
  assert.equal(f.state, 'All India');
});
