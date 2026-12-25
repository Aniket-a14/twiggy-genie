/** Creates .env from .env.example with fresh local secrets. Never overwrites an existing file. */
import { generateKeyPairSync, randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

if (existsSync('.env')) {
  console.error('.env already exists; leaving it unchanged.');
  process.exit(0);
}

const { privateKey, publicKey } = generateKeyPairSync('ed25519', {
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
});
const generated: Record<string, string> = {
  JWT_PRIVATE_KEY: Buffer.from(privateKey).toString('base64'),
  JWT_PUBLIC_KEY: Buffer.from(publicKey).toString('base64'),
};

const content = readFileSync('.env.example', 'utf8')
  .split('\n')
  .map((line) => {
    const [name, value] = line.split('=');
    if (!name || line.startsWith('#')) return line;
    if (generated[name]) return `${name}=${generated[name]}`;
    return value === 'generate' ? `${name}=${randomBytes(24).toString('hex')}` : line;
  })
  .join('\n');
writeFileSync('.env', content, { mode: 0o600 });
console.error('Created .env with generated secrets. Add your model API keys to it.');
