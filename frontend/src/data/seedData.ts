import type {
  DonationStatus,
  DonationType,
  DonationUnit,
  SpiceLevel,
  User,
} from '../types/index.ts';

export interface StoredDemoUser extends User {
  demoPassword: string;
}

export interface StoredDemoDonation {
  _id: string;
  donor: string;
  ngo: string | null;
  volunteer: string | null;
  foodName: string;
  type: DonationType;
  category: string;
  quantity: number;
  unit: DonationUnit;
  requiresCooking: boolean;
  city: string;
  pickupAddress: string;
  storage: string;
  ingredients: string[];
  allergens: string[];
  allergenInfoUnknown: boolean;
  preparationTime: string | null;
  deadline: string;
  spiceLevel: SpiceLevel;
  dietaryTags: string[];
  declaration: boolean;
  status: DonationStatus;
  inspection: {
    status: 'Pending' | 'Approved' | 'Rejected';
    notes: string;
    checklist: {
      packagingIntact: boolean;
      storageAppropriate: boolean;
      labellingVerified: boolean;
      deadlineValid: boolean;
      allergenChecked: boolean;
    };
    inspectedBy: string | null;
    inspectedAt: string | null;
  };
  finalInspection: {
    status: 'Pending' | 'Approved' | 'Rejected';
    notes: string;
    checklist: {
      containerSealed: boolean;
      temperatureAcceptable: boolean;
      quantityMatched: boolean;
      visualCheckPassed: boolean;
    };
    inspectedBy: string | null;
    inspectedAt: string | null;
  };
  pickupCode: string | null;
  pickupCodeUsed: boolean;
  deliveryCode: string | null;
  deliveryCodeUsed: boolean;
  groceryRequestId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StoredDemoFoodRequest {
  _id: string;
  ngo: string;
  item: string;
  quantity: number;
  unit: 'kg' | 'packs';
  city: string;
  dietaryRequirements: string[];
  notes: string;
  status: 'Open' | 'Fulfilled' | 'Closed';
  createdAt: string;
  updatedAt: string;
}

export interface StoredDemoSponsorship {
  _id: string;
  donor: string;
  ngo: string;
  meals: number;
  amount: number;
  note: string;
  referenceId: string;
  status: 'Recorded (Simulated)';
  createdAt: string;
  updatedAt: string;
}

export interface StoredDemoComplaint {
  _id: string;
  user: string;
  subject: string;
  message: string;
  status: 'Open' | 'Resolved';
  resolution: string;
  resolvedBy: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StoredDemoContact {
  _id: string;
  name: string;
  email: string;
  city: string;
  message: string;
  createdAt: string;
}

export interface DemoDatabaseState {
  users: StoredDemoUser[];
  donations: StoredDemoDonation[];
  foodRequests: StoredDemoFoodRequest[];
  sponsorships: StoredDemoSponsorship[];
  complaints: StoredDemoComplaint[];
  contacts: StoredDemoContact[];
}

export const DEMO_ACCOUNT_PASSWORD = 'FoodBridge@2026';

export function createInitialDemoDatabase(): DemoDatabaseState {
  const nowIso = new Date().toISOString();
  const hoursFromNow = (h: number) => new Date(Date.now() + h * 3600 * 1000).toISOString();
  const hoursAgo = (h: number) => new Date(Date.now() - h * 3600 * 1000).toISOString();

  const users: StoredDemoUser[] = [
    {
      _id: 'usr_admin_01',
      name: 'Dr. Kavita Nair',
      email: 'admin@example.com',
      demoPassword: DEMO_ACCOUNT_PASSWORD,
      role: 'admin',
      city: 'Bengaluru',
      verified: true,
      organisationName: 'FoodBridge Platform Oversight (Fictional)',
      address: 'MG Road Civic Office, Bengaluru',
      kitchen: { hasCookingFacilities: false, details: '' },
      dietary: {
        lowSalt: false,
        lowOil: false,
        lowSpice: false,
        softFood: false,
        vegetarianOnly: false,
        restrictedAllergens: [],
        foodPreferences: '',
      },
      createdAt: hoursAgo(72),
      updatedAt: nowIso,
    },
    {
      _id: 'usr_donor_01',
      name: 'Arjun Mehta (Green Leaf Kitchen & Catering)',
      email: 'donor@example.com',
      demoPassword: DEMO_ACCOUNT_PASSWORD,
      role: 'donor',
      city: 'Bengaluru',
      verified: true,
      organisationName: 'Green Leaf Kitchen & Catering',
      address: '42 Indiranagar 100 Feet Road, Bengaluru',
      kitchen: { hasCookingFacilities: true, details: 'Commercial catering kitchen' },
      dietary: {
        lowSalt: false,
        lowOil: false,
        lowSpice: false,
        softFood: false,
        vegetarianOnly: false,
        restrictedAllergens: [],
        foodPreferences: '',
      },
      createdAt: hoursAgo(60),
      updatedAt: nowIso,
    },
    {
      _id: 'usr_donor_02',
      name: 'Rohan Desai (Sunrise Fresh Mart)',
      email: 'newdonor@example.com',
      demoPassword: DEMO_ACCOUNT_PASSWORD,
      role: 'donor',
      city: 'Bengaluru',
      verified: false,
      organisationName: 'Sunrise Fresh Mart',
      address: '19 Koramangala 4th Block, Bengaluru',
      kitchen: { hasCookingFacilities: false, details: '' },
      dietary: {
        lowSalt: false,
        lowOil: false,
        lowSpice: false,
        softFood: false,
        vegetarianOnly: false,
        restrictedAllergens: [],
        foodPreferences: '',
      },
      createdAt: hoursAgo(12),
      updatedAt: nowIso,
    },
    {
      _id: 'usr_ngo_01',
      name: 'Meera Krishnan',
      email: 'ngo@example.com',
      demoPassword: DEMO_ACCOUNT_PASSWORD,
      role: 'ngo',
      city: 'Bengaluru',
      verified: true,
      organisationName: 'Seva Senior Care & Community Kitchen',
      address: '18 Jayanagar 3rd Block, Bengaluru',
      kitchen: {
        hasCookingFacilities: true,
        details: 'Full institutional kitchen with steam cookers, refrigeration, and prep area',
      },
      dietary: {
        lowSalt: true,
        lowOil: true,
        lowSpice: true,
        softFood: true,
        vegetarianOnly: true,
        restrictedAllergens: ['Peanuts', 'Shellfish'],
        foodPreferences:
          'Fresh seasonal vegetables, grains, and mild soft vegetarian meals for 65 elderly residents.',
      },
      createdAt: hoursAgo(60),
      updatedAt: nowIso,
    },
    {
      _id: 'usr_ngo_02',
      name: 'Siddharth Rao',
      email: 'carekitchen@example.com',
      demoPassword: DEMO_ACCOUNT_PASSWORD,
      role: 'ngo',
      city: 'Bengaluru',
      verified: true,
      organisationName: 'Asha Night Shelter Distribution Point',
      address: '88 Malleshwaram 8th Cross, Bengaluru',
      kitchen: {
        hasCookingFacilities: false,
        details:
          'Distribution-only shelter without cooking stove; serves ready-to-eat meals and fruits only',
      },
      dietary: {
        lowSalt: false,
        lowOil: true,
        lowSpice: true,
        softFood: false,
        vegetarianOnly: true,
        restrictedAllergens: ['Tree Nuts'],
        foodPreferences: 'Ready-to-serve vegetarian cooked meals and washed fresh fruits.',
      },
      createdAt: hoursAgo(50),
      updatedAt: nowIso,
    },
    {
      _id: 'usr_ngo_03',
      name: 'Ananya Verma',
      email: 'hopeoldage@example.com',
      demoPassword: DEMO_ACCOUNT_PASSWORD,
      role: 'ngo',
      city: 'Bengaluru',
      verified: false,
      organisationName: 'Hope Elder Residence',
      address: '11 Whitefield Main Road, Bengaluru',
      kitchen: {
        hasCookingFacilities: true,
        details: 'Small domestic kitchen',
      },
      dietary: {
        lowSalt: true,
        lowOil: true,
        lowSpice: true,
        softFood: true,
        vegetarianOnly: true,
        restrictedAllergens: ['Peanuts'],
        foodPreferences: 'Soft vegetarian meals and pulses.',
      },
      createdAt: hoursAgo(8),
      updatedAt: nowIso,
    },
    {
      _id: 'usr_vol_01',
      name: 'Demo Volunteer',
      email: 'volunteer@example.com',
      demoPassword: DEMO_ACCOUNT_PASSWORD,
      role: 'volunteer',
      city: 'Bengaluru',
      verified: true,
      organisationName: 'Community Food Runners',
      address: 'HSR Layout Sector 2, Bengaluru',
      kitchen: { hasCookingFacilities: false, details: '' },
      dietary: {
        lowSalt: false,
        lowOil: false,
        lowSpice: false,
        softFood: false,
        vegetarianOnly: false,
        restrictedAllergens: [],
        foodPreferences: '',
      },
      createdAt: hoursAgo(48),
      updatedAt: nowIso,
    },
    {
      _id: 'usr_vol_02',
      name: 'Priya Menon',
      email: 'newvolunteer@example.com',
      demoPassword: DEMO_ACCOUNT_PASSWORD,
      role: 'volunteer',
      city: 'Bengaluru',
      verified: false,
      organisationName: 'Student Volunteer Corps',
      address: 'BTM Layout Stage 2, Bengaluru',
      kitchen: { hasCookingFacilities: false, details: '' },
      dietary: {
        lowSalt: false,
        lowOil: false,
        lowSpice: false,
        softFood: false,
        vegetarianOnly: false,
        restrictedAllergens: [],
        foodPreferences: '',
      },
      createdAt: hoursAgo(6),
      updatedAt: nowIso,
    },
  ];

  const defaultChecklistInit = {
    packagingIntact: false,
    storageAppropriate: false,
    labellingVerified: false,
    deadlineValid: false,
    allergenChecked: false,
  };

  const defaultChecklistFinal = {
    containerSealed: false,
    temperatureAcceptable: false,
    quantityMatched: false,
    visualCheckPassed: false,
  };

  const donations: StoredDemoDonation[] = [
    {
      _id: 'don_veg_27kg',
      donor: 'usr_donor_01',
      ngo: null,
      volunteer: null,
      foodName: 'Fresh Surplus Mixed Vegetables (Carrots, Spinach, Beans & Potatoes)',
      type: 'raw',
      category: 'Vegetables',
      quantity: 27,
      unit: 'kg',
      requiresCooking: true,
      city: 'Bengaluru',
      pickupAddress: '42 Indiranagar 100 Feet Road, Bengaluru',
      storage: 'Cool Dry Crates (12–16°C)',
      ingredients: ['Carrots', 'Spinach', 'French Beans', 'Potatoes', 'Cauliflower'],
      allergens: ['None'],
      allergenInfoUnknown: false,
      preparationTime: null,
      deadline: hoursFromNow(18),
      spiceLevel: 'None',
      dietaryTags: ['Vegetarian', 'Low Salt', 'Low Oil'],
      declaration: true,
      status: 'Available',
      inspection: {
        status: 'Pending',
        notes: '',
        checklist: { ...defaultChecklistInit },
        inspectedBy: null,
        inspectedAt: null,
      },
      finalInspection: {
        status: 'Pending',
        notes: '',
        checklist: { ...defaultChecklistFinal },
        inspectedBy: null,
        inspectedAt: null,
      },
      pickupCode: null,
      pickupCodeUsed: false,
      deliveryCode: null,
      deliveryCodeUsed: false,
      groceryRequestId: null,
      createdAt: hoursAgo(2),
      updatedAt: hoursAgo(2),
    },
    {
      _id: 'don_khichdi_50',
      donor: 'usr_donor_01',
      ngo: 'usr_ngo_01',
      volunteer: 'usr_vol_01',
      foodName: 'Soft Moong Dal Khichdi & Steamed Seasonal Vegetables',
      type: 'cooked',
      category: 'Vegetarian',
      quantity: 50,
      unit: 'meals',
      requiresCooking: false,
      city: 'Bengaluru',
      pickupAddress: '42 Indiranagar 100 Feet Road, Bengaluru',
      storage: 'Insulated Stainless Steel Hot Boxes (>60°C)',
      ingredients: ['Moong Dal', 'Rice', 'Bottle Gourd', 'Turmeric', 'Cumin'],
      allergens: ['None'],
      allergenInfoUnknown: false,
      preparationTime: hoursAgo(6),
      deadline: hoursFromNow(6),
      spiceLevel: 'Low',
      dietaryTags: ['Vegetarian', 'Low Salt', 'Low Oil', 'Low Spice', 'Soft Food'],
      declaration: true,
      status: 'Distributed',
      inspection: {
        status: 'Approved',
        notes: 'Clean sealed steel trays, mild aroma, verified low-salt preparation label.',
        checklist: {
          packagingIntact: true,
          storageAppropriate: true,
          labellingVerified: true,
          deadlineValid: true,
          allergenChecked: true,
        },
        inspectedBy: 'usr_ngo_01',
        inspectedAt: hoursAgo(5),
      },
      finalInspection: {
        status: 'Approved',
        notes:
          'Arrived warm in sealed thermal containers; portion count matched 50 meals. Cleared by NGO staff for dinner service.',
        checklist: {
          containerSealed: true,
          temperatureAcceptable: true,
          quantityMatched: true,
          visualCheckPassed: true,
        },
        inspectedBy: 'usr_ngo_01',
        inspectedAt: hoursAgo(3),
      },
      pickupCode: 'FB-PK-8841',
      pickupCodeUsed: true,
      deliveryCode: 'FB-DL-4419',
      deliveryCodeUsed: true,
      groceryRequestId: null,
      createdAt: hoursAgo(7),
      updatedAt: hoursAgo(3),
    },
    {
      _id: 'don_dal_18kg',
      donor: 'usr_donor_01',
      ngo: 'usr_ngo_01',
      volunteer: 'usr_vol_01',
      foodName: 'Unopened Toor Dal & Whole Wheat Atta Bags',
      type: 'raw',
      category: 'Pulses',
      quantity: 18,
      unit: 'kg',
      requiresCooking: true,
      city: 'Bengaluru',
      pickupAddress: '42 Indiranagar 100 Feet Road, Bengaluru',
      storage: 'Dry Pantry Storage',
      ingredients: ['Toor Dal', 'Whole Wheat Flour'],
      allergens: ['Gluten'],
      allergenInfoUnknown: false,
      preparationTime: null,
      deadline: hoursFromNow(48),
      spiceLevel: 'None',
      dietaryTags: ['Vegetarian'],
      declaration: true,
      status: 'Distributed',
      inspection: {
        status: 'Approved',
        notes: 'Factory-sealed bags checked before dispatch; expiry dates valid.',
        checklist: {
          packagingIntact: true,
          storageAppropriate: true,
          labellingVerified: true,
          deadlineValid: true,
          allergenChecked: true,
        },
        inspectedBy: 'usr_ngo_01',
        inspectedAt: hoursAgo(20),
      },
      finalInspection: {
        status: 'Approved',
        notes: 'Received in full 18 kg weight at community kitchen storeroom.',
        checklist: {
          containerSealed: true,
          temperatureAcceptable: true,
          quantityMatched: true,
          visualCheckPassed: true,
        },
        inspectedBy: 'usr_ngo_01',
        inspectedAt: hoursAgo(18),
      },
      pickupCode: 'FB-PK-2290',
      pickupCodeUsed: true,
      deliveryCode: 'FB-DL-7731',
      deliveryCodeUsed: true,
      groceryRequestId: null,
      createdAt: hoursAgo(22),
      updatedAt: hoursAgo(18),
    },
    {
      _id: 'don_pulao_unknown',
      donor: 'usr_donor_01',
      ngo: null,
      volunteer: null,
      foodName: 'Wedding Banquet Vegetable Pulao & Curd Raita',
      type: 'cooked',
      category: 'Vegetarian',
      quantity: 40,
      unit: 'meals',
      requiresCooking: false,
      city: 'Bengaluru',
      pickupAddress: '105 Palace Grounds Catering Gate, Bengaluru',
      storage: 'Insulated Food Warmers',
      ingredients: ['Basmati Rice', 'Mixed Vegetables', 'Curd', 'Whole Spices', 'Ghee'],
      allergens: ['Unknown'],
      allergenInfoUnknown: true,
      preparationTime: hoursAgo(1),
      deadline: hoursFromNow(8),
      spiceLevel: 'Low',
      dietaryTags: ['Vegetarian', 'Low Spice'],
      declaration: true,
      status: 'Available',
      inspection: {
        status: 'Pending',
        notes: '',
        checklist: { ...defaultChecklistInit },
        inspectedBy: null,
        inspectedAt: null,
      },
      finalInspection: {
        status: 'Pending',
        notes: '',
        checklist: { ...defaultChecklistFinal },
        inspectedBy: null,
        inspectedAt: null,
      },
      pickupCode: null,
      pickupCodeUsed: false,
      deliveryCode: null,
      deliveryCodeUsed: false,
      groceryRequestId: null,
      createdAt: hoursAgo(1),
      updatedAt: hoursAgo(1),
    },
    {
      _id: 'don_biryani_mismatch',
      donor: 'usr_donor_01',
      ngo: null,
      volunteer: null,
      foodName: 'Spicy Hyderabadi Chicken Biryani & Mirchi Salan',
      type: 'cooked',
      category: 'Non-Vegetarian',
      quantity: 35,
      unit: 'meals',
      requiresCooking: false,
      city: 'Bengaluru',
      pickupAddress: '42 Indiranagar 100 Feet Road, Bengaluru',
      storage: 'Thermal Catering Trays',
      ingredients: ['Basmati Rice', 'Chicken', 'Chilli', 'Peanuts', 'Spices'],
      allergens: ['Peanuts', 'Dairy'],
      allergenInfoUnknown: false,
      preparationTime: hoursAgo(1),
      deadline: hoursFromNow(7),
      spiceLevel: 'High',
      dietaryTags: ['Non-Vegetarian'],
      declaration: true,
      status: 'Available',
      inspection: {
        status: 'Pending',
        notes: '',
        checklist: { ...defaultChecklistInit },
        inspectedBy: null,
        inspectedAt: null,
      },
      finalInspection: {
        status: 'Pending',
        notes: '',
        checklist: { ...defaultChecklistFinal },
        inspectedBy: null,
        inspectedAt: null,
      },
      pickupCode: null,
      pickupCodeUsed: false,
      deliveryCode: null,
      deliveryCodeUsed: false,
      groceryRequestId: null,
      createdAt: hoursAgo(1),
      updatedAt: hoursAgo(1),
    },
    {
      _id: 'don_idli_reserved',
      donor: 'usr_donor_01',
      ngo: 'usr_ngo_01',
      volunteer: null,
      foodName: 'Soft Steamed Idli & Mild Coconut Chutney',
      type: 'cooked',
      category: 'Vegetarian',
      quantity: 30,
      unit: 'meals',
      requiresCooking: false,
      city: 'Bengaluru',
      pickupAddress: '42 Indiranagar 100 Feet Road, Bengaluru',
      storage: 'Food-Grade Insulated Containers',
      ingredients: ['Rice', 'Urad Dal', 'Coconut', 'Curry Leaves'],
      allergens: ['None'],
      allergenInfoUnknown: false,
      preparationTime: hoursAgo(1),
      deadline: hoursFromNow(9),
      spiceLevel: 'Low',
      dietaryTags: ['Vegetarian', 'Low Salt', 'Low Oil', 'Low Spice', 'Soft Food'],
      declaration: true,
      status: 'Reserved',
      inspection: {
        status: 'Pending',
        notes: '',
        checklist: { ...defaultChecklistInit },
        inspectedBy: null,
        inspectedAt: null,
      },
      finalInspection: {
        status: 'Pending',
        notes: '',
        checklist: { ...defaultChecklistFinal },
        inspectedBy: null,
        inspectedAt: null,
      },
      pickupCode: null,
      pickupCodeUsed: false,
      deliveryCode: null,
      deliveryCodeUsed: false,
      groceryRequestId: null,
      createdAt: hoursAgo(2),
      updatedAt: hoursAgo(1),
    },
    {
      _id: 'don_fruits_approved',
      donor: 'usr_donor_01',
      ngo: 'usr_ngo_01',
      volunteer: null,
      foodName: 'Fresh Ripe Bananas & Apples (Ready to Serve)',
      type: 'raw',
      category: 'Fruits',
      quantity: 14,
      unit: 'kg',
      requiresCooking: false,
      city: 'Bengaluru',
      pickupAddress: '42 Indiranagar 100 Feet Road, Bengaluru',
      storage: 'Ventilated Fruit Crates',
      ingredients: ['Bananas', 'Apples'],
      allergens: ['None'],
      allergenInfoUnknown: false,
      preparationTime: null,
      deadline: hoursFromNow(14),
      spiceLevel: 'None',
      dietaryTags: ['Vegetarian', 'Soft Food', 'Low Salt', 'Low Oil'],
      declaration: true,
      status: 'Approved',
      inspection: {
        status: 'Approved',
        notes: 'Fresh unbruised fruits verified via donor photo and batch checklist.',
        checklist: {
          packagingIntact: true,
          storageAppropriate: true,
          labellingVerified: true,
          deadlineValid: true,
          allergenChecked: true,
        },
        inspectedBy: 'usr_ngo_01',
        inspectedAt: hoursAgo(1),
      },
      finalInspection: {
        status: 'Pending',
        notes: '',
        checklist: { ...defaultChecklistFinal },
        inspectedBy: null,
        inspectedAt: null,
      },
      pickupCode: null,
      pickupCodeUsed: false,
      deliveryCode: null,
      deliveryCodeUsed: false,
      groceryRequestId: null,
      createdAt: hoursAgo(3),
      updatedAt: hoursAgo(1),
    },
    {
      _id: 'don_oats_assigned',
      donor: 'usr_donor_01',
      ngo: 'usr_ngo_01',
      volunteer: 'usr_vol_01',
      foodName: 'Unopened Rolled Oats & Ragi Flour Packs',
      type: 'raw',
      category: 'Groceries',
      quantity: 12,
      unit: 'packs',
      requiresCooking: true,
      city: 'Bengaluru',
      pickupAddress: '42 Indiranagar 100 Feet Road, Bengaluru',
      storage: 'Dry Sealed Cartons',
      ingredients: ['Rolled Oats', 'Finger Millet (Ragi)'],
      allergens: ['None'],
      allergenInfoUnknown: false,
      preparationTime: null,
      deadline: hoursFromNow(24),
      spiceLevel: 'None',
      dietaryTags: ['Vegetarian', 'Low Salt', 'Low Oil'],
      declaration: true,
      status: 'Volunteer Assigned',
      inspection: {
        status: 'Approved',
        notes: 'Sealed grocery cartons verified with valid manufacturing dates.',
        checklist: {
          packagingIntact: true,
          storageAppropriate: true,
          labellingVerified: true,
          deadlineValid: true,
          allergenChecked: true,
        },
        inspectedBy: 'usr_ngo_01',
        inspectedAt: hoursAgo(2),
      },
      finalInspection: {
        status: 'Pending',
        notes: '',
        checklist: { ...defaultChecklistFinal },
        inspectedBy: null,
        inspectedAt: null,
      },
      pickupCode: 'FB-PK-DEMO1',
      pickupCodeUsed: false,
      deliveryCode: null,
      deliveryCodeUsed: false,
      groceryRequestId: null,
      createdAt: hoursAgo(4),
      updatedAt: hoursAgo(1),
    },
    {
      _id: 'don_dalia_delivered',
      donor: 'usr_donor_01',
      ngo: 'usr_ngo_01',
      volunteer: 'usr_vol_01',
      foodName: 'Mild Vegetable Dalia Porridge',
      type: 'cooked',
      category: 'Vegetarian',
      quantity: 25,
      unit: 'meals',
      requiresCooking: false,
      city: 'Bengaluru',
      pickupAddress: '42 Indiranagar 100 Feet Road, Bengaluru',
      storage: 'Insulated Thermal Drum',
      ingredients: ['Broken Wheat', 'Carrots', 'Green Peas', 'Moong Dal'],
      allergens: ['Gluten'],
      allergenInfoUnknown: false,
      preparationTime: hoursAgo(2),
      deadline: hoursFromNow(6),
      spiceLevel: 'Low',
      dietaryTags: ['Vegetarian', 'Low Salt', 'Low Oil', 'Low Spice', 'Soft Food'],
      declaration: true,
      status: 'Delivered',
      inspection: {
        status: 'Approved',
        notes: 'Checked preparation time and low-salt tag before dispatch.',
        checklist: {
          packagingIntact: true,
          storageAppropriate: true,
          labellingVerified: true,
          deadlineValid: true,
          allergenChecked: true,
        },
        inspectedBy: 'usr_ngo_01',
        inspectedAt: hoursAgo(1.5),
      },
      finalInspection: {
        status: 'Pending',
        notes: '',
        checklist: { ...defaultChecklistFinal },
        inspectedBy: null,
        inspectedAt: null,
      },
      pickupCode: 'FB-PK-9012',
      pickupCodeUsed: true,
      deliveryCode: 'FB-DL-6520',
      deliveryCodeUsed: true,
      groceryRequestId: null,
      createdAt: hoursAgo(3),
      updatedAt: hoursAgo(0.5),
    },
    {
      _id: 'don_snacks_rejected',
      donor: 'usr_donor_01',
      ngo: 'usr_ngo_01',
      volunteer: null,
      foodName: 'Leftover Deep-Fried Snacks Assortment',
      type: 'cooked',
      category: 'Vegetarian',
      quantity: 20,
      unit: 'meals',
      requiresCooking: false,
      city: 'Bengaluru',
      pickupAddress: '42 Indiranagar 100 Feet Road, Bengaluru',
      storage: 'Open Foil Trays',
      ingredients: ['Gram Flour', 'Potatoes', 'Refined Oil', 'Chilli'],
      allergens: ['None'],
      allergenInfoUnknown: false,
      preparationTime: hoursAgo(5),
      deadline: hoursFromNow(2),
      spiceLevel: 'High',
      dietaryTags: ['Vegetarian'],
      declaration: true,
      status: 'Rejected',
      inspection: {
        status: 'Rejected',
        notes:
          'Packaging was not properly sealed and oil/spice levels were unsuitable for senior residents.',
        checklist: {
          packagingIntact: false,
          storageAppropriate: false,
          labellingVerified: true,
          deadlineValid: true,
          allergenChecked: true,
        },
        inspectedBy: 'usr_ngo_01',
        inspectedAt: hoursAgo(3),
      },
      finalInspection: {
        status: 'Pending',
        notes: '',
        checklist: { ...defaultChecklistFinal },
        inspectedBy: null,
        inspectedAt: null,
      },
      pickupCode: null,
      pickupCodeUsed: false,
      deliveryCode: null,
      deliveryCodeUsed: false,
      groceryRequestId: null,
      createdAt: hoursAgo(5),
      updatedAt: hoursAgo(3),
    },
    {
      _id: 'don_poha_expired',
      donor: 'usr_donor_01',
      ngo: null,
      volunteer: null,
      foodName: 'Surplus Breakfast Poha Trays',
      type: 'cooked',
      category: 'Vegetarian',
      quantity: 15,
      unit: 'meals',
      requiresCooking: false,
      city: 'Bengaluru',
      pickupAddress: '42 Indiranagar 100 Feet Road, Bengaluru',
      storage: 'Covered Steel Trays',
      ingredients: ['Flattened Rice', 'Onions', 'Turmeric', 'Mustard Seeds'],
      allergens: ['None'],
      allergenInfoUnknown: false,
      preparationTime: hoursAgo(10),
      deadline: hoursAgo(3),
      spiceLevel: 'Low',
      dietaryTags: ['Vegetarian', 'Low Oil'],
      declaration: true,
      status: 'Expired',
      inspection: {
        status: 'Pending',
        notes: '',
        checklist: { ...defaultChecklistInit },
        inspectedBy: null,
        inspectedAt: null,
      },
      finalInspection: {
        status: 'Pending',
        notes: '',
        checklist: { ...defaultChecklistFinal },
        inspectedBy: null,
        inspectedAt: null,
      },
      pickupCode: null,
      pickupCodeUsed: false,
      deliveryCode: null,
      deliveryCodeUsed: false,
      groceryRequestId: null,
      createdAt: hoursAgo(10),
      updatedAt: hoursAgo(3),
    },
  ];

  const foodRequests: StoredDemoFoodRequest[] = [
    {
      _id: 'req_rice_25kg',
      ngo: 'usr_ngo_01',
      item: 'Sona Masoori Rice',
      quantity: 25,
      unit: 'kg',
      city: 'Bengaluru',
      dietaryRequirements: ['Vegetarian', 'Low Salt', 'Soft Food'],
      notes: 'Needed for daily soft khichdi and rice meals for 65 elderly residents.',
      status: 'Open',
      createdAt: hoursAgo(10),
      updatedAt: hoursAgo(10),
    },
    {
      _id: 'req_dal_10kg',
      ngo: 'usr_ngo_01',
      item: 'Yellow Moong Dal (Split)',
      quantity: 10,
      unit: 'kg',
      city: 'Bengaluru',
      dietaryRequirements: ['Vegetarian', 'Low Oil', 'Soft Food'],
      notes: 'High-protein easily digestible lentils for evening meals.',
      status: 'Open',
      createdAt: hoursAgo(8),
      updatedAt: hoursAgo(8),
    },
  ];

  const sponsorships: StoredDemoSponsorship[] = [
    {
      _id: 'spon_demo_01',
      donor: 'usr_donor_01',
      ngo: 'usr_ngo_01',
      meals: 50,
      amount: 2500,
      note: 'Monthly senior citizen nutrition support (Simulated Academic Record)',
      referenceId: 'SIM-SPON-2026-001',
      status: 'Recorded (Simulated)',
      createdAt: hoursAgo(15),
      updatedAt: hoursAgo(15),
    },
  ];

  const complaints: StoredDemoComplaint[] = [
    {
      _id: 'comp_open_01',
      user: 'usr_ngo_01',
      subject: 'Delayed pickup coordination notice',
      message:
        'Requesting earlier donor confirmation alerts when cooked meals have less than 4 hours before their pickup deadline.',
      status: 'Open',
      resolution: '',
      resolvedBy: null,
      resolvedAt: null,
      createdAt: hoursAgo(14),
      updatedAt: hoursAgo(14),
    },
    {
      _id: 'comp_res_01',
      user: 'usr_donor_01',
      subject: 'Pickup QR code label formatting feedback',
      message:
        'Could the pickup confirmation code be shown in a larger font so kitchen staff can read it easily during rush hours?',
      status: 'Resolved',
      resolution:
        'Updated the Pickup QR panel to display a high-contrast monospace confirmation code alongside the QR image.',
      resolvedBy: 'usr_admin_01',
      resolvedAt: hoursAgo(12),
      createdAt: hoursAgo(20),
      updatedAt: hoursAgo(12),
    },
  ];

  return {
    users,
    donations,
    foodRequests,
    sponsorships,
    complaints,
    contacts: [],
  };
}
