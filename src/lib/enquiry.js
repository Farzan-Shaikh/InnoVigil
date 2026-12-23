// The enquiry form's fields, limits and validation. Shared by the form
// (src/components/contact/EnquiryForm.jsx) and the email function
// (server/enquiry/handler.js), so both apply the same rules. The server never
// trusts the browser's check: it always runs its own.

import { solutions } from '../content/solutions.js';
import { industries } from '../content/industries.js';

export const ENQUIRY_ENDPOINT = '/api/enquiry';
/** Hidden field that only automated senders fill in. */
export const HONEYPOT = 'company_website';

export const LIMITS = { name: 120, organisation: 160, email: 254, phone: 40, message: 5000 };
const MESSAGE_MIN = 10;

const SECTORS = new Map([...industries.map((i) => [i.id, i.title]), ['other', 'Other']]);
const INTERESTS = new Map(solutions.map((s) => [s.id, s.title]));

// The HTML standard's email pattern, plus a required dot in the domain. It allows no
// spaces, line breaks, commas or angle brackets, so one value is always one address.
const EMAIL =
  /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

const asText = (value) => (typeof value === 'string' ? value.normalize('NFC') : '');
// Control characters, and the marks that make text display in a misleading order.
const HIDDEN = /[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu;
const oneLine = (value) => asText(value).replace(HIDDEN, ' ').replace(/\s+/g, ' ').trim();
const multiLine = (value) =>
  asText(value)
    .replace(/\r\n?/g, '\n')
    .replace(HIDDEN, (c) => (c === '\n' || c === '\t' ? c : ''))
    .trim();

/**
 * Cleans and checks one enquiry.
 * @returns {{ errors: Record<string, string>, enquiry: object }} `errors` is keyed by field
 *   name and empty when the enquiry can be sent; `enquiry` holds the cleaned values, with
 *   the sector and interests as their published titles.
 */
export function validateEnquiry(raw) {
  const input = raw && typeof raw === 'object' ? raw : {};
  const errors = {};

  const enquiry = {
    name: oneLine(input.name),
    organisation: oneLine(input.organisation),
    email: asText(input.email).trim(),
    phone: oneLine(input.phone),
    message: multiLine(input.message),
  };

  if (!enquiry.name) errors.name = 'Please enter your name.';
  if (!enquiry.email) errors.email = 'Please enter your email address.';
  else if (enquiry.email.length > LIMITS.email || !EMAIL.test(enquiry.email)) errors.email = 'Please enter a valid email address.';
  if (enquiry.message.length < MESSAGE_MIN) errors.message = `Please describe your requirement (at least ${MESSAGE_MIN} characters).`;
  for (const field of ['name', 'organisation', 'phone', 'message']) {
    if (enquiry[field].length > LIMITS[field]) errors[field] = `Please use ${LIMITS[field].toLocaleString('en-IN')} characters or fewer.`;
  }

  // Lists: only the values the form offers. Anything else did not come from the form.
  const sector = input.sector ?? '';
  if (sector !== '' && !SECTORS.has(sector)) errors.sector = 'Please select a sector from the list.';
  enquiry.sector = SECTORS.get(sector) ?? '';

  const interests = input.interests ?? [];
  if (!Array.isArray(interests) || interests.length > INTERESTS.size || interests.some((id) => !INTERESTS.has(id))) {
    errors.interests = 'Please select areas of interest from the list.';
    enquiry.interests = [];
  } else {
    enquiry.interests = [...INTERESTS].filter(([id]) => interests.includes(id)).map(([, title]) => title);
  }

  return { errors, enquiry };
}
