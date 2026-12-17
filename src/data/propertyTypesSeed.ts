import type { PropertyCategory, PropertyFieldProfile } from '../types/nestiva';

export interface PropertyTypeSeed {
  name: string;
  slug: string;
  category: PropertyCategory;
  fieldProfile: PropertyFieldProfile;
  defaultBedrooms: number | null;
  sortOrder: number;
}

export const PROPERTY_TYPE_SEEDS: PropertyTypeSeed[] = [
  // Residential Properties (16)
  { name: 'Apartment', slug: 'apartment', category: 'residential', fieldProfile: 'residential_unit', defaultBedrooms: 3, sortOrder: 1 },
  { name: 'Flat', slug: 'flat', category: 'residential', fieldProfile: 'residential_unit', defaultBedrooms: 2, sortOrder: 2 },
  { name: 'Studio Apartment', slug: 'studio-apartment', category: 'residential', fieldProfile: 'residential_unit', defaultBedrooms: 1, sortOrder: 3 },
  { name: '1 BHK', slug: '1-bhk', category: 'residential', fieldProfile: 'residential_unit', defaultBedrooms: 1, sortOrder: 4 },
  { name: '2 BHK', slug: '2-bhk', category: 'residential', fieldProfile: 'residential_unit', defaultBedrooms: 2, sortOrder: 5 },
  { name: '3 BHK', slug: '3-bhk', category: 'residential', fieldProfile: 'residential_unit', defaultBedrooms: 3, sortOrder: 6 },
  { name: '4 BHK', slug: '4-bhk', category: 'residential', fieldProfile: 'residential_unit', defaultBedrooms: 4, sortOrder: 7 },
  { name: '5+ BHK', slug: '5-plus-bhk', category: 'residential', fieldProfile: 'residential_unit', defaultBedrooms: 5, sortOrder: 8 },
  { name: 'Independent House', slug: 'independent-house', category: 'residential', fieldProfile: 'residential_house', defaultBedrooms: 3, sortOrder: 9 },
  { name: 'Villa', slug: 'villa', category: 'residential', fieldProfile: 'residential_house', defaultBedrooms: 4, sortOrder: 10 },
  { name: 'Bungalow', slug: 'bungalow', category: 'residential', fieldProfile: 'residential_house', defaultBedrooms: 4, sortOrder: 11 },
  { name: 'Duplex', slug: 'duplex', category: 'residential', fieldProfile: 'residential_unit', defaultBedrooms: 4, sortOrder: 12 },
  { name: 'Penthouse', slug: 'penthouse', category: 'residential', fieldProfile: 'residential_unit', defaultBedrooms: 4, sortOrder: 13 },
  { name: 'Row House', slug: 'row-house', category: 'residential', fieldProfile: 'residential_house', defaultBedrooms: 3, sortOrder: 14 },
  { name: 'Residential Plot', slug: 'residential-plot', category: 'residential', fieldProfile: 'plot', defaultBedrooms: 0, sortOrder: 15 },
  { name: 'Farmhouse', slug: 'farmhouse', category: 'residential', fieldProfile: 'residential_house', defaultBedrooms: 3, sortOrder: 16 },

  // Commercial & Industrial Properties (7)
  { name: 'Commercial Office', slug: 'commercial-office', category: 'commercial_industrial', fieldProfile: 'commercial', defaultBedrooms: 0, sortOrder: 17 },
  { name: 'Office Space', slug: 'office-space', category: 'commercial_industrial', fieldProfile: 'commercial', defaultBedrooms: 0, sortOrder: 18 },
  { name: 'Shop', slug: 'shop', category: 'commercial_industrial', fieldProfile: 'commercial', defaultBedrooms: 0, sortOrder: 19 },
  { name: 'Godown', slug: 'godown', category: 'commercial_industrial', fieldProfile: 'industrial', defaultBedrooms: 0, sortOrder: 20 },
  { name: 'Industrial Property', slug: 'industrial-property', category: 'commercial_industrial', fieldProfile: 'industrial', defaultBedrooms: 0, sortOrder: 21 },
  { name: 'Factory', slug: 'factory', category: 'commercial_industrial', fieldProfile: 'industrial', defaultBedrooms: 0, sortOrder: 22 },
  { name: 'Industrial Plot', slug: 'industrial-plot', category: 'commercial_industrial', fieldProfile: 'plot', defaultBedrooms: 0, sortOrder: 23 },
];

export function inferFieldProfile(propertyType: string): PropertyFieldProfile {
  const found = PROPERTY_TYPE_SEEDS.find(
    (p) => p.name.toLowerCase() === propertyType.trim().toLowerCase(),
  );
  if (found) return found.fieldProfile;
  const lower = propertyType.toLowerCase();
  if (lower.includes('plot')) return 'plot';
  if (lower.includes('factory') || lower.includes('godown') || lower.includes('industrial')) {
    return 'industrial';
  }
  if (lower.includes('office') || lower.includes('shop') || lower.includes('commercial')) {
    return 'commercial';
  }
  if (
    lower.includes('villa') ||
    lower.includes('bungalow') ||
    lower.includes('house') ||
    lower.includes('farmhouse')
  ) {
    return 'residential_house';
  }
  return 'residential_unit';
}

export function inferPropertyCategory(propertyType: string): PropertyCategory {
  const found = PROPERTY_TYPE_SEEDS.find(
    (p) => p.name.toLowerCase() === propertyType.trim().toLowerCase(),
  );
  if (found) return found.category;
  const lower = propertyType.toLowerCase();
  if (
    lower.includes('commercial') ||
    lower.includes('office') ||
    lower.includes('shop') ||
    lower.includes('godown') ||
    lower.includes('industrial') ||
    lower.includes('factory')
  ) {
    return 'commercial_industrial';
  }
  return 'residential';
}
