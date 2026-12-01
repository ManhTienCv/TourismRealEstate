import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const ROOT_INPUT_PATH = path.resolve(ROOT_DIR, 'huts-resources-full.json');
const SCRIPTS_INPUT_PATH = path.resolve(ROOT_DIR, 'scripts/huts-resources-full.json');
const INPUT_PATH = fs.existsSync(ROOT_INPUT_PATH) ? ROOT_INPUT_PATH : SCRIPTS_INPUT_PATH;

const QUIZ_OUTPUT_PATH = path.resolve(ROOT_DIR, 'apps/web/src/data/onboardingQuizData.json');
const CORE_PAGES_OUTPUT_PATH = path.resolve(ROOT_DIR, 'apps/web/src/data/corePagesData.json');

const PROTECTED_KEYS = new Set([
  '_id',
  '_ref',
  '_rev',
  '_type',
  'slug',
  'airtableId',
  'questionId',
  'fieldId',
  'value',
  'variantOf',
  'variantLabel',
  'orderRank',
  'routeTo',
  'bgColor',
  'inputType',
]);

const INTERNAL_PATHS = [
  '/portfolio',
  '/housing-solutions',
  '/standards',
  '/what-is-a-standard',
  '/get-started',
  '/results/success',
  '/guides',
  '/developments',
  '/the-field-report',
  '/the-tie-approach',
  '/the-huts-approach',
  '/our-services',
  '/about',
  '/contact',
  '/legal/privacy-policy',
  '/legal/terms-of-use',
];

function compareAscii(a = '', b = '') {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

function normalizeInternalHutsUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    if (host !== 'huts.com' && host !== 'www.huts.com') return rawUrl;

    const pathname = parsed.pathname || '/';
    let normalizedPath = pathname.length > 1 ? pathname.replace(/\/+$/, '') : '/';
    if (normalizedPath === '/standards') {
      normalizedPath = '/what-is-a-standard';
    }
    if (normalizedPath === '/the-huts-approach') {
      normalizedPath = '/the-tie-approach';
    }

    const isInternalAllowed =
      normalizedPath === '/' ||
      INTERNAL_PATHS.some(
        (prefix) => normalizedPath === prefix || normalizedPath.startsWith(`${prefix}/`)
      );

    if (!isInternalAllowed) return rawUrl;

    parsed.searchParams.delete('mc_cid');
    parsed.searchParams.delete('mc_eid');
    const qs = parsed.searchParams.toString();
    return `${normalizedPath}${qs ? `?${qs}` : ''}${parsed.hash || ''}`;
  } catch {
    return rawUrl;
  }
}

