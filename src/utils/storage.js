import { DOCUMENT_TYPES, DOC_TYPE_MAP } from '../data/documentTypes.js';

const KEYS = {
  PROFILE: 'riyax_studio_business_profile_v1',
  SETTINGS: 'riyax_studio_settings_v1',
  DOCUMENTS: 'riyax_studio_documents_v1',
  DRAFT: 'riyax_studio_editor_draft_v1',
};

const CACHE_NAME = 'riyax-document-studio-cache-v1';
const IDB_NAME = 'riyax_document_studio_db';
const IDB_STORE = 'kv_store';

function writeToCacheApi(key, data) {
  try {
    if (typeof window === 'undefined' || !('caches' in window)) return;
    window.caches
      .open(CACHE_NAME)
      .then((cache) => {
        const res = new Response(JSON.stringify(data), {
          headers: { 'Content-Type': 'application/json' },
        });
        return cache.put(`/__riyax_cache__/${key}`, res);
      })
      .catch(() => {});
  } catch {
    // Ignore when Cache API is unavailable (e.g. non-secure context)
  }
}

function readFromCacheApi(key) {
  try {
    if (typeof window === 'undefined' || !('caches' in window)) {
      return Promise.resolve(null);
    }
    return window.caches
      .open(CACHE_NAME)
      .then((cache) => cache.match(`/__riyax_cache__/${key}`))
      .then((res) => (res ? res.json() : null))
      .catch(() => null);
  } catch {
    return Promise.resolve(null);
  }
}

function openStudioDb() {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = window.indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function writeToIndexedDb(key, data) {
  openStudioDb()
    .then(
      (db) =>
        new Promise((resolve, reject) => {
          const tx = db.transaction(IDB_STORE, 'readwrite');
          tx.objectStore(IDB_STORE).put(data, key);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        })
    )
    .catch(() => {});
}

function readFromIndexedDb(key) {
  return openStudioDb()
    .then(
      (db) =>
        new Promise((resolve) => {
          const tx = db.transaction(IDB_STORE, 'readonly');
          const req = tx.objectStore(IDB_STORE).get(key);
          req.onsuccess = () => resolve(req.result ?? null);
          req.onerror = () => resolve(null);
        })
    )
    .catch(() => null);
}

function persistKey(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // QuotaExceededError fallback handled by IndexedDB & Cache API
  }
  writeToIndexedDb(key, value);
  writeToCacheApi(key, value);
}

export const DEFAULT_BUSINESS_PROFILE = {
  logoDataUrl: '',
  signatureDataUrl: '',
  signatureScale: 100,
  signatureOffsetX: 0,
  signatureOffsetY: 0,
  businessName: 'RiyaX',
  tagline: 'Your Vision. Our Technology.',
  ownerName: 'PRIYA K',
  ownerRole: 'Software Developer',
  email: 'riyax.tech@gmail.com',
  phone: '9629153285',
  address: '',
  websiteUrl: '',
  portfolioUrl: '',
  upiId: '',
  bankName: '',
  accountHolder: '',
  accountNumber: '',
  ifscCode: '',
  gstin: '', // Optional; never auto-filled with fake numbers
  services: ['Website Development', 'Web Application', 'SEO', 'Digital Solutions'],
};

export function buildDefaultSettings() {
  const prefixes = {};
  const counters = {};
  const defaultTermsByType = {};

  for (const t of DOCUMENT_TYPES) {
    prefixes[t.id] = t.prefix;
    counters[t.id] = 1;
    defaultTermsByType[t.id] = t.defaultTerms;
  }

  return {
    prefixes,
    counters,
    defaultTaxEnabled: false, // Disabled by default for unregistered freelancers
    defaultTaxLabel: 'GST',
    defaultTaxRate: 18,
    defaultDueDays: 14,
    defaultValidityDays: 15,
    defaultTermsByType,
  };
}

export function loadBusinessProfile() {
  try {
    const raw = localStorage.getItem(KEYS.PROFILE);
    if (!raw) return { ...DEFAULT_BUSINESS_PROFILE };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_BUSINESS_PROFILE,
      ...parsed,
      ownerName: parsed?.ownerName || DEFAULT_BUSINESS_PROFILE.ownerName,
      ownerRole: parsed?.ownerRole ?? DEFAULT_BUSINESS_PROFILE.ownerRole,
      services: Array.isArray(parsed?.services) && parsed.services.length > 0
        ? parsed.services
        : DEFAULT_BUSINESS_PROFILE.services,
    };
  } catch {
    return { ...DEFAULT_BUSINESS_PROFILE };
  }
}

