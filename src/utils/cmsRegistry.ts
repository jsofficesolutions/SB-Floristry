import siteDefault from '../data/cms/global/site.json';
import testimonialsDefault from '../data/cms/global/testimonials.json';
import deliveryDefault from '../config/delivery.json';
import homeDefault from '../data/cms/pages/home.json';
import bespokeBouquetsDefault from '../data/cms/pages/bespoke-bouquets.json';
import weddingsEventsDefault from '../data/cms/pages/weddings-events.json';
import funeralsDefault from '../data/cms/pages/funerals.json';
import ourStoryDefault from '../data/cms/pages/our-story.json';
import contactDefault from '../data/cms/pages/contact.json';
import corporateIndexDefault from '../data/cms/pages/corporate-index.json';
import corporateHotelsDefault from '../data/cms/pages/corporate-hotels.json';
import corporateSpasDefault from '../data/cms/pages/corporate-spas.json';
import corporateEventsDefault from '../data/cms/pages/corporate-events.json';
import tradeFuneralDirectorsDefault from '../data/cms/pages/trade-funeral-directors.json';
import editsIndexDefault from '../data/cms/pages/edits-index.json';
import gothicIndexDefault from '../data/cms/pages/gothic-index.json';
import gothicBouquetsDefault from '../data/cms/pages/gothic-bouquets.json';
import gothicWeddingsDefault from '../data/cms/pages/gothic-weddings.json';
import gothicInstallationsDefault from '../data/cms/pages/gothic-installations.json';
import gothicSympathyDefault from '../data/cms/pages/gothic-sympathy.json';
import locationsDefault from '../data/cms/pages/locations.json';
import privacyPolicyDefault from '../data/cms/pages/privacy-policy.json';
import termsDefault from '../data/cms/pages/terms.json';

export type CmsDocGroup =
  | 'Global & Settings'
  | 'Core Pages'
  | 'Corporate & Trade'
  | 'The Atelier & Gothic Wing'
  | 'Locations & Legal';

export interface CmsDocMeta {
  id: string;
  label: string;
  group: CmsDocGroup;
  route: string;
  filePath: string;
  description: string;
  defaultData: unknown;
}

