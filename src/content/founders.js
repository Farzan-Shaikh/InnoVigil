// Public display names of the two founders: the single source for every
// rendered name (Home, About, Leadership, page descriptions, portrait alt text,
// JSON-LD). Client correction, December 2026: exactly these two names, with no
// middle names, titles or honorifics. Roles and departments stay separate
// fields in leadership.js.
//
// The supplied biographies (references/founders.txt) and the company profile
// spell the names differently; those originals and the registration record
// (company.registration.directors, never rendered) keep their own spelling.
//
// No imports: leadership.js, company.js and seo.js all read from here, so this
// module can never take part in an import cycle.

export const FOUNDER_NAMES = Object.freeze({
  heena: 'Heena Khan',
  rahul: 'Rahul Jadhav',
});

/** Fragment ids. `legacyIds` keep old inbound links (/leadership#…) working. */
export const FOUNDER_IDS = Object.freeze({
  heena: { id: 'heena-khan', legacyIds: ['hina-khan', 'heena-asif-khan'] },
  rahul: { id: 'rahul-jadhav', legacyIds: ['rahul-suresh-jadhav'] },
});
