import Page from '../components/layout/Page.jsx';
import PageHero from '../components/ui/PageHero.jsx';
import Section from '../components/ui/Section.jsx';
import Heading from '../components/ui/Heading.jsx';
import TextLink from '../components/ui/TextLink.jsx';
import Photo from '../components/ui/Photo.jsx';
import EnquiryForm from '../components/contact/EnquiryForm.jsx';
import { contactPage } from '../content/pages.js';
import { company } from '../content/company.js';
import { featurePhotos } from '../content/photography.js';

/** Registered office and the other channels, beside the form on desktop and after it on phones. */
function ContactDetails() {
  const office = company.registeredOffice;
  const { email, phone, website } = company.contact;
  return (
    <div className="space-y-8">
      <div className="border border-line-ink-strong bg-white/60 p-6 md:p-7">
        <h2 className="type-kicker text-ink">{contactPage.office.title}</h2>
        <address className="mt-4 not-italic">
          <span className="block text-[1.0625rem] font-semibold leading-snug text-ink">{company.legalName}</span>
          <span className="mt-3 block text-muted">
            {office.lines.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </span>
        </address>
        <TextLink href={office.mapUrl} external className="mt-4">
          {contactPage.office.mapLabel}
        </TextLink>
      </div>

      <div>
        <h2 className="type-kicker text-ink">{contactPage.channels.title}</h2>
        {email || phone || website ? (
          <ul className="mt-3 space-y-1">
            {email ? (
              <li>
                <a href={`mailto:${email}`} className="inline-flex min-h-11 items-center font-semibold hover:text-link">
                  {email}
                </a>
              </li>
            ) : null}
            {phone ? (
              <li>
                <a href={`tel:${phone.replace(/\s+/g, '')}`} className="inline-flex min-h-11 items-center font-semibold hover:text-link">
                  {phone}
                </a>
              </li>
            ) : null}
            {website ? <li className="font-semibold">{website}</li> : null}
          </ul>
        ) : (
          <p className="mt-2 max-w-[24rem] text-small text-muted text-pretty">{contactPage.channels.pending}</p>
        )}
      </div>

      {/* Mumbai at dusk (it does not show the office): desktop only, where the column has room for it. */}
      <Photo
        id={featurePhotos.contact}
        aspect="4/3"
        className="hidden lg:block"
        sizes="(min-width: 1680px) 30rem, 29vw"
      />
    </div>
  );
}

/**
 * Contact: a short hero, then the form first (desktop: the wider left column;
 * phones: straight after the hero), with the office details beside or below it.
 */
export default function Contact() {
  const h = contactPage.hero;
  return (
    <Page route="/contact">
      <PageHero lines={h.lines} intro={h.intro} orbs="finale" compact />

      <Section theme="light" orbs="light" className="pb-section pt-[clamp(3rem,2rem+3vw,5.5rem)]" aria-label="Enquiry form and contact details">
        <div className="shell grid gap-y-14 lg:grid-cols-12 lg:gap-x-6">
          <div className="lg:col-span-7">
            <Heading id="enquiry-title" text={contactPage.form.title} size="md" />
            <p className="mt-3 max-w-[34rem] text-muted text-pretty">{contactPage.form.intro}</p>
            <div className="mt-8">
              <EnquiryForm />
            </div>
          </div>

          <aside aria-label="Contact details" className="lg:col-span-4 lg:col-start-9">
            <div className="lg:sticky lg:top-[calc(var(--header-safe)+2rem)]">
              <ContactDetails />
            </div>
          </aside>
        </div>
      </Section>
    </Page>
  );
}
