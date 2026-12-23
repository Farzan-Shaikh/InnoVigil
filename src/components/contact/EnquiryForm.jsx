import { useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Button from '../ui/Button.jsx';
import { sentenceCase } from '../ui/sentenceCase.js';
import { contactPage } from '../../content/pages.js';
import { solutions } from '../../content/solutions.js';
import { industries } from '../../content/industries.js';
import { ENQUIRY_ENDPOINT, HONEYPOT, validateEnquiry } from '../../lib/enquiry.js';

const copy = contactPage.form;
// Longer than the function's own limit on sending (server/enquiry/handler.js).
const TIMEOUT_MS = 20_000;
const TEXT_FIELDS = ['name', 'organisation', 'email', 'phone', 'message'];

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

// While sending, the button takes the confirmation's navy and gold instead of the disabled grey.
const SENDING_LOOK =
  'aria-disabled:cursor-progress! light:aria-disabled:bg-navy-950! light:aria-disabled:text-paper! light:aria-disabled:hover:bg-navy-950!';

// The three state marks share one line weight and round shape. Strokes: .enquiry-* in index.css.
const mark = { 'aria-hidden': true, fill: 'none', stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round' };

function CheckMark() {
  return (
    <svg {...mark} viewBox="0 0 44 44" strokeWidth="1.75" className="h-10 w-10 self-start text-gold-500 @min-[38rem]:h-11 @min-[38rem]:w-11 @min-[38rem]:self-center">
      <circle className="enquiry-ring" pathLength="1" cx="22" cy="22" r="20" transform="rotate(-90 22 22)" />
      <path className="enquiry-check" pathLength="1" d="M13.5 22.5l6 6 11-12.5" />
    </svg>
  );
}

function Spinner() {
  return (
    <svg {...mark} viewBox="0 0 18 18" strokeWidth="1.75" className="h-[1.125rem] w-[1.125rem] text-gold-500 motion-ok:animate-spin">
      <circle cx="9" cy="9" r="7.5" opacity="0.3" />
      <path d="M9 1.5a7.5 7.5 0 0 1 7.5 7.5" />
    </svg>
  );
}

function AlertMark() {
  return (
    <svg {...mark} viewBox="0 0 22 22" strokeWidth="1.5" className="h-[1.375rem] w-[1.375rem] shrink-0">
      <circle cx="11" cy="11" r="9.5" />
      <path d="M11 6.25v5.5M11 15.4v.1" />
    </svg>
  );
}

/**
 * Business enquiry form. Posts JSON to the site's own function (api/enquiry.js),
 * which emails it. "Sent" appears only when the function answers `{ ok: true }`,
 * which it does only once the email service has accepted the message: a plain 200,
 * such as index.html from a host without the function, counts as a failure.
 */
export default function EnquiryForm() {
  const uid = useId();
  const [status, setStatus] = useState('idle');
  const [errors, setErrors] = useState({});
  const [interests, setInterests] = useState([]);
  const sent = status === 'sent';
  const disabled = status === 'sending' || sent;
  const error = { failed: copy.failed, limited: copy.limited }[status];
  const panel = useRef(null);
  const busy = useRef(false); // set at once, before React re-renders the disabled state
  const attempt = useRef({ content: null, submittedAt: null });

  const f = (name) => `${uid}-${name}`;

  /** Shows field errors and moves to the first one. True when there are none. */
  const showErrors = (found) => {
    setErrors(found);
    const first = TEXT_FIELDS.find((name) => found[name]);
    // By id: React has not yet re-rendered the aria-invalid attributes here.
    if (first) document.getElementById(f(first))?.focus();
    return Object.keys(found).length === 0;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (busy.current || disabled) return;
    const form = e.currentTarget;
    const data = { ...Object.fromEntries(new FormData(form).entries()), interests };
    if (!showErrors(validateEnquiry(data).errors)) return;
    if (data[HONEYPOT]) return;
    delete data[HONEYPOT];

    // A retry of the same enquiry repeats the first attempt's time, so if that attempt
    // did go out (the answer was lost), the email service recognises the repeat.
    const content = JSON.stringify(data);
    if (attempt.current.content !== content) attempt.current = { content, submittedAt: new Date().toISOString() };

    busy.current = true;
    setStatus('sending');
    try {
      const res = await fetch(ENQUIRY_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ...data, submittedAt: attempt.current.submittedAt }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      const answer = await res.json();
      if (res.ok && answer.ok === true) {
        attempt.current = { content: null, submittedAt: null };
        form.reset();
        // Keyboard users stay here when the submit button goes, unless they have moved elsewhere.
        const { activeElement } = document;
        const keepPlace = activeElement === document.body || form.contains(activeElement);
        flushSync(() => {
          setInterests([]);
          setStatus('sent');
        });
        if (keepPlace) panel.current?.focus({ preventScroll: true });
        return;
      }
      // Definitely not sent: the next attempt is a new one.
      if (answer.code !== 'unconfirmed') attempt.current = { content: null, submittedAt: null };
      setStatus(answer.code === 'rate_limited' ? 'limited' : 'failed');
      if (answer.errors) showErrors(answer.errors);
    } catch {
      setStatus('failed'); // no connection, no answer in time, or not an answer from the function
    } finally {
      busy.current = false;
    }
  };

  /** Back to an empty form. Nothing is sent: the last enquiry's text and time are already gone. */
  const sendAnother = () => {
    flushSync(() => {
      setErrors({});
      setStatus('idle');
    });
    document.getElementById(f('name'))?.focus();
  };

  const aria = (name) => ({
    'aria-invalid': errors[name] ? 'true' : undefined,
    'aria-describedby': `${f(name)}-error`,
  });

  return (
    <form noValidate onSubmit={onSubmit} aria-describedby={`${uid}-status`} className="text-ink">
      <fieldset disabled={disabled || undefined} className="m-0 min-w-0 border-0 p-0">
        <legend className="sr-only">{copy.title}</legend>
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <Field id={f('name')} label="Name" error={errors.name}>
            <input id={f('name')} name="name" autoComplete="name" required className={control} {...aria('name')} />
          </Field>
          <Field id={f('organisation')} label="Organisation" optional error={errors.organisation}>
            <input id={f('organisation')} name="organisation" autoComplete="organization" className={control} {...aria('organisation')} />
          </Field>
          <Field id={f('email')} label="Email" error={errors.email}>
            <input id={f('email')} name="email" type="email" autoComplete="email" required className={control} {...aria('email')} />
          </Field>
          <Field id={f('phone')} label="Telephone" optional error={errors.phone}>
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
            <input name={HONEYPOT} tabIndex={-1} autoComplete="off" />
          </label>
        </div>
      </fieldset>

      {/* As tall as the confirmation from the start, so nothing below moves when it appears. */}
      <div className="@container mt-6 max-lg:-mb-6">
        <div className="min-h-[12.5rem] @min-[20rem]:min-h-[11rem] @min-[38rem]:min-h-[7.5rem]">
          <div
            ref={panel}
            tabIndex={sent ? -1 : undefined}
            className={
              sent
                ? 'enquiry-reveal grid grid-cols-[auto_1fr] items-center gap-x-4 border-t-2 border-gold-500 bg-navy-950 px-5 pb-2 pt-5 outline-none @min-[38rem]:grid-cols-[auto_1fr_auto] @min-[38rem]:gap-x-5 @min-[38rem]:px-6 @min-[38rem]:py-5'
                : 'flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5'
            }
          >
            {sent ? (
              <CheckMark />
            ) : (
              // aria-disabled (not disabled) keeps the button focusable, so keyboard users keep their place.
              <Button
                type="submit"
                aria-disabled={disabled}
                aria-describedby={`${uid}-status`}
                className={`gap-3 sm:min-w-[14rem] sm:shrink-0 ${status === 'sending' ? SENDING_LOOK : ''}`}
              >
                {status === 'sending' ? <Spinner /> : null}
                {status === 'sending' ? copy.sending : 'Send enquiry'}
              </Button>
            )}
            {/* One element for every state: screen readers announce what changes inside it. */}
            <div id={`${uid}-status`} role="status" className={error ? 'text-danger' : undefined}>
              {status === 'sending' ? <span className="sr-only">{copy.sending}</span> : null}
              {error ? (
                <p className="enquiry-reveal flex items-center gap-3 border border-danger/40 bg-white px-4 py-3 text-small">
                  <AlertMark />
                  <span>{error}</span>
                </p>
              ) : null}
              {sent ? (
                <>
                  <p className="font-display text-[1.125rem] font-semibold leading-snug text-paper">{copy.sentTitle}</p>{' '}
                  <p className="mt-1 max-w-[25rem] text-small text-slate-300 text-pretty">{copy.sentText}</p>
                </>
              ) : null}
            </div>
            {sent ? (
              <button
                type="button"
                onClick={sendAnother}
                className="col-start-2 inline-flex min-h-11 cursor-pointer items-center justify-self-start text-small font-semibold text-paper underline decoration-gold-500 decoration-1 underline-offset-[6px] transition-colors hover:text-gold-300 focus-visible:outline-gold-300 @min-[38rem]:col-start-3"
              >
                {copy.sendAnother}
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </form>
  );
}
