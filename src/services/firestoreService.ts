import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { inferPropertyCategory } from '../data/propertyTypesSeed';
import { SEED_AGENTS, SEED_PROPERTIES } from '../data/seedCatalog';
import type {
  AgentProfile,
  AuditLogEntry,
  AuthenticatedRole,
  ListingStatus,
  PropertyInquiry,
  PropertyListing,
  UserProfile,
} from '../types/nestiva';
import { sanitizeId } from '../utils/marketplace';

export const BOOTSTRAP_SUPER_ADMIN_EMAIL = 'devrajchauhansvma@gmail.com';

// Deduplicate concurrent syncUserProfile calls for the same Firebase UID
// (prevents race between signInWithPopup and onAuthStateChanged).
const inFlightUserSync = new Map<string, Promise<UserProfile>>();

function timestampToIso(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (typeof (val as Timestamp).toDate === 'function') {
    return (val as Timestamp).toDate().toISOString();
  }
  return new Date().toISOString();
}

export function formatReadableAuthError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error || 'Authentication failed');
  let detail = raw;
  try {
    const parsed = JSON.parse(raw) as { error?: string; path?: string };
    if (parsed.error) detail = parsed.error;
  } catch {
    // plain message
  }

  if (/popup-closed-by-user/i.test(detail)) {
    return 'Google Sign-In window was closed before completing login.';
  }
  if (/popup-blocked/i.test(detail)) {
    return 'Pop-up blocked by your browser. Please allow pop-ups for NESTIVA and try again.';
  }
  if (/unauthorized-domain/i.test(detail)) {
    return 'This preview domain is not authorized in Firebase Auth settings. Check Firebase Console Authorized Domains.';
  }
  if (/operation-not-allowed/i.test(detail)) {
    return 'This sign-in method is currently disabled in the Firebase Console.';
  }
  if (/invalid-credential|wrong-password|user-not-found/i.test(detail)) {
    return 'Invalid email or password. Please verify your credentials and try again.';
  }
  if (/email-already-in-use/i.test(detail)) {
    return 'An account with this email already exists. Switch to Sign In or use Google Sign-In.';
  }
  if (/weak-password/i.test(detail)) {
    return 'Choose a stronger password with at least 6 characters.';
  }
  if (/Missing or insufficient permissions|permission-denied/i.test(detail)) {
    return 'Permission denied while syncing your NESTIVA profile. Please retry or contact support if this persists.';
  }
  if (/network-request-failed|client is offline/i.test(detail)) {
    return 'Network interruption while reaching Firebase. Check your connection and try again.';
  }
  return detail;
}

export async function syncUserProfile(
  firebaseUser: User,
  preferredRole?: 'buyer' | 'seller' | 'agent',
  reraLicense?: string,
  city?: string,
  state?: string,
): Promise<UserProfile> {
  const uid = firebaseUser.uid;
  const existingPromise = inFlightUserSync.get(uid);
  if (existingPromise) {
    return existingPromise;
  }

  const task = performSyncUserProfile(firebaseUser, preferredRole, reraLicense, city, state).finally(
    () => {
      inFlightUserSync.delete(uid);
    },
  );
  inFlightUserSync.set(uid, task);
  return task;
}

