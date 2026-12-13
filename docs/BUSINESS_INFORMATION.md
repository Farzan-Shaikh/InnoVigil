# Business information register

This register lists every business fact the website could draw on, where it came from and whether it is published. It complements `docs/PUBLICATION_CHECKLIST.md` (what the client must approve) and `src/content/publication.js` (the machine-readable checklist). Checklist ids are given in the last column of each table.

Nothing in the sources has been verified by the client yet. “Published” therefore means “on the site as proposed copy, pending approval”, never “confirmed”.

## Sources

| Source | What it is |
| --- | --- |
| `references/InnoVigil_Company_Profile.pdf` | Company profile, marked “Draft for verification”. Sections are cited as §1 to §12. |
| `references/founders.txt` | Founder biographies, supplied text. |
| `references/founder-portrait-01.webp`, `references/founder-portrait-02.webp` | Founder portraits, supplied. |
| `public/brand/original/innovigil-original-logo.jpeg` | The client’s original logo. |
| Phase-2 brief | Client feedback for the navy, gold and white rebrand. It describes a client marketing image, cited below as “client marketing image (described in the Phase-2 brief; image file not supplied to the workspace)”. Entries attributed to that image come from the brief’s description, not from the image itself. |

## Status key

1. **Published, pending approval**: on the site as proposed copy.
2. **Held in content, not shown**: stored in a content module but not rendered.
3. **Withheld**: deliberately kept off the site until evidence and permission exist.
4. **Not supplied**: the client has not provided it. Nothing is invented in its place.
5. **Not used as written**: source wording that was reworded or dropped, with the reason.

## 1. Published, pending approval

| Item | Wording or value | Source | Where it lives | Checklist |
| --- | --- | --- | --- | --- |
| Registered name | InnoVigil Technologies Private Limited (display name InnoVigil Technologies, short name InnoVigil) | Profile §6 | `company.legalName`, `displayName`, `shortName`; footer and JSON-LD `legalName` | `legal-name` |
| Registered office | 205, Kalyan Bhuvan, Teli Gally, Opp. Madina Masjid, Andheri East, Mumbai 400069, Maharashtra, India | Profile §6 | `company.registeredOffice`; Contact page, footer, JSON-LD address, map link | `registered-office`, `map-link` |
| Founders and directors | Heena Asif Khan and Rahul Suresh Jadhav, Founder & Director | `founders.txt`; Profile §6 | `src/content/leadership.js`; Leadership page, JSON-LD `founder` | `founder-roles` |
| Founder biographies | Supplied text, typography only | `founders.txt` | `leaders[].bio` | `founder-bios`, `founder-summaries` |
| Founder portraits | Two portraits, full colour, cropping only; mapping to names is provisional | Supplied portraits | `public/images/leadership/`; `publication.flags.portraitTreatment: 'colour'` | `portrait-mapping`, `portrait-permission` |
| Primary tagline | Innovation Meets Vigilance. | Profile cover and §12 | `company.tagline`, `company.taglines.primary`; default page title, JSON-LD `slogan` | `positioning` |
| Secondary tagline | Secure Today. Smarter Tomorrow. | Client marketing image (described in the Phase-2 brief; image file not supplied to the workspace) | `company.taglines.secondary` (available to pages; placement is a design decision) | `secondary-tagline` |
| Positioning lines | Intelligent Security. Integrated Solutions. Smarter Protection. | Profile §12 | `company.positioning` | `positioning` |
| Introduction, background, approach | Rewritten from the profile without national scope wording | Profile §1, §11 | `company.introduction`, `introductionShort`, `background`, `approachStatement` | `company-introduction` |
| Solutions | Ten categories with their product offerings and typical applications | Profile §2 | `src/content/solutions.js` | `solution-offerings` |
| Services | Ten services in lifecycle order, including AMC and CMC, remote monitoring and customised AI and IoT solutions | Profile §3 | `src/content/services.js` | `service-capabilities` |
| Industries | Twelve sectors the solutions apply to, presented as sectors, not customers | Profile §4 | `src/content/industries.js` | `industry-list` |
| Mission and vision | Verbatim, including “one of India’s most trusted” | Profile §5 | `company.mission`, `company.vision` | `mission-vision` |
| Core values | Six value names from the profile, descriptions written for the site | Profile §5 | `company.coreValues` | `core-values` |
| Why InnoVigil | Six points; multi-brand integration in general terms, no manufacturers named | Profile §11 | `company.whyInnoVigil` | `why-innovigil` |
| Logo | Vector recreation of the original logo; `brandConfig.source` can switch every placement back to the supplied file | Original logo | `src/brand/` | `brand-redesign` |
| Colour palette | Navy, gold and white | Phase-2 brief | `src/styles/tokens.css` | `brand-palette` |
| Photographs | 28 illustrative stock photographs (Unsplash License), labelled as illustrative in the footer | Unsplash, see `docs/PHOTO_CREDITS.md` | `src/content/photography.js` | `stock-photography` |
| 3D camera model | Shown with the footer note that it is illustrative | `public/models/innovigil-camera.glb` | 3D stage | `camera-model-licence` |

