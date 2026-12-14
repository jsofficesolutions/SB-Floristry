import { getRuntimeEnv } from './paymentToken.js';

export interface StudioAuthResult {
  authenticated: boolean;
  email?: string;
  mode: 'cloudflare-access' | 'local-dev' | 'unauthenticated' | 'misconfigured';
  error?: string;
  status: number;
}

const JWKS_CACHE_TTL_MS = 10 * 60 * 1000;
const jwksCache = new Map<string, { fetchedAt: number; keys: JsonWebKeyWithKid[] }>();

interface JsonWebKeyWithKid extends JsonWebKey {
  kid?: string;
  alg?: string;
  use?: string;
}

function decodeBase64UrlBytes(input: string): Uint8Array {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '==='.slice((normalized.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function decodeBase64UrlJson<T>(input: string): T {
  const bytes = decodeBase64UrlBytes(input);
  const text = new TextDecoder('utf-8').decode(bytes);
  return JSON.parse(text) as T;
}

function normalizeTeamDomain(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    try {
      return new URL(trimmed).host;
    } catch {
      return '';
    }
  }
  return trimmed;
}

function extractJwtFromRequest(request: Request): string {
  const headerJwt = request.headers.get('cf-access-jwt-assertion');
  if (headerJwt && headerJwt.trim()) {
    return headerJwt.trim();
  }

  const cookieHeader = request.headers.get('cookie') || '';
  if (!cookieHeader) return '';

  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const name = part.slice(0, idx).trim();
    if (name === 'CF_Authorization') {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return '';
}

async function fetchJwks(teamDomain: string, forceRefresh = false): Promise<JsonWebKeyWithKid[]> {
  const now = Date.now();
  const cached = jwksCache.get(teamDomain);
  if (!forceRefresh && cached && now - cached.fetchedAt < JWKS_CACHE_TTL_MS) {
    return cached.keys;
  }

  const certsUrl = `https://${teamDomain}/cdn-cgi/access/certs`;
  const res = await fetch(certsUrl, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch Cloudflare Access JWKS (${res.status}).`);
  }
  const data = (await res.json()) as { keys?: JsonWebKeyWithKid[] };
  const keys = Array.isArray(data?.keys) ? data.keys : [];
  jwksCache.set(teamDomain, { fetchedAt: now, keys });
  return keys;
}

async function verifyJwtSignature(
  signingInput: string,
  signatureBytes: Uint8Array,
  jwk: JsonWebKeyWithKid
): Promise<boolean> {
  const cryptoKey = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify']
  );
  const dataBytes = new TextEncoder().encode(signingInput);
  return crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    signatureBytes.buffer as ArrayBuffer,
    dataBytes
  );
}

/**
 * Verify Cloudflare Access JWT (RS256 via team JWKS) in production,
 * or allow local development when CF_ACCESS_AUD is not configured in astro dev.
 */
export async function verifyStudioAuth(
  request: Request,
  locals: unknown
): Promise<StudioAuthResult> {
  const env = getRuntimeEnv(locals) as Record<string, unknown>;
  const rawTeamDomain = typeof env.CF_ACCESS_TEAM_DOMAIN === 'string' ? env.CF_ACCESS_TEAM_DOMAIN : '';
  const rawAud = typeof env.CF_ACCESS_AUD === 'string' ? env.CF_ACCESS_AUD.trim() : '';
  const teamDomain = normalizeTeamDomain(rawTeamDomain);

  if (import.meta.env.DEV && !rawAud) {
    return {
      authenticated: true,
      email: 'local-studio@sbfloristry.co.uk',
      mode: 'local-dev',
      status: 200,
    };
  }

  if (!teamDomain || !rawAud) {
    return {
      authenticated: false,
      mode: 'misconfigured',
      status: 500,
      error:
        'Cloudflare Access is not configured. Set CF_ACCESS_TEAM_DOMAIN and CF_ACCESS_AUD in Cloudflare Pages environment variables.',
    };
  }

  const token = extractJwtFromRequest(request);
  if (!token) {
    return {
      authenticated: false,
      mode: 'unauthenticated',
      status: 401,
      error: 'Missing Cloudflare Access authentication token.',
    };
  }

  const segments = token.split('.');
  if (segments.length !== 3) {
    return {
      authenticated: false,
      mode: 'unauthenticated',
      status: 401,
      error: 'Malformed Cloudflare Access JWT.',
    };
  }

  const [headerB64, payloadB64, sigB64] = segments;

  try {
    const header = decodeBase64UrlJson<{ alg?: string; kid?: string }>(headerB64);
    if (header.alg !== 'RS256' || !header.kid) {
      return {
        authenticated: false,
        mode: 'unauthenticated',
        status: 401,
        error: 'Unsupported JWT algorithm or missing key ID.',
      };
    }

    const payload = decodeBase64UrlJson<{
      iss?: string;
      aud?: string | string[];
      exp?: number;
      nbf?: number;
      email?: string;
    }>(payloadB64);

    const nowSeconds = Math.floor(Date.now() / 1000);
    if (typeof payload.exp !== 'number' || payload.exp <= nowSeconds) {
      return {
        authenticated: false,
        mode: 'unauthenticated',
        status: 401,
        error: 'Cloudflare Access session has expired.',
      };
    }
    if (typeof payload.nbf === 'number' && payload.nbf > nowSeconds + 60) {
      return {
        authenticated: false,
        mode: 'unauthenticated',
        status: 401,
        error: 'Cloudflare Access token is not valid yet.',
      };
    }

    const expectedIss = `https://${teamDomain}`;
    if (payload.iss !== expectedIss) {
      return {
        authenticated: false,
        mode: 'unauthenticated',
        status: 401,
        error: 'Invalid Cloudflare Access issuer.',
      };
    }

    const audList = Array.isArray(payload.aud)
      ? payload.aud
      : typeof payload.aud === 'string'
        ? [payload.aud]
        : [];
    if (!audList.includes(rawAud)) {
      return {
        authenticated: false,
        mode: 'unauthenticated',
        status: 401,
        error: 'Invalid Cloudflare Access audience.',
      };
    }

    let keys = await fetchJwks(teamDomain, false);
    let matchingKey = keys.find((k) => k.kid === header.kid);
    if (!matchingKey) {
      keys = await fetchJwks(teamDomain, true);
      matchingKey = keys.find((k) => k.kid === header.kid);
    }

    if (!matchingKey) {
      return {
        authenticated: false,
        mode: 'unauthenticated',
        status: 401,
        error: 'Unable to match signing key in Cloudflare Access JWKS.',
      };
    }

    const signatureBytes = decodeBase64UrlBytes(sigB64);
    const verified = await verifyJwtSignature(
      `${headerB64}.${payloadB64}`,
      signatureBytes,
      matchingKey
    );

    if (!verified) {
      return {
        authenticated: false,
        mode: 'unauthenticated',
        status: 401,
        error: 'Invalid Cloudflare Access JWT signature.',
      };
    }

    return {
      authenticated: true,
      email: typeof payload.email === 'string' && payload.email ? payload.email : 'staff@sbfloristry.co.uk',
      mode: 'cloudflare-access',
      status: 200,
    };
  } catch (err) {
    return {
      authenticated: false,
      mode: 'unauthenticated',
      status: 401,
      error: err instanceof Error ? err.message : 'Unable to verify Cloudflare Access token.',
    };
  }
}

/**
 * Verify that state-changing requests originate from the same origin (CSRF protection).
 */
export function verifySameOriginRequest(request: Request): { ok: boolean; error?: string } {
  const method = (request.method || 'GET').toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return { ok: true };
  }

  let expectedOrigin = '';
  try {
    expectedOrigin = new URL(request.url).origin;
  } catch {
    return { ok: false, error: 'Unable to determine expected request origin.' };
  }

  const secFetchSite = (request.headers.get('sec-fetch-site') || '').trim().toLowerCase();
  if (secFetchSite && secFetchSite !== 'same-origin') {
    return { ok: false, error: 'Cross-site requests are not permitted.' };
  }

  const originHeader = (request.headers.get('origin') || '').trim();
  if (originHeader) {
    try {
      const parsedOrigin = new URL(originHeader).origin;
      if (parsedOrigin === 'null' || parsedOrigin !== expectedOrigin) {
        return { ok: false, error: 'Invalid request origin.' };
      }
      return { ok: true };
    } catch {
      return { ok: false, error: 'Invalid request origin.' };
    }
  }

  const refererHeader = (request.headers.get('referer') || '').trim();
  if (refererHeader) {
    try {
      const parsedRefererOrigin = new URL(refererHeader).origin;
      if (parsedRefererOrigin === 'null' || parsedRefererOrigin !== expectedOrigin) {
        return { ok: false, error: 'Invalid request referer.' };
      }
      return { ok: true };
    } catch {
      return { ok: false, error: 'Invalid request referer.' };
    }
  }

  const hasAccessCookie = (request.headers.get('cookie') || '').includes('CF_Authorization=');
  if (!import.meta.env.DEV || hasAccessCookie) {
    return { ok: false, error: 'Missing Origin header on state-changing request.' };
  }

  return { ok: true };
}
