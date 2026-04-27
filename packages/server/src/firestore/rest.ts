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

export interface DocSnapshot {
  readonly fields: Record<string, FirestoreValue>;
  /** Server timestamp; pass back as a precondition for safe read-modify-write. */
  readonly updateTime: string | null;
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
  const snap = await getDocSnapshot(sa, path);
  return snap ? snap.fields : null;
};

export const getDocSnapshot = async (
  sa: ServiceAccount,
  path: string,
): Promise<DocSnapshot | null> => {
  const token = await getAccessToken(sa);
  const res = await fetch(docPath(sa, path), {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`firestore get ${path} failed: ${res.status.toString()}`);
  }
  const doc: FirestoreDoc = await res.json();
  const fields: Record<string, FirestoreValue> = {};
  for (const [k, v] of Object.entries(doc.fields ?? {})) {
    const decoded = decodeField(v);
    if (decoded !== undefined) fields[k] = decoded;
  }
  return { fields, updateTime: doc.updateTime ?? null };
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

/**
 * Thrown when a `commitWrite` call's `updateTime` precondition is rejected
 * because the document was modified between read and write. Caller can retry.
 */
export class PreconditionFailed extends Error {
  constructor(path: string) {
    super(`firestore precondition failed for ${path}`);
    this.name = 'PreconditionFailed';
  }
}

export interface CommitOpts {
  /** Integer fields to atomically increment. */
  readonly increments?: Record<string, number>;
  /** Fields to set/overwrite. */
  readonly set?: Record<string, FirestoreValue>;
  /** If supplied, the write is rejected unless the doc's `updateTime` matches. */
  readonly ifUpdateTime?: string | null;
}

/**
 * Atomic write that combines field-set + increment in a single Firestore
 * commit. Use this for per-user balance changes — increments are server-side
 * atomic so there's no read-modify-write race. `ifUpdateTime` adds optimistic
 * concurrency on top, throwing `PreconditionFailed` on a stale write.
 */
export const commitWrite = async (
  sa: ServiceAccount,
  path: string,
  opts: CommitOpts,
): Promise<void> => {
  const { increments = {}, set = {}, ifUpdateTime } = opts;
  const token = await getAccessToken(sa);
  const docName = `projects/${sa.project_id}/databases/(default)/documents/${path}`;

  const writes: unknown[] = [];

  const setNames = Object.keys(set);
  if (setNames.length > 0) {
    const update: { name: string; fields: Record<string, FirestoreFieldValue> } = {
      name: docName,
      fields: Object.fromEntries(setNames.map((k) => [k, encodeField(set[k]!)])),
    };
    const write: Record<string, unknown> = {
      update,
      updateMask: { fieldPaths: setNames },
    };
    if (ifUpdateTime !== undefined) {
      write.currentDocument = ifUpdateTime
        ? { updateTime: ifUpdateTime }
        : { exists: false };
    }
    writes.push(write);
  }

  const incNames = Object.keys(increments);
  if (incNames.length > 0) {
    const transform = {
      document: docName,
      fieldTransforms: incNames.map((k) => ({
        fieldPath: k,
        increment: { integerValue: String(increments[k]!) },
      })),
    };
    const write: Record<string, unknown> = { transform };
    // Precondition is attached only to the first write to avoid double-checking.
    if (writes.length === 0 && ifUpdateTime !== undefined) {
      write.currentDocument = ifUpdateTime
        ? { updateTime: ifUpdateTime }
        : { exists: false };
    }
    writes.push(write);
  }

  if (writes.length === 0) return;

  const url = `${FIRESTORE_BASE}/${sa.project_id}/databases/(default)/documents:commit`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ writes }),
  });
  if (res.status === 400 || res.status === 412) {
    const text = await res.text();
    if (text.includes('FAILED_PRECONDITION') || res.status === 412) {
      throw new PreconditionFailed(path);
    }
    throw new Error(`firestore commit ${path} failed: ${res.status.toString()} ${text}`);
  }
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`firestore commit ${path} failed: ${res.status.toString()} ${text}`);
  }
};
