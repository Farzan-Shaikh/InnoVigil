import { createHash } from 'node:crypto';
import { Resend } from 'resend';
import { HONEYPOT, validateEnquiry } from '../../src/lib/enquiry.js';
import { enquiryEmail } from './email.js';

const MAX_BODY_BYTES = 32 * 1024;
const SEND_TIMEOUT_MS = 10_000;
const MINUTE = 60_000;

// Held in memory, so they apply per running function instance, not across all of them.
// docs/ENQUIRY_EMAIL.md ("Spam and rate limits") covers what this does and does not stop.
const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 10 * MINUTE;
const DUPLICATE_WINDOW_MS = 10 * MINUTE;
const MAX_TRACKED = 5000;

const REQUIRED_ENV = ['RESEND_API_KEY', 'RESEND_FROM_EMAIL', 'ENQUIRY_TO_EMAIL'];

const reply = (status, body, headers) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
const refuse = (status, code, extra, headers) => reply(status, { ok: false, code, ...extra }, headers);
const sha256 = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');

/** Browsers send Origin with every POST: another website cannot use a visitor to submit the form. */
function fromAnotherSite(request) {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  try {
    return new URL(origin).host !== host;
  } catch {
    return true;
  }
}

/** The body as text, or null as soon as it passes the size limit. */
async function readBody(request) {
  if (Number(request.headers.get('content-length')) > MAX_BODY_BYTES) return null;
  const chunks = [];
  let size = 0;
  for await (const chunk of request.body ?? []) {
    size += chunk.byteLength;
    if (size > MAX_BODY_BYTES) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

/** Drops entries older than `maxAge`, then the oldest ones over the size cap. */
function prune(map, now, maxAge) {
  for (const [key, { at }] of map) if (now - at >= maxAge) map.delete(key);
  for (const key of map.keys()) {
    if (map.size < MAX_TRACKED) break;
    map.delete(key);
  }
}

/**
 * The time shown in the email. The form sends the time of the first attempt, so that a
 * retry produces exactly the same email and Resend can recognise it. A missing or
 * implausible time is replaced by the server's own.
 */
function submissionTime(value, now) {
  const at = typeof value === 'string' ? Date.parse(value) : NaN;
  return at > now - 30 * MINUTE && at < now + 5 * MINUTE ? at : now;
}

/**
 * Builds the request handler. `env`, `now` and `log` are replaceable for tests.
 *
 * Success is reported only when Resend has accepted the email and returned its id.
 * Failures return a short `code` and no internal detail; the function log gets the
 * error's name and status, never the enquiry, an address or the API key.
 */
export function createEnquiryHandler({ env = process.env, now = Date.now, log = console.error } = {}) {
  const attempts = new Map(); // visitor IP -> { at, count }
  const accepted = new Map(); // enquiry content -> { at }
  const sending = new Map(); // enquiry content -> promise of the result

  const overLimit = (request, time) => {
    prune(attempts, time, RATE_WINDOW_MS);
    // Vercel sets these headers itself, so a visitor cannot supply a false address.
    const ip = request.headers.get('x-real-ip') || request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
    const entry = attempts.get(ip) ?? { at: time, count: 0 };
    entry.count += 1;
    attempts.set(ip, entry);
    return entry.count > RATE_LIMIT ? Math.ceil((entry.at + RATE_WINDOW_MS - time) / 1000) : 0;
  };

  const send = async (email) => {
    let error;
    try {
      const resend = new Resend(env.RESEND_API_KEY.trim());
      const result = await resend.emails.send(email, {
        // Resend sends one email per key in 24 hours, whichever instance asks.
        idempotencyKey: `enquiry/${sha256(email)}`,
        signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
      });
      if (result.data?.id) return { ok: true };
      error = result.error;
    } catch (thrown) {
      error = { name: thrown?.name };
    }
    log('Enquiry email not sent:', error?.name ?? 'unknown_error', error?.statusCode ?? 'no response');
    // No answer, a server error or a send still in progress: the email may yet have gone out.
    const status = error?.statusCode;
    return { ok: false, code: !status || status >= 500 || status === 409 ? 'unconfirmed' : 'not_sent' };
  };

  return async function handleEnquiry(request) {
    if (fromAnotherSite(request)) return refuse(403, 'forbidden');
    if (!/^application\/json\b/i.test(request.headers.get('content-type') || '')) return refuse(415, 'unsupported_type');

    let body;
    try {
      const text = await readBody(request);
      if (text === null) return refuse(413, 'too_large');
      body = JSON.parse(text);
    } catch {
      return refuse(400, 'invalid_json');
    }

    if (body?.[HONEYPOT]) return refuse(400, 'rejected');
    const { errors, enquiry } = validateEnquiry(body);
    if (Object.keys(errors).length > 0) return refuse(400, 'invalid', { errors });

    const missing = REQUIRED_ENV.filter((name) => !env[name]?.trim());
    if (missing.length > 0) {
      log('Enquiry email not configured. Missing:', missing.join(', '));
      return refuse(503, 'unavailable');
    }

    const time = now();
    const from = env.RESEND_FROM_EMAIL.trim();
    const to = env.ENQUIRY_TO_EMAIL.split(',')
      .map((address) => address.trim())
      .filter(Boolean);
    const content = sha256([from, to, enquiry]);

    prune(accepted, time, DUPLICATE_WINDOW_MS);
    if (accepted.has(content)) return reply(200, { ok: true });

    if (!sending.has(content)) {
      const wait = overLimit(request, time);
      if (wait > 0) return refuse(429, 'rate_limited', undefined, { 'Retry-After': String(wait) });
      const email = {
        from: from.includes('<') ? from : `InnoVigil Website <${from}>`,
        to,
        replyTo: enquiry.email,
        ...enquiryEmail(enquiry, { submittedAt: submissionTime(body.submittedAt, time) }),
      };
      sending.set(
        content,
        send(email).finally(() => sending.delete(content)),
      );
    }
    const result = await sending.get(content);
    if (!result.ok) return refuse(502, result.code);
    accepted.set(content, { at: time });
    return reply(200, { ok: true });
  };
}
