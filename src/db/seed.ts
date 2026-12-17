import { count } from 'drizzle-orm';
import { db } from './index.ts';
import {
  agents,
  auditLogs,
  cities,
  inquiries,
  properties,
  propertyTypes,
  states,
  users,
} from './schema.ts';
import { INDIA_STATES_AND_CITIES, normalizeLocationKey } from '../data/indiaLocations.ts';
import {
  inferPropertyCategory,
  PROPERTY_TYPE_SEEDS,
} from '../data/propertyTypesSeed.ts';
import type { PropertySpecs } from '../types/nestiva.ts';

let seedPromise: Promise<void> | null = null;
let seedCompleted = false;

interface SeedPropertyRow {
  slug: string;
  title: string;
  state: string;
  city: string;
  locality: string;
  pincode: string;
  intent: 'buy' | 'lease';
  propertyType: string;
  priceInr: number;
  areaSqFt: number;
  plotAreaSqFt?: number;
  bedrooms: number;
  bathrooms: number;
  bhkLabel?: string;
  facing: string;
  possession: string;
  furnishing?: string;
  floorInfo?: string;
  specs: PropertySpecs;
  reraId: string;
  status: 'published' | 'pending_review';
  featured: boolean;
  tag: string;
  ownerUid: string;
  ownerName: string;
  agentUid?: string;
  imageKey: string;
  description: string;
  highlights: string[];
}

