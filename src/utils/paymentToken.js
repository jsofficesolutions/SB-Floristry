import { getRuntimeEnv } from './runtimeEnv.js';
export { getRuntimeEnv };

const ALLOWED_CHECKOUT_HOSTS = [
  'myshopify.com',
  'sbfloristry.co.uk',
  'shop.app',
];

const encoder = new TextEncoder();
const decoder = new TextDecoder();

/**
 * Resolve HMAC signing secret, falling back to a dev-only constant when running locally.
 */
export function getPaymentSecret(locals) {
  const env = getRuntimeEnv(locals);
  if (env.PAYMENT_LINK_SECRET) {
    return { secret: String(env.PAYMENT_LINK_SECRET), isDevFallback: false };
  }
  if (import.meta.env.DEV) {
    return { secret: 'sb-floristry-dev-secret-change-in-prod', isDevFallback: true };
  }
  return { secret: null, isDevFallback: false };
}

/**
 * Resolve studio passcode for generating private payment links.
 */
export function getStudioPasscode(locals) {
  const env = getRuntimeEnv(locals);
  if (env.STUDIO_PASSCODE) {
    return { passcode: String(env.STUDIO_PASSCODE), isDevFallback: false };
  }
  if (import.meta.env.DEV) {
    return { passcode: '2508', isDevFallback: true };
  }
  return { passcode: null, isDevFallback: false };
}

/**
 * Encode a Uint8Array into URL-safe base64 without padding.
 */
export function toBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Decode a URL-safe base64 string into a Uint8Array.
 */
export function fromBase64Url(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Validate that a direct checkout URL uses HTTPS and points to Shopify or SB Floristry.
 */
export function isAllowedCheckoutUrl(urlStr) {
  if (!urlStr || typeof urlStr !== 'string') return false;
  try {
    const parsed = new URL(urlStr.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_CHECKOUT_HOSTS.some(
      (allowed) => host === allowed || host.endsWith(`.${allowed}`)
    );
  } catch {
    return false;
  }
}

async function importHmacKey(secret, usage) {
  return globalThis.crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    [usage]
  );
}

/**
 * Sign a JSON payload into a tamper-proof `<data>.<signature>` token.
 */
export async function signPaymentToken(payload, secret) {
  if (!secret) throw new Error('Missing payment signing secret.');
  const dataPart = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await importHmacKey(secret, 'sign');
  const sigBuffer = await globalThis.crypto.subtle.sign('HMAC', key, encoder.encode(dataPart));
  const sigPart = toBase64Url(new Uint8Array(sigBuffer));
  return `${dataPart}.${sigPart}`;
}

/**
 * Verify a `<data>.<signature>` token and check its optional expiry.
 */
export async function verifyPaymentToken(token, secret) {
  if (!token || typeof token !== 'string' || !secret) {
    return { valid: false, reason: 'invalid', payload: null };
  }

  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { valid: false, reason: 'invalid', payload: null };
  }

  const [dataPart, sigPart] = parts;

  try {
    const key = await importHmacKey(secret, 'verify');
    const sigBytes = fromBase64Url(sigPart);
    const isMatch = await globalThis.crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes,
      encoder.encode(dataPart)
    );

    if (!isMatch) {
      return { valid: false, reason: 'invalid', payload: null };
    }

    const payload = JSON.parse(decoder.decode(fromBase64Url(dataPart)));
    if (!payload || typeof payload !== 'object') {
      return { valid: false, reason: 'invalid', payload: null };
    }

    if (typeof payload.exp === 'number' && Math.floor(Date.now() / 1000) > payload.exp) {
      return { valid: false, reason: 'expired', payload };
    }

    return { valid: true, reason: null, payload };
  } catch {
    return { valid: false, reason: 'invalid', payload: null };
  }
}

/**
 * Create a compact 16-byte HMAC-SHA256 signature for a Shopify Draft Order ID and optional expiry.
 */
export async function signDraftOrderLink(numericId, secret, exp = null) {
  if (!secret) throw new Error('Missing payment signing secret.');
  const expPart = exp ? String(exp) : '0';
  const message = `draft:${String(numericId)}:${expPart}`;
  const key = await importHmacKey(secret, 'sign');
  const sigBuffer = await globalThis.crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return toBase64Url(new Uint8Array(sigBuffer).slice(0, 16));
}

/**
 * Verify a short Draft Order link signature and optional expiry.
 */
export async function verifyDraftOrderLink({ id, exp = null, sig }, secret) {
  if (!/^\d+$/.test(String(id || '')) || !sig || !secret) {
    return { valid: false, reason: 'invalid', id: null, exp: null };
  }

  const expVal = exp !== null && exp !== undefined && exp !== '' ? String(exp) : null;
  if (expVal !== null && !/^\d+$/.test(expVal)) {
    return { valid: false, reason: 'invalid', id: null, exp: null };
  }

  try {
    const expected = await signDraftOrderLink(id, secret, expVal);
    if (sig.length !== expected.length) {
      return { valid: false, reason: 'invalid', id: null, exp: null };
    }
    let diff = 0;
    for (let i = 0; i < sig.length; i++) {
      diff |= sig.charCodeAt(i) ^ expected.charCodeAt(i);
    }
    if (diff !== 0) {
      return { valid: false, reason: 'invalid', id: null, exp: null };
    }

    const expNum = expVal !== null ? Number(expVal) : null;
    if (expNum && Number.isFinite(expNum) && Math.floor(Date.now() / 1000) > expNum) {
      return { valid: false, reason: 'expired', id: String(id), exp: expNum };
    }

    return { valid: true, reason: null, id: String(id), exp: expNum };
  } catch {
    return { valid: false, reason: 'invalid', id: null, exp: null };
  }
}

/**
 * Build the short signed client payment URL for a Shopify Draft Order.
 */
export function buildShortClientUrl(origin, numericId, sig, exp = null) {
  const expQuery = exp ? `&e=${encodeURIComponent(String(exp))}` : '';
  return `${origin}/client-payment/?d=${encodeURIComponent(String(numericId))}${expQuery}&s=${encodeURIComponent(sig)}`;
}

/**
 * Constant-time string comparison using SHA-256 digests.
 */
export async function timingSafeEqualStrings(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || !b) {
    return false;
  }
  const [hashABuf, hashBBuf] = await Promise.all([
    globalThis.crypto.subtle.digest('SHA-256', encoder.encode(a)),
    globalThis.crypto.subtle.digest('SHA-256', encoder.encode(b)),
  ]);
  const hashA = new Uint8Array(hashABuf);
  const hashB = new Uint8Array(hashBBuf);
  let diff = 0;
  for (let i = 0; i < 32; i++) {
    diff |= hashA[i] ^ hashB[i];
  }
  return diff === 0;
}

/**
 * Validate that an emailed client payment URL points only to this site's /client-payment/ route.
 */
export function isAllowedClientPaymentUrl(urlStr, requestOrigin = '') {
  if (typeof urlStr !== 'string' || !urlStr.trim()) {
    return false;
  }
  try {
    const parsed = new URL(urlStr.trim());
    if (parsed.pathname !== '/client-payment' && !parsed.pathname.startsWith('/client-payment/')) {
      return false;
    }
    const isProdDomain =
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'www.sbfloristry.co.uk' || parsed.hostname === 'sbfloristry.co.uk');
    const isSameRequestOrigin =
      Boolean(requestOrigin) &&
      parsed.origin === requestOrigin &&
      (parsed.protocol === 'https:' || Boolean(import.meta.env.DEV));
    return isProdDomain || isSameRequestOrigin;
  } catch {
    return false;
  }
}

