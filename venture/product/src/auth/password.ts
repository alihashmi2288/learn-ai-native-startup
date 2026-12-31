/**
 * Per-user password hashing and verification using Web Crypto PBKDF2-SHA256.
 * Runs identically in Cloudflare Workers (pure Web Standards) and Node 24 tests.
 *
 * Format: `pbkdf2_sha256$<iterations>$<salt_hex>$<hash_hex>`
 */

const ITERATIONS = 100_000;
const KEY_BITS = 256;
const SALT_BYTES = 16;

const encoder = new TextEncoder();

function bytesToHex(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 1) {
    out += bytes[i]!.toString(16).padStart(2, "0");
  }
  return out;
}

function hexToBytes(hex: string): Uint8Array | null {
  if (hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i]! ^ b[i]!;
  }
  return diff === 0;
}

async function deriveKey(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const saltBuf = new Uint8Array(salt.byteLength);
  saltBuf.set(salt);
  const derived = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: saltBuf, iterations, hash: "SHA-256" },
    keyMaterial,
    KEY_BITS
  );
  return new Uint8Array(derived);
}

/** Hashes a user password with a fresh 128-bit random salt. */
export async function hashPassword(password: string): Promise<string> {
  if (!password || password.length < 8) {
    throw new Error("PASSWORD_TOO_SHORT: password must be at least 8 characters");
  }
  const salt = new Uint8Array(SALT_BYTES);
  crypto.getRandomValues(salt);
  const derived = await deriveKey(password, salt, ITERATIONS);
  return `pbkdf2_sha256$${ITERATIONS}$${bytesToHex(salt)}$${bytesToHex(derived)}`;
}

/** Verifies a candidate password against a stored PBKDF2-SHA256 hash in constant time. */
export async function verifyPassword(password: string, storedHash: string | null | undefined): Promise<boolean> {
  if (!password || !storedHash) return false;
  const parts = storedHash.split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2_sha256") return false;
  const iterations = Number(parts[1]);
  if (!Number.isInteger(iterations) || iterations < 10_000 || iterations > 500_000) return false;
  const salt = hexToBytes(parts[2]!);
  const expected = hexToBytes(parts[3]!);
  if (!salt || !expected || salt.length < 8 || expected.length !== KEY_BITS / 8) return false;
  const actual = await deriveKey(password, salt, iterations);
  return constantTimeEqual(actual, expected);
}
