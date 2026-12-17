export type UserRole = 'donor' | 'ngo' | 'volunteer' | 'admin';

export interface KitchenInfo {
  hasCookingFacilities: boolean;
  details: string;
}

export interface DietaryProfile {
  lowSalt: boolean;
  lowOil: boolean;
  lowSpice: boolean;
  softFood: boolean;
  vegetarianOnly: boolean;
  restrictedAllergens: string[];
  foodPreferences: string;
}

export interface User {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  city: string;
  verified: boolean;
  organisationName: string;
  address: string;
  kitchen: KitchenInfo;
  dietary: DietaryProfile;
  createdAt: string;
  updatedAt: string;
}

export type DonationType = 'raw' | 'cooked';
export type DonationUnit = 'kg' | 'packs' | 'meals';
export type SpiceLevel = 'None' | 'Low' | 'Medium' | 'High';
export type DonationStatus =
  | 'Available'
  | 'Reserved'
  | 'Approved'
  | 'Volunteer Assigned'
  | 'Picked Up'
  | 'Delivered'
  | 'Distributed'
  | 'Rejected'
  | 'Expired';

export type MatchResultStatus = 'Potential Match' | 'Dietary Mismatch' | 'Verification Required';

export interface DietaryMatchEvaluation {
  status: MatchResultStatus;
  cookingFacilityCompatible: boolean;
  unknownAllergenWarning: boolean;
  reasons: string[];
  warnings: string[];
  matchedAttributes: string[];
  disclaimer: string;
}

export interface Donation {
  _id: string;
  donor: User | null;
  ngo: User | null;
  volunteer: User | null;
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
  dietaryMatch?: DietaryMatchEvaluation;
}

export interface FoodRequest {
  _id: string;
  ngo: User | null;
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

export interface Sponsorship {
  _id: string;
  donor: User | null;
  ngo: User | null;
  meals: number;
  amount: number;
  note: string;
  referenceId: string;
  status: 'Recorded (Simulated)';
  createdAt: string;
  updatedAt: string;
}

export interface Complaint {
  _id: string;
  user: User | null;
  subject: string;
  message: string;
  status: 'Open' | 'Resolved';
  resolution: string;
  resolvedBy: User | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ImpactStats {
  totalRawFoodSavedKg: number;
  totalRawPacksSaved: number;
  totalCookedMealsDistributed: number;
  verifiedDonors: number;
  verifiedNgos: number;
  verifiedVolunteers: number;
  totalUsers: number;
  pendingVerifications: number;
  completedDonations: number;
  totalDonations: number;
  simulatedSponsorshipsCount: number;
  totalSponsoredMeals: number;
  totalSponsoredAmountInr: number;
  openGroceryRequests: number;
  openComplaints: number;
  statusDistribution: { status: string; count: number }[];
  rawVsCooked: { category: string; total: number; completed: number }[];
  databaseMode: 'mongodb' | 'preview' | 'localStorage';
}
