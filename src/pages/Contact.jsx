import { useEffect, useRef } from 'react';
import Page from '../components/layout/Page.jsx';
import PageHero from '../components/ui/PageHero.jsx';
import Section from '../components/ui/Section.jsx';
import Label from '../components/ui/Label.jsx';
import ArrowLink from '../components/ui/ArrowLink.jsx';
import Reveal from '../components/motion/Reveal.jsx';
import EnquiryForm from '../components/contact/EnquiryForm.jsx';
import { contactPage } from '../content/pages.js';
import { company } from '../content/company.js';

const IST = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false });

/** Local time at the registered office (Asia/Kolkata). */
function OfficeClock() {
  const ref = useRef(null);
  useEffect(() => {
    const tick = () => {
      if (ref.current) ref.current.textContent = IST.format(new Date());
    };
    tick();
    const t = setInterval(tick, 15000);
    return () => clearInterval(t);
  }, []);
  return (
    <div>
      <p className="type-label text-steel">Local time · Mumbai</p>
      <p className="type-display mt-3 text-display-md tabular-nums">
        <span ref={ref} />
        <span className="type-label ml-3 align-middle text-steel">IST</span>
      </p>
    </div>
  );
}

/** The registered office leads the page: it is currently the one published contact detail. */
function OfficeCard() {
  const office = company.registeredOffice;
  return (
    <div className="border-t border-line pt-6">
      <Label index="01">{contactPage.office.label}</Label>
      <address className="mt-6 not-italic">
        <span className="block font-[560] text-paper">{company.legalName}</span>
        <span className="mt-3 block text-paper/80">
          {office.lines.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </span>
      </address>
      <ArrowLink href={office.mapUrl} external className="mt-5">
        Open in Google Maps
      </ArrowLink>
    </div>
  );
}

export default function Contact() {
  const h = contactPage.hero;
  const { email, phone, website } = company.contact;
  return (
    <Page route="/contact">
      <PageHero index="00" label={h.label} lines={h.lines} intro={h.intro} orbs="finale" aside={<OfficeCard />} />

      <Section theme="light" orbs="light" className="py-section" aria-label="Contact channels and enquiry form">
        <div className="shell grid gap-y-16 lg:grid-cols-12 lg:gap-x-6">
          <div className="space-y-14 lg:col-span-4">
            <Reveal>
              <Label index="02">{contactPage.channels.label}</Label>
              {email || phone || website ? (
                <ul className="mt-6 space-y-3">
                  {email ? (
                    <li>
                      <a href={`mailto:${email}`} className="type-nav inline-flex min-h-11 items-center hover:text-signal-ui">
                        {email}
                      </a>
                    </li>
                  ) : null}
                  {phone ? (
                    <li>
                      <a href={`tel:${phone.replace(/\s+/g, '')}`} className="type-nav inline-flex min-h-11 items-center hover:text-signal-ui">
                        {phone}
                      </a>
                    </li>
                  ) : null}
                  {website ? <li className="type-nav">{website}</li> : null}
                </ul>
              ) : (
                <p className="mt-6 max-w-xs text-ink-950/75">{contactPage.channels.pending}</p>
              )}
            </Reveal>
            <Reveal delay={0.08} className="border-t border-line-ink-strong pt-6">
              <OfficeClock />
            </Reveal>
          </div>

          <div className="lg:col-span-7 lg:col-start-6">
            <Label index="03">{contactPage.form.label}</Label>
            <h2 className="type-display mt-6 text-display-md">{contactPage.form.title}</h2>
            <div className="mt-10">
              <EnquiryForm />
            </div>
          </div>
        </div>
      </Section>
    </Page>
  );
}
