// Token-at-rest encryption and OAuth PKCE helpers.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

let cachedKey = null;
let keySource = 'none';

// Key priority: TOKEN_ENCRYPTION_KEY (32 bytes as hex/base64) → a generated
// local key file next to the data file. Production should always set the env
// variable so tokens survive a disk loss only together with the key.
export function loadTokenKey({ envValue = process.env.TOKEN_ENCRYPTION_KEY, keyFile } = {}) {
  const raw = String(envValue || '').trim();
  if (raw) {
    let buf = /^[0-9a-f]{64}$/i.test(raw) ? Buffer.from(raw, 'hex') : Buffer.from(raw, 'base64');
    if (buf.length !== 32) buf = createHash('sha256').update(raw).digest();
    cachedKey = buf; keySource = 'env';
    return cachedKey;
  }
  if (keyFile) {
    try {
      if (existsSync(keyFile)) {
        const stored = Buffer.from(readFileSync(keyFile, 'utf8').trim(), 'hex');
        if (stored.length === 32) { cachedKey = stored; keySource = 'local-file'; return cachedKey; }
      }
      mkdirSync(dirname(keyFile), { recursive: true });
      const generated = randomBytes(32);
      writeFileSync(keyFile, generated.toString('hex'), { mode: 0o600 });
      cachedKey = generated; keySource = 'local-file';
      return cachedKey;
    } catch (error) {
      console.error('Token encryption key file could not be prepared:', error.message);
    }
  }
  cachedKey = null; keySource = 'none';
  return null;
}
export function tokenKeySource() { return keySource; }

export function encryptSecret(plain, key = cachedKey) {
  if (plain === undefined || plain === null || plain === '') return '';
  if (!key) throw Object.assign(new Error('Token şifrələmə açarı hazır deyil.'), { status: 503, code: 'token_key_missing' });
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const enc = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  return `v1.${iv.toString('base64url')}.${cipher.getAuthTag().toString('base64url')}.${enc.toString('base64url')}`;
}
export function decryptSecret(value, key = cachedKey) {
  if (!value) return '';
  if (!key) throw Object.assign(new Error('Token şifrələmə açarı hazır deyil.'), { status: 503, code: 'token_key_missing' });
  const [version, iv, tag, data] = String(value).split('.');
  if (version !== 'v1' || !iv || !tag || !data) throw Object.assign(new Error('Saxlanmış token formatı tanınmadı.'), { code: 'token_format_invalid' });
  const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64url'));
  decipher.setAuthTag(Buffer.from(tag, 'base64url'));
  return Buffer.concat([decipher.update(Buffer.from(data, 'base64url')), decipher.final()]).toString('utf8');
}

export function pkcePair() {
  const verifier = randomBytes(48).toString('base64url');
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  return { verifier, challenge, method: 'S256' };
}
export function sha256(value) { return createHash('sha256').update(String(value)).digest('hex'); }
export function randomToken(bytes = 32) { return randomBytes(bytes).toString('base64url'); }
