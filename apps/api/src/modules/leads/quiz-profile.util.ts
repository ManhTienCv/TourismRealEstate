export interface MatchedRegionInfo {
  code: string | null;
  labelVi: string;
  labelEn: string;
}

export interface ExtractedQuizProfile {
  intendedUseSlug: string;
  rawUseCase: string | null;
  targetBedrooms: number;
  rawBedroom: string | null;
  estimatedBudgetUsd: number | null;
  budgetRangeKey: string | null;
  hasLand: 'owned' | 'looking' | 'unknown';
  timeline: string | null;
  preferredStandardSlug: string | null;
  isCustomDesignRequested: boolean;
  hasInspirationLinks: boolean;
  primaryConcern: string | null;
  matchedRegionCode: string | null;
  matchedRegionLabelVi: string;
  matchedRegionLabelEn: string;
  locationText: string | null;
}

export function stripVietnameseDiacritics(input: string): string {
  return String(input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

const REGION_MATCH_RULES: Array<{
  code: string;
  labelVi: string;
  labelEn: string;
  keywords: string[];
}> = [
  {
    code: 'VN-BAVI',
    labelVi: 'Ba Vì — Hà Nội',
    labelEn: 'Ba Vi — Hanoi',
    keywords: ['ba vi', 'bavi', 'ba trai', 'son tay', 'tan linh', 'van hoa', 'yen bai ba vi'],
  },
  {
    code: 'VN-SOCSON',
    labelVi: 'Sóc Sơn — Hà Nội',
    labelEn: 'Soc Son — Hanoi',
    keywords: ['soc son', 'socson', 'minh phu', 'minh tri', 'hien ninh', 'dong do'],
  },
  {
    code: 'VN-LUONGSON',
    labelVi: 'Lương Sơn — Hòa Bình',
    labelEn: 'Luong Son — Hoa Binh',
    keywords: ['luong son', 'luongson', 'hoa binh', 'hoabinh', 'lam son', 'cu yen', 'nhuan trach'],
  },
  {
    code: 'VN-BAOLOC',
    labelVi: 'Bảo Lộc — Lâm Đồng',
    labelEn: 'Bao Loc — Lam Dong',
    keywords: ['bao loc', 'baoloc', 'dambri', 'dam bri', 'loc tan', 'bao lam'],
  },
  {
    code: 'VN-DALAT',
    labelVi: 'Đà Lạt — Lâm Đồng',
    labelEn: 'Da Lat — Lam Dong',
    keywords: ['da lat', 'dalat', 'lac duong', 'cau dat', 'xuan tho', 'tuyen lam', 'lam dong', 'lamdong'],
  },
  {
    code: 'US-CATSKILLS',
    labelVi: 'Catskills, NY (Đối chứng)',
    labelEn: 'Catskills, NY',
    keywords: ['catskill', 'saugerties', 'woodstock', 'callicoon', 'ulster', 'sullivan'],
  },
  {
    code: 'US-HUDSON',
    labelVi: 'Hudson Valley, NY (Đối chứng)',
    labelEn: 'Hudson Valley, NY',
    keywords: ['hudson', 'rhinebeck', 'kingston', 'beacon', 'new york'],
  },
];

export function matchVietnamRegionCode(locationText?: string | null): MatchedRegionInfo {
  const normalized = stripVietnameseDiacritics(locationText || '');
  if (!normalized) {
    return {
      code: null,
      labelVi: 'Các cụm quỹ đất trọng điểm Việt Nam',
      labelEn: 'Featured Vietnam Land Clusters',
    };
  }

  for (const rule of REGION_MATCH_RULES) {
    if (rule.keywords.some((kw) => normalized.includes(kw))) {
      return {
        code: rule.code,
        labelVi: rule.labelVi,
        labelEn: rule.labelEn,
      };
    }
  }

  return {
    code: null,
    labelVi: String(locationText || '').trim() || 'Các cụm quỹ đất trọng điểm Việt Nam',
    labelEn: String(locationText || '').trim() || 'Featured Vietnam Land Clusters',
  };
}

const USE_CASE_TO_SLUG: Record<string, string> = {
  starter_home: 'starter-home',
  forever_home: 'forever-home',
  second_home: 'second-home',
  hybrid_home: 'hybrid-home',
  adu: 'adu',
  investment_property: 'investment-property',
  microhospitality: 'micro-hospitality',
  micro_hospitality: 'micro-hospitality',
  multi_generational_compound: 'multi-generational-compound',
};

const BUDGET_KEY_TO_USD: Record<string, number> = {
  under_300k: 260000,
  '300k_400k': 350000,
  '400k_500k': 450000,
  '300k_500k': 400000,
  '500k_750k': 625000,
  '750k_1mm': 875000,
  '1mm_1.5mm': 1250000,
  '1.5mm+': 1750000,
};

const BEDROOM_KEY_TO_COUNT: Record<string, number> = {
  studio: 1,
  one_bedroom: 1,
  two_bedrooms: 2,
  three_bedrooms: 3,
  '4_bedrooms': 4,
  multi_unit_development: 4,
};

const STANDARD_BASE_TO_SLUG: Record<string, string> = {
  adu: 'adu',
  small_bar: 'small-bar',
  small_l: 'small-l',
  medium_bar: 'medium-bar',
  big_bar: 'big-bar',
  big_l: 'big-l',
  dogtrot: 'dogtrot',
  village: 'village',
};

function readStringAnswer(answers: Record<string, unknown>, key: string): string | null {
  const val = answers[key];
  if (typeof val === 'string' && val.trim()) {
    return val.trim();
  }
  if (Array.isArray(val)) {
    const first = val.find((item): item is string => typeof item === 'string' && item.trim().length > 0);
    return first ? first.trim() : null;
  }
  return null;
}

/**
 * Extracts strictly non-PII architectural & spatial preferences from Onboarding Quiz answers.
 * Intentionally excludes email, phone, fullName, firstName, lastName, and admin notes.
 */
export function extractStructuredQuizProfile(
  answersInput: unknown,
  locationFallback?: string | null
): ExtractedQuizProfile {
  const answers =
    answersInput && typeof answersInput === 'object' && !Array.isArray(answersInput)
      ? (answersInput as Record<string, unknown>)
      : {};

  const rawLocation =
    readStringAnswer(answers, 'location') ||
    readStringAnswer(answers, 'location_state') ||
    (typeof locationFallback === 'string' && locationFallback.trim() ? locationFallback.trim() : null);

  const region = matchVietnamRegionCode(rawLocation);

  const rawUseCase = readStringAnswer(answers, 'use_case');
  const normalizedUseKey = (rawUseCase || '').toLowerCase().replace(/-/g, '_');
  const intendedUseSlug = USE_CASE_TO_SLUG[normalizedUseKey] || 'second-home';

  const rawBedroom = readStringAnswer(answers, 'bedroom');
  const targetBedrooms =
    (rawBedroom && BEDROOM_KEY_TO_COUNT[rawBedroom.toLowerCase()]) ||
    (intendedUseSlug === 'adu'
      ? 1
      : intendedUseSlug === 'multi-generational-compound' || intendedUseSlug === 'micro-hospitality'
        ? 3
        : 2);

  const budgetRangeKey = readStringAnswer(answers, 'budget');
  const estimatedBudgetUsd =
    (budgetRangeKey && BUDGET_KEY_TO_USD[budgetRangeKey.toLowerCase()]) || null;

  const rawOwnLand = readStringAnswer(answers, 'own-land')?.toLowerCase();
  const hasLand: 'owned' | 'looking' | 'unknown' =
    rawOwnLand === 'yes' ? 'owned' : rawOwnLand === 'no' ? 'looking' : 'unknown';

  const timeline = readStringAnswer(answers, 'timing');

  const rawStandardBase = readStringAnswer(answers, 'standard_base')?.toLowerCase() || '';
  const isCustomDesignRequested =
    rawStandardBase === 'im_looking_for_something_more_custom' || rawStandardBase.includes('custom');
  const preferredStandardSlug = STANDARD_BASE_TO_SLUG[rawStandardBase] || null;

  const inspirationRaw = readStringAnswer(answers, 'inspiration');
  const hasInspirationLinks = Boolean(inspirationRaw && inspirationRaw.length >= 4);

  const primaryConcern = readStringAnswer(answers, 'concerns');

  return {
    intendedUseSlug,
    rawUseCase,
    targetBedrooms,
    rawBedroom,
    estimatedBudgetUsd,
    budgetRangeKey,
    hasLand,
    timeline,
    preferredStandardSlug,
    isCustomDesignRequested,
    hasInspirationLinks,
    primaryConcern,
    matchedRegionCode: region.code,
    matchedRegionLabelVi: region.labelVi,
    matchedRegionLabelEn: region.labelEn,
    locationText: rawLocation,
  };
}

export function rankStandardSlugsForProfile(profile: ExtractedQuizProfile): string[] {
  const ordered: string[] = [];
  const pushUnique = (slug: string | null | undefined) => {
    if (slug && !ordered.includes(slug)) ordered.push(slug);
  };

  // 1. Honor explicit base Standard selection if user chose one
  pushUnique(profile.preferredStandardSlug);

  // 2. Match by intended use & bedroom scale
  if (profile.intendedUseSlug === 'adu' || profile.targetBedrooms <= 1) {
    pushUnique('adu');
    pushUnique('small-bar');
    pushUnique('medium-bar');
  } else if (
    profile.intendedUseSlug === 'multi-generational-compound' ||
    profile.intendedUseSlug === 'micro-hospitality' ||
    profile.targetBedrooms >= 4
  ) {
    pushUnique('village');
    pushUnique('big-l');
    pushUnique('dogtrot');
  } else if (profile.intendedUseSlug === 'forever-home' || profile.targetBedrooms === 3) {
    pushUnique('big-bar');
    pushUnique('big-l');
    pushUnique('dogtrot');
  } else if (
    profile.intendedUseSlug === 'hybrid-home' ||
    profile.intendedUseSlug === 'investment-property'
  ) {
    pushUnique('dogtrot');
    pushUnique('medium-bar');
    pushUnique('small-l');
  } else if (profile.intendedUseSlug === 'starter-home') {
    pushUnique('small-bar');
    pushUnique('medium-bar');
    pushUnique('small-l');
  } else {
    // second-home default
    pushUnique('medium-bar');
    pushUnique('small-l');
    pushUnique('dogtrot');
  }

  // 3. Budget refinement fallback ordering
  if (profile.estimatedBudgetUsd && profile.estimatedBudgetUsd <= 420000) {
    pushUnique('small-bar');
    pushUnique('adu');
  } else if (profile.estimatedBudgetUsd && profile.estimatedBudgetUsd >= 1000000) {
    pushUnique('village');
    pushUnique('big-l');
  }

  for (const fallback of [
    'medium-bar',
    'dogtrot',
    'small-l',
    'big-bar',
    'small-bar',
    'big-l',
    'village',
    'adu',
  ]) {
    pushUnique(fallback);
  }

  return ordered;
}
