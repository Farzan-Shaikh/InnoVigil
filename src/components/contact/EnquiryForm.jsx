import { useId, useState } from 'react';
import Button from '../ui/Button.jsx';
import { sentenceCase } from '../ui/sentenceCase.js';
import { contactPage } from '../../content/pages.js';
import { publication } from '../../content/publication.js';
import { solutions } from '../../content/solutions.js';
import { industries } from '../../content/industries.js';

const copy = contactPage.form;
const endpoint = publication.flags.enquiryEndpoint;

function Field({ id, label, optional, error, children }) {
  return (
    <div className="flex flex-col">
      <label htmlFor={id} className="flex items-baseline justify-between gap-4 text-small font-medium text-ink">
        <span>{label}</span>
        {optional ? <span className="font-normal text-muted">Optional</span> : null}
      </label>
      {children}
      <p id={`${id}-error`} className="mt-1.5 min-h-[1.4rem] text-small text-danger" aria-live="polite">
        {error || ''}
      </p>
    </div>
  );
}

// Boxed native controls, at least 48 px tall. Focus: a 2 px themed ring at the box edge.
// color-scheme: light on the control itself, so browser-drawn parts (the Sector
// option list, autofill, scrollbars) are light whatever the surrounding theme
// (the Phase-1 dark option list); index.css sets the option colours.
const control =
  'mt-2 block min-h-12 w-full rounded-none border border-line-ink-strong bg-white px-4 py-3 text-base text-ink [color-scheme:light] ' +
  'transition-colors hover:border-ink/45 focus-visible:border-blue-600 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-focus ' +
  'disabled:cursor-not-allowed disabled:bg-paper-200 disabled:text-slate-600 aria-[invalid=true]:border-danger';

/**
 * Business enquiry form. Submits only when VITE_ENQUIRY_ENDPOINT is configured
 * (JSON POST). Without an endpoint the form stays visible for review but the
 * submit button is disabled and says why: nothing pretends to be sent.
 */
