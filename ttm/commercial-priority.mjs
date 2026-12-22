// TOP MEDIA COMMERCIAL PRIORITY FRAMEWORK, version 2027.2 (22 December 2026)
// One standard for every Top Media brand: Vancouver, Toronto, the national sites and every regional site that follows.
// Each site keeps a byte-identical copy of this file next to its generator, imports it, and fails its build if any
// list it publishes breaks these rules. Change the master copy first, then copy it into every site.
// Revenue first: advertising budgets, enterprise contracts and long-term institutional relationships lead; sport,
// automotive, entertainment, luxury and fashion follow; fashion is always last.

export const VERSION = '2027.2';

// The mandatory category hierarchy, in order. `key` is stable; sites map their own pages, services and photographs to it.
export const HIERARCHY = [
  { n: 1, key: 'advertising', en: 'Advertising & Commercials', fr: 'Publicité et messages publicitaires' },
  { n: 2, key: 'campaigns', en: 'National & International Advertising Campaigns', fr: 'Campagnes publicitaires nationales et internationales' },
  { n: 3, key: 'engineering', en: 'Engineering', fr: 'Ingénierie' },
  { n: 4, key: 'construction', en: 'Construction & Infrastructure', fr: 'Construction et infrastructures' },
  { n: 5, key: 'corporate', en: 'Corporate & Enterprise', fr: 'Entreprises et grandes organisations' },
  { n: 6, key: 'financial', en: 'Banking & Financial Services', fr: 'Banques et services financiers' },
  { n: 7, key: 'industrial', en: 'Industrial & Manufacturing', fr: 'Industrie et fabrication' },
  { n: 8, key: 'defence', en: 'Military, Defence & Aerospace', fr: 'Militaire, défense et aérospatiale' },
  { n: 9, key: 'energy', en: 'Energy, Mining & Utilities', fr: 'Énergie, mines et services publics' },
  { n: 10, key: 'ports', en: 'Ports & Maritime', fr: 'Ports et secteur maritime' },
  { n: 11, key: 'technology', en: 'Technology & Innovation', fr: 'Technologie et innovation' },
  { n: 12, key: 'architecture', en: 'Architecture & Commercial Real Estate', fr: 'Architecture et immobilier commercial' },
  { n: 13, key: 'transportation', en: 'Aviation, Transportation & Logistics', fr: 'Aviation, transport et logistique' },
  { n: 14, key: 'government', en: 'Government & Institutional', fr: 'Gouvernement et institutions' },
  { n: 15, key: 'healthcare', en: 'Healthcare & Pharmaceutical', fr: 'Santé et pharmaceutique' },
  { n: 16, key: 'telecom', en: 'Telecommunications', fr: 'Télécommunications' },
  { n: 17, key: 'agriculture', en: 'Agriculture & Food Production', fr: 'Agriculture et production alimentaire' },
  { n: 18, key: 'sports', en: 'Professional Sports', fr: 'Sport professionnel' },
  { n: 19, key: 'consumer', en: 'Product & Consumer Brands', fr: 'Produits et marques grand public' },
  { n: 20, key: 'automotive', en: 'Automotive', fr: 'Automobile' },
  { n: 21, key: 'entertainment', en: 'Entertainment', fr: 'Divertissement' },
  { n: 22, key: 'luxury', en: 'Luxury', fr: 'Luxe' },
  { n: 23, key: 'fashion', en: 'Fashion', fr: 'Mode' },
];
export const RANK = Object.fromEntries(HIERARCHY.map((h) => [h.key, h.n]));

// Categories that may never lead a homepage, a carousel, a showcase or a menu, nor sit under an advertising headline.
export const NEVER_LEAD = ['sports', 'automotive', 'entertainment', 'luxury', 'fashion'];
// Categories that may not appear at all in the homepage's commercial showcases (advertising channels, hero, first screen).
export const NOT_IN_SHOWCASE = ['sports', 'automotive', 'luxury', 'fashion'];
export const LAST = 'fashion';

