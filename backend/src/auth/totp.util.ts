import { createHmac, randomBytes, timingSafeEqual } from 'crypto';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function generateTotpSecret(length = 20): string {
  const bytes = randomBytes(length);
  let secret = '';

  for (const byte of bytes) {
    secret += BASE32_ALPHABET[byte % BASE32_ALPHABET.length];
  }

  return secret;
}

function base32Decode(secret: string): Buffer {
  const cleanSecret = secret
    .replace(/=+$/g, '')
    .replace(/\s+/g, '')
    .toUpperCase();

  let bits = '';
  const bytes: number[] = [];

  for (const char of cleanSecret) {
    const value = BASE32_ALPHABET.indexOf(char);

    if (value === -1) {
      continue;
    }

    bits += value.toString(2).padStart(5, '0');

    while (bits.length >= 8) {
      bytes.push(parseInt(bits.slice(0, 8), 2));
      bits = bits.slice(8);
    }
  }

  return Buffer.from(bytes);
}

function generateHotp(secret: string, counter: number): string {
  const key = base32Decode(secret);
  const counterBuffer = Buffer.alloc(8);
  counterBuffer.writeBigUInt64BE(BigInt(counter));

  const hmac = createHmac('sha1', key).update(counterBuffer).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;

  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  return String(code % 1_000_000).padStart(6, '0');
}

function safeCompare(a: string, b: string): boolean {
  const bufferA = Buffer.from(a);
  const bufferB = Buffer.from(b);

  if (bufferA.length !== bufferB.length) {
    return false;
  }

  return timingSafeEqual(bufferA, bufferB);
}

export function verifyTotp(token: string, secret: string): boolean {
  const cleanToken = String(token || '').replace(/\s+/g, '');

  if (!/^\d{6}$/.test(cleanToken)) {
    return false;
  }

  const currentCounter = Math.floor(Date.now() / 30_000);

  for (const offset of [-1, 0, 1]) {
    const expectedToken = generateHotp(secret, currentCounter + offset);

    if (safeCompare(cleanToken, expectedToken)) {
      return true;
    }
  }

  return false;
}

export function createOtpauthUrl(email: string, issuer: string, secret: string): string {
  const label = encodeURIComponent(`${issuer}:${email}`);
  const encodedIssuer = encodeURIComponent(issuer);

  return `otpauth://totp/${label}?secret=${secret}&issuer=${encodedIssuer}&algorithm=SHA1&digits=6&period=30`;
}
