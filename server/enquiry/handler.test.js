// The enquiry function with the real Resend SDK and a fake network: `fetch` is replaced
// in every test, so nothing can be sent. Addresses and the key are made up.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '../../api/enquiry.js';
import { LIMITS } from '../../src/lib/enquiry.js';
import { createEnquiryHandler } from './handler.js';

const ENV = { RESEND_API_KEY: 're_test_not_a_real_key', RESEND_FROM_EMAIL: 'sender@example.com', ENQUIRY_TO_EMAIL: 'team@example.com' };
const START = Date.parse('2026-12-23T12:00:00Z');
const VALID = {
  name: 'Asha Example',
  organisation: 'Example Estates',
  email: 'asha@example.org',
  phone: '+91 00000 00000',
  sector: 'healthcare',
  interests: ['access-control', 'cctv'],
  message: 'Cameras for two entrances.\nPlease call first.',
  submittedAt: '2026-12-23T11:59:30.000Z',
};

const accepts = () => Response.json({ id: 'email-id' });
const rejects = (status, name, message = 'internal detail') => () => Response.json({ statusCode: status, name, message }, { status });

let api;
let log;
let time;
beforeEach(() => {
  api = vi.fn(async () => accepts());
  vi.stubGlobal('fetch', api);
  log = vi.fn();
  time = START;
});
afterEach(() => vi.unstubAllGlobals());

const make = (env = ENV) => createEnquiryHandler({ env, now: () => time, log });
const request = (body, headers = {}) =>
  new Request('https://site.example/api/enquiry', {
    method: 'POST',
    headers: { 'content-type': 'application/json', host: 'site.example', origin: 'https://site.example', 'x-real-ip': '192.0.2.1', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
const post = async (handler, body, headers) => {
  const res = await handler(request(body, headers));
  return { status: res.status, headers: res.headers, body: await res.json() };
};
const sentEmail = (n = 0) => JSON.parse(api.mock.calls[n][1].body);
const idempotencyKey = (n = 0) => api.mock.calls[n][1].headers.get('Idempotency-Key');

describe('sending', () => {
  it('emails a valid enquiry through Resend with every field, and reports success', async () => {
    const res = await post(make(), VALID);
    expect(res).toMatchObject({ status: 200, body: { ok: true } });
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(api).toHaveBeenCalledTimes(1);
    const [url, init] = api.mock.calls[0];
    expect(url).toBe('https://api.resend.com/emails');
    expect(init.headers.get('Authorization')).toBe(`Bearer ${ENV.RESEND_API_KEY}`);

    const email = sentEmail();
    expect(email).toMatchObject({
      from: 'InnoVigil Website <sender@example.com>',
      to: ['team@example.com'],
      reply_to: 'asha@example.org',
      subject: 'New Website Enquiry | InnoVigil Technologies',
    });
    for (const part of ['Asha Example', 'Example Estates', 'asha@example.org', '+91 00000 00000', 'Healthcare', 'CCTV surveillance', 'Access control', 'Cameras for two entrances.', '23 December 2026']) {
      expect(email.text, `text: ${part}`).toContain(part);
      expect(email.html, `html: ${part}`).toContain(part);
    }
    expect(email.text).toMatch(/5:29\s?pm/i); // the submitted time, in India
    expect(email.html).toContain('Cameras for two entrances.<br>Please call first.');
  });

  it('marks optional fields that were left empty', async () => {
    const { name, email, message } = VALID;
    expect((await post(make(), { name, email, message, organisation: '', phone: '', sector: '', interests: [] })).status).toBe(200);
    expect(sentEmail().text.match(/Not provided/g)).toHaveLength(4);
  });

  it('takes sender and recipients only from the environment', async () => {
    const env = { ...ENV, RESEND_FROM_EMAIL: 'InnoVigil <enquiries@client.example>', ENQUIRY_TO_EMAIL: ' a@client.example, b@client.example ' };
    await post(make(env), { ...VALID, from: 'x@evil.example', to: 'x@evil.example', bcc: 'x@evil.example', subject: 'x', headers: { Bcc: 'x@evil.example' } });
    const email = sentEmail();
    expect(email).toMatchObject({ from: 'InnoVigil <enquiries@client.example>', to: ['a@client.example', 'b@client.example'] });
    expect(JSON.stringify(email)).not.toContain('evil.example');
  });

  it('carries the logo as an inline picture, so it needs no public address', async () => {
    await post(make(), VALID);
    const { html, attachments } = sentEmail();
    expect(attachments).toEqual([{ filename: 'innovigil-logo.png', content: expect.any(String), content_type: 'image/png', content_id: 'innovigil-logo' }]);
    expect(Buffer.from(attachments[0].content, 'base64').subarray(1, 4).toString()).toBe('PNG');
    expect(html.match(/<img[^>]*>/g)).toHaveLength(1);
    expect(html).toContain('src="cid:innovigil-logo"');
    expect(html).not.toMatch(/https?:|<script|<style/);
  });

  it('has a reply button addressed to the customer only', async () => {
    await post(make(), { ...VALID, email: "o'brien+a&cc=x?b@example.org" });
    const { html, reply_to: replyTo } = sentEmail();
    expect(replyTo).toBe("o'brien+a&cc=x?b@example.org");
    const [, href] = html.match(/<a href="([^"]*)"[^>]*>Reply to enquiry<\/a>/);
    expect(href).toBe('mailto:o&#39;brien%2Ba%26cc%3Dx%3Fb@example.org?subject=Your%20enquiry%20to%20InnoVigil%20Technologies');
  });
});

describe('validation', () => {
  it.each([
    ['a missing name', { name: '  ' }, 'name'],
    ['a missing email', { email: '' }, 'email'],
    ['a missing message', { message: undefined }, 'message'],
    ['a short message', { message: 'Too short' }, 'message'],
    ['an email without a domain', { email: 'asha@example' }, 'email'],
    ['an email with a space', { email: 'asha example@example.org' }, 'email'],
    ['two email addresses', { email: 'a@example.org,b@example.org' }, 'email'],
    ['a line break in the email', { email: 'asha@example.org\r\nBcc: x@evil.example' }, 'email'],
    ['an email that is not text', { email: ['asha@example.org'] }, 'email'],
    ['an unknown sector', { sector: 'made-up' }, 'sector'],
    ['an unknown interest', { interests: ['cctv', '<b>x</b>'] }, 'interests'],
    ['interests that are not a list', { interests: 'cctv' }, 'interests'],
    ...Object.keys(LIMITS).map((field) => [`a very long ${field}`, { [field]: 'a'.repeat(LIMITS[field] + 1) }, field]),
  ])('refuses %s and names the field', async (_, change, field) => {
    const res = await post(make(), { ...VALID, ...change });
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ ok: false, code: 'invalid' });
    expect(Object.keys(res.body.errors)).toEqual([field]);
    expect(api).not.toHaveBeenCalled();
  });

  it('refuses bodies that are not a JSON object', async () => {
    for (const body of ['{', 'null', '[]', '"text"', '']) expect((await post(make(), body)).status, body).toBe(400);
    expect(api).not.toHaveBeenCalled();
  });

  it('refuses other content types, large bodies and posts from other websites', async () => {
    const handler = make();
    expect((await post(handler, VALID, { 'content-type': 'text/plain' })).status).toBe(415);
    expect((await post(handler, { ...VALID, padding: 'x'.repeat(40_000) })).status).toBe(413);
    // A false Content-Length does not help: the bytes are counted as well.
    expect((await post(handler, { ...VALID, padding: 'x'.repeat(40_000) }, { 'content-length': '10' })).status).toBe(413);
    expect((await post(handler, VALID, { origin: 'https://evil.example' })).status).toBe(403);
    expect((await post(handler, VALID, { origin: 'null' })).status).toBe(403);
    expect(api).not.toHaveBeenCalled();
  });
});