export const CMS_DOCS: CmsDocMeta[] = [
  {
    id: 'global/site',
    label: 'Brand, Navigation & Footer',
    group: 'Global & Settings',
    route: '/',
    filePath: 'src/data/cms/global/site.json',
    description: 'Studio logo, contact phone & email, opening hours, header menus, and footer links.',
    defaultData: siteDefault,
  },
  {
    id: 'global/testimonials',
    label: 'Client Testimonials',
    group: 'Global & Settings',
    route: '/',
    filePath: 'src/data/cms/global/testimonials.json',
    description: 'Toggle client reviews on the homepage and edit published quotes.',
    defaultData: testimonialsDefault,
  },
  {
    id: 'global/delivery',
    label: 'Delivery Postcodes & Fees',
    group: 'Global & Settings',
    route: '/bespoke-bouquets/',
    filePath: 'src/config/delivery.json',
    description: 'Valid local delivery postcode prefixes and standard delivery thresholds.',
    defaultData: deliveryDefault,
  },
  {
    id: 'pages/home',
    label: 'Homepage',
    group: 'Core Pages',
    route: '/',
    filePath: 'src/data/cms/pages/home.json',
    description: 'Main landing page hero, studio standards, 4 service pillars, lookbook, Gothic spotlight, and founders.',
    defaultData: homeDefault,
  },
  {
    id: 'pages/bespoke-bouquets',
    label: 'Bespoke Bouquets',
    group: 'Core Pages',
    route: '/bespoke-bouquets/',
    filePath: 'src/data/cms/pages/bespoke-bouquets.json',
    description: 'Bespoke bouquet process, mood presets, pricing scales, commission brief form, and FAQs.',
    defaultData: bespokeBouquetsDefault,
  },
  {
    id: 'pages/weddings-events',
    label: 'Weddings & Events',
    group: 'Core Pages',
    route: '/weddings-events/',
    filePath: 'src/data/cms/pages/weddings-events.json',
    description: '2027 wedding floristry, staircase installations, investment guide tiers, and venue coverage.',
    defaultData: weddingsEventsDefault,
  },
  {
    id: 'pages/funerals',
    label: 'Funerals & Sympathy',
    group: 'Core Pages',
    route: '/funerals/',
    filePath: 'src/data/cms/pages/funerals.json',
    description: 'Dignified sympathy tributes, guide pricing, gentle process, consultation form, and FAQs.',
    defaultData: funeralsDefault,
  },
  {
    id: 'pages/our-story',
    label: 'Our Story',
    group: 'Core Pages',
    route: '/our-story/',
    filePath: 'src/data/cms/pages/our-story.json',
    description: 'Sonja & Biljana founders story, studio portrait, style signatures, and promises.',
    defaultData: ourStoryDefault,
  },
  {
    id: 'pages/contact',
    label: 'Contact & Enquiries',
    group: 'Core Pages',
    route: '/contact/',
    filePath: 'src/data/cms/pages/contact.json',
    description: 'Main enquiry form options, Romford studio card, hours, and lead-time guide.',
    defaultData: contactDefault,
  },
  {
    id: 'pages/corporate-index',
    label: 'Corporate & Hospitality',
    group: 'Corporate & Trade',
    route: '/corporate/',
    filePath: 'src/data/cms/pages/corporate-index.json',
    description: 'Corporate hub overview, weekly rotation plans, sector links, and commercial brief form.',
    defaultData: corporateIndexDefault,
  },
  {
    id: 'pages/corporate-hotels',
    label: 'Hotels & Boutiques',
    group: 'Corporate & Trade',
    route: '/corporate/hotels-boutiques/',
    filePath: 'src/data/cms/pages/corporate-hotels.json',
    description: 'Weekly hotel reception, boutique showroom, dining room, and staircase floristry.',
    defaultData: corporateHotelsDefault,
  },
  {
    id: 'pages/corporate-spas',
    label: 'Spas & Wellness',
    group: 'Corporate & Trade',
    route: '/corporate/spas-wellness/',
    filePath: 'src/data/cms/pages/corporate-spas.json',
    description: 'Minimalist humidity-resilient florals for spas, aesthetic clinics, and luxury salons.',
    defaultData: corporateSpasDefault,
  },
  {
    id: 'pages/corporate-events',
    label: 'Corporate Events & Stem Bars',
    group: 'Corporate & Trade',
    route: '/corporate/events/',
    filePath: 'src/data/cms/pages/corporate-events.json',
    description: 'Brand launches, press previews, gala tablescapes, and luxury stem bar activations.',
    defaultData: corporateEventsDefault,
  },
  {
    id: 'pages/trade-funeral-directors',
    label: 'Trade: Funeral Directors',
    group: 'Corporate & Trade',
    route: '/trade/funeral-directors/',
    filePath: 'src/data/cms/pages/trade-funeral-directors.json',
    description: 'White-label overflow funeral floristry across RM & CM postcodes and trade registration.',
    defaultData: tradeFuneralDirectorsDefault,
  },
  {
    id: 'pages/edits-index',
    label: 'The Atelier Edits',
    group: 'The Atelier & Gothic Wing',
    route: '/edits/',
    filePath: 'src/data/cms/pages/edits-index.json',
    description: 'Curated editorial styles overview featuring The Gothic Wing and studio directions.',
    defaultData: editsIndexDefault,
  },
  {
    id: 'pages/gothic-index',
    label: 'The Gothic Wing Hub',
    group: 'The Atelier & Gothic Wing',
    route: '/edits/gothic/',
    filePath: 'src/data/cms/pages/gothic-index.json',
    description: 'Gothic Wing hub, dark botanical standards, brief form, and FAQs.',
    defaultData: gothicIndexDefault,
  },
  {
    id: 'pages/gothic-bouquets',
    label: 'Gothic & Black-Rose Bouquets',
    group: 'The Atelier & Gothic Wing',
    route: '/edits/gothic/bouquets/',
    filePath: 'src/data/cms/pages/gothic-bouquets.json',
    description: 'Black rose bouquet dark moods, noir scales, brief form, and FAQs.',
    defaultData: gothicBouquetsDefault,
  },
  {
    id: 'pages/gothic-weddings',
    label: 'Gothic & Dark Weddings',
    group: 'The Atelier & Gothic Wing',
    route: '/edits/gothic/weddings/',
    filePath: 'src/data/cms/pages/gothic-weddings.json',
    description: 'Dark-romantic wedding designs, investment guide tiers, brief form, and FAQs.',
    defaultData: gothicWeddingsDefault,
  },
  {
    id: 'pages/gothic-installations',
    label: 'Gothic Venue Installations',
    group: 'The Atelier & Gothic Wing',
    route: '/edits/gothic/installations/',
    filePath: 'src/data/cms/pages/gothic-installations.json',
    description: 'Dark-botanical hotel lobbies, PR launches, staircases, and commercial proposal form.',
    defaultData: gothicInstallationsDefault,
  },
  {
    id: 'pages/gothic-sympathy',
    label: 'Dark-Velvet Sympathy',
    group: 'The Atelier & Gothic Wing',
    route: '/edits/gothic/sympathy/',
    filePath: 'src/data/cms/pages/gothic-sympathy.json',
    description: 'Deep-velvet and non-traditional funeral tributes, consultation form, and FAQs.',
    defaultData: gothicSympathyDefault,
  },
  {
    id: 'pages/locations',
    label: 'Local Towns & Delivery Areas',
    group: 'Locations & Legal',
    route: '/locations/brentwood/',
    filePath: 'src/data/cms/pages/locations.json',
    description: 'Town pages (Brentwood, Chigwell, Gidea Park, Upminster, Hornchurch, Loughton, Epping, Chelmsford) & shared copy templates.',
    defaultData: locationsDefault,
  },
  {
    id: 'pages/privacy-policy',
    label: 'Privacy Policy',
    group: 'Locations & Legal',
    route: '/privacy-policy/',
    filePath: 'src/data/cms/pages/privacy-policy.json',
    description: 'UK GDPR privacy notice and data handling details.',
    defaultData: privacyPolicyDefault,
  },
  {
    id: 'pages/terms',
    label: 'Terms & Commission Policies',
    group: 'Locations & Legal',
    route: '/terms/',
    filePath: 'src/data/cms/pages/terms.json',
    description: 'Studio notice periods, seasonal substitutions, delivery, and cancellation policies.',
    defaultData: termsDefault,
  },
];

