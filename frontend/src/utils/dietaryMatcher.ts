import type { DietaryMatchEvaluation, MatchResultStatus } from '../types/index.ts';

export interface MatchableDonation {
  type: 'raw' | 'cooked';
  category: string;
  requiresCooking?: boolean;
  ingredients: string[];
  allergens: string[];
  allergenInfoUnknown?: boolean;
  spiceLevel?: 'None' | 'Low' | 'Medium' | 'High';
  dietaryTags: string[];
}

export interface MatchableNgo {
  kitchen?: {
    hasCookingFacilities?: boolean;
    details?: string;
  };
  dietary?: {
    lowSalt?: boolean;
    lowOil?: boolean;
    lowSpice?: boolean;
    softFood?: boolean;
    vegetarianOnly?: boolean;
    restrictedAllergens?: string[];
    foodPreferences?: string;
  };
}

const NON_VEG_KEYWORDS = [
  'chicken',
  'mutton',
  'lamb',
  'beef',
  'pork',
  'fish',
  'prawn',
  'shrimp',
  'egg',
  'meat',
  'seafood',
  'non-vegetarian',
  'non-veg',
];

const DISCLAIMER =
  'Rule-based screening only. FoodBridge does not provide medical advice or certify that food is safe or suitable for consumption. Final verification must be made by authorised NGO personnel.';

function normalizeList(items?: string[]): string[] {
  if (!Array.isArray(items)) return [];
  return items
    .map((s) => String(s).trim().toLowerCase())
    .filter((s) => s.length > 0);
}

