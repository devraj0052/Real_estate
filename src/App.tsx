import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { CheckCircle2 } from 'lucide-react';
import { AboutAndServices } from './components/AboutAndServices';
import { AdvancedSearchPage } from './components/AdvancedSearchPage';
import { AuthModal } from './components/AuthModal';
import { BuyPropertiesPage } from './components/BuyPropertiesPage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { HeroSearch } from './components/HeroSearch';
import { ListPropertyPage } from './components/ListPropertyPage';
import { Navbar } from './components/Navbar';
import { PropertyCatalog } from './components/PropertyCatalog';
import { PropertyDetailPage } from './components/PropertyDetailPage';
import { RoleDashboard } from './components/RoleDashboard';
import { INDIA_STATES_AND_CITIES, normalizeLocationKey } from './data/indiaLocations';
import { PROPERTY_TYPE_SEEDS } from './data/propertyTypesSeed';
import {
  SEED_AGENTS,
  SEED_AUDIT_LOGS,
  SEED_DEMO_USERS,
  SEED_INQUIRIES,
  SEED_PROPERTIES,
} from './data/seedCatalog';
import { auth, googleProvider, testFirestoreConnection } from './firebase';
import {
  createCityApi,
  createConsultationApi,
  createInquiryApi,
  createPropertyApi,
  createPropertyTypeApi,
  createStateApi,
  fetchAdminUsersApi,
  fetchAgentsApi,
  fetchAuditLogsApi,
  fetchInquiriesApi,
  fetchMarketplaceMeta,
  fetchPropertiesApi,
  fetchPropertyDetailApi,
  fetchSavedPropertyIdsApi,
  setAgentVerifiedApi,
  syncBackendUser,
  toggleSavedPropertyApi,
  updateCityApi,
  updateInquiryStatusApi,
  updatePropertyStatusApi,
  updatePropertyTypeApi,
  updateStateApi,
  updateUserRoleApi,
} from './services/apiClient';
import {
  appendAuditLog,
  createInquiryInFirestore,
  createPropertyInFirestore,
  fetchAdminAllAgents,
  fetchAdminAllProperties,
  fetchAdminUsers,
  fetchAuditLogs,
  fetchPublishedProperties,
  fetchSavedPropertyIds,
  fetchScopedInquiries,
  fetchVerifiedAgents,
  formatReadableAuthError,
  seedCatalogToFirestore,
  setAgentVerifiedInFirestore,
  switchOwnBasicRole,
  syncUserProfile,
  toggleSavedPropertyInFirestore,
  updateInquiryStatusInFirestore,
  updatePropertyStatusInFirestore,
  updateUserRoleBySuperAdmin,
} from './services/firestoreService';
import type {
  AgentProfile,
  AuditLogEntry,
  AuthenticatedRole,
  CityItem,
  ListingStatus,
  PropertyCategory,
  PropertyFieldProfile,
  PropertyInquiry,
  PropertyListing,
  PropertyTypeItem,
  SearchFilters,
  StateItem,
  UserProfile,
} from './types/nestiva';
import {
  DEFAULT_SEARCH_FILTERS,
  filterProperties,
  inferPropertyCategory,
  validateBudgetRange,
} from './utils/marketplace';

const INITIAL_PROPERTY_TYPES: PropertyTypeItem[] = PROPERTY_TYPE_SEEDS.map((pt, idx) => ({
  id: idx + 1,
  name: pt.name,
  slug: pt.slug,
  category: pt.category,
  fieldProfile: pt.fieldProfile,
  defaultBedrooms: pt.defaultBedrooms,
  isActive: true,
  sortOrder: pt.sortOrder,
}));

const INITIAL_STATES: StateItem[] = INDIA_STATES_AND_CITIES.map((st, idx) => ({
  id: idx + 1,
  name: st.name,
  code: st.code,
  type: st.type,
  isActive: true,
  isCustom: false,
}));

const INITIAL_CITIES: CityItem[] = (() => {
  const list: CityItem[] = [];
  let cid = 1;
  INDIA_STATES_AND_CITIES.forEach((st, idx) => {
    const stateId = idx + 1;
    st.cities.forEach((cName) => {
      list.push({
        id: cid++,
        stateId,
        stateName: st.name,
        name: cName,
        isActive: true,
        isCustom: false,
      });
    });
  });
  return list;
})();

function normalizePath(pathname: string): string {
  const cleaned = pathname.replace(/\/+$/, '');
  return cleaned || '/';
}