describe('content safety', () => {
  it('escapes HTML from the visitor in every field', async () => {
    const attack = '<img src=x onerror=alert(1)>"\'&';
    await post(make(), { ...VALID, name: attack, organisation: attack, phone: attack, message: `${attack}${attack}` });
    const { html, subject } = sentEmail();
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;&quot;&#39;&amp;');
    expect(subject).toBe('New Website Enquiry | InnoVigil Technologies');
  });

  it('puts single-line fields on one line and drops text-direction tricks', async () => {
    await post(make(), { ...VALID, name: 'Asha\r\nBcc: x@evil.example\u202e\u0000' });
    expect(sentEmail().text).toContain('Full name: Asha Bcc: x@evil.example\n');
    expect(JSON.parse(api.mock.calls[0][1].body)).not.toHaveProperty('bcc');
  });

  it('keeps names and messages in Indian scripts as written', async () => {
    await post(make(), { ...VALID, name: 'आशा क्‍ष', message: 'दोन प्रवेशद्वारांसाठी कॅमेरे 👨‍👩‍👧' });
    expect(sentEmail().text).toContain('आशा क्‍ष');
    expect(sentEmail().text).toContain('👨‍👩‍👧');
  });
});

describe('spam, duplicates and limits', () => {
  it('refuses a filled honeypot without claiming success', async () => {
    const res = await post(make(), { ...VALID, company_website: 'https://spam.example' });
    expect(res).toMatchObject({ status: 400, body: { ok: false, code: 'rejected' } });
    expect(api).not.toHaveBeenCalled();
  });

  it('sends one email for simultaneous and repeated copies of an enquiry', async () => {
    const handler = make();
    const all = await Promise.all([post(handler, VALID), post(handler, VALID)]);
    all.push(await post(handler, { ...VALID, submittedAt: '2026-12-23T12:00:00.000Z' }));
    expect(all.map((r) => r.status)).toEqual([200, 200, 200]);
    expect(api).toHaveBeenCalledTimes(1);
    time += 11 * 60_000; // later, the same text is a new enquiry
    await post(handler, { ...VALID, submittedAt: new Date(time).toISOString() });
    expect(api).toHaveBeenCalledTimes(2);
  });

  it('gives a retry the same Resend key on any instance, and other enquiries another key', async () => {
    await post(make(), VALID);
    time += 5000;
    await post(make(), VALID);
    await post(make(), { ...VALID, message: 'A different requirement.' });
    await post(make({ ...ENV, ENQUIRY_TO_EMAIL: 'other@example.com' }), VALID);
    expect(api.mock.calls[1][1].body).toBe(api.mock.calls[0][1].body);
    expect(idempotencyKey(1)).toBe(idempotencyKey(0));
    expect(new Set([0, 2, 3].map(idempotencyKey)).size).toBe(3);
  });

  it('ignores an implausible submission time', async () => {
    await post(make(), { ...VALID, submittedAt: '1999-01-01T00:00:00Z' });
    expect(sentEmail().text).toMatch(/23 December 2026.*5:30\s?pm/i);
  });

  it('allows five enquiries in ten minutes from one address, then asks to wait', async () => {
    const handler = make();
    const nth = (n, ip) => post(handler, { ...VALID, message: `Requirement number ${n}` }, ip ? { 'x-real-ip': ip } : {});
    for (let n = 1; n <= 5; n += 1) expect((await nth(n)).status).toBe(200);
    const blocked = await nth(6);
    expect(blocked).toMatchObject({ status: 429, body: { ok: false, code: 'rate_limited' } });
    expect(Number(blocked.headers.get('retry-after'))).toBe(600);
    expect((await nth(7, '192.0.2.2')).status).toBe(200);
    time += 10 * 60_000;
    expect((await nth(8)).status).toBe(200);
  });
});

