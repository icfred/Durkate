/**
 * Minimal Firestore REST wrapper. Fields are encoded in the documented "value"
 * shape (`{ stringValue: ... }`, `{ integerValue: ... }`, `{ timestampValue: ... }`).
 * We only support the field types we actually use (string, integer, double,
 * timestamp); extend as needed.
 */

import { getAccessToken, type ServiceAccount } from './serviceAccount';

const FIRESTORE_BASE = 'https://firestore.googleapis.com/v1/projects';

export type FirestoreValue = string | number | Date;

interface FirestoreFieldValue {
  readonly stringValue?: string;
  readonly integerValue?: string;
  readonly doubleValue?: number;
  readonly timestampValue?: string;
}

interface FirestoreDoc {
  readonly name?: string;
  readonly fields?: Record<string, FirestoreFieldValue>;
  readonly createTime?: string;
  readonly updateTime?: string;
}

const encodeField = (v: FirestoreValue): FirestoreFieldValue => {
  if (typeof v === 'string') return { stringValue: v };
  if (typeof v === 'number') {
    return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  }
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  throw new Error(`unsupported firestore value type: ${typeof v}`);
};

export const decodeField = (f: FirestoreFieldValue | undefined): FirestoreValue | undefined => {
  if (!f) return undefined;
  if (f.stringValue !== undefined) return f.stringValue;
  if (f.integerValue !== undefined) return Number(f.integerValue);
  if (f.doubleValue !== undefined) return f.doubleValue;
  if (f.timestampValue !== undefined) return new Date(f.timestampValue);
  return undefined;
};

const docPath = (sa: ServiceAccount, path: string): string =>
  `${FIRESTORE_BASE}/${sa.project_id}/databases/(default)/documents/${path}`;

export const getDoc = async (
  sa: ServiceAccount,
  path: string,
): Promise<Record<string, FirestoreValue> | null> => {
  const token = await getAccessToken(sa);
  const res = await fetch(docPath(sa, path), {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`firestore get ${path} failed: ${res.status.toString()}`);
  }
  const doc: FirestoreDoc = await res.json();
  const out: Record<string, FirestoreValue> = {};
  for (const [k, v] of Object.entries(doc.fields ?? {})) {
    const decoded = decodeField(v);
    if (decoded !== undefined) out[k] = decoded;
  }
  return out;
};

/**
 * Patch a subset of fields on a document. Fields not listed in `fields` are
 * left untouched. If the document doesn't exist it will be created with just
 * those fields.
 */
export const patchDoc = async (
  sa: ServiceAccount,
  path: string,
  fields: Record<string, FirestoreValue>,
): Promise<void> => {
  const token = await getAccessToken(sa);
  const fieldNames = Object.keys(fields);
  const url = new URL(docPath(sa, path));
  for (const name of fieldNames) {
    url.searchParams.append('updateMask.fieldPaths', name);
  }
  const body = {
    fields: Object.fromEntries(fieldNames.map((k) => [k, encodeField(fields[k]!)])),
  };
  const res = await fetch(url.toString(), {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`firestore patch ${path} failed: ${res.status.toString()} ${text}`);
  }
};