export function saveBusinessProfile(profile) {
  persistKey(KEYS.PROFILE, profile);
}

const LEGACY_INVOICE_TERMS = new Set([
  '1. Please make payment on or before the due date referencing the invoice number.\n2. Payments can be made via UPI or Bank Transfer (NEFT / IMPS / RTGS).\n3. Please share the transaction confirmation screenshot or UTR reference once paid.',
  '1. Please reference the invoice number when making payment.\n2. Payments can be made via UPI or Bank Transfer (NEFT / IMPS / RTGS).\n3. Please share the transaction confirmation screenshot or UTR reference once paid.',
]);

export function loadSettings() {
  const defaults = buildDefaultSettings();
  try {
    const raw = localStorage.getItem(KEYS.SETTINGS);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    const mergedTerms = {
      ...defaults.defaultTermsByType,
      ...(parsed?.defaultTermsByType || {}),
    };
    if (LEGACY_INVOICE_TERMS.has(mergedTerms.invoice)) {
      mergedTerms.invoice = defaults.defaultTermsByType.invoice;
    }
    return {
      ...defaults,
      ...parsed,
      prefixes: { ...defaults.prefixes, ...(parsed?.prefixes || {}) },
      counters: { ...defaults.counters, ...(parsed?.counters || {}) },
      defaultTermsByType: mergedTerms,
    };
  } catch {
    return defaults;
  }
}

export function saveSettings(settings) {
  persistKey(KEYS.SETTINGS, settings);
}

export function loadDocuments() {
  try {
    const raw = localStorage.getItem(KEYS.DOCUMENTS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveDocuments(documents) {
  persistKey(KEYS.DOCUMENTS, documents);
}

export function saveEditorDraft(doc) {
  if (!doc) return;
  persistKey(KEYS.DRAFT, doc);
}

export function clearEditorDraft() {
  try {
    localStorage.removeItem(KEYS.DRAFT);
  } catch {
    // ignore
  }
}

export async function hydrateFromBrowserCache() {
  const [cachedDocs, cachedProfile, cachedSettings] = await Promise.all([
    readFromIndexedDb(KEYS.DOCUMENTS).then((d) => d || readFromCacheApi(KEYS.DOCUMENTS)),
    readFromIndexedDb(KEYS.PROFILE).then((d) => d || readFromCacheApi(KEYS.PROFILE)),
    readFromIndexedDb(KEYS.SETTINGS).then((d) => d || readFromCacheApi(KEYS.SETTINGS)),
  ]);
  return {
    documents: Array.isArray(cachedDocs) ? cachedDocs : null,
    businessProfile: cachedProfile && typeof cachedProfile === 'object' ? cachedProfile : null,
    settings: cachedSettings && typeof cachedSettings === 'object' ? cachedSettings : null,
  };
}

/**
 * Formats e.g. INV-001 and guarantees uniqueness against existing saved documents.
 */
export function generateNextDocNumber(typeId, settings, existingDocs = []) {
  const meta = DOC_TYPE_MAP[typeId] || DOC_TYPE_MAP.invoice;
  const prefix = (settings?.prefixes?.[typeId] || meta.prefix || 'DOC').trim().toUpperCase();
  let counter = Math.max(1, Number(settings?.counters?.[typeId]) || 1);

  const existingNumbers = new Set(
    existingDocs.map((d) => String(d.documentNumber || '').trim().toUpperCase())
  );

  let candidate = `${prefix}-${String(counter).padStart(3, '0')}`;
  while (existingNumbers.has(candidate.toUpperCase())) {
    counter += 1;
    candidate = `${prefix}-${String(counter).padStart(3, '0')}`;
  }

  return { documentNumber: candidate, counterUsed: counter };
}

export function bumpCounterForType(typeId, usedNumberString, settings) {
  const meta = DOC_TYPE_MAP[typeId] || DOC_TYPE_MAP.invoice;
  const prefix = (settings?.prefixes?.[typeId] || meta.prefix || 'DOC').trim().toUpperCase();
  const currentCounter = Math.max(1, Number(settings?.counters?.[typeId]) || 1);

  const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = String(usedNumberString || '').trim().match(new RegExp(`^${escaped}-(\\d+)$`, 'i'));
  let nextCounter = currentCounter;
  if (match) {
    const num = parseInt(match[1], 10);
    if (num >= currentCounter) {
      nextCounter = num + 1;
    }
  } else {
    nextCounter = currentCounter + 1;
  }

  return {
    ...settings,
    counters: {
      ...settings.counters,
      [typeId]: nextCounter,
    },
  };
}
