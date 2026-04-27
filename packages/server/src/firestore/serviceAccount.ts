/**
 * Helpers for authenticating to Google Cloud as a service account from a
 * Cloudflare Worker. Uses Web Crypto (RSASSA-PKCS1-v1_5 / SHA-256) to sign a
 * JWT bearer assertion, exchanges it for an OAuth2 access token, and caches
 * the token until it's about to expire.
 */

export interface ServiceAccount {
  readonly client_email: string;
  readonly private_key: string;
  readonly project_id: string;
}

const TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';
const SCOPE = 'https://www.googleapis.com/auth/datastore';
const TOKEN_LIFETIME_SECONDS = 3600;
const REFRESH_BEFORE_MS = 60_000;

interface CachedToken {
  readonly token: string;
  readonly expiresAt: number;
}

const tokenCache = new Map<string, CachedToken>();

const base64UrlEncode = (input: ArrayBuffer | Uint8Array): string => {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
};

const stringToBytes = (s: string): Uint8Array => new TextEncoder().encode(s);

const pemToDer = (pem: string): Uint8Array => {
  const cleaned = pem
    .replace(/-----BEGIN [A-Z ]+-----/g, '')
    .replace(/-----END [A-Z ]+-----/g, '')
    .replace(/\s+/g, '');
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
};

const importPrivateKey = async (pem: string): Promise<CryptoKey> => {
  const der = pemToDer(pem);
  return crypto.subtle.importKey(
    'pkcs8',
    der.buffer.slice(der.byteOffset, der.byteOffset + der.byteLength) as ArrayBuffer,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign'],
  );
};

const buildAssertion = async (sa: ServiceAccount): Promise<string> => {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = { alg: 'RS256', typ: 'JWT' };
  const payload = {
    iss: sa.client_email,
    scope: SCOPE,
    aud: TOKEN_ENDPOINT,
    iat: nowSec,
    exp: nowSec + TOKEN_LIFETIME_SECONDS,
  };
  const encodedHeader = base64UrlEncode(stringToBytes(JSON.stringify(header)));
  const encodedPayload = base64UrlEncode(stringToBytes(JSON.stringify(payload)));
  const signingInput = `${encodedHeader}.${encodedPayload}`;
  const key = await importPrivateKey(sa.private_key);
  const signature = await crypto.subtle.sign(
    { name: 'RSASSA-PKCS1-v1_5' },
    key,
    stringToBytes(signingInput),
  );
  return `${signingInput}.${base64UrlEncode(signature)}`;
};

interface TokenResponse {
  readonly access_token: string;
  readonly expires_in: number;
}

export const getAccessToken = async (sa: ServiceAccount): Promise<string> => {
  const cached = tokenCache.get(sa.client_email);
  if (cached && Date.now() < cached.expiresAt - REFRESH_BEFORE_MS) {
    return cached.token;
  }

  const assertion = await buildAssertion(sa);
  const body = new URLSearchParams({
    grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
    assertion,
  });

  const res = await fetch(TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`token exchange failed: ${res.status.toString()} ${text}`);
  }
  const data: TokenResponse = await res.json();
  const expiresAt = Date.now() + data.expires_in * 1000;
  tokenCache.set(sa.client_email, { token: data.access_token, expiresAt });
  return data.access_token;
};

export const parseServiceAccount = (json: string): ServiceAccount => {
  const obj = JSON.parse(json) as Partial<ServiceAccount>;
  if (!obj.client_email || !obj.private_key || !obj.project_id) {
    throw new Error('service account JSON missing required fields');
  }
  return {
    client_email: obj.client_email,
    private_key: obj.private_key,
    project_id: obj.project_id,
  };
};
