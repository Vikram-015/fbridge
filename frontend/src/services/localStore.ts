import {
  createInitialDemoDatabase,
  type DemoDatabaseState,
  type StoredDemoDonation,
  type StoredDemoUser,
} from '../data/seedData.ts';
import { evaluateDietaryMatch } from '../utils/dietaryMatcher.ts';
import type {
  Complaint,
  Donation,
  DonationStatus,
  FoodRequest,
  ImpactStats,
  Sponsorship,
  SpiceLevel,
  User,
  UserRole,
} from '../types/index.ts';

const DB_STORAGE_KEY = 'foodbridge_ghpages_db_v1';
const SESSION_STORAGE_KEY = 'foodbridge_ghpages_session_v1';

const EXPIRABLE_STATUSES: DonationStatus[] = [
  'Available',
  'Reserved',
  'Approved',
  'Volunteer Assigned',
  'Picked Up',
  'Delivered',
];

export class DemoApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
}

function makeShortCode(prefix: string): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${out}`;
}

function sanitizeUser(u: StoredDemoUser | undefined | null): User | null {
  if (!u) return null;
  const { demoPassword: _ignored, ...safe } = u;
  return {
    ...safe,
    kitchen: { ...safe.kitchen },
    dietary: {
      ...safe.dietary,
      restrictedAllergens: [...(safe.dietary.restrictedAllergens || [])],
    },
  };
}

function loadDb(): DemoDatabaseState {
  try {
    const raw = window.localStorage.getItem(DB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DemoDatabaseState>;
      if (Array.isArray(parsed.users) && parsed.users.length > 0) {
        return {
          users: parsed.users,
          donations: Array.isArray(parsed.donations) ? parsed.donations : [],
          foodRequests: Array.isArray(parsed.foodRequests) ? parsed.foodRequests : [],
          sponsorships: Array.isArray(parsed.sponsorships) ? parsed.sponsorships : [],
          complaints: Array.isArray(parsed.complaints) ? parsed.complaints : [],
          contacts: Array.isArray(parsed.contacts) ? parsed.contacts : [],
        };
      }
    }
  } catch {
    // Re-seed if localStorage is unavailable or corrupted
  }
  const initial = createInitialDemoDatabase();
  saveDb(initial);
  return initial;
}

function saveDb(db: DemoDatabaseState): void {
  try {
    window.localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function expireOverdueDonations(db: DemoDatabaseState): boolean {
  const now = Date.now();
  let changed = false;
  for (const d of db.donations) {
    if (EXPIRABLE_STATUSES.includes(d.status) && new Date(d.deadline).getTime() < now) {
      d.status = 'Expired';
      d.updatedAt = new Date().toISOString();
      changed = true;
    }
  }
  if (changed) saveDb(db);
  return changed;
}

function populateDonation(d: StoredDemoDonation, db: DemoDatabaseState): Donation {
  const donor = sanitizeUser(db.users.find((u) => u._id === d.donor));
  const ngo = d.ngo ? sanitizeUser(db.users.find((u) => u._id === d.ngo)) : null;
  const volunteer = d.volunteer ? sanitizeUser(db.users.find((u) => u._id === d.volunteer)) : null;
  return {
    ...d,
    donor,
    ngo,
    volunteer,
  };
}

function withMatchForNgo(donation: Donation, ngo: User): Donation {
  return {
    ...donation,
    dietaryMatch: evaluateDietaryMatch(
      {
        type: donation.type,
        category: donation.category,
        requiresCooking: donation.requiresCooking,
        ingredients: donation.ingredients,
        allergens: donation.allergens,
        allergenInfoUnknown: donation.allergenInfoUnknown,
        spiceLevel: donation.spiceLevel,
        dietaryTags: donation.dietaryTags,
      },
      {
        kitchen: ngo.kitchen,
        dietary: ngo.dietary,
      }
    ),
  };
}

function encodeDemoToken(user: StoredDemoUser): string {
  return `sim-jwt.${btoa(JSON.stringify({ userId: user._id, role: user.role, issuedAt: Date.now() }))}`;
}

function resolveUserFromToken(token: string | null | undefined, db: DemoDatabaseState): StoredDemoUser {
  if (!token || !token.startsWith('sim-jwt.')) {
    throw new DemoApiError('Simulated session expired or missing. Please sign in again.', 401);
  }
  try {
    const decoded = JSON.parse(atob(token.slice(8))) as { userId?: string };
    const found = db.users.find((u) => u._id === decoded.userId);
    if (!found) {
      throw new DemoApiError('Account not found in local demo storage.', 401);
    }
    return found;
  } catch (err) {
    if (err instanceof DemoApiError) throw err;
    throw new DemoApiError('Invalid simulated session token.', 401);
  }
}

function requireVerifiedUser(user: StoredDemoUser): void {
  if (!user.verified && user.role !== 'admin') {
    throw new DemoApiError(
      'Your account is pending Administrator verification. Sign in as admin@example.com to verify this account first.',
      403
    );
  }
}

function computeImpactStats(db: DemoDatabaseState): ImpactStats {
  const completedDistributed = db.donations.filter(
    (d) => d.status === 'Distributed' && d.finalInspection.status === 'Approved'
  );

  let totalRawFoodSavedKg = 0;
  let totalRawPacksSaved = 0;
  let totalCookedMealsDistributed = 0;

  for (const d of completedDistributed) {
    if (d.type === 'raw') {
      if (d.unit === 'kg') totalRawFoodSavedKg += Number(d.quantity);
      else totalRawPacksSaved += Number(d.quantity);
    } else if (d.type === 'cooked') {
      totalCookedMealsDistributed += Number(d.quantity);
    }
  }

  const verifiedDonors = db.users.filter((u) => u.role === 'donor' && u.verified).length;
  const verifiedNgos = db.users.filter((u) => u.role === 'ngo' && u.verified).length;
  const verifiedVolunteers = db.users.filter((u) => u.role === 'volunteer' && u.verified).length;
  const pendingVerifications = db.users.filter((u) => !u.verified && u.role !== 'admin').length;

  const totalSponsoredMeals = db.sponsorships.reduce((sum, s) => sum + Number(s.meals), 0);
  const totalSponsoredAmountInr = db.sponsorships.reduce((sum, s) => sum + Number(s.amount), 0);

  const statusCounts: Record<DonationStatus, number> = {
    Available: 0,
    Reserved: 0,
    Approved: 0,
    'Volunteer Assigned': 0,
    'Picked Up': 0,
    Delivered: 0,
    Distributed: 0,
    Rejected: 0,
    Expired: 0,
  };

  for (const d of db.donations) {
    statusCounts[d.status] = (statusCounts[d.status] || 0) + 1;
  }

  return {
    totalRawFoodSavedKg: Math.round(totalRawFoodSavedKg * 100) / 100,
    totalRawPacksSaved,
    totalCookedMealsDistributed,
    verifiedDonors,
    verifiedNgos,
    verifiedVolunteers,
    totalUsers: db.users.length,
    pendingVerifications,
    completedDonations: completedDistributed.length,
    totalDonations: db.donations.length,
    simulatedSponsorshipsCount: db.sponsorships.length,
    totalSponsoredMeals,
    totalSponsoredAmountInr,
    openGroceryRequests: db.foodRequests.filter((r) => r.status === 'Open').length,
    openComplaints: db.complaints.filter((c) => c.status === 'Open').length,
    statusDistribution: Object.entries(statusCounts).map(([status, count]) => ({ status, count })),
    rawVsCooked: [
      {
        category: 'Raw Food',
        total: db.donations.filter((d) => d.type === 'raw').length,
        completed: completedDistributed.filter((d) => d.type === 'raw').length,
      },
      {
        category: 'Cooked Meals',
        total: db.donations.filter((d) => d.type === 'cooked').length,
        completed: completedDistributed.filter((d) => d.type === 'cooked').length,
      },
    ],
    databaseMode: 'localStorage',
  };
}

function asClean(val: unknown): string {
  return typeof val === 'string' ? val.trim() : '';
}

function asStringList(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val.map((x) => String(x).trim()).filter(Boolean);
  }
  if (typeof val === 'string') {
    return val
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean);
  }
  return [];
}

export function getSavedDemoSession(): { token: string; user: User } | null {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { token?: string };
    if (!parsed.token) return null;
    const db = loadDb();
    const user = resolveUserFromToken(parsed.token, db);
    const safe = sanitizeUser(user);
    return safe ? { token: parsed.token, user: safe } : null;
  } catch {
    return null;
  }
}

export function saveDemoSession(token: string | null): void {
  try {
    if (!token) {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    } else {
      window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ token }));
    }
  } catch {
    // Ignore storage errors
  }
}

export function resetDemoDatabase(): void {
  const fresh = createInitialDemoDatabase();
  saveDb(fresh);
  saveDemoSession(null);
}

export async function dispatchLocalRequest<T>(
  rawPath: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
    body?: unknown;
    token?: string | null;
  } = {}
): Promise<T> {
  const method = options.method || 'GET';
  const body = (options.body && typeof options.body === 'object' ? options.body : {}) as Record<
    string,
    unknown
  >;
  const [pathname, queryStr] = rawPath.split('?');
  const params = new URLSearchParams(queryStr || '');

  const db = loadDb();
  expireOverdueDonations(db);

  // ---------- PUBLIC ENDPOINTS ----------
  if (pathname === '/api/impact' && method === 'GET') {
    return { impact: computeImpactStats(db) } as T;
  }

  if (pathname === '/api/contact' && method === 'POST') {
    const name = asClean(body.name);
    const email = asClean(body.email).toLowerCase();
    const city = asClean(body.city) || 'Bengaluru';
    const message = asClean(body.message);
    if (name.length < 2) throw new DemoApiError('Please enter your name.', 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      throw new DemoApiError('Please enter a valid email address.', 400);
    }
    if (message.length < 10) {
      throw new DemoApiError('Message must be at least 10 characters long.', 400);
    }
    const contact = {
      _id: makeId('cnt'),
      name,
      email,
      city,
      message,
      createdAt: new Date().toISOString(),
    };
    db.contacts.push(contact);
    saveDb(db);
    return {
      message: 'Simulated contact inquiry saved to browser localStorage.',
      contact,
    } as T;
  }

  // ---------- AUTH ENDPOINTS ----------
  if (pathname === '/api/auth/bootstrap-status' && method === 'GET') {
    return { needsBootstrap: false } as T;
  }

  if (pathname === '/api/auth/login' && method === 'POST') {
    const email = asClean(body.email).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    if (!email || !password) {
      throw new DemoApiError('Email and password are required.', 400);
    }
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user || user.demoPassword !== password) {
      throw new DemoApiError('Invalid email or password.', 401);
    }
    const token = encodeDemoToken(user);
    saveDemoSession(token);
    return {
      message: 'Simulated demo login successful.',
      token,
      user: sanitizeUser(user)!,
    } as T;
  }

  if (pathname === '/api/auth/register' && method === 'POST') {
    const name = asClean(body.name);
    const email = asClean(body.email).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    const city = asClean(body.city);
    const role = asClean(body.role).toLowerCase() as UserRole;
    const organisationName = asClean(body.organisationName);
    const address = asClean(body.address);

    if (role === 'admin') {
      throw new DemoApiError('Public administrator registration is strictly prohibited.', 403);
    }
    if (!['donor', 'ngo', 'volunteer'].includes(role)) {
      throw new DemoApiError('Role must be Donor, NGO, or Volunteer.', 400);
    }
    if (name.length < 2) throw new DemoApiError('Full name is required.', 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      throw new DemoApiError('Please provide a valid email address.', 400);
    }
    if (password.length < 6) {
      throw new DemoApiError('Password must be at least 6 characters long.', 400);
    }
    if (city.length < 2) throw new DemoApiError('City is required.', 400);
    if (role === 'ngo' && organisationName.length < 2) {
      throw new DemoApiError('Organisation name is required for NGO registration.', 400);
    }
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      throw new DemoApiError('An account with this email address already exists.', 409);
    }

    const kitchenInput = (body.kitchen && typeof body.kitchen === 'object' ? body.kitchen : {}) as Record<
      string,
      unknown
    >;
    const dietaryInput = (body.dietary && typeof body.dietary === 'object' ? body.dietary : {}) as Record<
      string,
      unknown
    >;
    const nowIso = new Date().toISOString();

    const newUser: StoredDemoUser = {
      _id: makeId('usr'),
      name,
      email,
      demoPassword: password,
      role,
      city,
      verified: false,
      organisationName,
      address,
      kitchen: {
        hasCookingFacilities: role === 'ngo' ? Boolean(kitchenInput.hasCookingFacilities) : false,
        details: role === 'ngo' ? asClean(kitchenInput.details) : '',
      },
      dietary: {
        lowSalt: role === 'ngo' ? Boolean(dietaryInput.lowSalt) : false,
        lowOil: role === 'ngo' ? Boolean(dietaryInput.lowOil) : false,
        lowSpice: role === 'ngo' ? Boolean(dietaryInput.lowSpice) : false,
        softFood: role === 'ngo' ? Boolean(dietaryInput.softFood) : false,
        vegetarianOnly: role === 'ngo' ? Boolean(dietaryInput.vegetarianOnly) : false,
        restrictedAllergens: role === 'ngo' ? asStringList(dietaryInput.restrictedAllergens) : [],
        foodPreferences: role === 'ngo' ? asClean(dietaryInput.foodPreferences) : '',
      },
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    db.users.push(newUser);
    saveDb(db);
    const token = encodeDemoToken(newUser);
    saveDemoSession(token);
    return {
      message:
        'Simulated registration saved to localStorage! Your account awaits Administrator verification (log in as admin@example.com to verify).',
      token,
      user: sanitizeUser(newUser)!,
    } as T;
  }

  // ---------- AUTHENTICATED ENDPOINTS ----------
  const currentUser = resolveUserFromToken(options.token, db);
  const safeCurrentUser = sanitizeUser(currentUser)!;

  if (pathname === '/api/auth/me' && method === 'GET') {
    return { user: safeCurrentUser } as T;
  }

  if (pathname === '/api/auth/ngos' && method === 'GET') {
    const ngos = db.users
      .filter((u) => u.role === 'ngo' && u.verified)
      .map((u) => sanitizeUser(u)!);
    return { ngos } as T;
  }

  // ---------- DONATIONS ----------
  if (pathname === '/api/donations' && method === 'GET') {
    const scope = params.get('scope') || '';
    const typeFilter = params.get('type') || '';
    const matchFilter = params.get('match') || '';

    const sorted = [...db.donations].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    if (currentUser.role === 'donor') {
      const mine = sorted
        .filter((d) => d.donor === currentUser._id)
        .map((d) => populateDonation(d, db));
      const stats = {
        total: mine.length,
        pending: mine.filter((d) =>
          ['Available', 'Reserved', 'Approved', 'Volunteer Assigned', 'Picked Up', 'Delivered'].includes(
            d.status
          )
        ).length,
        completed: mine.filter((d) => d.status === 'Distributed').length,
        rejected: mine.filter((d) => d.status === 'Rejected' || d.status === 'Expired').length,
      };
      return { donations: mine, stats } as T;
    }

    if (currentUser.role === 'ngo') {
      if (scope === 'available') {
        let list = sorted
          .filter(
            (d) =>
              d.status === 'Available' &&
              d.city.toLowerCase() === currentUser.city.toLowerCase() &&
              (!typeFilter || d.type === typeFilter)
          )
          .map((d) => withMatchForNgo(populateDonation(d, db), safeCurrentUser));
        if (matchFilter) {
          list = list.filter((d) => d.dietaryMatch?.status === matchFilter);
        }
        return { donations: list } as T;
      }
      const mine = sorted
        .filter((d) => d.ngo === currentUser._id)
        .map((d) => withMatchForNgo(populateDonation(d, db), safeCurrentUser));
      return { donations: mine } as T;
    }

    if (currentUser.role === 'volunteer') {
      if (scope === 'available') {
        const openTasks = sorted
          .filter((d) => d.status === 'Approved')
          .map((d) => populateDonation(d, db));
        return { donations: openTasks } as T;
      }
      const myTasks = sorted
        .filter((d) => d.volunteer === currentUser._id)
        .map((d) => populateDonation(d, db));
      return { donations: myTasks } as T;
    }

    return { donations: sorted.map((d) => populateDonation(d, db)) } as T;
  }

  if (pathname === '/api/donations/raw' && method === 'POST') {
    if (currentUser.role !== 'donor') throw new DemoApiError('Only donors can post raw food.', 403);
    requireVerifiedUser(currentUser);

    const foodName = asClean(body.foodName);
    const category = asClean(body.category);
    const quantity = Number(body.quantity);
    const unit = asClean(body.unit) as 'kg' | 'packs';
    const ingredients = asStringList(body.ingredients);
    const allergens = asStringList(body.allergens);
    const allergenInfoUnknown = Boolean(body.allergenInfoUnknown);
    const storage = asClean(body.storage);
    const city = asClean(body.city) || currentUser.city;
    const pickupAddress = asClean(body.pickupAddress);
    const deadlineDate = new Date(String(body.deadline || ''));
    const declaration = Boolean(body.declaration);

    if (foodName.length < 2) throw new DemoApiError('Food name is required.', 400);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      throw new DemoApiError('Quantity must be a positive number greater than 0.', 400);
    }
    if (unit !== 'kg' && unit !== 'packs') {
      throw new DemoApiError('Unit for raw food must be "kg" or "packs".', 400);
    }
    if (ingredients.length === 0) throw new DemoApiError('List at least one ingredient.', 400);
    if (!storage || !pickupAddress) {
      throw new DemoApiError('Storage conditions and pickup address are required.', 400);
    }
    if (Number.isNaN(deadlineDate.getTime()) || deadlineDate.getTime() <= Date.now()) {
      throw new DemoApiError('Donation deadline must be a valid future date and time.', 400);
    }
    if (!declaration) {
      throw new DemoApiError('You must accept the donor declaration before submitting.', 400);
    }

    const requiresCooking =
      typeof body.requiresCooking === 'boolean'
        ? body.requiresCooking
        : !['Fruits', 'Packaged Food'].includes(category);
    const nowIso = new Date().toISOString();

    const record: StoredDemoDonation = {
      _id: makeId('don'),
      donor: currentUser._id,
      ngo: null,
      volunteer: null,
      foodName,
      type: 'raw',
      category,
      quantity,
      unit,
      requiresCooking,
      city,
      pickupAddress,
      storage,
      ingredients,
      allergens: allergenInfoUnknown ? ['Unknown'] : allergens.length ? allergens : ['Unknown'],
      allergenInfoUnknown: allergenInfoUnknown || allergens.length === 0,
      preparationTime: null,
      deadline: deadlineDate.toISOString(),
      spiceLevel: 'None',
      dietaryTags: asStringList(body.dietaryTags).length ? asStringList(body.dietaryTags) : ['Vegetarian'],
      declaration: true,
      status: 'Available',
      inspection: {
        status: 'Pending',
        notes: '',
        checklist: {
          packagingIntact: false,
          storageAppropriate: false,
          labellingVerified: false,
          deadlineValid: false,
          allergenChecked: false,
        },
        inspectedBy: null,
        inspectedAt: null,
      },
      finalInspection: {
        status: 'Pending',
        notes: '',
        checklist: {
          containerSealed: false,
          temperatureAcceptable: false,
          quantityMatched: false,
          visualCheckPassed: false,
        },
        inspectedBy: null,
        inspectedAt: null,
      },
      pickupCode: null,
      pickupCodeUsed: false,
      deliveryCode: null,
      deliveryCodeUsed: false,
      groceryRequestId: asClean(body.groceryRequestId) || null,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    db.donations.push(record);
    saveDb(db);
    return {
      message: 'Raw food donation saved to localStorage and available to verified NGOs in your city.',
      donation: populateDonation(record, db),
    } as T;
  }

  if (pathname === '/api/donations/cooked' && method === 'POST') {
    if (currentUser.role !== 'donor') throw new DemoApiError('Only donors can post cooked food.', 403);
    requireVerifiedUser(currentUser);

    const foodName = asClean(body.foodName);
    const quantity = Number(body.quantity);
    const category = asClean(body.category);
    const ingredients = asStringList(body.ingredients);
    const allergens = asStringList(body.allergens);
    const allergenInfoUnknown = Boolean(body.allergenInfoUnknown);
    const prepDate = new Date(String(body.preparationTime || ''));
    const deadlineDate = new Date(String(body.deadline || ''));
    const storage = asClean(body.storage);
    const spiceLevel = (asClean(body.spiceLevel) || 'Low') as SpiceLevel;
    const dietaryTags = asStringList(body.dietaryTags);
    const city = asClean(body.city) || currentUser.city;
    const pickupAddress = asClean(body.pickupAddress);
    const declaration = Boolean(body.declaration);

    if (foodName.length < 2) throw new DemoApiError('Dish / Meal name is required.', 400);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new DemoApiError('Number of meals must be a positive whole number.', 400);
    }
    if (category !== 'Vegetarian' && category !== 'Non-Vegetarian') {
      throw new DemoApiError('Category must be Vegetarian or Non-Vegetarian.', 400);
    }
    if (ingredients.length === 0) throw new DemoApiError('Please provide declared ingredients.', 400);
    if (Number.isNaN(prepDate.getTime())) {
      throw new DemoApiError('Valid preparation date and time is required.', 400);
    }
    const now = Date.now();
    if (prepDate.getTime() > now + 5 * 60 * 1000) {
      throw new DemoApiError('Preparation time cannot be in the future.', 400);
    }
    if (now - prepDate.getTime() > 24 * 3600 * 1000) {
      throw new DemoApiError('Cooked food prepared more than 24 hours ago is ineligible.', 400);
    }
    if (Number.isNaN(deadlineDate.getTime()) || deadlineDate.getTime() <= now) {
      throw new DemoApiError('Donation deadline must be in the future.', 400);
    }
    if (deadlineDate.getTime() <= prepDate.getTime()) {
      throw new DemoApiError('Donation deadline must be later than the preparation time.', 400);
    }
    if (!storage || !pickupAddress) {
      throw new DemoApiError('Storage conditions and pickup address are required.', 400);
    }
    if (!declaration) {
      throw new DemoApiError('You must accept the donor declaration before submitting.', 400);
    }

    const tags = new Set(dietaryTags);
    tags.add(category);
    if (spiceLevel === 'Low' || spiceLevel === 'None') tags.add('Low Spice');

    const nowIso = new Date().toISOString();
    const record: StoredDemoDonation = {
      _id: makeId('don'),
      donor: currentUser._id,
      ngo: null,
      volunteer: null,
      foodName,
      type: 'cooked',
      category,
      quantity,
      unit: 'meals',
      requiresCooking: false,
      city,
      pickupAddress,
      storage,
      ingredients,
      allergens: allergenInfoUnknown ? ['Unknown'] : allergens.length ? allergens : ['Unknown'],
      allergenInfoUnknown: allergenInfoUnknown || allergens.length === 0,
      preparationTime: prepDate.toISOString(),
      deadline: deadlineDate.toISOString(),
      spiceLevel,
      dietaryTags: Array.from(tags),
      declaration: true,
      status: 'Available',
      inspection: {
        status: 'Pending',
        notes: '',
        checklist: {
          packagingIntact: false,
          storageAppropriate: false,
          labellingVerified: false,
          deadlineValid: false,
          allergenChecked: false,
        },
        inspectedBy: null,
        inspectedAt: null,
      },
      finalInspection: {
        status: 'Pending',
        notes: '',
        checklist: {
          containerSealed: false,
          temperatureAcceptable: false,
          quantityMatched: false,
          visualCheckPassed: false,
        },
        inspectedBy: null,
        inspectedAt: null,
      },
      pickupCode: null,
      pickupCodeUsed: false,
      deliveryCode: null,
      deliveryCodeUsed: false,
      groceryRequestId: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    db.donations.push(record);
    saveDb(db);
    return {
      message: 'Cooked food donation saved to localStorage successfully.',
      donation: populateDonation(record, db),
    } as T;
  }

  // Donation action routes: /api/donations/:id/:action
  const donMatch = pathname.match(/^\/api\/donations\/([^/]+)\/([^/]+)$/);
  if (donMatch && method === 'POST') {
    const [, donationId, action] = donMatch;
    const d = db.donations.find((item) => item._id === donationId);
    if (!d) throw new DemoApiError('Donation not found.', 404);

    if (action === 'reserve') {
      if (currentUser.role !== 'ngo') throw new DemoApiError('Only NGOs can reserve donations.', 403);
      requireVerifiedUser(currentUser);
      if (d.status === 'Expired' || new Date(d.deadline).getTime() <= Date.now()) {
        throw new DemoApiError('This donation has expired and cannot be reserved.', 400);
      }
      if (d.city.toLowerCase() !== currentUser.city.toLowerCase()) {
        throw new DemoApiError(`You can only reserve donations in ${currentUser.city}.`, 403);
      }
      if (d.type === 'raw' && d.requiresCooking && !currentUser.kitchen.hasCookingFacilities) {
        throw new DemoApiError(
          'Only NGOs with cooking facilities can reserve raw food ingredients requiring preparation.',
          400
        );
      }
      if (d.status !== 'Available' || d.ngo !== null) {
        throw new DemoApiError('This donation has already been reserved by another NGO.', 409);
      }
      d.status = 'Reserved';
      d.ngo = currentUser._id;
      d.updatedAt = new Date().toISOString();
      saveDb(db);
      return {
        message: 'Donation reserved! Complete the Initial Food Inspection before dispatch.',
        donation: withMatchForNgo(populateDonation(d, db), safeCurrentUser),
      } as T;
    }

    if (action === 'initial-inspection') {
      if (currentUser.role !== 'ngo') throw new DemoApiError('Only NGOs can perform inspections.', 403);
      requireVerifiedUser(currentUser);
      if (d.ngo !== currentUser._id) {
        throw new DemoApiError('You cannot inspect a donation reserved by another NGO.', 403);
      }
      if (d.status === 'Expired' || new Date(d.deadline).getTime() <= Date.now()) {
        throw new DemoApiError('Cannot inspect an expired donation.', 400);
      }
      if (d.status !== 'Reserved') {
        throw new DemoApiError(`Initial inspection requires Reserved status (current: ${d.status}).`, 400);
      }

      const decision = asClean(body.decision);
      const notes = asClean(body.notes);
      const cl = (body.checklist && typeof body.checklist === 'object' ? body.checklist : {}) as Record<
        string,
        unknown
      >;
      if (decision !== 'Approved' && decision !== 'Rejected') {
        throw new DemoApiError('Decision must be Approved or Rejected.', 400);
      }

      const checklist = {
        packagingIntact: Boolean(cl.packagingIntact),
        storageAppropriate: Boolean(cl.storageAppropriate),
        labellingVerified: Boolean(cl.labellingVerified),
        deadlineValid: Boolean(cl.deadlineValid),
        allergenChecked: Boolean(cl.allergenChecked),
      };

      if (decision === 'Approved' && !Object.values(checklist).every(Boolean)) {
        throw new DemoApiError('All 5 initial inspection checklist items must be verified before approving.', 400);
      }
      if (decision === 'Rejected' && notes.length < 5) {
        throw new DemoApiError('Please record rejection notes (at least 5 characters).', 400);
      }

      d.status = decision === 'Approved' ? 'Approved' : 'Rejected';
      d.inspection = {
        status: decision,
        notes: notes || 'Initial inspection completed by authorised NGO staff.',
        checklist,
        inspectedBy: currentUser._id,
        inspectedAt: new Date().toISOString(),
      };
      d.updatedAt = new Date().toISOString();
      saveDb(db);
      return {
        message:
          decision === 'Approved'
            ? 'Initial inspection approved! Donation is now open for Volunteer acceptance.'
            : 'Donation rejected and logged.',
        donation: withMatchForNgo(populateDonation(d, db), safeCurrentUser),
      } as T;
    }

    if (action === 'accept-task') {
      if (currentUser.role !== 'volunteer') {
        throw new DemoApiError('Only volunteers can accept delivery tasks.', 403);
      }
      requireVerifiedUser(currentUser);
      if (d.status === 'Expired' || new Date(d.deadline).getTime() <= Date.now()) {
        throw new DemoApiError('This donation has expired and cannot be collected.', 400);
      }
      if (d.status !== 'Approved' || d.volunteer !== null) {
        throw new DemoApiError('This task has already been claimed by another volunteer.', 409);
      }
      d.status = 'Volunteer Assigned';
      d.volunteer = currentUser._id;
      d.updatedAt = new Date().toISOString();
      saveDb(db);
      return {
        message: 'Delivery task assigned to you! Coordinate with the donor for the Pickup QR code.',
        donation: populateDonation(d, db),
      } as T;
    }

    if (action === 'generate-pickup-code') {
      if (currentUser.role !== 'donor') {
        throw new DemoApiError('Only donors can generate pickup QR codes.', 403);
      }
      requireVerifiedUser(currentUser);
      if (d.donor !== currentUser._id) {
        throw new DemoApiError('You can only generate pickup QR codes for your own donations.', 403);
      }
      if (d.status === 'Expired' || new Date(d.deadline).getTime() <= Date.now()) {
        throw new DemoApiError('Cannot generate pickup code for an expired donation.', 400);
      }
      if (d.status !== 'Volunteer Assigned') {
        throw new DemoApiError('Pickup QR code requires Volunteer Assigned status.', 400);
      }
      const code = d.pickupCode && !d.pickupCodeUsed ? d.pickupCode : makeShortCode('FB-PK');
      d.pickupCode = code;
      d.pickupCodeUsed = false;
      d.updatedAt = new Date().toISOString();
      saveDb(db);
      return {
        message: 'Pickup QR confirmation code generated. Share it with the assigned volunteer.',
        pickupCode: code,
        donation: populateDonation(d, db),
      } as T;
    }

    if (action === 'verify-pickup') {
      if (currentUser.role !== 'volunteer') {
        throw new DemoApiError('Only volunteers can verify pickups.', 403);
      }
      requireVerifiedUser(currentUser);
      const code = asClean(body.code).toUpperCase();
      if (!code) throw new DemoApiError('Please enter the pickup confirmation code.', 400);
      if (d.volunteer !== currentUser._id) {
        throw new DemoApiError('Only the assigned volunteer can verify pickup.', 403);
      }
      if (d.status === 'Expired' || new Date(d.deadline).getTime() <= Date.now()) {
        throw new DemoApiError('Donation deadline has passed. Pickup is blocked.', 400);
      }
      if (d.status !== 'Volunteer Assigned') {
        throw new DemoApiError(`Pickup cannot be verified in status ${d.status}.`, 400);
      }
      if (!d.pickupCode) throw new DemoApiError('Donor has not generated a pickup QR code yet.', 400);
      if (d.pickupCodeUsed) throw new DemoApiError('This pickup code has already been used.', 400);
      if (d.pickupCode.toUpperCase() !== code) {
        throw new DemoApiError('Invalid pickup confirmation code.', 400);
      }
      d.status = 'Picked Up';
      d.pickupCodeUsed = true;
      d.updatedAt = new Date().toISOString();
      saveDb(db);
      return {
        message: 'Pickup verified! Status updated to Picked Up and pickup code invalidated.',
        donation: populateDonation(d, db),
      } as T;
    }

    if (action === 'generate-delivery-code') {
      if (currentUser.role !== 'ngo') {
        throw new DemoApiError('Only NGOs can generate delivery QR codes.', 403);
      }
      requireVerifiedUser(currentUser);
      if (d.ngo !== currentUser._id) {
        throw new DemoApiError('You can only generate delivery QR codes for your reserved donations.', 403);
      }
      if (d.status === 'Expired' || new Date(d.deadline).getTime() <= Date.now()) {
        throw new DemoApiError('Cannot generate delivery code for an expired donation.', 400);
      }
      if (d.status !== 'Picked Up') {
        throw new DemoApiError('Delivery QR code can only be generated once status is Picked Up.', 400);
      }
      const code = d.deliveryCode && !d.deliveryCodeUsed ? d.deliveryCode : makeShortCode('FB-DL');
      d.deliveryCode = code;
      d.deliveryCodeUsed = false;
      d.updatedAt = new Date().toISOString();
      saveDb(db);
      return {
        message: 'Delivery QR confirmation code generated. Provide it to the volunteer on arrival.',
        deliveryCode: code,
        donation: withMatchForNgo(populateDonation(d, db), safeCurrentUser),
      } as T;
    }

    if (action === 'verify-delivery') {
      if (currentUser.role !== 'volunteer') {
        throw new DemoApiError('Only volunteers can verify deliveries.', 403);
      }
      requireVerifiedUser(currentUser);
      const code = asClean(body.code).toUpperCase();
      if (!code) throw new DemoApiError('Please enter the delivery confirmation code.', 400);
      if (d.volunteer !== currentUser._id) {
        throw new DemoApiError('Only the assigned volunteer can verify delivery.', 403);
      }
      if (d.status === 'Expired' || new Date(d.deadline).getTime() <= Date.now()) {
        throw new DemoApiError('Donation deadline has passed. Delivery confirmation blocked.', 400);
      }
      if (d.status !== 'Picked Up') {
        throw new DemoApiError(`Delivery requires Picked Up status (current: ${d.status}).`, 400);
      }
      if (!d.deliveryCode) throw new DemoApiError('The NGO has not generated a delivery code yet.', 400);
      if (d.deliveryCodeUsed) throw new DemoApiError('This delivery code has already been used.', 400);
      if (d.deliveryCode.toUpperCase() !== code) {
        throw new DemoApiError('Invalid delivery confirmation code.', 400);
      }
      d.status = 'Delivered';
      d.deliveryCodeUsed = true;
      d.updatedAt = new Date().toISOString();
      saveDb(db);
      return {
        message: 'Delivery confirmed! Status updated to Delivered and code invalidated.',
        donation: populateDonation(d, db),
      } as T;
    }

    if (action === 'final-inspection') {
      if (currentUser.role !== 'ngo') {
        throw new DemoApiError('Only NGOs can record final inspection.', 403);
      }
      requireVerifiedUser(currentUser);
      if (d.ngo !== currentUser._id) {
        throw new DemoApiError('You are not authorised to inspect this donation.', 403);
      }
      if (d.status === 'Expired' || new Date(d.deadline).getTime() <= Date.now()) {
        throw new DemoApiError('Expired donations cannot be distributed.', 400);
      }
      if (d.status !== 'Delivered') {
        throw new DemoApiError(`Final inspection requires Delivered status (current: ${d.status}).`, 400);
      }

      const decision = asClean(body.decision);
      const notes = asClean(body.notes);
      const cl = (body.checklist && typeof body.checklist === 'object' ? body.checklist : {}) as Record<
        string,
        unknown
      >;
      if (decision !== 'Approved' && decision !== 'Rejected') {
        throw new DemoApiError('Decision must be Approved or Rejected.', 400);
      }

      const checklist = {
        containerSealed: Boolean(cl.containerSealed),
        temperatureAcceptable: Boolean(cl.temperatureAcceptable),
        quantityMatched: Boolean(cl.quantityMatched),
        visualCheckPassed: Boolean(cl.visualCheckPassed),
      };

      if (decision === 'Approved' && !Object.values(checklist).every(Boolean)) {
        throw new DemoApiError('All 4 final inspection checks must be completed before distributing.', 400);
      }
      if (decision === 'Rejected' && notes.length < 5) {
        throw new DemoApiError('Please record rejection notes (at least 5 characters).', 400);
      }

      d.status = decision === 'Approved' ? 'Distributed' : 'Rejected';
      d.finalInspection = {
        status: decision,
        notes: notes || 'Final inspection approved by authorised NGO staff.',
        checklist,
        inspectedBy: currentUser._id,
        inspectedAt: new Date().toISOString(),
      };
      d.updatedAt = new Date().toISOString();
      saveDb(db);
      return {
        message:
          decision === 'Approved'
            ? 'Final inspection approved and marked Distributed! Impact metrics updated.'
            : 'Donation rejected at final inspection.',
        donation: withMatchForNgo(populateDonation(d, db), safeCurrentUser),
      } as T;
    }
  }

  // ---------- GROCERY REQUIREMENTS ----------
  if (pathname === '/api/requests' && method === 'GET') {
    const mine = params.get('mine') === 'true';
    const statusFilter = params.get('status') || '';
    const list: FoodRequest[] = db.foodRequests
      .filter((r) => {
        if (mine && currentUser.role === 'ngo' && r.ngo !== currentUser._id) return false;
        if (statusFilter && r.status !== statusFilter) return false;
        return true;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((r) => ({
        ...r,
        ngo: sanitizeUser(db.users.find((u) => u._id === r.ngo)),
      }));
    return { requests: list } as T;
  }

  if (pathname === '/api/requests' && method === 'POST') {
    if (currentUser.role !== 'ngo') throw new DemoApiError('Only NGOs can publish grocery requirements.', 403);
    requireVerifiedUser(currentUser);
    const item = asClean(body.item);
    const quantity = Number(body.quantity);
    const unit = asClean(body.unit) as 'kg' | 'packs';
    const city = asClean(body.city) || currentUser.city;
    const dietaryRequirements = asStringList(body.dietaryRequirements);
    const notes = asClean(body.notes);

    if (item.length < 2) throw new DemoApiError('Required food item name is mandatory.', 400);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      throw new DemoApiError('Quantity must be a positive number.', 400);
    }
    if (unit !== 'kg' && unit !== 'packs') {
      throw new DemoApiError('Unit must be "kg" or "packs".', 400);
    }
    const nowIso = new Date().toISOString();
    const record = {
      _id: makeId('req'),
      ngo: currentUser._id,
      item,
      quantity,
      unit,
      city,
      dietaryRequirements,
      notes,
      status: 'Open' as const,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.foodRequests.push(record);
    saveDb(db);
    return {
      message: 'Grocery requirement saved to localStorage.',
      request: { ...record, ngo: safeCurrentUser },
    } as T;
  }

  const reqCloseMatch = pathname.match(/^\/api\/requests\/([^/]+)\/close$/);
  if (reqCloseMatch && method === 'PATCH') {
    if (currentUser.role !== 'ngo') throw new DemoApiError('Only NGOs can close requirements.', 403);
    requireVerifiedUser(currentUser);
    const reqItem = db.foodRequests.find(
      (r) => r._id === reqCloseMatch[1] && r.ngo === currentUser._id
    );
    if (!reqItem) throw new DemoApiError('Grocery requirement not found.', 404);
    reqItem.status = 'Closed';
    reqItem.updatedAt = new Date().toISOString();
    saveDb(db);
    return {
      message: 'Grocery requirement marked as Closed.',
      request: { ...reqItem, ngo: safeCurrentUser },
    } as T;
  }

  // ---------- SPONSORSHIPS ----------
  if (pathname === '/api/sponsorships' && method === 'GET') {
    const list: Sponsorship[] = db.sponsorships
      .filter((s) => {
        if (currentUser.role === 'donor') return s.donor === currentUser._id;
        if (currentUser.role === 'ngo') return s.ngo === currentUser._id;
        if (currentUser.role === 'admin') return true;
        return false;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((s) => ({
        ...s,
        donor: sanitizeUser(db.users.find((u) => u._id === s.donor)),
        ngo: sanitizeUser(db.users.find((u) => u._id === s.ngo)),
      }));
    return { sponsorships: list } as T;
  }

  if (pathname === '/api/sponsorships' && method === 'POST') {
    if (currentUser.role !== 'donor') throw new DemoApiError('Only donors can sponsor meals.', 403);
    requireVerifiedUser(currentUser);
    const ngoId = asClean(body.ngoId);
    const meals = Number(body.meals);
    const amount = Number(body.amount);
    const note = asClean(body.note);

    const targetNgo = db.users.find((u) => u._id === ngoId && u.role === 'ngo' && u.verified);
    if (!targetNgo) throw new DemoApiError('Please select a verified NGO.', 400);
    if (!Number.isInteger(meals) || meals < 1) {
      throw new DemoApiError('Number of meals must be a whole number >= 1.', 400);
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new DemoApiError('Simulated amount in INR must be greater than ₹0.', 400);
    }

    const referenceId = makeShortCode('SIM-SPON');
    const nowIso = new Date().toISOString();
    const record = {
      _id: makeId('spon'),
      donor: currentUser._id,
      ngo: targetNgo._id,
      meals,
      amount: Math.round(amount),
      note: note || 'Simulated healthy meal sponsorship (GitHub Pages Demo)',
      referenceId,
      status: 'Recorded (Simulated)' as const,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.sponsorships.push(record);
    saveDb(db);
    return {
      message: `Simulated sponsorship of ${meals} meals (₹${Math.round(amount).toLocaleString('en-IN')}) saved locally (${referenceId}). No real payment processed.`,
      sponsorship: {
        ...record,
        donor: safeCurrentUser,
        ngo: sanitizeUser(targetNgo),
      },
    } as T;
  }

  // ---------- COMPLAINTS ----------
  if (pathname === '/api/complaints' && method === 'GET') {
    const list: Complaint[] = db.complaints
      .filter((c) => (currentUser.role === 'admin' ? true : c.user === currentUser._id))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((c) => ({
        ...c,
        user: sanitizeUser(db.users.find((u) => u._id === c.user)),
        resolvedBy: c.resolvedBy ? sanitizeUser(db.users.find((u) => u._id === c.resolvedBy)) : null,
      }));
    return { complaints: list } as T;
  }

  if (pathname === '/api/complaints' && method === 'POST') {
    const subject = asClean(body.subject) || 'General Feedback';
    const message = asClean(body.message);
    if (message.length < 8) {
      throw new DemoApiError('Complaint message must be at least 8 characters.', 400);
    }
    const nowIso = new Date().toISOString();
    const record = {
      _id: makeId('comp'),
      user: currentUser._id,
      subject,
      message,
      status: 'Open' as const,
      resolution: '',
      resolvedBy: null,
      resolvedAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.complaints.push(record);
    saveDb(db);
    return {
      message: 'Complaint saved to localStorage for Administrator review.',
      complaint: { ...record, user: safeCurrentUser, resolvedBy: null },
    } as T;
  }

  const compResolveMatch = pathname.match(/^\/api\/complaints\/([^/]+)\/resolve$/);
  if (compResolveMatch && method === 'PATCH') {
    if (currentUser.role !== 'admin') throw new DemoApiError('Administrator access required.', 403);
    const resolution = asClean(body.resolution);
    if (resolution.length < 5) {
      throw new DemoApiError('Resolution details must be at least 5 characters.', 400);
    }
    const c = db.complaints.find((item) => item._id === compResolveMatch[1]);
    if (!c) throw new DemoApiError('Complaint not found.', 404);
    c.status = 'Resolved';
    c.resolution = resolution;
    c.resolvedBy = currentUser._id;
    c.resolvedAt = new Date().toISOString();
    c.updatedAt = new Date().toISOString();
    saveDb(db);
    return {
      message: 'Complaint marked as Resolved.',
      complaint: {
        ...c,
        user: sanitizeUser(db.users.find((u) => u._id === c.user)),
        resolvedBy: safeCurrentUser,
      },
    } as T;
  }

  // ---------- ADMIN ----------
  if (pathname.startsWith('/api/admin')) {
    if (currentUser.role !== 'admin') {
      throw new DemoApiError('Administrator access required.', 403);
    }

    if (pathname === '/api/admin/overview' && method === 'GET') {
      return {
        summary: {
          totalUsers: db.users.length,
          totalDonors: db.users.filter((u) => u.role === 'donor').length,
          totalNgos: db.users.filter((u) => u.role === 'ngo').length,
          totalVolunteers: db.users.filter((u) => u.role === 'volunteer').length,
          pendingVerifications: db.users.filter((u) => !u.verified && u.role !== 'admin').length,
          impact: computeImpactStats(db),
        },
      } as T;
    }

    if (pathname === '/api/admin/users' && method === 'GET') {
      const sortedUsers = [...db.users]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((u) => sanitizeUser(u)!);
      return { users: sortedUsers } as T;
    }

    const verifyMatch = pathname.match(/^\/api\/admin\/users\/([^/]+)\/verify$/);
    if (verifyMatch && method === 'PATCH') {
      const target = db.users.find((u) => u._id === verifyMatch[1]);
      if (!target) throw new DemoApiError('User account not found.', 404);
      if (target.role === 'admin') {
        throw new DemoApiError('Administrator accounts cannot be unverified.', 400);
      }
      const verified = Boolean(body.verified);
      target.verified = verified;
      target.updatedAt = new Date().toISOString();
      saveDb(db);
      return {
        message: verified
          ? `${target.name}'s account has been verified in localStorage.`
          : `${target.name}'s verification has been revoked.`,
        user: sanitizeUser(target)!,
      } as T;
    }
  }

  throw new DemoApiError(`Unknown simulated endpoint: ${method} ${pathname}`, 404);
}
