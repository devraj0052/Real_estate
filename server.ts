import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  lte,
  or,
  sql,
  type SQL,
} from 'drizzle-orm';
import { db } from './src/db/index.ts';
import {
  agents,
  auditLogs,
  cities,
  consultations,
  inquiries,
  properties,
  propertyTypes,
  savedProperties,
  states,
  users,
} from './src/db/schema.ts';
import { ensureDatabaseSeeded } from './src/db/seed.ts';
import {
  BOOTSTRAP_SUPER_ADMIN_EMAIL,
  optionalAuth,
  requireAuth,
  requireRole,
  type AuthRequest,
} from './src/middleware/auth.ts';
import { normalizeLocationKey } from './src/data/indiaLocations.ts';
import { inferPropertyCategory } from './src/data/propertyTypesSeed.ts';
import type {
  AgentProfile,
  AuditLogEntry,
  AuthenticatedRole,
  ListingStatus,
  PropertyImageKey,
  PropertyInquiry,
  PropertyListing,
  SortOption,
  UserProfile,
} from './src/types/nestiva.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

function mapDbProperty(row: typeof properties.$inferSelect): PropertyListing {
  return {
    id: row.slug,
    numericId: row.id,
    title: row.title,
    state: row.state,
    city: row.city,
    locality: row.locality,
    pincode: row.pincode ?? undefined,
    intent: (row.intent as PropertyListing['intent']) || 'buy',
    propertyType: row.propertyType,
    propertyCategory:
      (row.propertyCategory as PropertyListing['propertyCategory']) ||
      inferPropertyCategory(row.propertyType),
    priceINR: Number(row.priceInr),
    areaSqFt: Number(row.areaSqFt),
    plotAreaSqFt: row.plotAreaSqFt ?? undefined,
    bedrooms: Number(row.bedrooms),
    bathrooms: Number(row.bathrooms),
    bhkLabel: row.bhkLabel ?? undefined,
    facing: row.facing ?? undefined,
    possession: row.possession ?? undefined,
    furnishing: row.furnishing ?? undefined,
    floorInfo: row.floorInfo ?? undefined,
    specs: row.specs ?? undefined,
    reraId: row.reraId,
    status: (row.status as ListingStatus) || 'published',
    featured: Boolean(row.featured),
    tag: row.tag ?? undefined,
    ownerId: row.ownerUid,
    ownerName: row.ownerName,
    agentId: row.agentUid ?? undefined,
    imageKey: (row.imageKey as PropertyImageKey) || 'ahmedabad_pavilion',
    description: row.description,
    highlights: Array.isArray(row.highlights) ? row.highlights : ['RERA Verified'],
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function mapDbUser(row: typeof users.$inferSelect): UserProfile {
  return {
    uid: row.uid,
    displayName: row.displayName,
    email: row.email,
    photoURL: row.photoUrl ?? undefined,
    role: (row.role as AuthenticatedRole) || 'buyer',
    agentStatus: (row.agentStatus as UserProfile['agentStatus']) || 'none',
    state: row.state ?? undefined,
    city: row.city ?? undefined,
    phone: row.phone ?? undefined,
    reraLicense: row.reraLicense ?? undefined,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function mapDbAgent(row: typeof agents.$inferSelect): AgentProfile {
  return {
    uid: row.uid,
    name: row.name,
    state: row.state,
    city: row.city,
    specialty: row.specialty,
    reraLicense: row.reraLicense,
    bio: row.bio ?? undefined,
    verified: Boolean(row.verified),
    activeListingsCount: Number(row.activeListingsCount),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function mapDbInquiry(row: typeof inquiries.$inferSelect): PropertyInquiry {
  return {
    id: String(row.id),
    propertyId: row.propertySlug,
    propertyTitle: row.propertyTitle,
    state: row.state,
    city: row.city,
    buyerId: row.buyerUid,
    buyerName: row.buyerName,
    buyerEmail: row.buyerEmail,
    sellerId: row.sellerUid,
    agentId: row.agentUid ?? undefined,
    type: (row.type as PropertyInquiry['type']) || 'viewing',
    offerAmountINR: row.offerAmountInr ? Number(row.offerAmountInr) : undefined,
    preferredDate: row.preferredDate ?? undefined,
    message: row.message,
    status: (row.status as PropertyInquiry['status']) || 'new',
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function splitCsvParam(raw: unknown): string[] {
  if (typeof raw !== 'string') return [];
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function slugifyText(raw: string): string {
  return (
    raw
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80) || `item-${Date.now()}`
  );
}

async function createAuditEntry(entry: {
  actorUid: string;
  actorEmail: string;
  actorRole: 'admin' | 'super_admin';
  action: string;
  targetType: AuditLogEntry['targetType'];
  targetId: string;
  summary: string;
}) {
  await db.insert(auditLogs).values({
    actorUid: entry.actorUid,
    actorEmail: entry.actorEmail,
    actorRole: entry.actorRole,
    action: entry.action,
    targetType: entry.targetType,
    targetId: entry.targetId,
    summary: entry.summary.slice(0, 300),
  });
}

async function ensureStateAndCityInDb(stateNameRaw: string, cityNameRaw: string) {
  const cleanState = stateNameRaw.trim().replace(/\s+/g, ' ').slice(0, 80);
  const cleanCity = cityNameRaw.trim().replace(/\s+/g, ' ').slice(0, 80);
  if (!cleanState || !cleanCity) return;

  const normState = normalizeLocationKey(cleanState);
  let [stateRow] = await db
    .select()
    .from(states)
    .where(eq(states.normalizedName, normState))
    .limit(1);

  if (!stateRow) {
    const [insertedState] = await db
      .insert(states)
      .values({
        name: cleanState,
        normalizedName: normState,
        code: cleanState.slice(0, 2).toUpperCase(),
        type: 'state',
        isActive: true,
        isCustom: true,
      })
      .onConflictDoNothing()
      .returning();

    if (insertedState) {
      stateRow = insertedState;
    } else {
      [stateRow] = await db
        .select()
        .from(states)
        .where(eq(states.normalizedName, normState))
        .limit(1);
    }
  }

  if (stateRow) {
    const normCityKey = `${normState}::${normalizeLocationKey(cleanCity)}`;
    await db
      .insert(cities)
      .values({
        stateId: stateRow.id,
        stateName: stateRow.name,
        name: cleanCity,
        normalizedKey: normCityKey,
        isActive: true,
        isCustom: true,
      })
      .onConflictDoNothing();
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Ensure Cloud SQL schema seed exists on any API request (single-flight idempotent)
  app.use('/api', async (_req, res, next) => {
    try {
      await ensureDatabaseSeeded();
      next();
    } catch (err) {
      console.error('Database initialization error:', err);
      res.status(503).json({ error: 'Database service initializing. Please try again.' });
    }
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'nestiva-api' });
  });

  // Sync Firebase Authenticated user into PostgreSQL atomically
  app.post('/api/auth/sync', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const uid = req.user!.uid;
      const tokenEmail = (req.user!.email || '').trim().toLowerCase();
      const emailVerified = req.user!.email_verified === true;
      const isBootstrap = tokenEmail === BOOTSTRAP_SUPER_ADMIN_EMAIL && emailVerified;

      const body = (req.body || {}) as {
        displayName?: string;
        preferredRole?: 'buyer' | 'seller' | 'agent';
        state?: string;
        city?: string;
        reraLicense?: string;
        photoURL?: string;
      };

      const safeName = (
        body.displayName ||
        String(req.user!.name || '') ||
        req.user!.email?.split('@')[0] ||
        'NESTIVA Member'
      )
        .trim()
        .slice(0, 120);
      const safeEmail = (req.user!.email || `${uid}@users.nestiva.local`).trim().slice(0, 180);

      const [existing] = await db.select().from(users).where(eq(users.uid, uid)).limit(1);

      let syncedRow: typeof users.$inferSelect;
      if (existing) {
        const nextRole: AuthenticatedRole = isBootstrap
          ? 'super_admin'
          : (existing.role as AuthenticatedRole);
        const [updated] = await db
          .update(users)
          .set({
            displayName: safeName || existing.displayName,
            email: safeEmail,
            photoUrl: body.photoURL || req.user!.picture || existing.photoUrl,
            role: nextRole,
            updatedAt: new Date(),
          })
          .where(eq(users.uid, uid))
          .returning();
        syncedRow = updated;
      } else {
        const allowedBasic =
          body.preferredRole === 'seller' || body.preferredRole === 'agent'
            ? body.preferredRole
            : 'buyer';
        const role: AuthenticatedRole = isBootstrap ? 'super_admin' : allowedBasic;
        const agentStatus = role === 'agent' ? 'pending' : 'none';

        const [inserted] = await db
          .insert(users)
          .values({
            uid,
            displayName: safeName,
            email: safeEmail,
            photoUrl: body.photoURL || req.user!.picture || null,
            role,
            agentStatus,
            state: body.state?.trim().slice(0, 80) || 'Gujarat',
            city: body.city?.trim().slice(0, 80) || 'Ahmedabad',
            reraLicense: body.reraLicense?.trim().slice(0, 64) || null,
          })
          .onConflictDoUpdate({
            target: users.uid,
            set: {
              displayName: safeName,
              email: safeEmail,
              updatedAt: new Date(),
            },
          })
          .returning();
        syncedRow = inserted;

        if (role === 'agent') {
          await db
            .insert(agents)
            .values({
              uid,
              name: safeName,
              state: body.state?.trim().slice(0, 80) || 'Gujarat',
              city: body.city?.trim().slice(0, 80) || 'Ahmedabad',
              specialty: 'Residential, Commercial & Industrial Advisory',
              reraLicense: body.reraLicense?.trim().slice(0, 64) || 'PENDING-RERA-REVIEW',
              bio: 'Registered NESTIVA property advisor.',
              verified: false,
              activeListingsCount: 0,
            })
            .onConflictDoNothing();
        }
      }

      res.json({ user: mapDbUser(syncedRow) });
    } catch (error) {
      console.error('Auth sync error:', error);
      res.status(500).json({ error: 'Failed to sync user account with NESTIVA database.' });
    }
  });

  // Marketplace Metadata: Active Property Types + Indian States & Cities
  app.get('/api/meta', optionalAuth, async (req: AuthRequest, res: Response) => {
    try {
      const includeInactive =
        req.query.includeInactive === '1' &&
        (req.userRole === 'admin' || req.userRole === 'super_admin');

      const [typesRows, statesRows, citiesRows] = await Promise.all([
        includeInactive
          ? db.select().from(propertyTypes).orderBy(asc(propertyTypes.sortOrder), asc(propertyTypes.name))
          : db
              .select()
              .from(propertyTypes)
              .where(eq(propertyTypes.isActive, true))
              .orderBy(asc(propertyTypes.sortOrder), asc(propertyTypes.name)),
        includeInactive
          ? db.select().from(states).orderBy(asc(states.name))
          : db.select().from(states).where(eq(states.isActive, true)).orderBy(asc(states.name)),
        includeInactive
          ? db.select().from(cities).orderBy(asc(cities.stateName), asc(cities.name))
          : db
              .select()
              .from(cities)
              .where(eq(cities.isActive, true))
              .orderBy(asc(cities.stateName), asc(cities.name)),
      ]);

      res.json({
        propertyTypes: typesRows.map((t) => ({
          id: t.id,
          name: t.name,
          slug: t.slug,
          category: t.category,
          fieldProfile: t.fieldProfile,
          defaultBedrooms: t.defaultBedrooms,
          isActive: t.isActive,
          sortOrder: t.sortOrder,
        })),
        states: statesRows.map((s) => ({
          id: s.id,
          name: s.name,
          code: s.code,
          type: s.type,
          isActive: s.isActive,
          isCustom: s.isCustom,
        })),
        cities: citiesRows.map((c) => ({
          id: c.id,
          stateId: c.stateId,
          stateName: c.stateName,
          name: c.name,
          isActive: c.isActive,
          isCustom: c.isCustom,
        })),
      });
    } catch (error) {
      console.error('Meta query failed:', error);
      res.status(500).json({ error: 'Failed to load marketplace taxonomy and locations.' });
    }
  });

  // Search, Filter, Sort & Paginate Properties via Cloud SQL
  app.get('/api/properties', optionalAuth, async (req: AuthRequest, res: Response) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      const stateParam = typeof req.query.state === 'string' ? req.query.state.trim() : '';
      const cityParam = typeof req.query.city === 'string' ? req.query.city.trim() : '';
      const multiStates = splitCsvParam(req.query.states);
      const multiCities = splitCsvParam(req.query.cities);
      const intentParam = typeof req.query.intent === 'string' ? req.query.intent.trim() : '';
      const propertyTypeParam =
        typeof req.query.propertyType === 'string' ? req.query.propertyType.trim() : '';
      const multiTypes = splitCsvParam(req.query.propertyTypes);
      const bhkParam = typeof req.query.bhk === 'string' ? req.query.bhk.trim() : '';
      const noFixedBudget = req.query.noFixedBudget === '1';
      const minBudgetRaw = req.query.minBudget ? Number(req.query.minBudget) : null;
      const maxBudgetRaw = req.query.maxBudget ? Number(req.query.maxBudget) : null;
      const sortParam = (typeof req.query.sort === 'string' ? req.query.sort : 'relevance') as SortOption;
      const includeAll = req.query.includeAll === '1';
      const ownerUidParam = typeof req.query.ownerUid === 'string' ? req.query.ownerUid.trim() : '';

      if (
        !noFixedBudget &&
        minBudgetRaw !== null &&
        maxBudgetRaw !== null &&
        Number.isFinite(minBudgetRaw) &&
        Number.isFinite(maxBudgetRaw) &&
        minBudgetRaw > maxBudgetRaw
      ) {
        res.status(400).json({ error: 'Minimum budget cannot exceed maximum budget.' });
        return;
      }

      const page = Math.max(1, Number(req.query.page) || 1);
      const limitNum = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
      const offsetNum = (page - 1) * limitNum;

      const conditions: SQL[] = [];

      const isAdminCaller = req.userRole === 'admin' || req.userRole === 'super_admin';
      const isSelfOwnerQuery =
        Boolean(req.user?.uid) && Boolean(ownerUidParam) && ownerUidParam === req.user?.uid;

      if (!(includeAll && isAdminCaller)) {
        if (isSelfOwnerQuery) {
          conditions.push(
            or(eq(properties.ownerUid, ownerUidParam), eq(properties.agentUid, ownerUidParam))!,
          );
        } else {
          conditions.push(eq(properties.status, 'published'));
        }
      }

      // Location filters: multi-state or single state (All India skips)
      const stateList =
        multiStates.length > 0
          ? multiStates
          : stateParam && stateParam !== 'All India'
            ? [stateParam]
            : [];
      if (stateList.length === 1) {
        conditions.push(ilike(properties.state, stateList[0]));
      } else if (stateList.length > 1) {
        conditions.push(inArray(properties.state, stateList));
      }

      const cityList =
        multiCities.length > 0
          ? multiCities
          : cityParam && cityParam !== 'All Cities' && cityParam !== 'All'
            ? [cityParam]
            : [];
      if (cityList.length === 1) {
        conditions.push(ilike(properties.city, cityList[0]));
      } else if (cityList.length > 1) {
        conditions.push(inArray(properties.city, cityList));
      }

      if (intentParam === 'buy' || intentParam === 'lease') {
        conditions.push(eq(properties.intent, intentParam));
      }

      const typeList =
        multiTypes.length > 0
          ? multiTypes
          : propertyTypeParam && propertyTypeParam !== 'Any'
            ? [propertyTypeParam]
            : [];
      if (typeList.length === 1) {
        conditions.push(eq(properties.propertyType, typeList[0]));
      } else if (typeList.length > 1) {
        conditions.push(inArray(properties.propertyType, typeList));
      }

      if (bhkParam && bhkParam !== 'Any') {
        if (bhkParam === '5+') {
          conditions.push(gte(properties.bedrooms, 5));
        } else {
          const bhkNum = Number(bhkParam);
          if (Number.isInteger(bhkNum) && bhkNum > 0) {
            conditions.push(eq(properties.bedrooms, bhkNum));
          }
        }
      }

      if (!noFixedBudget) {
        if (minBudgetRaw !== null && Number.isFinite(minBudgetRaw) && minBudgetRaw > 0) {
          conditions.push(gte(properties.priceInr, Math.round(minBudgetRaw)));
        }
        if (maxBudgetRaw !== null && Number.isFinite(maxBudgetRaw) && maxBudgetRaw > 0) {
          conditions.push(lte(properties.priceInr, Math.round(maxBudgetRaw)));
        }
      }

      if (q.length > 0) {
        const pattern = `%${q}%`;
        conditions.push(
          or(
            ilike(properties.title, pattern),
            ilike(properties.state, pattern),
            ilike(properties.city, pattern),
            ilike(properties.locality, pattern),
            ilike(properties.propertyType, pattern),
            ilike(properties.reraId, pattern),
          )!,
        );
      }

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      let orderByClauses: SQL[];
      switch (sortParam) {
        case 'latest':
          orderByClauses = [desc(properties.createdAt), desc(properties.id)];
          break;
        case 'oldest':
          orderByClauses = [asc(properties.createdAt), asc(properties.id)];
          break;
        case 'price_asc':
          orderByClauses = [asc(properties.priceInr), desc(properties.createdAt)];
          break;
        case 'price_desc':
          orderByClauses = [desc(properties.priceInr), desc(properties.createdAt)];
          break;
        case 'state_asc':
          orderByClauses = [asc(properties.state), asc(properties.city), desc(properties.createdAt)];
          break;
        case 'state_desc':
          orderByClauses = [desc(properties.state), asc(properties.city), desc(properties.createdAt)];
          break;
        case 'city_asc':
          orderByClauses = [asc(properties.city), asc(properties.state), desc(properties.createdAt)];
          break;
        case 'city_desc':
          orderByClauses = [desc(properties.city), asc(properties.state), desc(properties.createdAt)];
          break;
        case 'relevance':
        default:
          orderByClauses = [desc(properties.featured), desc(properties.createdAt)];
          break;
      }

      const [{ value: totalCount }] = await db
        .select({ value: count() })
        .from(properties)
        .where(whereClause);

      const rows = await db
        .select()
        .from(properties)
        .where(whereClause)
        .orderBy(...orderByClauses)
        .limit(limitNum)
        .offset(offsetNum);

      const total = Number(totalCount);
      res.json({
        items: rows.map(mapDbProperty),
        total,
        page,
        limit: limitNum,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      });
    } catch (error) {
      console.error('Property query failed:', error);
      res.status(500).json({ error: 'Failed to search NESTIVA property inventory.' });
    }
  });

  // Single Property Detail (by slug or numeric ID)
  app.get('/api/properties/:idOrSlug', optionalAuth, async (req: AuthRequest, res: Response) => {
    try {
      const rawParam = String(req.params.idOrSlug || '');
      const numericId = /^\d+$/.test(rawParam) ? Number(rawParam) : null;
      const [row] = await db
        .select()
        .from(properties)
        .where(numericId ? eq(properties.id, numericId) : eq(properties.slug, rawParam))
        .limit(1);

      if (!row) {
        res.status(404).json({ error: 'Property listing not found.' });
        return;
      }

      const isAdminCaller = req.userRole === 'admin' || req.userRole === 'super_admin';
      const isOwnerOrAgent =
        req.user?.uid && (row.ownerUid === req.user.uid || row.agentUid === req.user.uid);
      if (row.status !== 'published' && !isAdminCaller && !isOwnerOrAgent) {
        res.status(403).json({ error: 'This listing is currently awaiting moderation.' });
        return;
      }

      res.json({ property: mapDbProperty(row) });
    } catch (error) {
      console.error('Property detail error:', error);
      res.status(500).json({ error: 'Failed to fetch property details.' });
    }
  });

  // Create New Property Listing (Supports Custom State/City & Dynamic Specs)
  app.post('/api/properties', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const body = req.body as Partial<PropertyListing> & {
        state?: string;
        city?: string;
      };
      const title = String(body.title || '').trim();
      const stateName = String(body.state || '').trim();
      const cityName = String(body.city || '').trim();
      const locality = String(body.locality || '').trim();
      const intent = body.intent === 'lease' ? 'lease' : 'buy';
      const propType = String(body.propertyType || '').trim();
      const priceINR = Number(body.priceINR);
      const areaSqFt = Number(body.areaSqFt);
      const bedrooms = Math.max(0, Math.round(Number(body.bedrooms || 0)));
      const bathrooms = Math.max(0, Math.round(Number(body.bathrooms || 0)));
      const reraId = String(body.reraId || '').trim();
      const description = String(body.description || '').trim();
      const highlights = Array.isArray(body.highlights)
        ? body.highlights.map((h) => String(h).trim()).filter(Boolean).slice(0, 8)
        : [];

      if (title.length < 4 || title.length > 140) {
        res.status(400).json({ error: 'Title must be between 4 and 140 characters.' });
        return;
      }
      if (stateName.length < 2 || cityName.length < 2 || locality.length < 2) {
        res.status(400).json({ error: 'Valid State, City, and Locality are required.' });
        return;
      }
      if (!Number.isFinite(priceINR) || priceINR <= 0) {
        res.status(400).json({ error: 'Price must be a positive INR amount.' });
        return;
      }
      if (!Number.isFinite(areaSqFt) || areaSqFt <= 0) {
        res.status(400).json({ error: 'Area must be positive sq. ft.' });
        return;
      }
      if (reraId.length < 4 || description.length < 10 || highlights.length < 1) {
        res.status(400).json({
          error: 'Provide a valid RERA ID, 10+ char architectural description, and 1+ highlight.',
        });
        return;
      }

      // Verify property type exists and is active
      const [typeRecord] = await db
        .select()
        .from(propertyTypes)
        .where(and(ilike(propertyTypes.name, propType), eq(propertyTypes.isActive, true)))
        .limit(1);

      if (!typeRecord) {
        res.status(400).json({ error: `Property type "${propType}" is not active in NESTIVA.` });
        return;
      }

      // Auto-register custom state/city cleanly if missing without duplicates
      await ensureStateAndCityInDb(stateName, cityName);

      const isAdminActor = req.userRole === 'admin' || req.userRole === 'super_admin';
      const status: ListingStatus = isAdminActor ? 'published' : 'pending_review';
      const uid = req.user!.uid;
      const [ownerRow] = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
      const ownerName =
        ownerRow?.displayName || String(req.user!.name || req.user!.email || 'NESTIVA Seller');

      const slug = `nest_${slugifyText(cityName)}_${Date.now()}`;
      const [inserted] = await db
        .insert(properties)
        .values({
          slug,
          title,
          state: stateName,
          city: cityName,
          locality,
          pincode: body.pincode?.trim().slice(0, 12) || null,
          intent,
          propertyType: typeRecord.name,
          propertyCategory: typeRecord.category,
          priceInr: Math.round(priceINR),
          areaSqFt: Math.round(areaSqFt),
          plotAreaSqFt: body.plotAreaSqFt ? Math.round(Number(body.plotAreaSqFt)) : null,
          bedrooms,
          bathrooms,
          bhkLabel: bedrooms >= 5 ? '5+ BHK' : bedrooms > 0 ? `${bedrooms} BHK` : null,
          facing: body.facing?.trim().slice(0, 40) || 'East Facing',
          possession: body.possession?.trim().slice(0, 60) || 'Ready to Move',
          furnishing: body.furnishing?.trim().slice(0, 40) || null,
          floorInfo: body.floorInfo?.trim().slice(0, 60) || null,
          specs: body.specs ?? null,
          reraId,
          status,
          featured: isAdminActor,
          tag: body.tag?.trim().slice(0, 32) || (intent === 'lease' ? 'For Lease' : 'For Sale'),
          ownerUid: uid,
          ownerName,
          agentUid: req.userRole === 'agent' ? uid : body.agentId || null,
          imageKey: body.imageKey || 'ahmedabad_pavilion',
          description,
          highlights,
        })
        .returning();

      res.status(201).json({ property: mapDbProperty(inserted) });
    } catch (error) {
      console.error('Create property error:', error);
      res.status(500).json({ error: 'Failed to save property listing.' });
    }
  });

  // Update Listing Status (Owner marks sold/archived; Admin moderates & features)
  app.patch(
    '/api/properties/:idOrSlug/status',
    requireAuth,
    async (req: AuthRequest, res: Response) => {
      try {
        const rawParam = String(req.params.idOrSlug || '');
        const numericId = /^\d+$/.test(rawParam) ? Number(rawParam) : null;
        const [existing] = await db
          .select()
          .from(properties)
          .where(numericId ? eq(properties.id, numericId) : eq(properties.slug, rawParam))
          .limit(1);

        if (!existing) {
          res.status(404).json({ error: 'Listing not found.' });
          return;
        }

        const isAdminActor = req.userRole === 'admin' || req.userRole === 'super_admin';
        const isOwner = existing.ownerUid === req.user!.uid;
        if (!isAdminActor && !isOwner) {
          res.status(403).json({ error: 'Forbidden: Only listing owner or Admin can update status.' });
          return;
        }

        const { status, featured } = (req.body || {}) as {
          status?: ListingStatus;
          featured?: boolean;
        };
        if (!status || !['pending_review', 'published', 'sold', 'archived'].includes(status)) {
          res.status(400).json({ error: 'Invalid listing status.' });
          return;
        }
        if (!isAdminActor && status === 'published' && existing.status !== 'published') {
          res.status(403).json({ error: 'Only NESTIVA Admins can publish pending listings.' });
          return;
        }

        const [updated] = await db
          .update(properties)
          .set({
            status,
            featured: isAdminActor && typeof featured === 'boolean' ? featured : existing.featured,
            updatedAt: new Date(),
          })
          .where(eq(properties.id, existing.id))
          .returning();

        if (isAdminActor) {
          await createAuditEntry({
            actorUid: req.user!.uid,
            actorEmail: req.user!.email || 'admin@nestiva.local',
            actorRole: req.userRole as 'admin' | 'super_admin',
            action: status === 'published' ? 'APPROVE_LISTING' : 'UPDATE_LISTING_STATUS',
            targetType: 'property',
            targetId: existing.slug,
            summary: `Updated "${existing.title}" (${existing.city}, ${existing.state}) status to ${status}.`,
          });
        }

        res.json({ property: mapDbProperty(updated) });
      } catch (error) {
        console.error('Update status error:', error);
        res.status(500).json({ error: 'Failed to update listing status.' });
      }
    },
  );

  // Agents Directory
  app.get('/api/agents', optionalAuth, async (req: AuthRequest, res: Response) => {
    try {
      const includeUnverified =
        req.query.includeUnverified === '1' &&
        (req.userRole === 'admin' || req.userRole === 'super_admin');

      const rows = includeUnverified
        ? await db.select().from(agents).orderBy(desc(agents.verified), asc(agents.name))
        : await db
            .select()
            .from(agents)
            .where(eq(agents.verified, true))
            .orderBy(desc(agents.activeListingsCount), asc(agents.name));

      res.json({ agents: rows.map(mapDbAgent) });
    } catch (error) {
      console.error('Agents list error:', error);
      res.status(500).json({ error: 'Failed to load advisors directory.' });
    }
  });

  app.patch(
    '/api/agents/:uid/verify',
    requireAuth,
    requireRole('admin', 'super_admin'),
    async (req: AuthRequest, res: Response) => {
      try {
        const uid = String(req.params.uid || '');
        const verified = Boolean((req.body as { verified?: boolean })?.verified);
        const [updated] = await db
          .update(agents)
          .set({ verified, updatedAt: new Date() })
          .where(eq(agents.uid, uid))
          .returning();

        if (!updated) {
          res.status(404).json({ error: 'Advisor profile not found.' });
          return;
        }

        await db
          .update(users)
          .set({ agentStatus: verified ? 'verified' : 'pending', updatedAt: new Date() })
          .where(eq(users.uid, uid));

        await createAuditEntry({
          actorUid: req.user!.uid,
          actorEmail: req.user!.email || 'admin@nestiva.local',
          actorRole: req.userRole as 'admin' | 'super_admin',
          action: verified ? 'VERIFY_AGENT' : 'REVOKE_AGENT',
          targetType: 'agent',
          targetId: uid,
          summary: `${verified ? 'Verified' : 'Revoked'} advisor ${updated.name} (${updated.city}, ${updated.state}).`,
        });

        res.json({ ok: true, agent: mapDbAgent(updated) });
      } catch (error) {
        console.error('Verify agent error:', error);
        res.status(500).json({ error: 'Failed to update advisor status.' });
      }
    },
  );

  // Inquiries
  app.get('/api/inquiries', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const uid = req.user!.uid;
      const role = req.userRole!;
      let rows;
      if (role === 'admin' || role === 'super_admin') {
        rows = await db.select().from(inquiries).orderBy(desc(inquiries.createdAt)).limit(100);
      } else {
        rows = await db
          .select()
          .from(inquiries)
          .where(
            or(
              eq(inquiries.buyerUid, uid),
              eq(inquiries.sellerUid, uid),
              eq(inquiries.agentUid, uid),
            ),
          )
          .orderBy(desc(inquiries.createdAt))
          .limit(100);
      }
      res.json({ inquiries: rows.map(mapDbInquiry) });
    } catch (error) {
      console.error('Fetch inquiries error:', error);
      res.status(500).json({ error: 'Failed to load viewings and offers.' });
    }
  });

  app.post('/api/inquiries', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const body = req.body as {
        propertyId?: string;
        buyerName?: string;
        buyerEmail?: string;
        type?: 'viewing' | 'offer';
        offerAmountINR?: number;
        preferredDate?: string;
        message?: string;
      };
      const rawPropId = String(body.propertyId || '');
      const numericId = /^\d+$/.test(rawPropId) ? Number(rawPropId) : null;

      const [prop] = await db
        .select()
        .from(properties)
        .where(numericId ? eq(properties.id, numericId) : eq(properties.slug, rawPropId))
        .limit(1);

      if (!prop) {
        res.status(404).json({ error: 'Target property not found.' });
        return;
      }

      const buyerName = String(body.buyerName || req.user!.name || 'NESTIVA Buyer').trim();
      const buyerEmail = String(body.buyerEmail || req.user!.email || '').trim();
      const type = body.type === 'offer' ? 'offer' : 'viewing';
      const message = String(body.message || '').trim();
      if (buyerName.length < 2 || !buyerEmail.includes('@') || message.length < 2) {
        res.status(400).json({ error: 'Complete buyer name, valid email, and message.' });
        return;
      }
      if (type === 'offer' && (!body.offerAmountINR || Number(body.offerAmountINR) <= 0)) {
        res.status(400).json({ error: 'Offer amount must be positive INR.' });
        return;
      }

      const [inserted] = await db
        .insert(inquiries)
        .values({
          propertyId: prop.id,
          propertySlug: prop.slug,
          propertyTitle: prop.title,
          state: prop.state,
          city: prop.city,
          buyerUid: req.user!.uid,
          buyerName: buyerName.slice(0, 120),
          buyerEmail: buyerEmail.slice(0, 180),
          sellerUid: prop.ownerUid,
          agentUid: prop.agentUid,
          type,
          offerAmountInr: body.offerAmountINR ? Math.round(Number(body.offerAmountINR)) : null,
          preferredDate: body.preferredDate?.slice(0, 40) || null,
          message: message.slice(0, 1000),
          status: 'new',
        })
        .returning();

      res.status(201).json({ inquiry: mapDbInquiry(inserted) });
    } catch (error) {
      console.error('Create inquiry error:', error);
      res.status(500).json({ error: 'Failed to submit inquiry.' });
    }
  });

  app.patch('/api/inquiries/:id', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid inquiry ID.' });
        return;
      }
      const [existing] = await db.select().from(inquiries).where(eq(inquiries.id, id)).limit(1);
      if (!existing) {
        res.status(404).json({ error: 'Inquiry not found.' });
        return;
      }

      const isAdminActor = req.userRole === 'admin' || req.userRole === 'super_admin';
      const isSellerOrAgent =
        existing.sellerUid === req.user!.uid || existing.agentUid === req.user!.uid;
      if (!isAdminActor && !isSellerOrAgent) {
        res.status(403).json({ error: 'Forbidden: Cannot update this inquiry.' });
        return;
      }

      const status = (req.body as { status?: PropertyInquiry['status'] })?.status;
      if (!status || !['scheduled', 'accepted', 'declined'].includes(status)) {
        res.status(400).json({ error: 'Invalid inquiry status.' });
        return;
      }

      const [updated] = await db
        .update(inquiries)
        .set({ status, updatedAt: new Date() })
        .where(eq(inquiries.id, id))
        .returning();

      res.json({ ok: true, inquiry: mapDbInquiry(updated) });
    } catch (error) {
      console.error('Update inquiry error:', error);
      res.status(500).json({ error: 'Failed to update inquiry.' });
    }
  });

  // Saved Properties Bookmarks
  app.get('/api/saved', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const rows = await db
        .select({ slug: properties.slug })
        .from(savedProperties)
        .innerJoin(properties, eq(savedProperties.propertyId, properties.id))
        .where(eq(savedProperties.userUid, req.user!.uid));

      res.json({ propertyIds: rows.map((r) => r.slug) });
    } catch (error) {
      console.error('Fetch saved error:', error);
      res.status(500).json({ error: 'Failed to fetch saved properties.' });
    }
  });

  app.post('/api/saved/toggle', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const rawId = String((req.body as { propertyId?: string })?.propertyId || '');
      const numericId = /^\d+$/.test(rawId) ? Number(rawId) : null;
      const [prop] = await db
        .select()
        .from(properties)
        .where(numericId ? eq(properties.id, numericId) : eq(properties.slug, rawId))
        .limit(1);

      if (!prop) {
        res.status(404).json({ error: 'Property not found.' });
        return;
      }

      const uid = req.user!.uid;
      const [existing] = await db
        .select()
        .from(savedProperties)
        .where(and(eq(savedProperties.userUid, uid), eq(savedProperties.propertyId, prop.id)))
        .limit(1);

      if (existing) {
        await db.delete(savedProperties).where(eq(savedProperties.id, existing.id));
        res.json({ saved: false });
      } else {
        await db.insert(savedProperties).values({ userUid: uid, propertyId: prop.id });
        res.json({ saved: true });
      }
    } catch (error) {
      console.error('Toggle saved error:', error);
      res.status(500).json({ error: 'Failed to update saved properties.' });
    }
  });

  // Public Consultation Desk Submission
  app.post('/api/consultations', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        name?: string;
        email?: string;
        state?: string;
        city?: string;
        message?: string;
      };
      const name = String(body.name || '').trim();
      const email = String(body.email || '').trim();
      const stateName = String(body.state || 'Gujarat').trim();
      const cityName = String(body.city || 'Ahmedabad').trim();
      const message = String(body.message || '').trim();

      if (name.length < 2 || !email.includes('@') || message.length < 6) {
        res.status(400).json({ error: 'Provide name, valid email, and requirement details.' });
        return;
      }

      await db.insert(consultations).values({
        name: name.slice(0, 120),
        email: email.slice(0, 180),
        state: stateName.slice(0, 80),
        city: cityName.slice(0, 80),
        message: message.slice(0, 1500),
      });
      res.status(201).json({ ok: true });
    } catch (error) {
      console.error('Consultation error:', error);
      res.status(500).json({ error: 'Failed to log consultation request.' });
    }
  });

  // Admin & Super Admin: Manage Property Types (Add, Edit, Activate, Deactivate)
  app.post(
    '/api/admin/property-types',
    requireAuth,
    requireRole('admin', 'super_admin'),
    async (req: AuthRequest, res: Response) => {
      try {
        const body = req.body as {
          name?: string;
          category?: 'residential' | 'commercial_industrial';
          fieldProfile?: string;
          defaultBedrooms?: number | null;
        };
        const name = String(body.name || '').trim().replace(/\s+/g, ' ');
        if (name.length < 2 || name.length > 60) {
          res.status(400).json({ error: 'Property type name must be 2–60 characters.' });
          return;
        }
        const category =
          body.category === 'commercial_industrial' ? 'commercial_industrial' : 'residential';
        const allowedProfiles = [
          'residential_unit',
          'residential_house',
          'plot',
          'commercial',
          'industrial',
        ];
        const fieldProfile = allowedProfiles.includes(String(body.fieldProfile))
          ? String(body.fieldProfile)
          : category === 'commercial_industrial'
            ? 'commercial'
            : 'residential_unit';

        const [dup] = await db
          .select()
          .from(propertyTypes)
          .where(ilike(propertyTypes.name, name))
          .limit(1);
        if (dup) {
          res.status(409).json({ error: `Property type "${name}" already exists.` });
          return;
        }

        const [{ value: maxSort }] = await db
          .select({ value: sql<number>`COALESCE(MAX(${propertyTypes.sortOrder}), 23)` })
          .from(propertyTypes);

        const [inserted] = await db
          .insert(propertyTypes)
          .values({
            name,
            slug: slugifyText(name),
            category,
            fieldProfile,
            defaultBedrooms:
              typeof body.defaultBedrooms === 'number' ? body.defaultBedrooms : null,
            isActive: true,
            sortOrder: Number(maxSort) + 1,
          })
          .returning();

        await createAuditEntry({
          actorUid: req.user!.uid,
          actorEmail: req.user!.email || 'admin@nestiva.local',
          actorRole: req.userRole as 'admin' | 'super_admin',
          action: 'ADD_PROPERTY_TYPE',
          targetType: 'property_type',
          targetId: inserted.slug,
          summary: `Added property type "${inserted.name}" (${inserted.category}).`,
        });

        res.status(201).json({ propertyType: inserted });
      } catch (error) {
        console.error('Add property type error:', error);
        res.status(500).json({ error: 'Failed to create property type.' });
      }
    },
  );

  app.patch(
    '/api/admin/property-types/:id',
    requireAuth,
    requireRole('admin', 'super_admin'),
    async (req: AuthRequest, res: Response) => {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
          res.status(400).json({ error: 'Invalid property type ID.' });
          return;
        }
        const [existing] = await db
          .select()
          .from(propertyTypes)
          .where(eq(propertyTypes.id, id))
          .limit(1);
        if (!existing) {
          res.status(404).json({ error: 'Property type not found.' });
          return;
        }

        const body = req.body as Partial<{
          name: string;
          category: 'residential' | 'commercial_industrial';
          fieldProfile: string;
          defaultBedrooms: number | null;
          isActive: boolean;
        }>;

        const nextName = body.name ? body.name.trim().replace(/\s+/g, ' ') : existing.name;
        if (nextName.toLowerCase() !== existing.name.toLowerCase()) {
          const [dup] = await db
            .select()
            .from(propertyTypes)
            .where(ilike(propertyTypes.name, nextName))
            .limit(1);
          if (dup && dup.id !== id) {
            res.status(409).json({ error: `Property type "${nextName}" already exists.` });
            return;
          }
        }

        const [updated] = await db
          .update(propertyTypes)
          .set({
            name: nextName,
            category:
              body.category === 'commercial_industrial' || body.category === 'residential'
                ? body.category
                : existing.category,
            fieldProfile: body.fieldProfile || existing.fieldProfile,
            defaultBedrooms:
              body.defaultBedrooms !== undefined ? body.defaultBedrooms : existing.defaultBedrooms,
            isActive: typeof body.isActive === 'boolean' ? body.isActive : existing.isActive,
            updatedAt: new Date(),
          })
          .where(eq(propertyTypes.id, id))
          .returning();

        await createAuditEntry({
          actorUid: req.user!.uid,
          actorEmail: req.user!.email || 'admin@nestiva.local',
          actorRole: req.userRole as 'admin' | 'super_admin',
          action: 'UPDATE_PROPERTY_TYPE',
          targetType: 'property_type',
          targetId: updated.slug,
          summary: `Updated property type "${updated.name}" (active=${updated.isActive}).`,
        });

        res.json({ propertyType: updated });
      } catch (error) {
        console.error('Update property type error:', error);
        res.status(500).json({ error: 'Failed to update property type.' });
      }
    },
  );

  // Admin & Super Admin: Manage States & Cities (Duplicate-Safe)
  app.post(
    '/api/admin/states',
    requireAuth,
    requireRole('admin', 'super_admin'),
    async (req: AuthRequest, res: Response) => {
      try {
        const body = req.body as {
          name?: string;
          code?: string;
          type?: 'state' | 'union_territory';
        };
        const name = String(body.name || '').trim().replace(/\s+/g, ' ');
        if (name.length < 2 || name.length > 80) {
          res.status(400).json({ error: 'State name must be 2–80 characters.' });
          return;
        }
        const normName = normalizeLocationKey(name);
        const [dup] = await db
          .select()
          .from(states)
          .where(eq(states.normalizedName, normName))
          .limit(1);
        if (dup) {
          res.status(409).json({ error: `State "${dup.name}" already exists.` });
          return;
        }

        const [inserted] = await db
          .insert(states)
          .values({
            name,
            normalizedName: normName,
            code: (body.code || name.slice(0, 2)).trim().toUpperCase().slice(0, 4),
            type: body.type === 'union_territory' ? 'union_territory' : 'state',
            isActive: true,
            isCustom: true,
          })
          .returning();

        await createAuditEntry({
          actorUid: req.user!.uid,
          actorEmail: req.user!.email || 'admin@nestiva.local',
          actorRole: req.userRole as 'admin' | 'super_admin',
          action: 'ADD_STATE',
          targetType: 'location',
          targetId: `state_${inserted.id}`,
          summary: `Added state "${inserted.name}" (${inserted.code}).`,
        });

        res.status(201).json({ state: inserted });
      } catch (error) {
        console.error('Add state error:', error);
        res.status(500).json({ error: 'Failed to add state.' });
      }
    },
  );

  app.patch(
    '/api/admin/states/:id',
    requireAuth,
    requireRole('admin', 'super_admin'),
    async (req: AuthRequest, res: Response) => {
      try {
        const id = Number(req.params.id);
        const [existing] = await db.select().from(states).where(eq(states.id, id)).limit(1);
        if (!existing) {
          res.status(404).json({ error: 'State not found.' });
          return;
        }
        const body = req.body as { isActive?: boolean; name?: string };
        const [updated] = await db
          .update(states)
          .set({
            isActive: typeof body.isActive === 'boolean' ? body.isActive : existing.isActive,
            name: body.name ? body.name.trim() : existing.name,
          })
          .where(eq(states.id, id))
          .returning();

        res.json({ state: updated });
      } catch (error) {
        console.error('Update state error:', error);
        res.status(500).json({ error: 'Failed to update state.' });
      }
    },
  );

  app.post(
    '/api/admin/cities',
    requireAuth,
    requireRole('admin', 'super_admin'),
    async (req: AuthRequest, res: Response) => {
      try {
        const body = req.body as { stateName?: string; name?: string };
        const stateName = String(body.stateName || '').trim().replace(/\s+/g, ' ');
        const cityName = String(body.name || '').trim().replace(/\s+/g, ' ');
        if (stateName.length < 2 || cityName.length < 2) {
          res.status(400).json({ error: 'Both State and City name are required.' });
          return;
        }

        const normState = normalizeLocationKey(stateName);
        const normKey = `${normState}::${normalizeLocationKey(cityName)}`;
        const [dup] = await db
          .select()
          .from(cities)
          .where(eq(cities.normalizedKey, normKey))
          .limit(1);
        if (dup) {
          res.status(409).json({
            error: `City "${dup.name}" already exists under ${dup.stateName}.`,
          });
          return;
        }

        await ensureStateAndCityInDb(stateName, cityName);
        const [inserted] = await db
          .select()
          .from(cities)
          .where(eq(cities.normalizedKey, normKey))
          .limit(1);

        await createAuditEntry({
          actorUid: req.user!.uid,
          actorEmail: req.user!.email || 'admin@nestiva.local',
          actorRole: req.userRole as 'admin' | 'super_admin',
          action: 'ADD_CITY',
          targetType: 'location',
          targetId: `city_${inserted?.id || Date.now()}`,
          summary: `Added city "${cityName}" under ${stateName}.`,
        });

        res.status(201).json({ city: inserted });
      } catch (error) {
        console.error('Add city error:', error);
        res.status(500).json({ error: 'Failed to add city.' });
      }
    },
  );

  app.patch(
    '/api/admin/cities/:id',
    requireAuth,
    requireRole('admin', 'super_admin'),
    async (req: AuthRequest, res: Response) => {
      try {
        const id = Number(req.params.id);
        const [existing] = await db.select().from(cities).where(eq(cities.id, id)).limit(1);
        if (!existing) {
          res.status(404).json({ error: 'City not found.' });
          return;
        }
        const body = req.body as { isActive?: boolean; name?: string };
        const [updated] = await db
          .update(cities)
          .set({
            isActive: typeof body.isActive === 'boolean' ? body.isActive : existing.isActive,
            name: body.name ? body.name.trim() : existing.name,
          })
          .where(eq(cities.id, id))
          .returning();

        res.json({ city: updated });
      } catch (error) {
        console.error('Update city error:', error);
        res.status(500).json({ error: 'Failed to update city.' });
      }
    },
  );

  // Admin & Super Admin Governance: Users & Audit Logs
  app.get(
    '/api/admin/users',
    requireAuth,
    requireRole('admin', 'super_admin'),
    async (_req: AuthRequest, res: Response) => {
      try {
        const rows = await db.select().from(users).orderBy(desc(users.createdAt)).limit(100);
        res.json({ users: rows.map(mapDbUser) });
      } catch (error) {
        console.error('Admin users error:', error);
        res.status(500).json({ error: 'Failed to fetch members.' });
      }
    },
  );

  app.patch(
    '/api/admin/users/:uid/role',
    requireAuth,
    requireRole('super_admin'),
    async (req: AuthRequest, res: Response) => {
      try {
        const targetUid = String(req.params.uid || '');
        const newRole = (req.body as { role?: AuthenticatedRole })?.role;
        if (!newRole || !['buyer', 'seller', 'agent', 'admin', 'super_admin'].includes(newRole)) {
          res.status(400).json({ error: 'Invalid role value.' });
          return;
        }

        const [target] = await db.select().from(users).where(eq(users.uid, targetUid)).limit(1);
        if (!target) {
          res.status(404).json({ error: 'Target user not found.' });
          return;
        }

        const nextAgentStatus =
          newRole === 'agent'
            ? target.agentStatus === 'verified'
              ? 'verified'
              : 'pending'
            : 'none';

        const [updated] = await db
          .update(users)
          .set({ role: newRole, agentStatus: nextAgentStatus, updatedAt: new Date() })
          .where(eq(users.uid, targetUid))
          .returning();

        await createAuditEntry({
          actorUid: req.user!.uid,
          actorEmail: req.user!.email || 'super_admin@nestiva.local',
          actorRole: 'super_admin',
          action: 'CHANGE_USER_ROLE',
          targetType: 'user',
          targetId: targetUid,
          summary: `Assigned role ${newRole} to ${target.email}.`,
        });

        res.json({ user: mapDbUser(updated) });
      } catch (error) {
        console.error('Change user role error:', error);
        res.status(500).json({ error: 'Failed to update member role.' });
      }
    },
  );

  app.get(
    '/api/admin/audit-logs',
    requireAuth,
    requireRole('admin', 'super_admin'),
    async (_req: AuthRequest, res: Response) => {
      try {
        const rows = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(60);
        res.json({
          auditLogs: rows.map((r) => ({
            id: String(r.id),
            actorId: r.actorUid,
            actorEmail: r.actorEmail,
            actorRole: r.actorRole as 'admin' | 'super_admin',
            action: r.action,
            targetType: r.targetType as AuditLogEntry['targetType'],
            targetId: r.targetId,
            summary: r.summary,
            createdAt: r.createdAt.toISOString(),
          })),
        });
      } catch (error) {
        console.error('Audit logs error:', error);
        res.status(500).json({ error: 'Failed to load audit logs.' });
      }
    },
  );

  // Mount Vite Dev Middleware OR Production Static Assets + SPA Multi-Page Fallback
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NESTIVA server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
