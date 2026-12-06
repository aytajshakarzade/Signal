import { randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
const target = new URL('../.env', import.meta.url);
const template = readFileSync(new URL('../.env.example', import.meta.url), 'utf8');
const content = template.replace(/^(SESSION_SECRET|TOKEN_ENCRYPTION_KEY)=.*$/gm,
  (_, name) => name + '=' + randomBytes(32).toString('hex'));
try {
  writeFileSync(target, content, { mode: 0o600, flag: 'wx' });
  console.log('Local configuration created.');
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
  console.log('Existing configuration preserved.');
}
