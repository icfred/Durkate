/**
 * Verify Firebase ID tokens issued to the durak-icfred project.
 * Uses Google's JWKS endpoint and validates the standard claims.
 */

const JWKS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

const JWKS_CACHE_TTL_MS = 60 * 60 * 1000;

interface Jwk {
  readonly kid: string;
  readonly kty: string;
  readonly n: string;
  readonly e: string;
  readonly alg?: string;
}

interface CachedJwks {
  readonly keys: Map<string, CryptoKey>;
  readonly fetchedAt: number;
}

let cache: CachedJwks | null = null;

const fetchJwks = async (): Promise<CachedJwks> => {
  const res = await fetch(JWKS_URL);
  if (!res.ok) throw new Error(`jwks fetch failed: ${res.status.toString()}`);
  const body: { keys?: Jwk[] } = await res.json();
  const keys = new Map<string, CryptoKey>();
  for (const jwk of body.keys ?? []) {
    if (!jwk.kid) continue;
    try {
      const key = await crypto.subtle.importKey(
        'jwk',
        { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true },
        { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
        false,
        ['verify'],
      );
      keys.set(jwk.kid, key);
    } catch {
      /* skip malformed key */
    }
  }
  return { keys, fetchedAt: Date.now() };
};

const getKey = async (kid: string): Promise<CryptoKey | undefined> => {
  if (!cache || Date.now() - cache.fetchedAt > JWKS_CACHE_TTL_MS) {
    cache = await fetchJwks();
  }
  return cache.keys.get(kid);
};

const base64UrlDecode = (s: string): Uint8Array => {
  const padded = s.replace(/-/g, '+').replace(/_/g, '/').padEnd(s.length + ((4 - (s.length % 4)) % 4), '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
};

interface JwtHeader {
  readonly alg: string;
  readonly kid: string;
}

interface FirebaseIdTokenPayload {
  readonly iss: string;
  readonly aud: string;
  readonly sub: string;
  readonly exp: number;
  readonly iat: number;
  readonly auth_time?: number;
  readonly email?: string;
}

export interface VerifiedToken {
  readonly uid: string;
  readonly email: string | null;
}

export const verifyFirebaseIdToken = async (
  token: string,
  projectId: string,
): Promise<VerifiedToken> => {
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('malformed token');
  const [headerB64, payloadB64, signatureB64] = parts as [string, string, string];

  const header = JSON.parse(new TextDecoder().decode(base64UrlDecode(headerB64))) as JwtHeader;
  const payload = JSON.parse(
    new TextDecoder().decode(base64UrlDecode(payloadB64)),
  ) as FirebaseIdTokenPayload;

  if (header.alg !== 'RS256') throw new Error(`unexpected alg: ${header.alg}`);
  if (!header.kid) throw new Error('token missing kid');

  const nowSec = Math.floor(Date.now() / 1000);
  if (payload.exp < nowSec) throw new Error('token expired');
  if (payload.iat > nowSec + 60) throw new Error('token iat in the future');
  if (payload.aud !== projectId) {
    throw new Error(`unexpected aud: ${payload.aud} (want ${projectId})`);
  }
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new Error(`unexpected iss: ${payload.iss}`);
  }
  if (!payload.sub) throw new Error('token missing sub');

  const key = await getKey(header.kid);
  if (!key) throw new Error(`unknown kid: ${header.kid}`);

  const data = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
  const signature = base64UrlDecode(signatureB64);
  const valid = await crypto.subtle.verify(
    { name: 'RSASSA-PKCS1-v1_5' },
    key,
    signature,
    data,
  );
  if (!valid) throw new Error('signature invalid');

  return { uid: payload.sub, email: payload.email ?? null };
};