## 2. Held in content, not shown

| Item | Value | Source | Where it lives and why it is hidden | Checklist |
| --- | --- | --- | --- | --- |
| CIN | U80200MH2026PTC478350 | Profile §6 | `company.registration.cin`. Not rendered while `showRegistrationParticulars` is `false` and `registration.verified` is `false`. | `registration-particulars` |
| Incorporation date | 4 December 2026 | Profile §6 | `company.registration.incorporationDate`. Same gate as the CIN. | `registration-particulars` |
| Directors (registration record) | Heena Asif Khan, Rahul Suresh Jadhav | Profile §6 | `company.registration.directors`. The names are published as founders; the registration record itself is not shown until verified. | `registration-particulars` |
| Brand portfolio section | `enabled: false`, `entries: []` | Profile §7 | `src/content/brands.js`. The section renders nothing until approved entries exist. | `brand-portfolio` |
| Project experience section | `enabled: false`, `entries: []` | Profile §8 | `src/content/projects.js`. The section renders nothing until evidenced, permitted entries exist. | `project-references` |

## 3. Withheld

| Item | Wording or value | Source | Where it is tracked | Checklist |
| --- | --- | --- | --- | --- |
| Brand portfolio | Zicom, Infinova, Matrix, Sparsh (CCTV); AT&T, Honeywell, Infinova, Zicom (structured cabling); Ravel, Securitron (fire and life safety); Matrix (access control); Dahua (video door phones) | Profile §7, which says the associations need confirmation | `docs/pending/brand-portfolio.pending.json` | `brand-portfolio` |
| Strategic business association | Creative Newtech Limited | Profile §7 | `docs/pending/brand-portfolio.pending.json` (`associations`) | `brand-portfolio` |
| Project references | Grihum Housing Finance (200 branches), Indian Navy (Fort buildings), Mahindra Finance, Agnelo House, Presidential University | Profile §8, which calls them previously identified references, not verified clients | `docs/pending/project-references.pending.json` | `project-references` |
| Certifications and registrations | Certificate of Incorporation, GST, MSME/Udyam, ISO 9001, ISO 27001, OEM authorisation and technology partnership certificates | Profile §9, which asserts no certification status | Not in site content | `certifications` |
| National coverage | “Pan India (proposed)” (§6), “proposed pan-India technical support” (§3), “Pan-India capability is a proposed business objective” (§11), “across India” (§1), and the nationwide coverage claim in the marketing image | Profile; client marketing image (described in the Phase-2 brief; image file not supplied to the workspace) | Not in site content. The site states only the registered office in Mumbai. | `service-capabilities` |
| Managed services | Managed services presented as an offering | Client marketing image (described in the Phase-2 brief; image file not supplied to the workspace) | Not in site content. Only the profile §3 services are listed. | `managed-services` |
| Other marketing image claims | Any brand names, project names or certification marks the image carries | Client marketing image (described in the Phase-2 brief; image file not supplied to the workspace) | Not in site content. The same rules as the profile items apply. The image was not supplied, so its exact wording is unknown. | `marketing-image` |
| Social proof | Testimonials, statistics, achievements, “trusted by” claims | None supplied | Not in site content; blocked by `content.test.js` and `tests/e2e/content.spec.js` | `withheld-content` |