const INITIAL_PROPERTIES: SeedPropertyRow[] = [
  {
    slug: 'nest_ahm_amaltas',
    title: 'Amaltas Courtyard Pavilion',
    state: 'Gujarat',
    city: 'Ahmedabad',
    locality: 'Sindhu Bhavan Road',
    pincode: '380054',
    intent: 'buy',
    propertyType: 'Villa',
    priceInr: 48_500_000,
    areaSqFt: 5400,
    plotAreaSqFt: 7200,
    bedrooms: 4,
    bathrooms: 5,
    bhkLabel: '4 BHK',
    facing: 'East Facing',
    possession: 'Ready to Move',
    furnishing: 'Semi-Furnished',
    floorInfo: 'G + 1 Floors',
    specs: {
      furnishing: 'Semi-Furnished',
      floorInfo: 'G + 1 Floors',
      plotAreaSqFt: 7200,
      parkingSpaces: 4,
      balconies: 3,
      boundaryWall: true,
    },
    reraId: 'PR/GJ/AHMEDABAD/00418/2026',
    status: 'published',
    featured: true,
    tag: 'For Sale',
    ownerUid: 'demo_seller_1',
    ownerName: 'Siddharth Jhaveri',
    agentUid: 'agent_ahm_1',
    imageKey: 'ahmedabad_pavilion',
    description:
      'Set back from Sindhu Bhavan Road behind mature frangipani trees, Amaltas Courtyard Pavilion pairs raw Dholpur travertine walls with floor-to-ceiling bronze glazing and a private 42-foot reflection pool.',
    highlights: [
      'Private 42 ft reflection pool',
      'GujRERA title verified',
      'Double-height teakwood atrium',
      '4-car shaded portico',
    ],
  },
  {
    slug: 'nest_srt_tapi_sky',
    title: 'Tapi Horizon Sky Penthouse',
    state: 'Gujarat',
    city: 'Surat',
    locality: 'Vesu Riverfront',
    pincode: '395007',
    intent: 'buy',
    propertyType: 'Penthouse',
    priceInr: 36_000_000,
    areaSqFt: 4150,
    bedrooms: 4,
    bathrooms: 4,
    bhkLabel: '4 BHK',
    facing: 'North-West',
    possession: 'Ready to Move',
    furnishing: 'Fully Furnished',
    floorInfo: '22nd Floor of 22',
    specs: {
      furnishing: 'Fully Furnished',
      floorInfo: '22nd Floor of 22',
      balconies: 4,
      parkingSpaces: 3,
    },
    reraId: 'PR/GJ/SURAT/00792/2026',
    status: 'published',
    featured: true,
    tag: 'New',
    ownerUid: 'demo_seller_2',
    ownerName: 'Nandini Zaveri',
    agentUid: 'agent_srt_1',
    imageKey: 'surat_penthouse',
    description:
      'Crowning the 22nd floor above the Vesu promenade, this full-floor penthouse frames unobstructed sunset views over the Tapi river with a 1,100 sq. ft. wrap-around timber deck.',
    highlights: [
      '1,100 sq. ft. sunset sky deck',
      'Private elevator foyer',
      'Smart climate automation',
      '2 EV charging bays',
    ],
  },
  {
    slug: 'nest_vad_alkapuri',
    title: 'Banyan Verandah Bungalow',
    state: 'Gujarat',
    city: 'Vadodara',
    locality: 'Alkapuri',
    pincode: '390007',
    intent: 'buy',
    propertyType: 'Bungalow',
    priceInr: 32_500_000,
    areaSqFt: 4600,
    plotAreaSqFt: 8200,
    bedrooms: 4,
    bathrooms: 5,
    bhkLabel: '4 BHK',
    facing: 'North Facing',
    possession: 'Ready to Move',
    furnishing: 'Semi-Furnished',
    floorInfo: 'G + 1 Floors',
    specs: {
      furnishing: 'Semi-Furnished',
      floorInfo: 'G + 1 Floors',
      plotAreaSqFt: 8200,
      parkingSpaces: 3,
      boundaryWall: true,
    },
    reraId: 'PR/GJ/VADODARA/00311/2026',
    status: 'published',
    featured: true,
    tag: 'For Sale',
    ownerUid: 'demo_seller_1',
    ownerName: 'Siddharth Jhaveri',
    agentUid: 'agent_vad_1',
    imageKey: 'vadodara_estate',
    description:
      'An understated lime-plaster and Burma teak bungalow nestled inside a quiet Alkapuri enclave, designed around passive cross-ventilation and wide shaded verandahs.',
    highlights: [
      '8,200 sq. ft. landscaped plot',
      'Burma teak louvers & verandahs',
      'Rainwater harvesting courtyard',
      'Staff quarters & study wing',
    ],
  },
  {
    slug: 'nest_gnd_gift_cantilever',
    title: 'Sabarmati Cantilever 4 BHK',
    state: 'Gujarat',
    city: 'Gandhinagar',
    locality: 'GIFT City Corridor',
    pincode: '382355',
    intent: 'buy',
    propertyType: '4 BHK',
    priceInr: 29_000_000,
    areaSqFt: 3850,
    bedrooms: 4,
    bathrooms: 4,
    bhkLabel: '4 BHK',
    facing: 'East Facing',
    possession: 'Possession Q1 2027',
    furnishing: 'Unfurnished',
    floorInfo: '14th Floor of 18',
    specs: {
      furnishing: 'Unfurnished',
      floorInfo: '14th Floor of 18',
      balconies: 3,
      parkingSpaces: 2,
    },
    reraId: 'PR/GJ/GANDHINAGAR/00544/2026',
    status: 'published',
    featured: false,
    tag: 'For Sale',
    ownerUid: 'demo_seller_2',
    ownerName: 'Nandini Zaveri',
    agentUid: 'agent_ahm_1',
    imageKey: 'gandhinagar_villa',
    description:
      'Expansive 4 BHK sky residence five minutes from GIFT City financial towers with dual-aspect terraces overlooking Sabarmati riverfront greens.',
    highlights: [
      '5 min from GIFT City IFSC',
      'Dual-aspect corner terrace',
      'Solar roof ready',
      'Clubhouse & lap pool access',
    ],
  },
  {
    slug: 'nest_ahm_bopal_duplex',
    title: 'Shantigram Forest Atrium Duplex',
    state: 'Gujarat',
    city: 'Ahmedabad',
    locality: 'Ambli-Bopal Road',
    pincode: '380058',
    intent: 'lease',
    propertyType: 'Duplex',
    priceInr: 185_000,
    areaSqFt: 3400,
    bedrooms: 4,
    bathrooms: 4,
    bhkLabel: '4 BHK',
    facing: 'South-East',
    possession: 'Immediate Lease',
    furnishing: 'Fully Furnished',
    floorInfo: '9th & 10th Floor',
    specs: {
      furnishing: 'Fully Furnished',
      floorInfo: '9th & 10th Floor',
      balconies: 2,
      parkingSpaces: 2,
    },
    reraId: 'PR/GJ/AHMEDABAD/00602/2026',
    status: 'published',
    featured: false,
    tag: 'For Lease',
    ownerUid: 'demo_seller_1',
    ownerName: 'Siddharth Jhaveri',
    agentUid: 'agent_ahm_1',
    imageKey: 'atrium_interior',
    description:
      'Fully furnished executive duplex residence with double-height living atrium overlooking private botanical greens along Ambli-Bopal Road.',
    highlights: [
      'Double-height stone hearth',
      'Curated oak & linen interiors',
      'Corporate lease friendly',
      '24-hour gated security',
    ],
  },
  {
    slug: 'nest_raj_kalawad_commercial',
    title: 'Saurashtra Ridge Commercial Office',
    state: 'Gujarat',
    city: 'Rajkot',
    locality: 'Kalawad Road',
    pincode: '360005',
    intent: 'buy',
    propertyType: 'Commercial Office',
    priceInr: 24_000_000,
    areaSqFt: 6200,
    bedrooms: 0,
    bathrooms: 4,
    facing: 'Main Road Corner',
    possession: 'Immediate Transfer',
    furnishing: 'Fully Furnished',
    floorInfo: '3rd & 4th Floor Wing',
    specs: {
      furnishing: 'Fully Furnished',
      floorInfo: '3rd & 4th Floor Wing',
      workstations: 48,
      cabins: 6,
      washrooms: 4,
      parkingSpaces: 10,
    },
    reraId: 'PR/GJ/RAJKOT/00189/2026',
    status: 'published',
    featured: false,
    tag: 'Commercial',
    ownerUid: 'demo_seller_2',
    ownerName: 'Nandini Zaveri',
    agentUid: 'agent_vad_1',
    imageKey: 'hero_villa',
    description:
      'Prime corner commercial office suite on Kalawad Road, configured with 48 workstations, 6 executive cabins, and dedicated visitor parking.',
    highlights: [
      '48 modular workstations',
      '60-ft corner frontage',
      '100% DG power backup',
      'Dedicated visitor parking',
    ],
  },
  {
    slug: 'nest_mum_worli_apartment',
    title: 'Worli Sea-View 3 BHK Apartment',
    state: 'Maharashtra',
    city: 'Mumbai',
    locality: 'Worli Sea Face',
    pincode: '400018',
    intent: 'buy',
    propertyType: '3 BHK',
    priceInr: 82_000_000,
    areaSqFt: 2480,
    bedrooms: 3,
    bathrooms: 3,
    bhkLabel: '3 BHK',
    facing: 'West Facing',
    possession: 'Ready to Move',
    furnishing: 'Semi-Furnished',
    floorInfo: '29th Floor of 44',
    specs: {
      furnishing: 'Semi-Furnished',
      floorInfo: '29th Floor of 44',
      balconies: 2,
      parkingSpaces: 2,
    },
    reraId: 'P51900041208',
    status: 'published',
    featured: true,
    tag: 'For Sale',
    ownerUid: 'demo_seller_2',
    ownerName: 'Nandini Zaveri',
    agentUid: 'agent_mum_1',
    imageKey: 'surat_penthouse',
    description:
      'Direct Arabian Sea panorama from a high-floor 3 BHK residence in Worli with acoustic double glazing and private sky lounge access.',
    highlights: [
      'Unobstructed sea frontage',
      'MahaRERA verified title',
      'Private resident club',
      'Coastal Road 3-min access',
    ],
  },
  {
    slug: 'nest_pun_baner_studio',
    title: 'Baner Minimalist Studio Apartment',
    state: 'Maharashtra',
    city: 'Pune',
    locality: 'Baner High Street',
    pincode: '411045',
    intent: 'buy',
    propertyType: 'Studio Apartment',
    priceInr: 5_200_000,
    areaSqFt: 620,
    bedrooms: 1,
    bathrooms: 1,
    bhkLabel: '1 BHK',
    facing: 'North-East',
    possession: 'Ready to Move',
    furnishing: 'Fully Furnished',
    floorInfo: '6th Floor of 12',
    specs: {
      furnishing: 'Fully Furnished',
      floorInfo: '6th Floor of 12',
      balconies: 1,
      parkingSpaces: 1,
    },
    reraId: 'P52100038910',
    status: 'published',
    featured: false,
    tag: 'Under ₹60 L',
    ownerUid: 'demo_seller_1',
    ownerName: 'Siddharth Jhaveri',
    agentUid: 'agent_mum_1',
    imageKey: 'atrium_interior',
    description:
      'Walkable lock-and-leave studio apartment near Baner tech corridors with bespoke birch millwork and high rental yield potential.',
    highlights: [
      'Turnkey furnished interior',
      'High rental demand corridor',
      'MahaRERA approved',
      'Covered stilt parking',
    ],
  },
  {
    slug: 'nest_blr_indiranagar_2bhk',
    title: 'Indiranagar Canopy 2 BHK Flat',
    state: 'Karnataka',
    city: 'Bengaluru',
    locality: 'HAL 2nd Stage',
    pincode: '560008',
    intent: 'buy',
    propertyType: '2 BHK',
    priceInr: 18_500_000,
    areaSqFt: 1480,
    bedrooms: 2,
    bathrooms: 2,
    bhkLabel: '2 BHK',
    facing: 'East Facing',
    possession: 'Ready to Move',
    furnishing: 'Semi-Furnished',
    floorInfo: '4th Floor of 5',
    specs: {
      furnishing: 'Semi-Furnished',
      floorInfo: '4th Floor of 5',
      balconies: 2,
      parkingSpaces: 1,
    },
    reraId: 'PRM/KA/RERA/1251/446',
    status: 'published',
    featured: false,
    tag: 'Verified',
    ownerUid: 'demo_seller_1',
    ownerName: 'Siddharth Jhaveri',
    agentUid: 'agent_blr_1',
    imageKey: 'ahmedabad_pavilion',
    description:
      'Tree-lined 2 BHK boutique flat steps from 100 Feet Road Indiranagar, offering cross-ventilated rooms and terrazzo flooring.',
    highlights: [
      '400m from Indiranagar Metro',
      'Low-density 10-home block',
      'Rainwater & solar backup',
      'Clear Khata & OC',
    ],
  },
  {
    slug: 'nest_del_vasant_house',
    title: 'Vasant Vihar Independent House',
    state: 'Delhi (NCT)',
    city: 'New Delhi',
    locality: 'Vasant Vihar Block C',
    pincode: '110057',
    intent: 'buy',
    propertyType: 'Independent House',
    priceInr: 145_000_000,
    areaSqFt: 6800,
    plotAreaSqFt: 5400,
    bedrooms: 5,
    bathrooms: 6,
    bhkLabel: '5+ BHK',
    facing: 'Park Facing',
    possession: 'Freehold Ready',
    furnishing: 'Semi-Furnished',
    floorInfo: 'Stilt + 3 Levels',
    specs: {
      furnishing: 'Semi-Furnished',
      floorInfo: 'Stilt + 3 Levels',
      plotAreaSqFt: 5400,
      parkingSpaces: 5,
      boundaryWall: true,
    },
    reraId: 'DLRERA2026P0014',
    status: 'published',
    featured: true,
    tag: 'Freehold',
    ownerUid: 'demo_seller_2',
    ownerName: 'Nandini Zaveri',
    agentUid: 'agent_mum_1',
    imageKey: 'vadodara_estate',
    description:
      'Park-facing freehold independent residence in Vasant Vihar featuring private elevator shaft, landscaped terrace garden, and 5-car stilt bay.',
    highlights: [
      '600 sq. yd. freehold plot',
      'Direct neighbourhood park view',
      'Private Mitsubishi lift',
      'Clear MCD completion cert',
    ],
  },
  {
    slug: 'nest_hyd_jubilee_5bhk',
    title: 'Jubilee Hills Horizon 5+ BHK Estate',
    state: 'Telangana',
    city: 'Hyderabad',
    locality: 'Road No. 45, Jubilee Hills',
    pincode: '500033',
    intent: 'buy',
    propertyType: '5+ BHK',
    priceInr: 95_000_000,
    areaSqFt: 7400,
    plotAreaSqFt: 6000,
    bedrooms: 6,
    bathrooms: 7,
    bhkLabel: '5+ BHK',
    facing: 'East Facing',
    possession: 'Ready to Move',
    furnishing: 'Fully Furnished',
    floorInfo: 'Triplex Villa',
    specs: {
      furnishing: 'Fully Furnished',
      floorInfo: 'Triplex Villa',
      plotAreaSqFt: 6000,
      parkingSpaces: 4,
      boundaryWall: true,
    },
    reraId: 'P02400007812',
    status: 'published',
    featured: false,
    tag: 'Flagship',
    ownerUid: 'demo_seller_2',
    ownerName: 'Nandini Zaveri',
    agentUid: 'agent_blr_1',
    imageKey: 'hero_villa',
    description:
      'Elevated granite-and-teak triplex estate on Road No. 45 with home cinema, heated plunge pool, and solar net metering.',
    highlights: [
      '6 en-suite bedrooms',
      'Private home theater',
      'TSRERA verified',
      'Heated plunge pool',
    ],
  },
  {
    slug: 'nest_raj_udaipur_farmhouse',
    title: 'Aravalli Mist Organic Farmhouse',
    state: 'Rajasthan',
    city: 'Udaipur',
    locality: 'Badi Lake Valley',
    pincode: '313011',
    intent: 'buy',
    propertyType: 'Farmhouse',
    priceInr: 26_500_000,
    areaSqFt: 3200,
    plotAreaSqFt: 28000,
    bedrooms: 3,
    bathrooms: 4,
    bhkLabel: '3 BHK',
    facing: 'East Facing',
    possession: 'Immediate Transfer',
    furnishing: 'Fully Furnished',
    floorInfo: 'Single Storey Courtyard',
    specs: {
      furnishing: 'Fully Furnished',
      plotAreaSqFt: 28000,
      waterSource: '2 Borewells + Rainwater Tank',
      boundaryWall: true,
      parkingSpaces: 4,
    },
    reraId: 'RAJ/P/2026/00298',
    status: 'published',
    featured: false,
    tag: 'Retreat',
    ownerUid: 'demo_seller_1',
    ownerName: 'Siddharth Jhaveri',
    agentUid: 'agent_vad_1',
    imageKey: 'gandhinagar_villa',
    description:
      'Stone-masonry weekend farmhouse overlooking the Aravalli foothills near Badi Lake, complete with mango orchard and shaded verandah.',
    highlights: [
      '28,000 sq. ft. walled estate',
      'Natural sandstone construction',
      'Mature mango & chikoo trees',
      'Clear 90B conversion',
    ],
  },
  {
    slug: 'nest_ahm_sanand_resplot',
    title: 'Sanand Golf Corridor Residential Plot',
    state: 'Gujarat',
    city: 'Ahmedabad',
    locality: 'Sanand-Nalsarovar Road',
    pincode: '382110',
    intent: 'buy',
    propertyType: 'Residential Plot',
    priceInr: 7_800_000,
    areaSqFt: 4500,
    plotAreaSqFt: 4500,
    bedrooms: 0,
    bathrooms: 0,
    facing: 'North-East Corner',
    possession: 'Immediate Registry',
    specs: {
      plotAreaSqFt: 4500,
      frontageFt: 60,
      roadWidthFt: 40,
      boundaryWall: true,
      zoning: 'Residential NA-NOC',
    },
    reraId: 'PR/GJ/AHMEDABAD/01105/2026',
    status: 'published',
    featured: false,
    tag: 'NA Plot',
    ownerUid: 'demo_seller_1',
    ownerName: 'Siddharth Jhaveri',
    agentUid: 'agent_ahm_1',
    imageKey: 'vadodara_estate',
    description:
      'Level corner residential NA plot inside a gated low-density plotted community near Sanand Golf Club with underground utilities.',
    highlights: [
      'Clear NA & Title Plan',
      '40 ft internal concrete road',
      'Gated 24x7 security',
      'Clubhouse membership included',
    ],
  },
  {
    slug: 'nest_srt_hazira_factory',
    title: 'Hazira Logistics Park Factory & Godown',
    state: 'Gujarat',
    city: 'Surat',
    locality: 'Hazira Industrial Corridor',
    pincode: '394270',
    intent: 'buy',
    propertyType: 'Factory',
    priceInr: 68_000_000,
    areaSqFt: 24000,
    plotAreaSqFt: 38000,
    bedrooms: 0,
    bathrooms: 6,
    facing: 'Highway Touch',
    possession: 'Ready for Operations',
    specs: {
      plotAreaSqFt: 38000,
      ceilingHeightFt: 32,
      powerLoadKva: 350,
      loadingDocks: 4,
      roadWidthFt: 80,
      zoning: 'GIDC Red/Orange Permitted',
    },
    reraId: 'GIDC/SRT/IND/2026/884',
    status: 'published',
    featured: false,
    tag: 'Industrial',
    ownerUid: 'demo_seller_2',
    ownerName: 'Nandini Zaveri',
    agentUid: 'agent_srt_1',
    imageKey: 'hero_villa',
    description:
      'PEB clear-span manufacturing and warehousing facility 8 km from Hazira Port featuring 32-ft eaves height, 350 kVA substation, and 4 dock levelers.',
    highlights: [
      '32 ft clear eaves height',
      '350 kVA HT connection',
      '4 hydraulic dock levelers',
      '80 ft container-grade road',
    ],
  },
  {
    slug: 'nest_ahm_bavla_indplot',
    title: 'Bavla Expressway Industrial Plot',
    state: 'Gujarat',
    city: 'Ahmedabad',
    locality: 'Bavla-Bagodara NH-47',
    pincode: '382220',
    intent: 'buy',
    propertyType: 'Industrial Plot',
    priceInr: 42_000_000,
    areaSqFt: 45000,
    plotAreaSqFt: 45000,
    bedrooms: 0,
    bathrooms: 0,
    facing: 'NH-47 Frontage',
    possession: 'Immediate Transfer',
    specs: {
      plotAreaSqFt: 45000,
      frontageFt: 180,
      roadWidthFt: 100,
      boundaryWall: true,
      zoning: 'Non-Polluting Industrial NA',
    },
    reraId: 'NA/IND/AHM/2026/312',
    status: 'published',
    featured: false,
    tag: 'Industrial Plot',
    ownerUid: 'demo_seller_1',
    ownerName: 'Siddharth Jhaveri',
    agentUid: 'agent_ahm_1',
    imageKey: 'gandhinagar_villa',
    description:
      'Direct NH-47 industrial land parcel leveled and fenced with compound wall, suited for assembly plants, cold storage, or logistics hubs.',
    highlights: [
      '180 ft highway frontage',
      '3-phase power line at gate',
      'Clear Industrial NA',
      'Heavy trailer turning radius',
    ],
  },
  {
    slug: 'nest_ahm_cgd_shop',
    title: 'CG Road High-Street Retail Shop',
    state: 'Gujarat',
    city: 'Ahmedabad',
    locality: 'Navrangpura CG Road',
    pincode: '380009',
    intent: 'lease',
    propertyType: 'Shop',
    priceInr: 145_000,
    areaSqFt: 1250,
    bedrooms: 0,
    bathrooms: 1,
    facing: 'Ground Floor Main Road',
    possession: 'Immediate Lease',
    furnishing: 'Unfurnished',
    floorInfo: 'Ground Floor',
    specs: {
      furnishing: 'Unfurnished',
      floorInfo: 'Ground Floor',
      frontageFt: 28,
      washrooms: 1,
      parkingSpaces: 2,
    },
    reraId: 'PR/GJ/AHMEDABAD/00511/2026',
    status: 'published',
    featured: false,
    tag: 'Retail',
    ownerUid: 'demo_seller_2',
    ownerName: 'Nandini Zaveri',
    agentUid: 'agent_ahm_1',
    imageKey: 'atrium_interior',
    description:
      'High-visibility 28-ft glass frontage ground-floor retail shop in the heart of CG Road, ideal for flagship boutiques, optics, or wealth advisory.',
    highlights: [
      '28 ft double-glass facade',
      '14 ft floor-to-ceiling height',
      'Dedicated water & AC ducting',
      'Prime footfall zone',
    ],
  },
  {
    slug: 'nest_vad_manjalpur_1bhk',
    title: 'Manjalpur Courtyard 1 BHK Flat',
    state: 'Gujarat',
    city: 'Vadodara',
    locality: 'Manjalpur',
    pincode: '390011',
    intent: 'buy',
    propertyType: '1 BHK',
    priceInr: 2_850_000,
    areaSqFt: 740,
    bedrooms: 1,
    bathrooms: 1,
    bhkLabel: '1 BHK',
    facing: 'East Facing',
    possession: 'Ready to Move',
    furnishing: 'Semi-Furnished',
    floorInfo: '3rd Floor of 7',
    specs: {
      furnishing: 'Semi-Furnished',
      floorInfo: '3rd Floor of 7',
      balconies: 1,
      parkingSpaces: 1,
    },
    reraId: 'PR/GJ/VADODARA/00704/2026',
    status: 'published',
    featured: false,
    tag: 'Under ₹30 L',
    ownerUid: 'demo_seller_1',
    ownerName: 'Siddharth Jhaveri',
    agentUid: 'agent_vad_1',
    imageKey: 'ahmedabad_pavilion',
    description:
      'Bright, Vastu-aligned 1 BHK home in Manjalpur with modular kitchen, lift access, and serene garden views.',
    highlights: [
      'Ready OC & BU permission',
      'Modular kitchen installed',
      'Reserved covered parking',
      '5 min to railway junction',
    ],
  },
  {
    slug: 'nest_ahm_pending_sample',
    title: 'South Bopal Row House Residence',
    state: 'Gujarat',
    city: 'Ahmedabad',
    locality: 'South Bopal',
    pincode: '380058',
    intent: 'buy',
    propertyType: 'Row House',
    priceInr: 16_500_000,
    areaSqFt: 2450,
    plotAreaSqFt: 1900,
    bedrooms: 3,
    bathrooms: 3,
    bhkLabel: '3 BHK',
    facing: 'West Facing',
    possession: 'Ready to Move',
    furnishing: 'Semi-Furnished',
    floorInfo: 'G + 1 Row House',
    specs: {
      furnishing: 'Semi-Furnished',
      floorInfo: 'G + 1 Row House',
      plotAreaSqFt: 1900,
      parkingSpaces: 2,
    },
    reraId: 'PR/GJ/AHMEDABAD/00914/2026',
    status: 'pending_review',
    featured: false,
    tag: 'Pending Review',
    ownerUid: 'demo_seller_1',
    ownerName: 'Siddharth Jhaveri',
    agentUid: 'agent_ahm_1',
    imageKey: 'ahmedabad_pavilion',
    description:
      'Corner row house residence awaiting NESTIVA RERA document verification prior to public marketplace publication.',
    highlights: ['Private wrap terrace', 'Vastu compliant floorplan'],
  },
];