export function evaluateDietaryMatch(
  donation: MatchableDonation,
  ngo: MatchableNgo
): DietaryMatchEvaluation {
  const reasons: string[] = [];
  const warnings: string[] = [];
  const matchedAttributes: string[] = [];

  let hasMismatch = false;
  let needsVerification = false;

  const tags = normalizeList(donation.dietaryTags);
  const ingredients = normalizeList(donation.ingredients);
  const allergens = normalizeList(donation.allergens);
  const category = (donation.category || '').trim().toLowerCase();
  const spiceLevel = (donation.spiceLevel || 'None').toLowerCase();

  const dietary = ngo.dietary || {};
  const hasCooking = Boolean(ngo.kitchen?.hasCookingFacilities);
  const requiresCooking =
    donation.type === 'raw'
      ? donation.requiresCooking !== undefined
        ? Boolean(donation.requiresCooking)
        : !['fruits', 'packaged food'].includes(category)
      : false;

  let cookingFacilityCompatible = true;
  if (donation.type === 'raw' && requiresCooking && !hasCooking) {
    cookingFacilityCompatible = false;
    hasMismatch = true;
    reasons.push(
      'Raw ingredients require kitchen preparation, but your NGO profile indicates no cooking facilities.'
    );
  } else if (donation.type === 'raw' && requiresCooking && hasCooking) {
    matchedAttributes.push('Cooking facilities available for raw preparation');
  } else if (donation.type === 'cooked') {
    matchedAttributes.push('Ready-to-serve cooked meal');
  } else {
    matchedAttributes.push('No cooking required');
  }

  if (dietary.vegetarianOnly) {
    const isNonVegCategory = category === 'non-vegetarian' || category === 'non-veg';
    const hasNonVegTag = tags.some((t) => t === 'non-vegetarian' || t === 'non-veg');
    const foundNonVegIngredient = ingredients.find((ing) =>
      NON_VEG_KEYWORDS.some((kw) => ing.includes(kw))
    );

    if (isNonVegCategory || hasNonVegTag || foundNonVegIngredient) {
      hasMismatch = true;
      reasons.push(
        foundNonVegIngredient
          ? `Vegetarian requirement conflict: declared ingredient "${foundNonVegIngredient}" appears non-vegetarian.`
          : 'Vegetarian requirement conflict: donation is classified as Non-Vegetarian.'
      );
    } else if (category === 'vegetarian' || tags.includes('vegetarian') || donation.type === 'raw') {
      matchedAttributes.push('Vegetarian compatible');
    } else {
      needsVerification = true;
      warnings.push('Vegetarian status is not explicitly confirmed on this listing.');
    }
  }

  const hasUnknownToken = allergens.some(
    (a) => a === 'unknown' || a === 'unsure' || a === 'not sure'
  );
  const noAllergenDeclared = allergens.length === 0;
  const explicitlyNone =
    allergens.length === 1 && (allergens[0] === 'none' || allergens[0] === 'no known allergens');

  const unknownAllergenWarning =
    Boolean(donation.allergenInfoUnknown) || hasUnknownToken || noAllergenDeclared;

  if (unknownAllergenWarning && !explicitlyNone) {
    needsVerification = true;
    warnings.push(
      'Unknown Allergen Warning: Donor allergen information is incomplete or marked unknown. Manual allergen confirmation is required before distribution.'
    );
  }

  const restricted = normalizeList(dietary.restrictedAllergens);
  if (restricted.length > 0) {
    const conflictingAllergens: string[] = [];
    for (const allergen of restricted) {
      const inAllergens = allergens.some((a) => a.includes(allergen) || allergen.includes(a));
      const inIngredients = ingredients.some((i) => i.includes(allergen));
      if (inAllergens || inIngredients) {
        conflictingAllergens.push(allergen);
      }
    }
    if (conflictingAllergens.length > 0) {
      hasMismatch = true;
      reasons.push(
        `Allergen conflict detected for restricted allergen(s): ${conflictingAllergens.join(', ')}.`
      );
    } else if (!unknownAllergenWarning) {
      matchedAttributes.push('No restricted allergens declared');
    }
  }

  if (dietary.lowSpice && donation.type === 'cooked') {
    if (spiceLevel === 'high' || spiceLevel === 'medium') {
      hasMismatch = true;
      reasons.push(
        `Low-spice requirement conflict: meal spice level is declared as ${donation.spiceLevel}.`
      );
    } else if (spiceLevel === 'low' || spiceLevel === 'none' || tags.includes('low spice')) {
      matchedAttributes.push('Low spice compatible');
    } else {
      needsVerification = true;
      warnings.push('Spice level requires manual confirmation for low-spice beneficiaries.');
    }
  }

  if (dietary.lowSalt && donation.type === 'cooked') {
    if (tags.includes('low salt')) {
      matchedAttributes.push('Low salt declared');
    } else if (tags.includes('high salt')) {
      hasMismatch = true;
      reasons.push('Low-salt requirement conflict: donor tagged meal as high salt.');
    } else {
      needsVerification = true;
      warnings.push('Low-salt preparation is not declared by the donor; verify before serving.');
    }
  }

  if (dietary.lowOil && donation.type === 'cooked') {
    if (tags.includes('low oil')) {
      matchedAttributes.push('Low oil declared');
    } else if (tags.includes('oily') || tags.includes('deep fried')) {
      hasMismatch = true;
      reasons.push('Low-oil requirement conflict: food is tagged as oily or deep fried.');
    } else {
      needsVerification = true;
      warnings.push('Low-oil preparation is not explicitly declared; verify during inspection.');
    }
  }

  if (dietary.softFood && donation.type === 'cooked') {
    if (tags.includes('soft food')) {
      matchedAttributes.push('Soft food texture declared');
    } else {
      needsVerification = true;
      warnings.push('Soft-food texture is not explicitly tagged; verify suitability for seniors.');
    }
  }

  let status: MatchResultStatus = 'Potential Match';
  if (hasMismatch) {
    status = 'Dietary Mismatch';
  } else if (needsVerification) {
    status = 'Verification Required';
  }

  if (reasons.length === 0 && warnings.length === 0) {
    reasons.push('Declared food details align with your organisation profile.');
  }

  return {
    status,
    cookingFacilityCompatible,
    unknownAllergenWarning: unknownAllergenWarning && !explicitlyNone,
    reasons,
    warnings,
    matchedAttributes,
    disclaimer: DISCLAIMER,
  };
}