## 4. Not supplied

| Item | Profile wording | Current handling | Checklist |
| --- | --- | --- | --- |
| Contact number | “To be updated” (§6) | `company.contact.phone: null`; not published | `contact-phone` |
| Official email | “To be updated” (§6) | `company.contact.email: null`; not published | `contact-email` |
| Website | “To be updated” (§6) | `company.contact.website: null`; not published | `contact-website` |
| Production domain | Not stated | `seo.siteUrl` stays `null` until `VITE_SITE_URL` is set; canonical URLs, JSON-LD `url` and the sitemap wait for it | `site-domain` |
| Enquiry recipient and service | Not stated | `VITE_ENQUIRY_ENDPOINT` unset; the form must not claim a message was sent | `enquiry-service` |
| Company photographs | §10 lists office, signage and team; dome, bullet and PTZ cameras; command and control centre; access control and biometrics; fire alarm equipment; structured cabling and racks; installation and maintenance team; AI analytics and IoT dashboards (“actual images to be supplied”) | Illustrative stock photographs are used meanwhile and labelled as such | `imagery`, `stock-photography` |
| Marketing image file | Described in the Phase-2 brief | Wording taken from the brief’s description; not checked against the original | `marketing-image` |
| 3D camera model licence | Not stated; the GLB has no licence metadata | Model shown with the illustrative note | `camera-model-licence` |
| Brand relationships, logos and permissions | §7 asks for confirmation | Nothing published | `brand-portfolio` |
| Project evidence and permissions | §8 asks for supporting records and permission | Nothing published | `project-references` |
| Certificate documents | §9 lists documents “to showcase when available” | Nothing published | `certifications` |
| Portrait-to-name mapping | Not stated | Provisional mapping from biography pronouns; `mappingConfirmed: false` | `portrait-mapping` |

## 5. Not used as written

| Source wording | What the site does instead | Reason | Checklist |
| --- | --- | --- | --- |
| “…scalable security solutions across India” (§1) | Ends at “…scalable security solutions” | National scope is a proposed objective, not a current fact | `company-introduction` |
| “Its proposed offering combines AI, IoT…” (§1) | “Its offering combines AI, IoT…” | The site describes the offering as it would stand at launch; the whole offering is still subject to approval | `company-introduction` |
| “Customers and industries” (§4 heading) | “Industries”, described as sectors the solutions apply to | Naming customers needs evidence and permission | `industry-list` |
| “Management and team project experience” (§8) | Not used as company history | The company was incorporated in December 2026 (draft); prior work belongs to the founders | `project-references` |
| “Over 17 years of experience … since 2009” (`founders.txt`) | Appears only inside Heena Asif Khan’s supplied biography | It is personal experience, never company experience | `founder-bios` |
| “Multi-brand integration” with named brands (§7, §11) | Multi-brand integration in general terms | Naming manufacturers could imply an authorisation | `why-innovigil` |
| Phase-1 palette: charcoal with industrial red (`#E50920`) and gold (`#CBA44D`) | Navy, gold and white; red only for form errors | Phase-2 client feedback | `brand-palette` |
| Phase-1 monochrome portrait treatment | Full colour, as supplied | Phase-2 brief (`portraitTreatment: 'colour'`) | `portrait-permission` |
| Title Case solution and industry names (Phase-1 site) | Sentence case (for example “Fire & life safety”, “Banking & finance”); ids unchanged | Phase-2 typography rules | `solution-offerings`, `industry-list` |
