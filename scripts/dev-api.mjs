// npm run dev:api — the site and /api/enquiry together, on http://localhost:3000.
//
// `vercel dev` gives functions the variables of `.env`, not `.env.local`. The npm script
// loads `.env.local` into this process (node --env-file) and the function inherits it.
// `--local` needs no Vercel login or project link, and leaves `.env.local` untouched.
import { spawn } from 'node:child_process';

const missing = ['RESEND_API_KEY', 'RESEND_FROM_EMAIL', 'ENQUIRY_TO_EMAIL'].filter((name) => !process.env[name]?.trim());
if (missing.length > 0) console.warn(`Not set in .env.local: ${missing.join(', ')}. The form will report a failure.`);
else console.log('A form submitted here sends a real email to ENQUIRY_TO_EMAIL. If Vite reports another dev process, stop `npm run dev` first.');

const port = process.env.PORT || '3000';
if (!/^\d+$/.test(port)) throw new Error('PORT must be a number');
// 62.7.0: newer versions need permission to create symlinks, which Windows refuses
// unless Developer Mode is on. 127.0.0.1: other devices on the network cannot use it.
// shell: npx is a .cmd file on Windows. The command is fixed text plus a checked port.
const child = spawn(`npx --yes vercel@62.7.0 dev --local --listen 127.0.0.1:${port}`, {
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, VERCEL_TELEMETRY_DISABLED: '1' },
});
child.on('exit', (code) => process.exit(code ?? 0));