export default function EnquiryForm() {
  const uid = useId();
  const [status, setStatus] = useState(endpoint ? 'idle' : 'unconfigured');
  const [errors, setErrors] = useState({});
  const [interests, setInterests] = useState([]);
  const disabled = status === 'unconfigured' || status === 'sending' || status === 'sent';

  const validate = (form) => {
    const next = {};
    const data = new FormData(form);
    if (!String(data.get('name') || '').trim()) next.name = 'Please enter your name.';
    const email = String(data.get('email') || '').trim();
    if (!email) next.email = 'Please enter your email address.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = 'Please enter a valid email address.';
    if (String(data.get('message') || '').trim().length < 10) next.message = 'Please describe your requirement (at least 10 characters).';
    return next;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!endpoint || disabled) return;
    const form = e.currentTarget;
    const found = validate(form);
    setErrors(found);
    const first = ['name', 'email', 'message'].find((k) => found[k]);
    if (first) {
      // By id: React has not yet re-rendered the aria-invalid attributes here.
      document.getElementById(f(first))?.focus();
      return;
    }
    const data = Object.fromEntries(new FormData(form).entries());
    if (data.company_website) return; // honeypot
    delete data.company_website;
    data.interests = interests;
    setStatus('sending');
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(String(res.status));
      setStatus('sent');
      form.reset();
      setInterests([]);
    } catch {
      setStatus('failed');
    }
  };

  const f = (name) => `${uid}-${name}`;
  const aria = (name) => ({
    'aria-invalid': errors[name] ? 'true' : undefined,
    'aria-describedby': `${f(name)}-error`,
  });

  return (
    <form noValidate onSubmit={onSubmit} aria-describedby={`${uid}-status`} className="text-ink">
      {status === 'unconfigured' ? (
        <p className="mb-10 border-l-2 border-blue-600 bg-white/70 py-3 pl-4 pr-4 text-small text-ink text-pretty">{copy.notConfigured}</p>
      ) : null}
      <fieldset disabled={disabled && status !== 'unconfigured' ? true : undefined} className="m-0 min-w-0 border-0 p-0">
        <legend className="sr-only">{copy.title}</legend>
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <Field id={f('name')} label="Name" error={errors.name}>
            <input id={f('name')} name="name" autoComplete="name" required className={control} {...aria('name')} />
          </Field>
          <Field id={f('organisation')} label="Organisation" optional>
            <input id={f('organisation')} name="organisation" autoComplete="organization" className={control} {...aria('organisation')} />
          </Field>
          <Field id={f('email')} label="Email" error={errors.email}>
            <input id={f('email')} name="email" type="email" autoComplete="email" required className={control} {...aria('email')} />
          </Field>
          <Field id={f('phone')} label="Telephone" optional>
            <input id={f('phone')} name="phone" type="tel" autoComplete="tel" className={control} {...aria('phone')} />
          </Field>
          <div className="sm:col-span-2">
            <Field id={f('sector')} label="Sector" optional>
              {/* Native select: the light section sets color-scheme: light and index.css styles the options. */}
              <span className="relative block">
                <select id={f('sector')} name="sector" defaultValue="" className={`${control} cursor-pointer appearance-none pr-12`} {...aria('sector')}>
                  <option value="">{copy.sectorPlaceholder}</option>
                  {industries.map((i) => (
                    <option key={i.id} value={i.id}>
                      {sentenceCase(i.title)}
                    </option>
                  ))}
                  <option value="other">Other</option>
                </select>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 12 8"
                  className="pointer-events-none absolute right-4 top-1/2 mt-1 h-2 w-3 -translate-y-1/2 text-ink"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <path d="M1 1.5l5 5 5-5" />
                </svg>
              </span>
            </Field>
          </div>
        </div>

        <fieldset className="m-0 mt-3 min-w-0 border-0 p-0">
          <legend className="flex w-full items-baseline justify-between gap-4 text-small font-medium text-ink">
            <span>{copy.interestsLegend}</span>
            <span className="font-normal text-muted">Optional</span>
          </legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {solutions.map((s) => {
              const on = interests.includes(s.id);
              return (
                <label
                  key={s.id}
                  className={`relative inline-flex min-h-11 cursor-pointer items-center border px-3.5 text-small font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus ${
                    on ? 'border-ink bg-ink text-paper' : 'border-line-ink-strong bg-white/60 text-ink hover:border-ink/60'
                  }`}
                >
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={on}
                    onChange={() => setInterests((xs) => (on ? xs.filter((x) => x !== s.id) : [...xs, s.id]))}
                  />
                  {sentenceCase(s.title)}
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="mt-8">
          <Field id={f('message')} label="Your requirement" error={errors.message}>
            <textarea id={f('message')} name="message" rows={5} required className={`${control} resize-y`} {...aria('message')} />
          </Field>
        </div>

        {/* Honeypot: hidden from people and assistive technology. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label>
            Website
            <input name="company_website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
      </fieldset>

      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
        {/* aria-disabled (not disabled) keeps the button focusable, so keyboard users reach the explanation. */}
        <Button type="submit" aria-disabled={disabled} aria-describedby={`${uid}-status`} className="sm:min-w-[14rem]">
          {status === 'sending' ? copy.sending : 'Send enquiry'}
        </Button>
        {status === 'unconfigured' ? (
          <p aria-hidden="true" className="text-small text-muted">
            {copy.disabledHint}
          </p>
        ) : null}
        <p
          id={`${uid}-status`}
          role="status"
          className={status === 'unconfigured' ? 'sr-only' : `max-w-sm text-small ${status === 'failed' ? 'text-danger' : 'text-ink'}`}
        >
          {status === 'unconfigured' ? copy.notConfigured : null}
          {status === 'sent' ? copy.sent : null}
          {status === 'failed' ? copy.failed : null}
        </p>
      </div>
    </form>
  );
}