function NestivaApp() {
  const [currentPath, setCurrentPath] = useState<string>(() =>
    typeof window !== 'undefined' ? normalizePath(window.location.pathname) : '/',
  );

  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [demoRole, setDemoRole] = useState<AuthenticatedRole | null>(null);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [filters, setFilters] = useState<SearchFilters>(DEFAULT_SEARCH_FILTERS);
  const [globalToast, setGlobalToast] = useState<string | null>(null);

  // Marketplace & Metadata State (hydrated from Cloud SQL /api/* + Firestore + deterministic seed fallback)
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [backendAvailable, setBackendAvailable] = useState(false);
  const [propertyTypes, setPropertyTypes] = useState<PropertyTypeItem[]>(INITIAL_PROPERTY_TYPES);
  const [states, setStates] = useState<StateItem[]>(INITIAL_STATES);
  const [cities, setCities] = useState<CityItem[]>(INITIAL_CITIES);
  const [properties, setProperties] = useState<PropertyListing[]>(SEED_PROPERTIES);
  const [apiResults, setApiResults] = useState<{ items: PropertyListing[]; total: number } | null>(
    null,
  );
  const [detailProperty, setDetailProperty] = useState<PropertyListing | null>(null);

  const [agents, setAgents] = useState<AgentProfile[]>(SEED_AGENTS);
  const [inquiries, setInquiries] = useState<PropertyInquiry[]>(SEED_INQUIRIES);
  const [users, setUsers] = useState<UserProfile[]>(SEED_DEMO_USERS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(SEED_AUDIT_LOGS);
  const [savedIds, setSavedIds] = useState<string[]>(['nest_ahm_amaltas']);

  const isLiveMode = Boolean(currentUser);

  const notify = useCallback((msg: string) => {
    setGlobalToast(msg);
    window.setTimeout(() => setGlobalToast(null), 4000);
  }, []);

  const navigate = useCallback((path: string) => {
    const nextPath = normalizePath(path);
    if (typeof window !== 'undefined' && normalizePath(window.location.pathname) !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setCurrentPath(nextPath);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Boot Firestore connection check + public API metadata & catalog + Firebase Auth listener
  useEffect(() => {
    testFirestoreConnection();

    const loadPublic = async () => {
      try {
        const [meta, propPage, liveAgents] = await Promise.all([
          fetchMarketplaceMeta(false),
          fetchPropertiesApi(DEFAULT_SEARCH_FILTERS),
          fetchAgentsApi(false),
        ]);
        if (meta.propertyTypes.length > 0) setPropertyTypes(meta.propertyTypes);
        if (meta.states.length > 0) setStates(meta.states);
        if (meta.cities.length > 0) setCities(meta.cities);
        if (propPage.items.length > 0) {
          setProperties(propPage.items);
          setApiResults({ items: propPage.items, total: propPage.total });
        }
        if (liveAgents.length > 0) setAgents(liveAgents);
        setBackendAvailable(true);
      } catch {
        // Fallback to Firestore / deterministic seed catalog
        try {
          const [liveProps, liveAgents] = await Promise.all([
            fetchPublishedProperties(),
            fetchVerifiedAgents(),
          ]);
          if (liveProps.length > 0) setProperties(liveProps);
          if (liveAgents.length > 0) setAgents(liveAgents);
        } catch {
          // Keep deterministic pan-India seed catalog
        }
      } finally {
        setLoadingCatalog(false);
      }
    };

    loadPublic();

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setCurrentUser(null);
        setAuthReady(true);
        return;
      }
      try {
        const profile = await syncUserProfile(fbUser);
        setCurrentUser(profile);
        setDemoRole(null);

        try {
          const synced = await syncBackendUser({
            displayName: profile.displayName,
            state: profile.state,
            city: profile.city,
            reraLicense: profile.reraLicense,
            photoURL: profile.photoURL,
          });
          setCurrentUser((prev) => ({
            ...(prev || profile),
            role: synced.role,
            agentStatus: synced.agentStatus,
          }));
        } catch {
          // Backend sync failure should never break live session
        }
      } catch (err) {
        console.error('Failed syncing user profile:', err);
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  // Re-query backend API whenever search filters change
  useEffect(() => {
    if (!backendAvailable) return;
    const budgetCheck = validateBudgetRange(
      filters.minPriceINR,
      filters.maxPriceINR,
      filters.noFixedBudget,
    );
    if (!budgetCheck.valid) return;

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetchPropertiesApi(filters);
        if (!cancelled) {
          setApiResults({ items: res.items, total: res.total });
        }
      } catch {
        // Keep client-side filtering fallback active
      }
    }, 120);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [filters, backendAvailable]);

  // Load authenticated user-scoped Cloud SQL & Firestore data
  useEffect(() => {
    if (!authReady || !currentUser) return;

    const loadUserWorkspace = async () => {
      try {
        if (backendAvailable) {
          const [saved, scopedInq] = await Promise.all([
            fetchSavedPropertyIdsApi().catch(() => fetchSavedPropertyIds(currentUser.uid)),
            fetchInquiriesApi().catch(() =>
              fetchScopedInquiries(currentUser.uid, currentUser.role),
            ),
          ]);
          setSavedIds(saved);
          setInquiries(scopedInq);

          if (currentUser.role === 'admin' || currentUser.role === 'super_admin') {
            const [metaAll, allPropsRes, allAgents, allUsers, logs] = await Promise.all([
              fetchMarketplaceMeta(true).catch(() => null),
              fetchPropertiesApi(
                { ...DEFAULT_SEARCH_FILTERS, limit: 100 },
                { includeAll: true, authenticated: true },
              ).catch(() => null),
              fetchAgentsApi(true).catch(() => fetchAdminAllAgents()),
              fetchAdminUsersApi().catch(() => fetchAdminUsers()),
              fetchAuditLogsApi().catch(() => fetchAuditLogs()),
            ]);
            if (metaAll) {
              setPropertyTypes(metaAll.propertyTypes);
              setStates(metaAll.states);
              setCities(metaAll.cities);
            }
            if (allPropsRes && allPropsRes.items.length > 0) setProperties(allPropsRes.items);
            if (allAgents.length > 0) setAgents(allAgents);
            if (allUsers.length > 0) setUsers(allUsers);
            if (logs.length > 0) setAuditLogs(logs);
            return;
          }

          if (currentUser.role === 'seller' || currentUser.role === 'agent') {
            const myRes = await fetchPropertiesApi(
              { ...DEFAULT_SEARCH_FILTERS, limit: 100 },
              { includeAll: true, ownerUid: currentUser.uid, authenticated: true },
            ).catch(() => null);
            if (myRes) {
              setProperties((prev) => {
                const map = new Map<string, PropertyListing>();
                [...prev, ...myRes.items].forEach((p) => map.set(p.id, p));
                return Array.from(map.values());
              });
            }
          }
          return;
        }

        const [saved, scopedInq] = await Promise.all([
          fetchSavedPropertyIds(currentUser.uid),
          fetchScopedInquiries(currentUser.uid, currentUser.role),
        ]);
        setSavedIds(saved);
        setInquiries(scopedInq);

        if (currentUser.role === 'admin' || currentUser.role === 'super_admin') {
          const [allProps, allAgents, allUsers, logs] = await Promise.all([
            fetchAdminAllProperties(),
            fetchAdminAllAgents(),
            fetchAdminUsers(),
            fetchAuditLogs(),
          ]);
          if (allProps.length > 0) setProperties(allProps);
          if (allAgents.length > 0) setAgents(allAgents);
          if (allUsers.length > 0) setUsers(allUsers);
          if (logs.length > 0) setAuditLogs(logs);
        }
      } catch (err) {
        console.error('Workspace load warning:', err);
      }
    };

    loadUserWorkspace();
  }, [authReady, currentUser, backendAvailable]);

  // Property Detail route fetch if navigated directly to /properties/:id
  const propertyRouteId = currentPath.startsWith('/properties/')
    ? decodeURIComponent(currentPath.slice('/properties/'.length))
    : null;

  useEffect(() => {
    if (!propertyRouteId) {
      setDetailProperty(null);
      return;
    }
    const localMatch = properties.find((p) => p.id === propertyRouteId);
    if (localMatch) {
      setDetailProperty(localMatch);
      return;
    }
    if (backendAvailable) {
      fetchPropertyDetailApi(propertyRouteId)
        .then((p) => setDetailProperty(p))
        .catch(() => setDetailProperty(null));
    }
  }, [propertyRouteId, properties, backendAvailable]);

  const localFilteredProperties = useMemo(
    () => filterProperties(properties, filters, false),
    [properties, filters],
  );

  const displayedProperties = useMemo(() => {
    if (apiResults && backendAvailable) {
      return apiResults.items;
    }
    const start = (filters.page - 1) * filters.limit;
    return localFilteredProperties.slice(start, start + filters.limit);
  }, [apiResults, backendAvailable, localFilteredProperties, filters.page, filters.limit]);

  const totalMatchingCount =
    apiResults && backendAvailable ? apiResults.total : localFilteredProperties.length;

  const verifiedPublicAgents = useMemo(() => agents.filter((a) => a.verified), [agents]);

  const handleGoogleSignIn = async (
    role: 'buyer' | 'seller' | 'agent',
    reraLicense?: string,
    city?: string,
    state?: string,
  ) => {
    if (authLoading) return;
    setAuthLoading(true);
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const profile = await syncUserProfile(result.user, role, reraLicense, city, state);
      let finalProfile = profile;
      try {
        const backendUser = await syncBackendUser({
          displayName: profile.displayName,
          preferredRole: role,
          state: profile.state || state,
          city: profile.city || city,
          reraLicense: profile.reraLicense || reraLicense,
          photoURL: profile.photoURL,
        });
        finalProfile = {
          ...profile,
          role: backendUser.role,
          agentStatus: backendUser.agentStatus,
        };
      } catch {
        // Keep Firestore profile if backend sync is unavailable
      }
      setCurrentUser(finalProfile);
      setDemoRole(null);
      setAuthModalOpen(false);
      navigate('/dashboard');
      notify(`Signed in to NESTIVA as ${finalProfile.displayName}`);
    } catch (err) {
      setAuthError(formatReadableAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEmailAuth = async (payload: {
    mode: 'signin' | 'signup';
    email: string;
    password: string;
    displayName?: string;
    role: 'buyer' | 'seller' | 'agent';
    reraLicense?: string;
    city?: string;
    state?: string;
  }) => {
    if (authLoading) return;
    setAuthLoading(true);
    setAuthError(null);
    try {
      const cred =
        payload.mode === 'signup'
          ? await createUserWithEmailAndPassword(auth, payload.email, payload.password)
          : await signInWithEmailAndPassword(auth, payload.email, payload.password);

      if (payload.mode === 'signup' && payload.displayName) {
        await updateProfile(cred.user, { displayName: payload.displayName });
      }

      const profile = await syncUserProfile(
        cred.user,
        payload.role,
        payload.reraLicense,
        payload.city,
        payload.state,
      );

      let finalProfile = profile;
      try {
        const backendUser = await syncBackendUser({
          displayName: payload.displayName || profile.displayName,
          preferredRole: payload.role,
          state: payload.state || profile.state,
          city: payload.city || profile.city,
          reraLicense: payload.reraLicense || profile.reraLicense,
        });
        finalProfile = {
          ...profile,
          role: backendUser.role,
          agentStatus: backendUser.agentStatus,
        };
      } catch {
        // Keep Firestore profile
      }

      setCurrentUser(finalProfile);
      setDemoRole(null);
      setAuthModalOpen(false);
      navigate('/dashboard');
      notify(`Signed in to NESTIVA as ${finalProfile.displayName}`);
    } catch (err) {
      setAuthError(formatReadableAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEnterDemoRole = (role: AuthenticatedRole) => {
    setDemoRole(role);
    setAuthModalOpen(false);
    navigate('/dashboard');
    notify(`Opened NESTIVA ${role.replace('_', ' ')} workspace preview`);
  };

  const handleSignOut = async () => {
    if (currentUser) {
      await signOut(auth);
      setCurrentUser(null);
    }
    setDemoRole(null);
    navigate('/');
    notify('Signed out of NESTIVA workspace');
  };

  const handleToggleSave = async (propertyId: string) => {
    const currentlySaved = savedIds.includes(propertyId);
    setSavedIds((prev) =>
      currentlySaved ? prev.filter((id) => id !== propertyId) : [...prev, propertyId],
    );
    if (currentUser) {
      try {
        if (backendAvailable) {
          await toggleSavedPropertyApi(propertyId);
        } else {
          await toggleSavedPropertyInFirestore(currentUser.uid, propertyId, currentlySaved);
        }
      } catch (err) {
        console.error('Saved toggle failed:', err);
      }
    }
  };

  const handleAddCustomLocation = (stateName: string, cityName: string) => {
    const normState = normalizeLocationKey(stateName);
    const normCity = normalizeLocationKey(cityName);

    let matchedState = states.find((s) => normalizeLocationKey(s.name) === normState);
    if (!matchedState && stateName.trim().length >= 2) {
      matchedState = {
        id: Date.now(),
        name: stateName.trim(),
        code: stateName.trim().slice(0, 2).toUpperCase(),
        type: 'state',
        isActive: true,
        isCustom: true,
      };
      setStates((prev) => [...prev, matchedState!]);
    }

    if (matchedState && cityName.trim().length >= 2) {
      const dupCity = cities.some(
        (c) =>
          normalizeLocationKey(c.stateName) === normalizeLocationKey(matchedState!.name) &&
          normalizeLocationKey(c.name) === normCity,
      );
      if (!dupCity) {
        setCities((prev) => [
          ...prev,
          {
            id: Date.now() + 1,
            stateId: matchedState!.id,
            stateName: matchedState!.name,
            name: cityName.trim(),
            isActive: true,
            isCustom: true,
          },
        ]);
      }
    }
  };

  const handleSubmitInquiry = async (payload: {
    property: PropertyListing;
    buyerName: string;
    buyerEmail: string;
    type: 'viewing' | 'offer';
    offerAmountINR?: number;
    preferredDate?: string;
    message: string;
  }) => {
    const newInquiry: PropertyInquiry = {
      id: `inq_${Date.now()}`,
      propertyId: payload.property.id,
      propertyTitle: payload.property.title,
      state: payload.property.state,
      city: payload.property.city,
      buyerId: currentUser?.uid || 'demo_buyer_1',
      buyerName: payload.buyerName,
      buyerEmail: payload.buyerEmail,
      sellerId: payload.property.ownerId,
      agentId: payload.property.agentId,
      type: payload.type,
      offerAmountINR: payload.offerAmountINR,
      preferredDate: payload.preferredDate,
      message: payload.message,
      status: 'new',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (currentUser) {
      if (backendAvailable) {
        const created = await createInquiryApi({
          propertyId: payload.property.id,
          buyerName: payload.buyerName,
          buyerEmail: payload.buyerEmail,
          type: payload.type,
          offerAmountINR: payload.offerAmountINR,
          preferredDate: payload.preferredDate,
          message: payload.message,
        });
        newInquiry.id = created.id;
      } else {
        newInquiry.id = await createInquiryInFirestore({
          propertyId: payload.property.id,
          propertyTitle: payload.property.title,
          state: payload.property.state,
          city: payload.property.city,
          buyerId: currentUser.uid,
          buyerName: payload.buyerName,
          buyerEmail: payload.buyerEmail,
          sellerId: payload.property.ownerId,
          agentId: payload.property.agentId,
          type: payload.type,
          offerAmountINR: payload.offerAmountINR,
          preferredDate: payload.preferredDate,
          message: payload.message,
        });
      }
    }

    setInquiries((prev) => [newInquiry, ...prev]);
    notify(
      payload.type === 'viewing'
        ? `Viewing request submitted for ${payload.property.title}`
        : `Offer submitted for ${payload.property.title}`,
    );
  };

  const handleCreateListing = async (
    draft: Omit<
      PropertyListing,
      'id' | 'status' | 'featured' | 'ownerId' | 'ownerName' | 'createdAt' | 'updatedAt' | 'propertyCategory'
    >,
  ) => {
    const role = currentUser?.role || demoRole || 'seller';
    const isAdminActor = role === 'admin' || role === 'super_admin';
    const initialStatus: ListingStatus = isAdminActor ? 'published' : 'pending_review';
    const ownerId = currentUser?.uid || 'demo_seller_1';
    const ownerName = currentUser?.displayName || 'Siddharth Jhaveri';
    const category = inferPropertyCategory(draft.propertyType);

    handleAddCustomLocation(draft.state, draft.city);

    let created: PropertyListing = {
      ...draft,
      id: `nest_${draft.city.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${Date.now()}`,
      propertyCategory: category,
      status: initialStatus,
      featured: isAdminActor,
      ownerId,
      ownerName,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (currentUser) {
      if (backendAvailable) {
        created = await createPropertyApi(draft);
      } else {
        created.id = await createPropertyInFirestore(created);
      }
    }

    setProperties((prev) => [created, ...prev]);
    if (backendAvailable && created.status === 'published') {
      fetchPropertiesApi(filters)
        .then((res) => setApiResults({ items: res.items, total: res.total }))
        .catch(() => undefined);
    }
    notify(
      created.status === 'published'
        ? `Published "${created.title}" to NESTIVA.`
        : `Submitted "${created.title}" for RERA review.`,
    );
  };

  const handleUpdateListingStatus = async (
    propertyId: string,
    status: ListingStatus,
    featured?: boolean,
  ) => {
    if (currentUser) {
      if (backendAvailable) {
        await updatePropertyStatusApi(propertyId, status, featured);
      } else {
        await updatePropertyStatusInFirestore(propertyId, status, featured);
        if (currentUser.role === 'admin' || currentUser.role === 'super_admin') {
          await appendAuditLog({
            actorId: currentUser.uid,
            actorEmail: currentUser.email,
            actorRole: currentUser.role,
            action: status === 'published' ? 'APPROVE_LISTING' : 'UPDATE_LISTING_STATUS',
            targetType: 'property',
            targetId: propertyId,
            summary: `Updated listing ${propertyId} status to ${status}.`,
          });
        }
      }
    }

    setProperties((prev) =>
      prev.map((p) =>
        p.id === propertyId
          ? {
              ...p,
              status,
              featured: typeof featured === 'boolean' ? featured : p.featured,
              updatedAt: new Date().toISOString(),
            }
          : p,
      ),
    );
  };

  const handleUpdateInquiryStatus = async (
    inquiryId: string,
    status: PropertyInquiry['status'],
  ) => {
    if (currentUser) {
      if (backendAvailable) {
        await updateInquiryStatusApi(inquiryId, status);
      } else {
        await updateInquiryStatusInFirestore(inquiryId, status);
      }
    }
    setInquiries((prev) =>
      prev.map((inq) =>
        inq.id === inquiryId ? { ...inq, status, updatedAt: new Date().toISOString() } : inq,
      ),
    );
  };

  const handleVerifyAgent = async (agentUid: string, verified: boolean) => {
    if (currentUser) {
      if (backendAvailable) {
        await setAgentVerifiedApi(agentUid, verified);
      } else {
        await setAgentVerifiedInFirestore(agentUid, verified);
        if (currentUser.role === 'admin' || currentUser.role === 'super_admin') {
          await appendAuditLog({
            actorId: currentUser.uid,
            actorEmail: currentUser.email,
            actorRole: currentUser.role,
            action: verified ? 'VERIFY_AGENT' : 'REVOKE_AGENT',
            targetType: 'agent',
            targetId: agentUid,
            summary: `${verified ? 'Verified' : 'Revoked'} advisor ${agentUid}.`,
          });
        }
      }
    }
    setAgents((prev) => prev.map((a) => (a.uid === agentUid ? { ...a, verified } : a)));
  };

  const handleUpdateUserRole = async (targetUser: UserProfile, newRole: AuthenticatedRole) => {
    if (currentUser && currentUser.role === 'super_admin') {
      if (backendAvailable) {
        await updateUserRoleApi(targetUser.uid, newRole);
      }
      await updateUserRoleBySuperAdmin(targetUser, newRole, currentUser.uid).catch(() => undefined);
    }
    setUsers((prev) => prev.map((u) => (u.uid === targetUser.uid ? { ...u, role: newRole } : u)));
  };

  const handleSwitchWorkspaceRole = async (nextRole: AuthenticatedRole) => {
    if (currentUser && (nextRole === 'buyer' || nextRole === 'seller' || nextRole === 'agent')) {
      if (currentUser.role !== 'admin' && currentUser.role !== 'super_admin') {
        await switchOwnBasicRole(currentUser.uid, nextRole).catch(() => undefined);
        if (backendAvailable) {
          await syncBackendUser({ preferredRole: nextRole }).catch(() => undefined);
        }
        setCurrentUser({ ...currentUser, role: nextRole });
      }
      return;
    }
    if (!currentUser) {
      setDemoRole(nextRole);
    }
  };

  const handleAddPropertyType = async (payload: {
    name: string;
    category: PropertyCategory;
    fieldProfile: PropertyFieldProfile;
    defaultBedrooms?: number | null;
  }) => {
    const dup = propertyTypes.some(
      (t) => t.name.trim().toLowerCase() === payload.name.trim().toLowerCase(),
    );
    if (dup) {
      throw new Error(`Property type "${payload.name}" already exists.`);
    }

    if (currentUser && backendAvailable) {
      const created = await createPropertyTypeApi(payload);
      setPropertyTypes((prev) => [...prev, created]);
      return;
    }

    setPropertyTypes((prev) => [
      ...prev,
      {
        id: Date.now(),
        name: payload.name.trim(),
        slug: payload.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        category: payload.category,
        fieldProfile: payload.fieldProfile,
        defaultBedrooms: payload.defaultBedrooms ?? null,
        isActive: true,
        sortOrder: prev.length + 1,
      },
    ]);
  };

  const handleUpdatePropertyType = async (
    id: number,
    payload: Partial<{
      name: string;
      category: PropertyCategory;
      fieldProfile: PropertyFieldProfile;
      defaultBedrooms: number | null;
      isActive: boolean;
    }>,
  ) => {
    if (payload.name) {
      const dup = propertyTypes.some(
        (t) => t.id !== id && t.name.trim().toLowerCase() === payload.name!.trim().toLowerCase(),
      );
      if (dup) {
        throw new Error(`Property type "${payload.name}" already exists.`);
      }
    }

    if (currentUser && backendAvailable) {
      const updated = await updatePropertyTypeApi(id, payload);
      setPropertyTypes((prev) => prev.map((t) => (t.id === id ? updated : t)));
      return;
    }

    setPropertyTypes((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              ...payload,
              name: payload.name ? payload.name.trim() : t.name,
            }
          : t,
      ),
    );
  };

  const handleAddState = async (payload: {
    name: string;
    code?: string;
    type?: 'state' | 'union_territory';
  }) => {
    const dup = states.some(
      (s) => normalizeLocationKey(s.name) === normalizeLocationKey(payload.name),
    );
    if (dup) {
      throw new Error(`State or UT "${payload.name}" already exists (duplicate prevented).`);
    }

    if (currentUser && backendAvailable) {
      const created = await createStateApi(payload);
      setStates((prev) => [...prev, created]);
      return;
    }

    setStates((prev) => [
      ...prev,
      {
        id: Date.now(),
        name: payload.name.trim(),
        code: (payload.code || payload.name.trim().slice(0, 2)).toUpperCase(),
        type: payload.type || 'state',
        isActive: true,
        isCustom: true,
      },
    ]);
  };

  const handleToggleStateActive = async (id: number, isActive: boolean) => {
    if (currentUser && backendAvailable) {
      const updated = await updateStateApi(id, { isActive });
      setStates((prev) => prev.map((s) => (s.id === id ? updated : s)));
      return;
    }
    setStates((prev) => prev.map((s) => (s.id === id ? { ...s, isActive } : s)));
  };

  const handleAddCity = async (payload: { stateName: string; name: string }) => {
    const dup = cities.some(
      (c) =>
        normalizeLocationKey(c.stateName) === normalizeLocationKey(payload.stateName) &&
        normalizeLocationKey(c.name) === normalizeLocationKey(payload.name),
    );
    if (dup) {
      throw new Error(
        `City "${payload.name}" already exists in ${payload.stateName} (duplicate prevented).`,
      );
    }

    if (currentUser && backendAvailable) {
      const created = await createCityApi(payload);
      setCities((prev) => [...prev, created]);
      return;
    }

    const parent = states.find(
      (s) => normalizeLocationKey(s.name) === normalizeLocationKey(payload.stateName),
    );
    setCities((prev) => [
      ...prev,
      {
        id: Date.now(),
        stateId: parent?.id || 0,
        stateName: parent?.name || payload.stateName.trim(),
        name: payload.name.trim(),
        isActive: true,
        isCustom: true,
      },
    ]);
  };

  const handleToggleCityActive = async (id: number, isActive: boolean) => {
    if (currentUser && backendAvailable) {
      const updated = await updateCityApi(id, { isActive });
      setCities((prev) => prev.map((c) => (c.id === id ? updated : c)));
      return;
    }
    setCities((prev) => prev.map((c) => (c.id === id ? { ...c, isActive } : c)));
  };

  const openPortalOrAuth = () => {
    if (currentUser || demoRole) {
      navigate('/dashboard');
    } else {
      setAuthModalOpen(true);
    }
  };

  const renderPage = () => {
    if (currentPath === '/dashboard') {
      if (!currentUser && !demoRole) {
        return (
          <div className="max-w-[680px] mx-auto px-6 py-24 text-center space-y-4">
            <h1 className="font-display text-3xl font-semibold">NESTIVA Workspace Access</h1>
            <p className="text-sm text-[#525E57]">
              Sign in with Google or Email, or open a Demo Role Sandbox to inspect Buyer, Seller,
              Agent, Admin, or Super Admin dashboards.
            </p>
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="px-6 py-3 rounded-lg bg-[#B5CE4B] text-[#111E16] text-sm font-semibold cursor-pointer"
            >
              Sign In or Choose Sandbox Role
            </button>
          </div>
        );
      }

      return (
        <RoleDashboard
          currentUser={currentUser}
          demoRole={demoRole}
          isLiveMode={isLiveMode}
          properties={properties}
          inquiries={inquiries}
          agents={agents}
          users={users}
          auditLogs={auditLogs}
          propertyTypes={propertyTypes}
          states={states}
          cities={cities}
          savedIds={savedIds}
          onBackToStorefront={() => navigate('/buy')}
          onSignOut={handleSignOut}
          onSwitchRole={handleSwitchWorkspaceRole}
          onSelectProperty={(prop) => navigate(`/properties/${encodeURIComponent(prop.id)}`)}
          onToggleSave={handleToggleSave}
          onCreateListing={handleCreateListing}
          onUpdateListingStatus={handleUpdateListingStatus}
          onUpdateInquiryStatus={handleUpdateInquiryStatus}
          onVerifyAgent={handleVerifyAgent}
          onUpdateUserRole={handleUpdateUserRole}
          onAddPropertyType={handleAddPropertyType}
          onUpdatePropertyType={handleUpdatePropertyType}
          onAddState={handleAddState}
          onToggleStateActive={handleToggleStateActive}
          onAddCity={handleAddCity}
          onToggleCityActive={handleToggleCityActive}
          onSeedFirestore={
            currentUser
              ? async () => {
                  await seedCatalogToFirestore(currentUser);
                  const [allProps, allAgents] = await Promise.all([
                    fetchAdminAllProperties(),
                    fetchAdminAllAgents(),
                  ]);
                  if (allProps.length > 0) setProperties(allProps);
                  if (allAgents.length > 0) setAgents(allAgents);
                }
              : undefined
          }
        />
      );
    }

    if (currentPath === '/buy') {
      return (
        <BuyPropertiesPage
          properties={displayedProperties}
          totalCount={totalMatchingCount}
          loading={loadingCatalog}
          filters={filters}
          propertyTypes={propertyTypes}
          states={states}
          cities={cities}
          savedIds={savedIds}
          onChangeFilters={setFilters}
          onResetFilters={() => setFilters(DEFAULT_SEARCH_FILTERS)}
          onToggleSave={handleToggleSave}
          onSelectProperty={(prop) => navigate(`/properties/${encodeURIComponent(prop.id)}`)}
          onOpenAdvancedSearch={() => navigate('/search')}
          onAddCustomLocation={handleAddCustomLocation}
        />
      );
    }

    if (currentPath === '/search') {
      return (
        <AdvancedSearchPage
          properties={displayedProperties}
          loading={loadingCatalog}
          filters={filters}
          propertyTypes={propertyTypes}
          states={states}
          cities={cities}
          savedIds={savedIds}
          onChangeFilters={setFilters}
          onResetFilters={() => setFilters(DEFAULT_SEARCH_FILTERS)}
          onToggleSave={handleToggleSave}
          onSelectProperty={(prop) => navigate(`/properties/${encodeURIComponent(prop.id)}`)}
        />
      );
    }

    if (propertyRouteId) {
      return (
        <PropertyDetailPage
          key={propertyRouteId}
          property={detailProperty}
          currentUser={currentUser}
          isSaved={detailProperty ? savedIds.includes(detailProperty.id) : false}
          onBack={() => navigate('/buy')}
          onToggleSave={handleToggleSave}
          onSubmitInquiry={handleSubmitInquiry}
        />
      );
    }

    if (currentPath === '/list-property') {
      return (
        <ListPropertyPage
          currentUser={currentUser}
          demoRole={demoRole}
          propertyTypes={propertyTypes}
          states={states}
          cities={cities}
          onBack={() => navigate('/buy')}
          onOpenAuth={() => setAuthModalOpen(true)}
          onAddCustomLocation={handleAddCustomLocation}
          onCreateListing={handleCreateListing}
        />
      );
    }

    if (currentPath === '/advisors') {
      return (
        <AboutAndServices
          agents={verifiedPublicAgents}
          states={states}
          cities={cities}
          onExploreProperties={() => navigate('/buy')}
          onListProperty={() => navigate('/list-property')}
          onContactSubmit={async (payload) => {
            if (backendAvailable) {
              await createConsultationApi(payload).catch(() => undefined);
            }
            notify(`NESTIVA received your ${payload.city}, ${payload.state} consultation request.`);
          }}
        />
      );
    }

    // Default Home Page ('/')
    return (
      <>
        <HeroSearch
          filters={filters}
          propertyTypes={propertyTypes}
          states={states}
          cities={cities}
          onChangeFilters={setFilters}
          onSubmitSearch={() => navigate('/buy')}
          onOpenAdvancedSearch={() => navigate('/search')}
          onExploreClick={() => navigate('/buy')}
          onStoryClick={() => navigate('/advisors')}
        />

        <PropertyCatalog
          properties={displayedProperties.slice(0, 6)}
          filters={filters}
          savedIds={savedIds}
          loading={loadingCatalog}
          showQuickStateChips={true}
          onSelectStateChip={(stateName) =>
            setFilters((prev) => ({
              ...prev,
              state: stateName,
              city: 'All Cities',
              selectedStates: [],
              selectedCities: [],
              page: 1,
            }))
          }
          onChangeSort={(sortBy) => setFilters((prev) => ({ ...prev, sortBy, page: 1 }))}
          onResetFilters={() => setFilters(DEFAULT_SEARCH_FILTERS)}
          onToggleSave={handleToggleSave}
          onSelectProperty={(prop) => navigate(`/properties/${encodeURIComponent(prop.id)}`)}
          onViewAllBuy={() => navigate('/buy')}
        />

        <AboutAndServices
          agents={verifiedPublicAgents}
          states={states}
          cities={cities}
          onExploreProperties={() => navigate('/buy')}
          onListProperty={() => navigate('/list-property')}
          onContactSubmit={async (payload) => {
            if (backendAvailable) {
              await createConsultationApi(payload).catch(() => undefined);
            }
            notify(`NESTIVA received your ${payload.city}, ${payload.state} consultation request.`);
          }}
        />
      </>
    );
  };

  return (
    <ErrorBoundary>
      {currentPath === '/dashboard' && (currentUser || demoRole) ? (
        renderPage()
      ) : (
        <div className="min-h-screen flex flex-col bg-[#F8F7F4] text-[#111814]">
          <Navbar
            currentPath={currentPath}
            currentUser={currentUser}
            demoRoleLabel={demoRole}
            onNavigate={navigate}
            onOpenPortal={openPortalOrAuth}
          />

          <main className="flex-1">{renderPage()}</main>

          <Footer onNavigate={navigate} onOpenPortal={openPortalOrAuth} />
        </div>
      )}

      <AuthModal
        open={authModalOpen}
        authLoading={authLoading}
        authError={authError}
        states={states}
        cities={cities}
        onClose={() => setAuthModalOpen(false)}
        onGoogleSignIn={handleGoogleSignIn}
        onEmailAuth={handleEmailAuth}
        onEnterDemoRole={handleEnterDemoRole}
      />

      {globalToast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 bg-[#14281D] text-white border border-white/15 px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5 text-xs font-medium max-w-sm"
        >
          <CheckCircle2 className="w-4 h-4 text-[#B5CE4B] shrink-0" aria-hidden="true" />
          <span>{globalToast}</span>
        </div>
      )}
    </ErrorBoundary>
  );
}

export default function App() {
  return <NestivaApp />;
}
