import Page from '../components/layout/Page.jsx';
import PageHero from '../components/ui/PageHero.jsx';
import Section from '../components/ui/Section.jsx';
import Heading from '../components/ui/Heading.jsx';
import ArrowLink from '../components/ui/ArrowLink.jsx';
import Photo from '../components/ui/Photo.jsx';
import Reveal from '../components/motion/Reveal.jsx';
import EnquiryForm from '../components/contact/EnquiryForm.jsx';
import { contactPage } from '../content/pages.js';
import { company } from '../content/company.js';
import { featurePhotos } from '../content/photography.js';

/** The registered office leads the page: it is currently the one published contact detail. */
function OfficeCard() {
  const office = company.registeredOffice;
  return (
    <div className="border border-line-strong bg-navy-900 p-6 md:p-8">
      <h2 className="type-kicker text-slate-300">{contactPage.office.title}</h2>
      <address className="mt-4 not-italic">
        <span className="block text-[1.0625rem] font-semibold leading-snug text-paper">{company.legalName}</span>
        <span className="mt-3 block text-slate-300">
          {office.lines.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </span>
      </address>
      <ArrowLink href={office.mapUrl} external className="mt-5">
        {contactPage.office.mapLabel}
      </ArrowLink>
    </div>
  );
}

export default function Contact() {
  const h = contactPage.hero;
  const { email, phone, website } = company.contact;
  return (
    <Page route="/contact">
      <PageHero lines={h.lines} intro={h.intro} orbs="finale" aside={<OfficeCard />} />

      <Section theme="light" orbs="light" className="py-section" aria-label="Contact channels and enquiry form">
        <div className="shell grid gap-y-14 lg:grid-cols-12 lg:gap-x-6">
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-[calc(var(--header-safe)+2rem)]">
              <Reveal>
                <h2 className="type-kicker text-ink">{contactPage.channels.title}</h2>
                {email || phone || website ? (
                  <ul className="mt-4 space-y-2">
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
                  <p className="mt-3 max-w-[22rem] text-muted text-pretty">{contactPage.channels.pending}</p>
                )}
              </Reveal>
              {/* Mumbai at dusk, kept away from the office card in the hero: it does not show the office.
                  Phones: the shell width, 100vw less two gutters of 0.8rem + 2.2vw. */}
              <Photo
                id={featurePhotos.contact}
                aspect="16/9"
                className="mt-8 md:max-w-[28rem] lg:mt-12 lg:aspect-[4/3] lg:max-w-none"
                sizes="(min-width: 1680px) 32rem, (min-width: 1024px) 30vw, (min-width: 768px) 28rem, calc(95.6vw - 1.6rem)"
              />
            </div>
          </div>

          <div className="lg:col-span-7 lg:col-start-6">
            <Heading id="enquiry-title" text={contactPage.form.title} />
            <p className="mt-4 max-w-[34rem] text-muted text-pretty">{contactPage.form.intro}</p>
            <div className="mt-10">
              <EnquiryForm />
            </div>
          </div>
        </div>
      </Section>
    </Page>
  );
}