async function performSyncUserProfile(
  firebaseUser: User,
  preferredRole?: 'buyer' | 'seller' | 'agent',
  reraLicense?: string,
  city?: string,
  state?: string,
): Promise<UserProfile> {
  const uid = firebaseUser.uid;
  const userRef = doc(db, 'users', uid);
  const path = `users/${uid}`;
  const isBootstrap =
    (firebaseUser.email || '').trim().toLowerCase() === BOOTSTRAP_SUPER_ADMIN_EMAIL &&
    firebaseUser.emailVerified === true;

  const providerId = firebaseUser.providerData?.[0]?.providerId || 'google.com';
  const safeDisplayName = (
    firebaseUser.displayName ||
    firebaseUser.email?.split('@')[0] ||
    'NESTIVA Member'
  )
    .trim()
    .slice(0, 120);
  const safeEmail = (firebaseUser.email || `${uid}@users.nestiva.local`).trim().slice(0, 180);
  const safePhoto = firebaseUser.photoURL ? firebaseUser.photoURL.trim().slice(0, 500) : undefined;

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data();
      const existingRole = (data.role as AuthenticatedRole) || 'buyer';
      const resolvedRole: AuthenticatedRole = isBootstrap ? 'super_admin' : existingRole;
      const existingAgentStatus = (data.agentStatus as UserProfile['agentStatus']) || 'none';

      // Build minimal permitted profile update preserving existing roles and timestamps
      const updates: Record<string, unknown> = {
        displayName: safeDisplayName || String(data.displayName || 'NESTIVA Member').slice(0, 120),
        provider: providerId.slice(0, 64),
        lastLoginAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      if (safeEmail && String(data.email || '').toLowerCase() !== safeEmail.toLowerCase()) {
        updates.email = safeEmail;
      }
      if (safePhoto) {
        updates.photoURL = safePhoto;
      }
      if (isBootstrap && existingRole !== 'super_admin') {
        updates.role = 'super_admin';
        updates.agentStatus = existingAgentStatus;
      }

      await updateDoc(userRef, updates);

      return {
        uid,
        displayName: String(updates.displayName || data.displayName || safeDisplayName),
        email: String(updates.email || data.email || safeEmail),
        photoURL: safePhoto || (data.photoURL ? String(data.photoURL) : undefined),
        role: resolvedRole,
        agentStatus: existingAgentStatus,
        state: data.state ? String(data.state) : state?.trim() || undefined,
        city: data.city ? String(data.city) : city?.trim() || undefined,
        phone: data.phone ? String(data.phone) : undefined,
        reraLicense: data.reraLicense ? String(data.reraLicense) : undefined,
        createdAt: timestampToIso(data.createdAt),
        updatedAt: new Date().toISOString(),
      };
    }

    const chosenRole: AuthenticatedRole = isBootstrap
      ? 'super_admin'
      : preferredRole || 'buyer';
    const agentStatus = chosenRole === 'agent' ? 'pending' : 'none';

    const payload: Record<string, unknown> = {
      uid,
      displayName: safeDisplayName,
      email: safeEmail,
      provider: providerId.slice(0, 64),
      role: chosenRole,
      agentStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      lastLoginAt: serverTimestamp(),
    };
    if (safePhoto) {
      payload.photoURL = safePhoto;
    }
    if (state?.trim()) {
      payload.state = state.trim().slice(0, 80);
    }
    if (city?.trim()) {
      payload.city = city.trim().slice(0, 80);
    }
    if (reraLicense?.trim()) {
      payload.reraLicense = reraLicense.trim().slice(0, 64);
    }

    await setDoc(userRef, payload);

    if (chosenRole === 'agent') {
      const agentRef = doc(db, 'agents', uid);
      try {
        await setDoc(agentRef, {
          uid,
          name: safeDisplayName,
          state: (state || 'Gujarat').slice(0, 80),
          city: (city || 'Ahmedabad').slice(0, 80),
          specialty: 'Residential, Commercial & Industrial Advisory',
          reraLicense: (reraLicense || 'PENDING-RERA-REVIEW').slice(0, 64),
          bio: 'Independent real estate advisor registered with NESTIVA.',
          verified: false,
          activeListingsCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (agentErr) {
        console.warn('Optional agent directory creation deferred:', agentErr);
      }
    }

    return {
      uid,
      displayName: safeDisplayName,
      email: safeEmail,
      photoURL: safePhoto,
      role: chosenRole,
      agentStatus,
      state: state?.trim() || undefined,
      city: city?.trim() || undefined,
      reraLicense: reraLicense?.trim() || undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function switchOwnBasicRole(
  uid: string,
  newRole: 'buyer' | 'seller' | 'agent',
  reraLicense?: string,
  city?: string,
  state?: string,
): Promise<void> {
  const userRef = doc(db, 'users', uid);
  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) return;
    const prev = snap.data();
    const nextAgentStatus =
      newRole === 'agent'
        ? prev.agentStatus === 'verified'
          ? 'verified'
          : 'pending'
        : 'none';
    const updates: Record<string, unknown> = {
      role: newRole,
      agentStatus: nextAgentStatus,
      updatedAt: serverTimestamp(),
    };
    if (state?.trim()) updates.state = state.trim().slice(0, 80);
    if (city?.trim()) updates.city = city.trim().slice(0, 80);
    if (reraLicense?.trim()) updates.reraLicense = reraLicense.trim().slice(0, 64);
    await updateDoc(userRef, updates);

    if (newRole === 'agent') {
      const agentRef = doc(db, 'agents', uid);
      const agentSnap = await getDoc(agentRef);
      if (!agentSnap.exists()) {
        await setDoc(agentRef, {
          uid,
          name: String(prev.displayName || 'NESTIVA Advisor').slice(0, 120),
          state: (state || prev.state || 'Gujarat').slice(0, 80),
          city: (city || prev.city || 'Ahmedabad').slice(0, 80),
          specialty: 'Residential, Commercial & Industrial Advisory',
          reraLicense: (reraLicense || prev.reraLicense || 'PENDING-RERA-REVIEW').slice(0, 64),
          bio: 'Registered property advisor on NESTIVA.',
          verified: false,
          activeListingsCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function fetchPublishedProperties(): Promise<PropertyListing[]> {
  try {
    const q = query(
      collection(db, 'properties'),
      where('status', '==', 'published'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapPropertyDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'properties');
  }
}

export async function fetchMyProperties(uid: string): Promise<PropertyListing[]> {
  try {
    const q = query(
      collection(db, 'properties'),
      where('ownerId', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapPropertyDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'properties');
  }
}

export async function fetchAdminAllProperties(): Promise<PropertyListing[]> {
  try {
    const q = query(collection(db, 'properties'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapPropertyDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'properties');
  }
}

export async function createPropertyInFirestore(
  listing: Omit<PropertyListing, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const id = sanitizeId(`nest_${listing.city.toLowerCase()}_${Date.now()}`);
  try {
    const payload: Record<string, unknown> = {
      title: listing.title.trim().slice(0, 140),
      state: (listing.state || 'Gujarat').trim().slice(0, 80),
      city: listing.city.trim().slice(0, 80),
      locality: listing.locality.trim().slice(0, 100),
      intent: listing.intent,
      propertyType: listing.propertyType,
      priceINR: Number(listing.priceINR),
      areaSqFt: Number(listing.areaSqFt),
      bedrooms: Math.round(listing.bedrooms),
      bathrooms: Math.round(listing.bathrooms),
      reraId: listing.reraId.trim().slice(0, 64),
      status: listing.status,
      featured: Boolean(listing.featured),
      ownerId: listing.ownerId,
      ownerName: listing.ownerName.trim().slice(0, 120),
      imageKey: listing.imageKey,
      description: listing.description.trim().slice(0, 2000),
      highlights: listing.highlights.slice(0, 8).map((h) => h.trim().slice(0, 80)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (listing.facing) payload.facing = listing.facing.trim().slice(0, 40);
    if (listing.possession) payload.possession = listing.possession.trim().slice(0, 60);
    if (listing.tag) payload.tag = listing.tag.trim().slice(0, 32);
    if (listing.agentId) payload.agentId = listing.agentId;

    await setDoc(doc(db, 'properties', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `properties/${id}`);
  }
}

export async function updatePropertyStatusInFirestore(
  propertyId: string,
  status: ListingStatus,
  featured?: boolean,
): Promise<void> {
  const safeId = sanitizeId(propertyId);
  try {
    const updates: Record<string, unknown> = {
      status,
      updatedAt: serverTimestamp(),
    };
    if (typeof featured === 'boolean') {
      updates.featured = featured;
    }
    await updateDoc(doc(db, 'properties', safeId), updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `properties/${safeId}`);
  }
}

export async function createInquiryInFirestore(
  inquiry: Omit<PropertyInquiry, 'id' | 'status' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const id = sanitizeId(`inq_${Date.now()}`);
  try {
    const payload: Record<string, unknown> = {
      propertyId: sanitizeId(inquiry.propertyId),
      propertyTitle: inquiry.propertyTitle.trim().slice(0, 140),
      state: (inquiry.state || 'Gujarat').trim().slice(0, 80),
      city: inquiry.city.trim().slice(0, 80),
      buyerId: inquiry.buyerId,
      buyerName: inquiry.buyerName.trim().slice(0, 120),
      buyerEmail: inquiry.buyerEmail.trim().slice(0, 180),
      sellerId: inquiry.sellerId,
      type: inquiry.type,
      message: inquiry.message.trim().slice(0, 1000),
      status: 'new',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (inquiry.agentId) payload.agentId = inquiry.agentId;
    if (inquiry.offerAmountINR && inquiry.offerAmountINR > 0) {
      payload.offerAmountINR = Number(inquiry.offerAmountINR);
    }
    if (inquiry.preferredDate) payload.preferredDate = inquiry.preferredDate.slice(0, 40);

    await setDoc(doc(db, 'inquiries', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `inquiries/${id}`);
  }
}

export async function fetchScopedInquiries(
  uid: string,
  role: AuthenticatedRole,
): Promise<PropertyInquiry[]> {
  try {
    let q;
    if (role === 'admin' || role === 'super_admin') {
      q = query(collection(db, 'inquiries'), limit(50));
    } else if (role === 'seller') {
      q = query(collection(db, 'inquiries'), where('sellerId', '==', uid), limit(50));
    } else if (role === 'agent') {
      q = query(collection(db, 'inquiries'), where('agentId', '==', uid), limit(50));
    } else {
      q = query(collection(db, 'inquiries'), where('buyerId', '==', uid), limit(50));
    }
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapInquiryDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'inquiries');
  }
}

export async function updateInquiryStatusInFirestore(
  inquiryId: string,
  status: PropertyInquiry['status'],
): Promise<void> {
  const safeId = sanitizeId(inquiryId);
  try {
    await updateDoc(doc(db, 'inquiries', safeId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `inquiries/${safeId}`);
  }
}

export async function fetchVerifiedAgents(): Promise<AgentProfile[]> {
  try {
    const q = query(collection(db, 'agents'), where('verified', '==', true), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapAgentDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'agents');
  }
}

export async function fetchAdminAllAgents(): Promise<AgentProfile[]> {
  try {
    const q = query(collection(db, 'agents'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapAgentDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'agents');
  }
}

export async function setAgentVerifiedInFirestore(
  agentUid: string,
  verified: boolean,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'agents', agentUid), {
      verified,
      updatedAt: serverTimestamp(),
    });
    const userRef = doc(db, 'users', agentUid);
    const userSnap = await getDoc(userRef);
    if (userSnap.exists()) {
      await updateDoc(userRef, {
        agentStatus: verified ? 'verified' : 'pending',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `agents/${agentUid}`);
  }
}

export async function fetchSavedPropertyIds(uid: string): Promise<string[]> {
  try {
    const q = query(collection(db, 'savedProperties'), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => String(d.data().propertyId));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'savedProperties');
  }
}

export async function toggleSavedPropertyInFirestore(
  uid: string,
  propertyId: string,
  currentlySaved: boolean,
): Promise<void> {
  const safePropId = sanitizeId(propertyId);
  const savedId = `${uid}_${safePropId}`;
  try {
    if (currentlySaved) {
      await deleteDoc(doc(db, 'savedProperties', savedId));
    } else {
      await setDoc(doc(db, 'savedProperties', savedId), {
        userId: uid,
        propertyId: safePropId,
        savedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      currentlySaved ? OperationType.DELETE : OperationType.CREATE,
      `savedProperties/${savedId}`,
    );
  }
}

export async function fetchAdminUsers(): Promise<UserProfile[]> {
  try {
    const q = query(collection(db, 'users'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      uid: String(d.data().uid || d.id),
      displayName: String(d.data().displayName || ''),
      email: String(d.data().email || ''),
      photoURL: d.data().photoURL ? String(d.data().photoURL) : undefined,
      role: (d.data().role as AuthenticatedRole) || 'buyer',
      agentStatus: (d.data().agentStatus as UserProfile['agentStatus']) || 'none',
      state: d.data().state ? String(d.data().state) : undefined,
      city: d.data().city ? String(d.data().city) : undefined,
      phone: d.data().phone ? String(d.data().phone) : undefined,
      reraLicense: d.data().reraLicense ? String(d.data().reraLicense) : undefined,
      createdAt: timestampToIso(d.data().createdAt),
      updatedAt: timestampToIso(d.data().updatedAt),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function updateUserRoleBySuperAdmin(
  targetUser: UserProfile,
  newRole: AuthenticatedRole,
  actorUid: string,
): Promise<void> {
  const targetUid = targetUser.uid;
  const nextAgentStatus =
    newRole === 'agent'
      ? targetUser.agentStatus === 'verified'
        ? 'verified'
        : 'pending'
      : 'none';
  try {
    await updateDoc(doc(db, 'users', targetUid), {
      role: newRole,
      agentStatus: nextAgentStatus,
      updatedAt: serverTimestamp(),
    });
    if (newRole === 'admin' || newRole === 'super_admin') {
      await setDoc(doc(db, 'admins', targetUid), {
        uid: targetUid,
        email: targetUser.email.slice(0, 180),
        role: newRole,
        grantedBy: actorUid,
        createdAt: serverTimestamp(),
      });
    } else {
      const adminSnap = await getDoc(doc(db, 'admins', targetUid));
      if (adminSnap.exists()) {
        await deleteDoc(doc(db, 'admins', targetUid));
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${targetUid}`);
  }
}

export async function appendAuditLog(entry: {
  actorId: string;
  actorEmail: string;
  actorRole: 'admin' | 'super_admin';
  action: string;
  targetType: AuditLogEntry['targetType'];
  targetId: string;
  summary: string;
}): Promise<void> {
  const logId = sanitizeId(`log_${Date.now()}`);
  try {
    await setDoc(doc(db, 'auditLogs', logId), {
      actorId: entry.actorId,
      actorEmail: entry.actorEmail.slice(0, 180),
      actorRole: entry.actorRole,
      action: entry.action.slice(0, 80),
      targetType: entry.targetType,
      targetId: sanitizeId(entry.targetId),
      summary: entry.summary.slice(0, 300),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `auditLogs/${logId}`);
  }
}

export async function fetchAuditLogs(): Promise<AuditLogEntry[]> {
  try {
    const q = query(collection(db, 'auditLogs'), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      actorId: String(d.data().actorId || ''),
      actorEmail: String(d.data().actorEmail || ''),
      actorRole: (d.data().actorRole as 'admin' | 'super_admin') || 'admin',
      action: String(d.data().action || ''),
      targetType: (d.data().targetType as AuditLogEntry['targetType']) || 'property',
      targetId: String(d.data().targetId || ''),
      summary: String(d.data().summary || ''),
      createdAt: timestampToIso(d.data().createdAt),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'auditLogs');
  }
}

export async function seedCatalogToFirestore(actor: UserProfile): Promise<number> {
  let count = 0;
  for (const prop of SEED_PROPERTIES.slice(0, 6)) {
    const safeId = sanitizeId(prop.id);
    const ref = doc(db, 'properties', safeId);
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        title: prop.title,
        state: prop.state || 'Gujarat',
        city: prop.city,
        locality: prop.locality,
        intent: prop.intent,
        propertyType: prop.propertyType,
        priceINR: prop.priceINR,
        areaSqFt: prop.areaSqFt,
        bedrooms: prop.bedrooms,
        bathrooms: prop.bathrooms,
        facing: prop.facing || 'East Facing',
        possession: prop.possession || 'Ready to Move',
        reraId: prop.reraId,
        status: prop.status,
        featured: prop.featured,
        tag: prop.tag || 'For Sale',
        ownerId: actor.uid,
        ownerName: actor.displayName,
        agentId: prop.agentId || '',
        imageKey: prop.imageKey,
        description: prop.description,
        highlights: prop.highlights,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      count += 1;
    }
  }
  for (const agent of SEED_AGENTS.slice(0, 3)) {
    const safeId = sanitizeId(agent.uid);
    const ref = doc(db, 'agents', safeId);
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        uid: safeId,
        name: agent.name,
        state: agent.state || 'Gujarat',
        city: agent.city,
        specialty: agent.specialty,
        reraLicense: agent.reraLicense,
        bio: agent.bio || '',
        verified: agent.verified,
        activeListingsCount: agent.activeListingsCount,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  }
  return count;
}

function mapPropertyDoc(id: string, d: Record<string, unknown>): PropertyListing {
  const propType = String(d.propertyType || 'Villa');
  return {
    id,
    title: String(d.title || ''),
    state: String(d.state || 'Gujarat'),
    city: String(d.city || 'Ahmedabad'),
    locality: String(d.locality || ''),
    intent: (d.intent as PropertyListing['intent']) || 'buy',
    propertyType: propType,
    propertyCategory: inferPropertyCategory(propType),
    priceINR: Number(d.priceINR || 0),
    areaSqFt: Number(d.areaSqFt || 0),
    bedrooms: Number(d.bedrooms || 0),
    bathrooms: Number(d.bathrooms || 0),
    facing: d.facing ? String(d.facing) : undefined,
    possession: d.possession ? String(d.possession) : undefined,
    reraId: String(d.reraId || ''),
    status: (d.status as ListingStatus) || 'published',
    featured: Boolean(d.featured),
    tag: d.tag ? String(d.tag) : undefined,
    ownerId: String(d.ownerId || ''),
    ownerName: String(d.ownerName || ''),
    agentId: d.agentId ? String(d.agentId) : undefined,
    imageKey: (d.imageKey as PropertyListing['imageKey']) || 'ahmedabad_pavilion',
    description: String(d.description || ''),
    highlights: Array.isArray(d.highlights) ? d.highlights.map(String) : ['RERA Verified'],
    createdAt: timestampToIso(d.createdAt),
    updatedAt: timestampToIso(d.updatedAt),
  };
}

function mapInquiryDoc(id: string, d: Record<string, unknown>): PropertyInquiry {
  return {
    id,
    propertyId: String(d.propertyId || ''),
    propertyTitle: String(d.propertyTitle || ''),
    state: String(d.state || 'Gujarat'),
    city: String(d.city || ''),
    buyerId: String(d.buyerId || ''),
    buyerName: String(d.buyerName || ''),
    buyerEmail: String(d.buyerEmail || ''),
    sellerId: String(d.sellerId || ''),
    agentId: d.agentId ? String(d.agentId) : undefined,
    type: (d.type as PropertyInquiry['type']) || 'viewing',
    offerAmountINR: d.offerAmountINR ? Number(d.offerAmountINR) : undefined,
    preferredDate: d.preferredDate ? String(d.preferredDate) : undefined,
    message: String(d.message || ''),
    status: (d.status as PropertyInquiry['status']) || 'new',
    createdAt: timestampToIso(d.createdAt),
    updatedAt: timestampToIso(d.updatedAt),
  };
}

function mapAgentDoc(id: string, d: Record<string, unknown>): AgentProfile {
  return {
    uid: String(d.uid || id),
    name: String(d.name || ''),
    state: String(d.state || 'Gujarat'),
    city: String(d.city || 'Ahmedabad'),
    specialty: String(d.specialty || ''),
    reraLicense: String(d.reraLicense || ''),
    bio: d.bio ? String(d.bio) : undefined,
    verified: Boolean(d.verified),
    activeListingsCount: Number(d.activeListingsCount || 0),
    createdAt: timestampToIso(d.createdAt),
    updatedAt: timestampToIso(d.updatedAt),
  };
}