export const CMS_DOC_MAP = new Map<string, CmsDocMeta>(
  CMS_DOCS.map((doc) => [doc.id, doc])
);

export const PROTECTED_MEDIA_PATHS = new Set([
  'public/images/logo.png',
  'public/images/hero.jpg',
]);

export function isValidDocId(id: string): boolean {
  return typeof id === 'string' && CMS_DOC_MAP.has(id);
}

/**
 * Validate and normalize an uploaded image destination path.
 * Strictly allows `public/images/(uploads|editorial)/<slug>.<ext>` or `public/images/<slug>.<ext>`.
 */
export function sanitizeMediaUploadPath(rawPath: string): string | null {
  if (typeof rawPath !== 'string') return null;
  const trimmed = rawPath.trim().replace(/^\/+/, '');
  if (!trimmed || trimmed.includes('..') || trimmed.includes('\\') || trimmed.includes('\0')) {
    return null;
  }

  let repoPath = trimmed;
  if (repoPath.startsWith('images/')) {
    repoPath = `public/${repoPath}`;
  }
  if (!repoPath.startsWith('public/images/')) {
    return null;
  }

  const relative = repoPath.slice('public/images/'.length);
  const match = relative.match(/^(?:(uploads|editorial)\/)?([a-z0-9-]+)\.(jpg|jpeg|png|webp)$/);
  if (!match) {
    return null;
  }

  const folder = match[1] ? `${match[1]}/` : '';
  return `public/images/${folder}${match[2]}.${match[3]}`;
}

