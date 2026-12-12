import { useId, useState } from 'react';
import Button from '../ui/Button.jsx';
import { contactPage } from '../../content/pages.js';
import { publication } from '../../content/publication.js';
import { solutions } from '../../content/solutions.js';
import { industries } from '../../content/industries.js';

const copy = contactPage.form;
const endpoint = publication.flags.enquiryEndpoint;

function Field({ id, label, optional, error, children }) {
  return (
    <div className="flex flex-col">
      <label htmlFor={id} className="type-label flex justify-between text-steel">
        <span>{label}</span>
        {optional ? <span>Optional</span> : null}
      </label>
      {children}
      <p id={`${id}-error`} className="type-label mt-2 min-h-[1.1rem] text-signal" aria-live="polite">
        {error || ''}
      </p>
    </div>
  );
}

const input =
  // Focus: the underline thickens to 2px in ink (box-shadow, so nothing shifts).
  'mt-3 w-full border-0 border-b border-line-ink-strong bg-transparent px-0 py-3 text-body text-ink-950 transition-[border-color,box-shadow] focus:border-ink-950 focus:shadow-[0_1px_0_0_var(--color-ink-950)] focus:outline-none disabled:cursor-not-allowed aria-[invalid=true]:border-signal-deep';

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
    <form noValidate onSubmit={onSubmit} aria-describedby={`${uid}-status`} className="text-ink-950">
      {status === 'unconfigured' ? (
        <p className="mb-10 flex gap-3 border-l-2 border-ink-950 py-1 pl-4 text-small text-ink-950/80">
          <span className="type-label shrink-0 pt-[0.15em] text-steel">Notice</span>
          <span>{copy.notConfigured}</span>
        </p>
      ) : null}
      <fieldset disabled={disabled && status !== 'unconfigured' ? true : undefined} className="m-0 min-w-0 border-0 p-0">
        <legend className="sr-only">{copy.title}</legend>
        <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
          <Field id={f('name')} label="Name" error={errors.name}>
            <input id={f('name')} name="name" autoComplete="name" required className={input} {...aria('name')} />
          </Field>
          <Field id={f('organisation')} label="Organisation" optional>
            <input id={f('organisation')} name="organisation" autoComplete="organization" className={input} {...aria('organisation')} />
          </Field>
          <Field id={f('email')} label="Email" error={errors.email}>
            <input id={f('email')} name="email" type="email" autoComplete="email" required className={input} {...aria('email')} />
          </Field>
          <Field id={f('phone')} label="Telephone" optional>
            <input id={f('phone')} name="phone" type="tel" autoComplete="tel" className={input} {...aria('phone')} />
          </Field>
          <div className="sm:col-span-2">
            <Field id={f('sector')} label="Sector" optional>
              <select id={f('sector')} name="sector" defaultValue="" className={`${input} appearance-none`} {...aria('sector')}>
                <option value="">Select a sector</option>
                {industries.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.title}
                  </option>
                ))}
                <option value="other">Other</option>
              </select>
            </Field>
          </div>
        </div>

        <fieldset className="m-0 mt-4 min-w-0 border-0 p-0">
          <legend className="type-label text-steel">Areas of interest (optional)</legend>
          <div className="mt-4 flex flex-wrap gap-2">
            {solutions.map((s) => {
              const on = interests.includes(s.id);
              return (
                <label
                  key={s.id}
                  className={`type-label relative inline-flex min-h-10 cursor-pointer items-center border px-3 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-signal ${
                    on ? 'border-ink-950 bg-ink-950 text-paper' : 'border-line-ink-strong hover:border-ink-950'
                  }`}
                >
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={on}
                    onChange={() => setInterests((xs) => (on ? xs.filter((x) => x !== s.id) : [...xs, s.id]))}
                  />
                  {s.title}
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="mt-8">
          <Field id={f('message')} label="Your requirement" error={errors.message}>
            <textarea id={f('message')} name="message" rows={5} required className={`${input} resize-y`} {...aria('message')} />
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

      <div className="mt-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        {/* aria-disabled (not disabled) keeps the button focusable, so keyboard users reach the explanation. */}
        <Button
          type="submit"
          aria-disabled={disabled}
          aria-describedby={`${uid}-status`}
          className="min-w-[14rem] aria-disabled:cursor-not-allowed aria-disabled:bg-graphite aria-disabled:text-fog aria-disabled:hover:bg-graphite"
        >
          {status === 'sending' ? copy.sending : 'Send enquiry'}
        </Button>
        <p id={`${uid}-status`} role="status" className={`max-w-sm text-small ${status === 'failed' ? 'text-signal-deep' : 'text-ink-950/70'}`}>
          {status === 'unconfigured' ? copy.notConfigured : null}
          {status === 'sent' ? copy.sent : null}
          {status === 'failed' ? copy.failed : null}
        </p>
      </div>
    </form>
  );
}
