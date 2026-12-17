import { relations } from 'drizzle-orm';
import {
  bigint,
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import type { PropertySpecs } from '../types/nestiva.ts';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  displayName: text('display_name').notNull(),
  email: text('email').notNull(),
  photoUrl: text('photo_url'),
  role: text('role').notNull().default('buyer'),
  agentStatus: text('agent_status').notNull().default('none'),
  state: text('state'),
  city: text('city'),
  phone: text('phone'),
  reraLicense: text('rera_license'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const propertyTypes = pgTable('property_types', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  category: text('category').notNull(), // 'residential' | 'commercial_industrial'
  fieldProfile: text('field_profile').notNull(),
  defaultBedrooms: integer('default_bedrooms'),
  isActive: boolean('is_active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const states = pgTable('states', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  normalizedName: text('normalized_name').notNull().unique(),
  code: text('code').notNull().default('IN'),
  type: text('type').notNull().default('state'), // 'state' | 'union_territory'
  isActive: boolean('is_active').notNull().default(true),
  isCustom: boolean('is_custom').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const cities = pgTable('cities', {
  id: serial('id').primaryKey(),
  stateId: integer('state_id')
    .references(() => states.id, { onDelete: 'cascade' })
    .notNull(),
  stateName: text('state_name').notNull(),
  name: text('name').notNull(),
  normalizedKey: text('normalized_key').notNull().unique(), // `${normalizedState}::${normalizedCity}`
  isActive: boolean('is_active').notNull().default(true),
  isCustom: boolean('is_custom').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const properties = pgTable('properties', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  state: text('state').notNull(),
  city: text('city').notNull(),
  locality: text('locality').notNull(),
  pincode: text('pincode'),
  intent: text('intent').notNull().default('buy'), // 'buy' | 'lease'
  propertyType: text('property_type').notNull(),
  propertyCategory: text('property_category').notNull().default('residential'),
  priceInr: bigint('price_inr', { mode: 'number' }).notNull(),
  areaSqFt: integer('area_sq_ft').notNull(),
  plotAreaSqFt: integer('plot_area_sq_ft'),
  bedrooms: integer('bedrooms').notNull().default(0),
  bathrooms: integer('bathrooms').notNull().default(0),
  bhkLabel: text('bhk_label'),
  facing: text('facing'),
  possession: text('possession'),
  furnishing: text('furnishing'),
  floorInfo: text('floor_info'),
  specs: jsonb('specs').$type<PropertySpecs>(),
  reraId: text('rera_id').notNull(),
  status: text('status').notNull().default('published'),
  featured: boolean('featured').notNull().default(false),
  tag: text('tag'),
  ownerUid: text('owner_uid').notNull(),
  ownerName: text('owner_name').notNull(),
  agentUid: text('agent_uid'),
  imageKey: text('image_key').notNull().default('ahmedabad_pavilion'),
  description: text('description').notNull(),
  highlights: jsonb('highlights').$type<string[]>().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const agents = pgTable('agents', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  name: text('name').notNull(),
  state: text('state').notNull().default('Gujarat'),
  city: text('city').notNull(),
  specialty: text('specialty').notNull(),
  reraLicense: text('rera_license').notNull(),
  bio: text('bio'),
  verified: boolean('verified').notNull().default(false),
  activeListingsCount: integer('active_listings_count').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const inquiries = pgTable('inquiries', {
  id: serial('id').primaryKey(),
  propertyId: integer('property_id')
    .references(() => properties.id, { onDelete: 'cascade' })
    .notNull(),
  propertySlug: text('property_slug').notNull(),
  propertyTitle: text('property_title').notNull(),
  state: text('state').notNull().default('Gujarat'),
  city: text('city').notNull(),
  buyerUid: text('buyer_uid').notNull(),
  buyerName: text('buyer_name').notNull(),
  buyerEmail: text('buyer_email').notNull(),
  sellerUid: text('seller_uid').notNull(),
  agentUid: text('agent_uid'),
  type: text('type').notNull(), // 'viewing' | 'offer'
  offerAmountInr: bigint('offer_amount_inr', { mode: 'number' }),
  preferredDate: text('preferred_date'),
  message: text('message').notNull(),
  status: text('status').notNull().default('new'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const savedProperties = pgTable(
  'saved_properties',
  {
    id: serial('id').primaryKey(),
    userUid: text('user_uid').notNull(),
    propertyId: integer('property_id')
      .references(() => properties.id, { onDelete: 'cascade' })
      .notNull(),
    savedAt: timestamp('saved_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('saved_user_property_idx').on(table.userUid, table.propertyId)],
);

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  actorUid: text('actor_uid').notNull(),
  actorEmail: text('actor_email').notNull(),
  actorRole: text('actor_role').notNull(),
  action: text('action').notNull(),
  targetType: text('target_type').notNull(),
  targetId: text('target_id').notNull(),
  summary: text('summary').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const consultations = pgTable('consultations', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  state: text('state').notNull(),
  city: text('city').notNull(),
  message: text('message').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const statesRelations = relations(states, ({ many }) => ({
  cities: many(cities),
}));

export const citiesRelations = relations(cities, ({ one }) => ({
  state: one(states, {
    fields: [cities.stateId],
    references: [states.id],
  }),
}));

export const propertiesRelations = relations(properties, ({ many }) => ({
  inquiries: many(inquiries),
  savedBy: many(savedProperties),
}));

export const inquiriesRelations = relations(inquiries, ({ one }) => ({
  property: one(properties, {
    fields: [inquiries.propertyId],
    references: [properties.id],
  }),
}));