function sanitizeText(str) {
  if (typeof str !== 'string' || !str) return str;

  let out = str.replace(/https?:\/\/(?:www\.)?huts\.com(?:\/[^\s"'<>)]*)?/gi, (match) =>
    normalizeInternalHutsUrl(match)
  );

  // Rewrite @huts.com / @huts.nyc email addresses cleanly to @tie.com
  out = out.replace(/([a-z0-9._%+-]+)@huts\.(?:com|nyc)/gi, '$1@tie.com');

  // Preserve external asset/newsletter domains
  if (
    /^https?:\/\/(?:cdn\.sanity\.io|res\.cloudinary\.com|hutsliving\.substack\.com|hooks\.zapier\.com|policies\.google\.com)/i.test(
      out.trim()
    )
  ) {
    return out;
  }

  out = out.replace(/OwnershipHUTS\s+Living\s+LLC/g, 'Ownership. TIE Living LLC');
  out = out.replace(/HUTS\s+Living\s+LLC/g, 'TIE Living LLC');
  out = out.replace(/\bHUTS\b/g, 'TIE');
  return out;
}

function sanitizeDeep(val, keyName = '') {
  if (typeof val === 'string') {
    return sanitizeText(val);
  }
  if (Array.isArray(val)) {
    return val.map((item) => sanitizeDeep(item));
  }
  if (val && typeof val === 'object') {
    const next = {};
    for (const [k, v] of Object.entries(val)) {
      if (k === 'webhookUrl') continue;
      if (PROTECTED_KEYS.has(k)) {
        next[k] = v;
        continue;
      }
      if (k === 'asset' && v && typeof v === 'object') {
        next[k] = v;
        continue;
      }
      if (keyName === 'slug' && k === 'current') {
        next[k] = v;
        continue;
      }
      next[k] = sanitizeDeep(v, k);
    }
    return next;
  }
  return val;
}

function parseQuestionBlockText(blockText = []) {
  const cleanBlocks = sanitizeDeep(Array.isArray(blockText) ? blockText : []);
  let label = '';
  let headline = '';
  const descParts = [];
  const descriptionBlocks = [];

  for (const b of cleanBlocks) {
    if (!b || b._type !== 'block') continue;
    const plain = (b.children || []).map((c) => c.text || '').join('').trim();
    if (b.style === 'label') {
      if (plain) label = plain;
    } else if (b.style === 'h4' || b.style === 'h3' || b.style === 'h2' || b.style === 'h1') {
      if (plain) headline = plain;
    } else if (plain) {
      descParts.push(plain);
      descriptionBlocks.push(b);
    }
  }

  return {
    label,
    headline,
    description: descParts.join('\n\n'),
    descriptionBlocks,
  };
}

function formatQuizQuestion(rawQuestion, forcedQuestionId) {
  const q = sanitizeDeep(rawQuestion);
  const formatted = {
    _type: q._type,
    questionId: forcedQuestionId || q.questionId || q.variantLabel || '',
    bgColor: q.bgColor || 'sand',
    blockText: parseQuestionBlockText(rawQuestion.blockText),
    required: Boolean(q.required),
  };

  if (Array.isArray(q.fields)) {
    formatted.fields = q.fields
      .filter((f) => f && !f.hidden)
      .map((f) => ({
        _type: f._type || 'formField',
        fieldId: f.fieldId,
        label: f.label || '',
        placeholder: f.placeholder || f.label || '',
        inputType: f.inputType || 'text',
        type: f.type || 'input',
        required: Boolean(f.required),
      }));
  }

  if (Array.isArray(q.options)) {
    formatted.options = q.options.map((opt) => ({
      text: opt.text || '',
      value: opt.value || '',
      ...(opt.image?.asset?.url ? { imageUrl: opt.image.asset.url } : {}),
    }));
  }

  if (q._type === 'formQScale') {
    formatted.scaleMin = typeof q.scaleMin === 'number' ? q.scaleMin : 1;
    formatted.scaleMax = typeof q.scaleMax === 'number' ? q.scaleMax : 10;
    formatted.startText = q.startText || '';
    formatted.endText = q.endText || '';
  }

  if (q.variantOf) formatted.variantOf = q.variantOf;
  if (q.variantLabel) formatted.variantLabel = q.variantLabel;

  return formatted;
}

function sanitizePageDoc(doc) {
  if (!doc) return null;
  const clean = sanitizeDeep(doc);
  return {
    id: clean._id,
    title: clean.title || '',
    slug: clean.slug?.current || clean.slug || '',
    pageType: clean.pageType || 'default',
    seo: clean.seo || null,
    ...(clean.tabbedNav !== undefined ? { tabbedNav: clean.tabbedNav } : {}),
    ...(Array.isArray(clean.pageModules) ? { pageModules: clean.pageModules } : {}),
    ...(Array.isArray(clean.legal) ? { legal: clean.legal } : {}),
  };
}

function main() {
  if (!fs.existsSync(INPUT_PATH)) {
    throw new Error(`Input file not found: ${INPUT_PATH}`);
  }

  const raw = JSON.parse(fs.readFileSync(INPUT_PATH, 'utf8'));
  const docs = Array.isArray(raw.docs) ? raw.docs : [];

  const quizDoc = docs.find((d) => d._type === 'form' && d.title === 'Onboarding Quiz');
  if (!quizDoc) {
    throw new Error('Onboarding Quiz document not found in huts-resources-full.json');
  }

  const rawFields = Array.isArray(quizDoc.fields) ? quizDoc.fields : [];
  const visibleFields = rawFields.filter((f) => f && f.hidden !== true && f._type !== 'formField');

  const baseQuestions = visibleFields
    .filter((f) => !f.variantOf)
    .map((f) => formatQuizQuestion(f));

  const budgetVariants = {};
  for (const variantField of visibleFields.filter((f) => Boolean(f.variantOf))) {
    const key = variantField.variantLabel;
    if (!key) continue;
    budgetVariants[key] = formatQuizQuestion(variantField, 'budget');
  }

  const successPageDoc = docs.find((d) => d._type === 'page' && d.slug?.current === '/results/success');
  if (!successPageDoc) {
    throw new Error('/results/success page document not found in huts-resources-full.json');
  }

  const quizPayload = {
    meta: {
      title: sanitizeText(quizDoc.title || 'Onboarding Quiz'),
      btnText: sanitizeText(quizDoc.btnText || 'Submit'),
      successMessage: sanitizeText(quizDoc.successMessage || "Success! We'll be in touch shortly."),
    },
    baseQuestions,
    budgetVariants,
    successPage: sanitizePageDoc(successPageDoc),
  };

  const aboutDoc = docs.find((d) => d._type === 'page' && d.slug?.current === '/about');
  const contactDoc = docs.find((d) => d._type === 'page' && d.slug?.current === '/contact');
  const privacyDoc = docs.find(
    (d) => d._type === 'page' && d.slug?.current === '/legal/privacy-policy'
  );
  const termsDoc = docs.find((d) => d._type === 'page' && d.slug?.current === '/legal/terms-of-use');
  const contactFormDoc = docs.find((d) => d._type === 'form' && d.title === 'Simple Contact Form');

  const teamMembers = docs
    .filter((d) => d._type === 'person')
    .sort((a, b) => compareAscii(a.orderRank || '', b.orderRank || ''))
    .map((person) => {
      const clean = sanitizeDeep(person);
      return {
        id: clean._id,
        name: clean.name || '',
        position: clean.position || '',
        orderRank: clean.orderRank || '',
        slug: clean.slug?.current || '',
        imageUrl: clean.image?.asset?.url || '',
        blockText: clean.blockText || [],
        seo: clean.seo || null,
      };
    });

  const cleanContactForm = contactFormDoc
    ? {
        id: contactFormDoc._id,
        title: sanitizeText(contactFormDoc.title || 'Simple Contact Form'),
        btnText: sanitizeText(contactFormDoc.btnText || 'Submit'),
        successMessage: sanitizeText(contactFormDoc.successMessage || 'Success'),
        fields: sanitizeDeep(
          (contactFormDoc.fields || []).filter((f) => f && f.hidden !== true)
        ),
      }
    : null;

  const corePagesPayload = {
    about: sanitizePageDoc(aboutDoc),
    team: teamMembers,
    contact: sanitizePageDoc(contactDoc),
    contactForm: cleanContactForm,
    privacyPolicy: sanitizePageDoc(privacyDoc),
    termsOfUse: sanitizePageDoc(termsDoc),
  };

  fs.mkdirSync(path.dirname(QUIZ_OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(QUIZ_OUTPUT_PATH, `${JSON.stringify(quizPayload, null, 2)}\n`, 'utf8');
  fs.writeFileSync(CORE_PAGES_OUTPUT_PATH, `${JSON.stringify(corePagesPayload, null, 2)}\n`, 'utf8');

  console.log('Generated onboardingQuizData.json:');
  console.log('  baseQuestions.length =', baseQuestions.length);
  console.log('  Object.keys(budgetVariants).length =', Object.keys(budgetVariants).length);
  console.log('  budgetVariants keys =', Object.keys(budgetVariants));
  console.log('Generated corePagesData.json:');
  console.log('  team.length =', teamMembers.length);
  console.log('  pages =', {
    about: Boolean(corePagesPayload.about),
    contact: Boolean(corePagesPayload.contact),
    contactForm: Boolean(corePagesPayload.contactForm),
    privacyPolicy: Boolean(corePagesPayload.privacyPolicy),
    termsOfUse: Boolean(corePagesPayload.termsOfUse),
  });
}

main();