/**
 * Validate an existing media path for deletion or reading.
 */
export function sanitizeExistingMediaPath(rawPath: string): string | null {
  if (typeof rawPath !== 'string') return null;
  const trimmed = rawPath.trim().replace(/^\/+/, '');
  if (!trimmed || trimmed.includes('..') || trimmed.includes('\\') || trimmed.includes('\0')) {
    return null;
  }

  let repoPath = trimmed;
  if (repoPath.startsWith('images/')) {
    repoPath = `public/${repoPath}`;
  }
  if (!repoPath.startsWith('public/images/')) {
    return null;
  }

  const relative = repoPath.slice('public/images/'.length);
  if (!/^(?:(uploads|editorial)\/)?[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)$/i.test(relative)) {
    return null;
  }

  return `public/images/${relative}`;
}

export function isDeletableMediaPath(rawPath: string): boolean {
  const normalized = sanitizeExistingMediaPath(rawPath);
  if (!normalized) return false;
  return !PROTECTED_MEDIA_PATHS.has(normalized);
}

export function getPublicPathFromRepoPath(repoPath: string): string {
  return repoPath.startsWith('public/') ? `/${repoPath.slice('public/'.length)}` : `/${repoPath}`;
}

export function getExtensionFromPath(filePath: string): string {
  const idx = filePath.lastIndexOf('.');
  return idx === -1 ? '' : filePath.slice(idx + 1).toLowerCase();
}

export function getMimeTypeForExt(ext: string): string {
  switch (ext.toLowerCase()) {
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    case 'png':
      return 'image/png';
    case 'webp':
      return 'image/webp';
    default:
      return 'application/octet-stream';
  }
}

/**
 * Verify binary magic bytes for JPEG, PNG, or WebP. Rejects SVG, HTML, or spoofed extensions.
 */
export function validateImageMagicBytes(bytes: Uint8Array, ext: string): boolean {
  if (!(bytes instanceof Uint8Array) || bytes.length < 12) return false;
  const normalizedExt = ext.toLowerCase();

  if (normalizedExt === 'jpg' || normalizedExt === 'jpeg') {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }

  if (normalizedExt === 'png') {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }

  if (normalizedExt === 'webp') {
    return (
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    );
  }

  return false;
}

/**
 * Recursively walk all CMS documents and count where each `/images/...` path is referenced.
 */
export function countMediaUsage(
  documents: Record<string, unknown>
): Record<string, Array<{ docId: string; label: string }>> {
  const usage: Record<string, Array<{ docId: string; label: string }>> = {};

  function walk(node: unknown, docId: string, label: string, seen: Set<string>) {
    if (typeof node === 'string') {
      if (node.startsWith('/images/') && !seen.has(node)) {
        seen.add(node);
        if (!usage[node]) usage[node] = [];
        usage[node].push({ docId, label });
      }
      return;
    }
    if (Array.isArray(node)) {
      for (const item of node) {
        walk(item, docId, label, seen);
      }
      return;
    }
    if (node && typeof node === 'object') {
      for (const value of Object.values(node as Record<string, unknown>)) {
        walk(value, docId, label, seen);
      }
    }
  }

  for (const doc of CMS_DOCS) {
    const content = documents[doc.id] ?? doc.defaultData;
    walk(content, doc.id, doc.label, new Set<string>());
  }

  return usage;
}

export function getPublicDocsMeta() {
  return CMS_DOCS.map(({ id, label, group, route, filePath, description }) => ({
    id,
    label,
    group,
    route,
    filePath,
    description,
  }));
}
