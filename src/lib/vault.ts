// End-to-end encryption for the private patient calendar. Runs only in the browser (WebCrypto); the server
// stores ciphertext and wrapped keys, never a password, a recovery key or a usable data key.
//
//   data key (DEK)      random AES-GCM-256, encrypts every patient field and summary
//   password key (KEK)  PBKDF2-SHA256(encryption password, salt, 600k) → wraps the DEK
//   recovery key        random 128 bits shown once as XXXX-XXXX-...; PBKDF2 of it wraps a second copy of the DEK
//
// Unwrapped DEKs are created non-extractable, so even code running on the page cannot read the raw key bytes.
// No React, no Supabase: unit-testable in Node (globalThis.crypto).

export const VAULT_ITERATIONS = 600_000;
export const RECOVERY_ITERATIONS = 100_000; // the recovery key is 128 random bits; stretching matters less
const PREFIX = 'v1:';

const subtle = () => globalThis.crypto.subtle;
const enc = new TextEncoder();
const dec = new TextDecoder();

export function toB64(bytes: Uint8Array): string {
  let s = '';
  bytes.forEach((b) => { s += String.fromCharCode(b); });
  return btoa(s);
}
export function fromB64(b64: string): Uint8Array {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}
const random = (n: number) => globalThis.crypto.getRandomValues(new Uint8Array(n));
const concat = (a: Uint8Array, b: Uint8Array) => { const o = new Uint8Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; };

// Crockford-style alphabet: no 0/O or 1/I/L confusion when typed back from an e-mail.
const ALPHABET = 'ABCDEFGHJKMNPQRSTVWXYZ23456789';

/** A new recovery key: 28 characters (~137 bits) in groups of 4, e.g. "K7QM-..." */
export function newRecoveryKey(): string {
  const bytes = random(28);
  const chars = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]); // 256 % 30 bias is negligible here
  return chars.join('').match(/.{4}/g)!.join('-');
}
/** Tolerates spaces, dashes and lower case when the key is typed back in. */
export const normalizeRecoveryKey = (k: string) => k.toUpperCase().replace(/[^A-Z0-9]/g, '');

async function deriveKek(secret: string, salt: Uint8Array, iterations: number): Promise<CryptoKey> {
  const base = await subtle().importKey('raw', enc.encode(secret), 'PBKDF2', false, ['deriveKey']);
  return subtle().deriveKey(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['wrapKey', 'unwrapKey'],
  );
}

async function wrap(dek: CryptoKey, kek: CryptoKey): Promise<string> {
  const iv = random(12);
  const wrapped = new Uint8Array(await subtle().wrapKey('raw', dek, kek, { name: 'AES-GCM', iv }));
  return toB64(concat(iv, wrapped));
}