// Photograph relevance. A page in a category draws only from these photograph subjects, in this order of preference.
// There is no fallback beyond them: a category without its own photographs is shown typographically, never with
// unrelated imagery. Place subjects (a city, a region) are only ever used for place pages and place features.
export const PHOTO_SUBJECTS = {
  production: ['production'], product: ['product'], engineering: ['engineering', 'infrastructure'],
  construction: ['construction', 'infrastructure'], infrastructure: ['infrastructure', 'construction', 'engineering'],
  corporate: ['corporate', 'finance'], finance: ['finance', 'corporate'], industrial: ['industrial'],
  defence: ['defence', 'aviation'], aviation: ['aviation', 'defence'], energy: ['energy', 'mining'], mining: ['mining', 'energy'],
  port: ['port'], tech: ['tech'], healthcare: ['healthcare'], telecom: ['telecom', 'tech'], agriculture: ['agriculture'],
  forestry: ['forestry'], events: ['events', 'production'], sport: ['sport'], automotive: ['automotive'], luxury: ['luxury'], fashion: ['fashion'],
};

// The photograph subjects that may illustrate advertising and commercial production headlines.
export const ADVERTISING_SUBJECTS = ['production', 'product'];

// Throws if a list of hierarchy keys (in the order a page shows them) breaks the standard.
export function assertOrder(keys, where) {
  const bad = keys.filter((k) => !RANK[k]); if (bad.length) throw new Error(`${where}: unknown hierarchy key ${bad.join(', ')}`);
  for (let i = 1; i < keys.length; i++) if (RANK[keys[i]] < RANK[keys[i - 1]]) throw new Error(`${where}: ${keys[i]} is listed after ${keys[i - 1]}, against the hierarchy`);
  if (keys.length && NEVER_LEAD.includes(keys[0])) throw new Error(`${where}: ${keys[0]} may not lead`);
  if (keys.includes(LAST) && keys.at(-1) !== LAST) throw new Error(`${where}: fashion must be last`);
}
// Throws if a showcase (homepage channels, carousels, first screen) includes a category that may not appear there.
export function assertShowcase(keys, where) {
  const bad = keys.filter((k) => NOT_IN_SHOWCASE.includes(k)); if (bad.length) throw new Error(`${where}: ${bad.join(', ')} may not appear in a commercial showcase`);
  assertOrder(keys, where);
}
// Throws if an advertising headline is illustrated by anything but advertising or production photography.
export function assertAdvertisingImage(subject, where) {
  if (!ADVERTISING_SUBJECTS.includes(subject)) throw new Error(`${where}: an advertising headline may only show production or product photography, not ${subject}`);
}

// ── 2027.2 standards (22 December 2026), binding on every Top Media brand ──

// 1. One industry number everywhere. An industry's number is its hierarchy rank, padded to two digits ("07"). Where one
//    category has several industry pages, each page adds its position within the category ("07.1", "07.2"). The same
//    number is shown on the homepage, the industry directory, the industry page, menus and the French equivalents.
export function industryNumber(key, k = 1, count = 1) {
  if (!RANK[key]) throw new Error(`industry number: unknown hierarchy key ${key}`);
  const n = String(RANK[key]).padStart(2, '0'); return count > 1 ? `${n}.${k}` : n;
}

// 2. Services: Advertising & Commercials leads; Video Production is a dedicated service and landing page directly after it.
export const SERVICE_LEAD = ['advertising-production', 'video-production'];
export function assertServiceLead(slugs, where) {
  SERVICE_LEAD.forEach((s, i) => { if (slugs[i] !== s) throw new Error(`${where}: position ${i + 1} must be ${s}, found ${slugs[i]}`); });
}

// 3. Sectors every brand covers with its own industry page, filed under its hierarchy category (accepted slugs → key).
export const REQUIRED_SECTORS = [[['industrial-manufacturing'], 'industrial'], [['forestry-wood-products'], 'industrial'], [['military-defence-aerospace'], 'defence'], [['mining-mineral-processing', 'mining-natural-resources'], 'energy']];
export function assertSectors(pages, where) {
  const m = new Map(pages); for (const [slugs, k] of REQUIRED_SECTORS) if (!slugs.some((s) => m.get(s) === k)) throw new Error(`${where}: required sector page ${slugs.join(' or ')} (${k}) is missing or misfiled`);
}