async function runSeed(): Promise<void> {
  try {
    // 1. Seed the exact 23 Property Types if missing
    const [{ value: typeCount }] = await db.select({ value: count() }).from(propertyTypes);
    if (Number(typeCount) === 0) {
      await db
        .insert(propertyTypes)
        .values(
          PROPERTY_TYPE_SEEDS.map((pt) => ({
            name: pt.name,
            slug: pt.slug,
            category: pt.category,
            fieldProfile: pt.fieldProfile,
            defaultBedrooms: pt.defaultBedrooms,
            isActive: true,
            sortOrder: pt.sortOrder,
          })),
        )
        .onConflictDoNothing();
    }

    // 2. Seed all 36 Indian States & Union Territories + Cities
    const [{ value: stateCount }] = await db.select({ value: count() }).from(states);
    if (Number(stateCount) === 0) {
      await db
        .insert(states)
        .values(
          INDIA_STATES_AND_CITIES.map((s) => ({
            name: s.name,
            normalizedName: normalizeLocationKey(s.name),
            code: s.code,
            type: s.type,
            isActive: true,
            isCustom: false,
          })),
        )
        .onConflictDoNothing();

      const allStates = await db.select().from(states);
      const stateIdByName = new Map(allStates.map((s) => [s.normalizedName, s.id]));

      const cityRows: {
        stateId: number;
        stateName: string;
        name: string;
        normalizedKey: string;
        isActive: boolean;
        isCustom: boolean;
      }[] = [];

      for (const s of INDIA_STATES_AND_CITIES) {
        const sid = stateIdByName.get(normalizeLocationKey(s.name));
        if (!sid) continue;
        for (const c of s.cities) {
          cityRows.push({
            stateId: sid,
            stateName: s.name,
            name: c,
            normalizedKey: `${normalizeLocationKey(s.name)}::${normalizeLocationKey(c)}`,
            isActive: true,
            isCustom: false,
          });
        }
      }

      if (cityRows.length > 0) {
        await db.insert(cities).values(cityRows).onConflictDoNothing();
      }
    }

    // 3. Seed core users & Super Admin bootstrap
    const [{ value: userCount }] = await db.select({ value: count() }).from(users);
    if (Number(userCount) === 0) {
      await db
        .insert(users)
        .values([
          {
            uid: 'demo_super_admin',
            displayName: 'Devraj Chauhan',
            email: 'devrajchauhansvma@gmail.com',
            role: 'super_admin',
            agentStatus: 'none',
            state: 'Gujarat',
            city: 'Ahmedabad',
            phone: '+91 98250 11220',
          },
          {
            uid: 'demo_admin_1',
            displayName: 'Pranav Trivedi',
            email: 'moderation@nestiva-portal.example',
            role: 'admin',
            agentStatus: 'none',
            state: 'Gujarat',
            city: 'Gandhinagar',
          },
          {
            uid: 'agent_ahm_1',
            displayName: 'Kavan Parikh',
            email: 'kavan.parikh@nestiva-advisors.example',
            role: 'agent',
            agentStatus: 'verified',
            state: 'Gujarat',
            city: 'Ahmedabad',
            reraLicense: 'AG/GJ/AHMEDABAD/1042/2026',
          },
          {
            uid: 'demo_seller_1',
            displayName: 'Siddharth Jhaveri',
            email: 'siddharth.jhaveri@example.com',
            role: 'seller',
            agentStatus: 'none',
            state: 'Gujarat',
            city: 'Ahmedabad',
          },
          {
            uid: 'demo_seller_2',
            displayName: 'Nandini Zaveri',
            email: 'nandini.zaveri@example.com',
            role: 'seller',
            agentStatus: 'none',
            state: 'Gujarat',
            city: 'Surat',
          },
          {
            uid: 'demo_buyer_1',
            displayName: 'Ananya Mehta',
            email: 'ananya.mehta@example.com',
            role: 'buyer',
            agentStatus: 'none',
            state: 'Gujarat',
            city: 'Surat',
          },
        ])
        .onConflictDoNothing();
    }

    // 4. Seed Verified & Pending Advisors across India
    const [{ value: agentCount }] = await db.select({ value: count() }).from(agents);
    if (Number(agentCount) === 0) {
      await db
        .insert(agents)
        .values([
          {
            uid: 'agent_ahm_1',
            name: 'Kavan Parikh',
            state: 'Gujarat',
            city: 'Ahmedabad',
            specialty: 'Luxury Villas, GIFT City & Industrial Plots',
            reraLicense: 'AG/GJ/AHMEDABAD/1042/2026',
            bio: '11 years advising family offices across Sindhu Bhavan Road, Ambli-Bopal, and GIFT City.',
            verified: true,
            activeListingsCount: 14,
          },
          {
            uid: 'agent_srt_1',
            name: 'Diya Contractor',
            state: 'Gujarat',
            city: 'Surat',
            specialty: 'Riverfront Penthouses & Hazira Industrial',
            reraLicense: 'AG/GJ/SURAT/0876/2026',
            bio: 'Specialist in Vesu, Piplod, and Hazira industrial corridors with full GujRERA support.',
            verified: true,
            activeListingsCount: 9,
          },
          {
            uid: 'agent_vad_1',
            name: 'Rohan Gaekwad',
            state: 'Gujarat',
            city: 'Vadodara',
            specialty: 'Heritage Bungalows & Farmhouses',
            reraLicense: 'AG/GJ/VADODARA/0531/2026',
            bio: 'Boutique residential and NA land advisor covering Alkapuri, Rajkot, and Udaipur.',
            verified: true,
            activeListingsCount: 11,
          },
          {
            uid: 'agent_mum_1',
            name: 'Meera Kulkarni',
            state: 'Maharashtra',
            city: 'Mumbai',
            specialty: 'South Mumbai Residences & NCR Freehold',
            reraLicense: 'A51900018421',
            bio: 'Cross-city advisory covering Worli sea-face homes, Pune studios, and Delhi Vasant Vihar.',
            verified: true,
            activeListingsCount: 8,
          },
          {
            uid: 'agent_blr_1',
            name: 'Vikramaditya Rao',
            state: 'Karnataka',
            city: 'Bengaluru',
            specialty: 'Indiranagar & Jubilee Hills Estates',
            reraLicense: 'PRM/KA/RERA/1251/882',
            bio: 'Principal advisor for prime South India residential apartments and triplex estates.',
            verified: true,
            activeListingsCount: 7,
          },
          {
            uid: 'agent_raj_pending',
            name: 'Prachi Jadeja',
            state: 'Gujarat',
            city: 'Rajkot',
            specialty: 'Commercial Corridors & Plots',
            reraLicense: 'AG/GJ/RAJKOT/1190/2026',
            bio: 'Focused on Kalawad Road commercial spaces awaiting final verification.',
            verified: false,
            activeListingsCount: 2,
          },
        ])
        .onConflictDoNothing();
    }

    // 5. Seed Pan-India + Gujarat Properties
    const [{ value: propCount }] = await db.select({ value: count() }).from(properties);
    if (Number(propCount) === 0) {
      await db
        .insert(properties)
        .values(
          INITIAL_PROPERTIES.map((p) => ({
            slug: p.slug,
            title: p.title,
            state: p.state,
            city: p.city,
            locality: p.locality,
            pincode: p.pincode,
            intent: p.intent,
            propertyType: p.propertyType,
            propertyCategory: inferPropertyCategory(p.propertyType),
            priceInr: p.priceInr,
            areaSqFt: p.areaSqFt,
            plotAreaSqFt: p.plotAreaSqFt ?? null,
            bedrooms: p.bedrooms,
            bathrooms: p.bathrooms,
            bhkLabel: p.bhkLabel ?? null,
            facing: p.facing,
            possession: p.possession,
            furnishing: p.furnishing ?? null,
            floorInfo: p.floorInfo ?? null,
            specs: p.specs,
            reraId: p.reraId,
            status: p.status,
            featured: p.featured,
            tag: p.tag,
            ownerUid: p.ownerUid,
            ownerName: p.ownerName,
            agentUid: p.agentUid ?? null,
            imageKey: p.imageKey,
            description: p.description,
            highlights: p.highlights,
          })),
        )
        .onConflictDoNothing();
    }

    // 6. Seed Sample Inquiries & Audit Logs
    const [{ value: inqCount }] = await db.select({ value: count() }).from(inquiries);
    if (Number(inqCount) === 0) {
      const insertedProps = await db.select().from(properties);
      const amaltas = insertedProps.find((p) => p.slug === 'nest_ahm_amaltas') || insertedProps[0];
      const tapi = insertedProps.find((p) => p.slug === 'nest_srt_tapi_sky') || insertedProps[1];
      if (amaltas && tapi) {
        await db.insert(inquiries).values([
          {
            propertyId: amaltas.id,
            propertySlug: amaltas.slug,
            propertyTitle: amaltas.title,
            state: amaltas.state,
            city: amaltas.city,
            buyerUid: 'demo_buyer_1',
            buyerName: 'Ananya Mehta',
            buyerEmail: 'ananya.mehta@example.com',
            sellerUid: amaltas.ownerUid,
            agentUid: amaltas.agentUid,
            type: 'viewing',
            preferredDate: '2026-12-21',
            message: 'Would like an evening walkthrough to review courtyard lighting and title papers.',
            status: 'scheduled',
          },
          {
            propertyId: tapi.id,
            propertySlug: tapi.slug,
            propertyTitle: tapi.title,
            state: tapi.state,
            city: tapi.city,
            buyerUid: 'demo_buyer_1',
            buyerName: 'Ananya Mehta',
            buyerEmail: 'ananya.mehta@example.com',
            sellerUid: tapi.ownerUid,
            agentUid: tapi.agentUid,
            type: 'offer',
            offerAmountInr: 34_500_000,
            message: 'Pre-approved financing ready; requesting 45-day closing schedule.',
            status: 'new',
          },
        ]);
      }
    }

    const [{ value: logCount }] = await db.select({ value: count() }).from(auditLogs);
    if (Number(logCount) === 0) {
      await db.insert(auditLogs).values([
        {
          actorUid: 'demo_super_admin',
          actorEmail: 'devrajchauhansvma@gmail.com',
          actorRole: 'super_admin',
          action: 'APPROVE_LISTING',
          targetType: 'property',
          targetId: 'nest_ahm_amaltas',
          summary:
            'Verified GujRERA registration PR/GJ/AHMEDABAD/00418/2026 and published Amaltas Courtyard Pavilion.',
        },
        {
          actorUid: 'demo_admin_1',
          actorEmail: 'moderation@nestiva-portal.example',
          actorRole: 'admin',
          action: 'VERIFY_AGENT',
          targetType: 'agent',
          targetId: 'agent_srt_1',
          summary: 'Approved RERA advisor credentials for Diya Contractor in Surat, Gujarat.',
        },
      ]);
    }

    seedCompleted = true;
  } catch (error) {
    seedPromise = null;
    console.error('Database seed failed:', error);
    throw error;
  }
}

export async function ensureDatabaseSeeded(): Promise<void> {
  if (seedCompleted) return;
  if (!seedPromise) {
    seedPromise = runSeed();
  }
  return seedPromise;
}
