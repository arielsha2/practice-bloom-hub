// Keeps the unlocked (non-extractable) data key on THIS device for a limited time, so the encryption password
// is not asked on every page load. IndexedDB can hold a CryptoKey object without ever exposing its bytes.
// The entry is per user, expires after UNLOCK_HOURS, and is removed by "lock" and on sign-out.

export const UNLOCK_HOURS = 12;
const DB = 'tk-private-vault';
const STORE = 'keys';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const req = fn(db.transaction(STORE, mode).objectStore(STORE));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

interface Entry { key: CryptoKey; expires: number }

export async function rememberKey(userId: string, key: CryptoKey): Promise<void> {
  try {
    await tx('readwrite', (s) => s.put({ key, expires: Date.now() + UNLOCK_HOURS * 3_600_000 } satisfies Entry, userId));
  } catch { /* private window or storage blocked: the password is simply asked again next time */ }
}

export async function recallKey(userId: string): Promise<CryptoKey | null> {
  try {
    const e = (await tx('readonly', (s) => s.get(userId))) as Entry | undefined;
    if (!e) return null;
    if (e.expires < Date.now()) { await forgetKey(userId); return null; }
    return e.key;
  } catch {
    return null;
  }
}

export async function forgetKey(userId?: string): Promise<void> {
  try {
    await tx('readwrite', (s) => (userId ? s.delete(userId) : s.clear()));
  } catch { /* nothing stored */ }
}