// 4. Enquiry forms: every project type appears once. Types that differ only by joining words, word order or a contract
//    word (program, retainer, agreement…) count as the same category.
const STOP = new Set(['a', 'an', 'the', 'or', 'and', 'of', 'for', 'to', 'on', 'ou', 'et', 'de', 'du', 'des', 'la', 'le', 'les', 'un', 'une', 'pour', 'sur', 'd', 'l', 'à', 'au', 'aux']);
const CONTRACT = new Set(['program', 'programs', 'programme', 'retainer', 'agreement', 'contract', 'ongoing', 'continuous', 'monthly', 'annual', 'long', 'term', 'mandat', 'entente', 'contrat', 'continu', 'continue', 'mensuel', 'mensuelle', 'annuel', 'long', 'terme']);
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ').split(/[^a-z0-9]+/).filter((w) => w && !STOP.has(w));
export function assertFormCategories(groups, where) {
  const seen = new Map(), names = new Set();
  for (const [name, types] of groups) {
    const nk = norm(name).sort().join(' '); if (names.has(nk)) throw new Error(`${where}: pathway "${name}" is listed twice`); names.add(nk);
    for (const ty of types) {
      const w = norm(ty).filter((x) => !CONTRACT.has(x)).sort().join(' '); if (!w) continue;
      if (seen.has(w)) throw new Error(`${where}: "${ty}" (${name}) duplicates ${seen.get(w)}`); seen.set(w, `"${ty}" (${name})`);
    }
  }
}

// 5. Canadian French. These anglicisms and calques never appear in French copy; the build fails if one does.
export const FR_AVOID = [
  [/\bperform(e|é|ent|er|ant)\b/i, 'donner des résultats, efficace'], [/\bcorporati(f|fs|ve|ves)\b/i, 'd’entreprise, général'],
  [/\b(contenus?|campagnes?|versions?|vidéos?|publicités?|extraits?|formats?) socia(l|le|les|ux)\b/i, 'pour les médias sociaux'],
  [/\bmarketing social\b/i, 'marketing sur les médias sociaux'], [/\bmarketeurs?\b/i, 'spécialistes du marketing'],
  [/\bopportunités?\b/i, 'occasion, possibilité'], [/\bbumpers?\b/i, 'message de six secondes'], [/\bbillboards?\b/i, 'mention de commandite, panneau'],
  [/\bmasters?\b/i, 'copie maîtresse'], [/\bfootage\b/i, 'images, séquences'], [/\bshooting\b/i, 'tournage, séance photo'],
  [/\be-?mails?\b/i, 'courriel'], [/\bfaire du sens\b/i, 'avoir du sens'], [/\bau niveau de\b/i, 'en matière de'],
  [/\bmettre l’emphase\b/i, 'mettre l’accent'], [/\bcéduler\b/i, 'planifier'], [/\bà date\b/i, 'jusqu’à maintenant'],
  [/\brévision (de conformité|réglementaire)\b/i, 'examen de conformité, examen réglementaire'], [/\bsites? web\b/, 'site Web'],
  [/\bpost-production\b/i, 'postproduction'], [/\bpré-production\b/i, 'préproduction'], [/\bbranding\b/i, 'image de marque'],
];
export function assertFrench(text, where) {
  for (const [re, use] of FR_AVOID) { const m = text.match(re); if (m) throw new Error(`${where}: French copy contains "${m[0]}"; use ${use}`); }
}
// French typography (OQLF): a non-breaking space before a colon and inside « », none before ; ? !
export function frenchTypography(text) {
  return text.replace(/(\S) :(?=\s|$)/g, '$1\u00a0:').replace(/« /g, '«\u00a0').replace(/ »/g, '\u00a0»');
}

// 6. Image delivery budgets in bytes (largest file served for each role); originals are kept unaltered in the source.
export const IMAGE_BUDGET = { hero: [150e3, 350e3], standard: [80e3, 200e3], mobile: [50e3, 120e3], thumbnail: [20e3, 50e3] };

// 7. Enquiries reach the brand's own verified sales mailbox; a form is never shown as sent until delivery is confirmed.
export const MAILBOX_RULE = 'sales@<domain>, verified by a received test enquiry before publication';