describe('failures', () => {
  it.each([
    ['a rejected key', rejects(400, 'validation_error', 'API key is invalid'), 'not_sent'],
    ['an unverified domain or test recipient', rejects(403, 'validation_error', 'You can only send to owner@example.com'), 'not_sent'],
    ['a used-up quota', rejects(429, 'daily_quota_exceeded'), 'not_sent'],
    ['a Resend outage', rejects(500, 'application_error'), 'unconfirmed'],
    ['a send still in progress', rejects(409, 'concurrent_idempotent_requests'), 'unconfirmed'],
    ['an answer that is not JSON', () => new Response('<html>', { status: 502 }), 'unconfirmed'],
    ['an acceptance without an id', () => Response.json({}), 'unconfirmed'],
    ['no connection', () => Promise.reject(new TypeError('fetch failed')), 'unconfirmed'],
  ])('reports %s as a failure without details', async (_, answer, code) => {
    api.mockImplementation(async () => answer());
    const res = await post(make(), VALID);
    expect(res.status).toBe(502);
    expect(res.body).toEqual({ ok: false, code });
    const logged = JSON.stringify(log.mock.calls);
    for (const secret of [ENV.RESEND_API_KEY, 'internal detail', 'owner@example.com', VALID.email, VALID.name]) expect(logged).not.toContain(secret);
    expect(log).toHaveBeenCalledTimes(1);
  });

  it('a failed enquiry can be sent again', async () => {
    const handler = make();
    api.mockImplementationOnce(async () => rejects(500, 'application_error')());
    expect((await post(handler, VALID)).status).toBe(502);
    expect((await post(handler, VALID)).status).toBe(200);
    expect(api).toHaveBeenCalledTimes(2);
  });

  it.each(Object.keys(ENV))('without %s it sends nothing and logs only the missing name', async (name) => {
    for (const value of [undefined, '  ']) {
      const res = await post(make({ ...ENV, [name]: value }), VALID);
      expect(res).toMatchObject({ status: 503, body: { ok: false, code: 'unavailable' } });
      expect(JSON.stringify(res.body)).not.toContain(name);
    }
    expect(log).toHaveBeenLastCalledWith(expect.any(String), name);
    expect(api).not.toHaveBeenCalled();
  });
});

it('api/enquiry.js exports the POST handler', () => expect(POST).toBeTypeOf('function'));