async function unwrap(wrappedB64: string, kek: CryptoKey): Promise<CryptoKey> {
  const all = fromB64(wrappedB64);
  return subtle().unwrapKey(
    'raw', all.slice(12), kek, { name: 'AES-GCM', iv: all.slice(0, 12) },
    { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'],
  );
}

/** What is stored in private_calendar_keys. */
export interface VaultRecord {
  kdf_salt: string;
  kdf_iterations: number;
  wrapped_key_password: string;
  recovery_salt: string;
  wrapped_key_recovery: string;
}

/** First-time setup: a new data key, wrapped under the password and under a fresh recovery key. */
export async function createVault(password: string): Promise<{ record: VaultRecord; recoveryKey: string; dek: CryptoKey }> {
  const raw = await subtle().generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
  const recoveryKey = newRecoveryKey();
  const salt = random(16);
  const rSalt = random(16);
  const record: VaultRecord = {
    kdf_salt: toB64(salt),
    kdf_iterations: VAULT_ITERATIONS,
    wrapped_key_password: await wrap(raw, await deriveKek(password, salt, VAULT_ITERATIONS)),
    recovery_salt: toB64(rSalt),
    wrapped_key_recovery: await wrap(raw, await deriveKek(normalizeRecoveryKey(recoveryKey), rSalt, RECOVERY_ITERATIONS)),
  };
  // Hand back a non-extractable copy; the extractable one goes out of scope here.
  const dek = await unwrap(record.wrapped_key_password, await deriveKek(password, salt, VAULT_ITERATIONS));
  return { record, recoveryKey, dek };
}

/** Throws when the password is wrong (AES-GCM authentication fails). */
export async function unlockWithPassword(r: VaultRecord, password: string): Promise<CryptoKey> {
  return unwrap(r.wrapped_key_password, await deriveKek(password, fromB64(r.kdf_salt), r.kdf_iterations));
}

/**
 * Forgot the encryption password: open the data key with the recovery key and wrap it under a new password.
 * The data never needs re-encrypting. Returns the fields to update. Throws on a wrong recovery key.
 */
export async function resetPassword(r: VaultRecord, recoveryKey: string, newPassword: string)
  : Promise<{ update: Pick<VaultRecord, 'kdf_salt' | 'kdf_iterations' | 'wrapped_key_password'>; dek: CryptoKey }> {
  const rKek = await deriveKek(normalizeRecoveryKey(recoveryKey), fromB64(r.recovery_salt), RECOVERY_ITERATIONS);
  const all = fromB64(r.wrapped_key_recovery);
  // Unwrap extractable just long enough to re-wrap it under the new password.
  const raw = await subtle().unwrapKey(
    'raw', all.slice(12), rKek, { name: 'AES-GCM', iv: all.slice(0, 12) },
    { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt'],
  );
  const salt = random(16);
  const update = {
    kdf_salt: toB64(salt),
    kdf_iterations: VAULT_ITERATIONS,
    wrapped_key_password: await wrap(raw, await deriveKek(newPassword, salt, VAULT_ITERATIONS)),
  };
  const dek = await unwrap(update.wrapped_key_password, await deriveKek(newPassword, salt, VAULT_ITERATIONS));
  return { update, dek };
}

/**
 * A new recovery key (the old one stops working), proven by the current password. For when the recovery
 * e-mail was lost or never sent. Returns the fields to update and the new key to show once. Throws on a wrong password.
 */
export async function rotateRecoveryKey(r: VaultRecord, password: string)
  : Promise<{ update: Pick<VaultRecord, 'recovery_salt' | 'wrapped_key_recovery'>; recoveryKey: string }> {
  const kek = await deriveKek(password, fromB64(r.kdf_salt), r.kdf_iterations);
  const all = fromB64(r.wrapped_key_password);
  const raw = await subtle().unwrapKey(
    'raw', all.slice(12), kek, { name: 'AES-GCM', iv: all.slice(0, 12) },
    { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt'],
  );
  const recoveryKey = newRecoveryKey();
  const rSalt = random(16);
  return {
    recoveryKey,
    update: {
      recovery_salt: toB64(rSalt),
      wrapped_key_recovery: await wrap(raw, await deriveKek(normalizeRecoveryKey(recoveryKey), rSalt, RECOVERY_ITERATIONS)),
    },
  };
}

export async function encryptJSON(dek: CryptoKey, value: unknown): Promise<string> {
  const iv = random(12);
  const ct = new Uint8Array(await subtle().encrypt({ name: 'AES-GCM', iv }, dek, enc.encode(JSON.stringify(value))));
  return PREFIX + toB64(concat(iv, ct));
}

export async function decryptJSON<T>(dek: CryptoKey, payload: string): Promise<T> {
  if (!payload.startsWith(PREFIX)) throw new Error('unknown format');
  const all = fromB64(payload.slice(PREFIX.length));
  const pt = await subtle().decrypt({ name: 'AES-GCM', iv: all.slice(0, 12) }, dek, all.slice(12));
  return JSON.parse(dec.decode(pt)) as T;
}

/** Minimum the screen asks for; long passphrases are encouraged in the copy. */
export const passwordProblem = (p: string): string | null =>
  p.length < 10 ? 'לפחות 10 תווים. משפט קצר שקל לזכור עובד הכי טוב.' : null;
