// Deployment rules for the enquiry function: routing, and secrets kept out of the browser.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = (file) => readFileSync(`${root}${file}`, 'utf8');

describe('routing (vercel.json)', () => {
  const [{ source, destination }] = JSON.parse(read('vercel.json')).rewrites;
  const rewritten = (path) => new RegExp(`^${source}$`).test(path);
  it('serves the app for pages but never for /api', () => {
    expect(destination).toBe('/index.html');
    for (const path of ['/', '/contact', '/leadership', '/unknown-page', '/apiary']) expect(rewritten(path), path).toBe(true);
    for (const path of ['/api/enquiry', '/api/unknown', '/assets/x.js', '/@vite/client', '/@react-refresh']) expect(rewritten(path), path).toBe(false);
  });
});

describe('secrets', () => {
  const browserFiles = readdirSync(`${root}src`, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && /\.jsx?$/.test(f.name))
    .map((f) => `${f.parentPath}/${f.name}`);

  it('browser code never names the email settings, the old endpoint setting or server code', () => {
    expect(browserFiles.length).toBeGreaterThan(50);
    for (const file of browserFiles) {
      expect(readFileSync(file, 'utf8'), file).not.toMatch(/RESEND_|ENQUIRY_TO_EMAIL|VITE_ENQUIRY_ENDPOINT|from '[^']*(server\/|resend)/);
    }
  });

  it('.env.example holds placeholders only, and .env.local is ignored by Git', () => {
    const example = read('.env.example');
    expect(example).toMatch(/^RESEND_API_KEY=re_your_key_here$/m);
    expect(example).toMatch(/^RESEND_FROM_EMAIL=onboarding@resend\.dev$/m);
    expect(example).toMatch(/^ENQUIRY_TO_EMAIL=you@example\.com$/m);
    expect(example).not.toMatch(/^VITE_[A-Z_]*(RESEND|KEY|ENQUIRY)/m);
    expect(read('.gitignore')).toMatch(/^\.env\.\*$/m);
  });
});
