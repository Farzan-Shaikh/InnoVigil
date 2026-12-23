# Pending credibility data

This folder holds business information that must not be published yet. Nothing in `src/` imports these files, so they never reach the site bundle. The site's own modules stay disabled and empty:

| Site module | Setting | Pending file |
| --- | --- | --- |
| `src/content/brands.js` | `brandPortfolio.enabled: false`, `entries: []` | `brand-portfolio.pending.json` |
| `src/content/projects.js` | `projectExperience.enabled: false`, `entries: []` | `project-references.pending.json` |

`src/content/content.test.js` checks that both modules stay disabled and empty, that both JSON files parse, and that no file in `src/` imports from this folder.

## What is here

- `brand-portfolio.pending.json`: the nine brands and one strategic association listed in the draft company profile §7 (“Proposed brand portfolio and associations”). The profile itself says the associations need confirmation before they are presented as partnerships.
- `project-references.pending.json`: the five project references listed in profile §8 (“Management and team project experience”). The profile calls them previously identified references, not verified InnoVigil clients.

Both files use the entry shape of the matching site module, with every unconfirmed field set to `null`, `false` or an empty list, so an approved entry can be copied across without reshaping.

The client has since confirmed all ten names for the homepage section "Our Technology Partners" (`src/content/technologyPartners.js`, sources in `docs/PARTNER_LOGOS.md`). This folder still tracks the separate, disabled brand section, which states a specific relationship for each brand.

## Publishing an entry

1. The client supplies what the file's `requiredBeforePublication` list asks for: relationship or evidence, written permission, attribution and their approval.
2. Record those details in the entry here, including who approved it and when.
3. Copy the completed entry into `src/content/brands.js` or `src/content/projects.js`. Logos and installation photographs go into `public/images/` only when they were supplied with permission. Stock photographs are never attached to a project.
4. Remove the name from the forbidden lists in `src/content/content.test.js` and `tests/e2e/content.spec.js` (the e2e file belongs to the Frontend owner), then set `enabled: true`.
5. Mark the checklist item (`brand-portfolio` or `project-references`) as approved in `src/content/publication.js` and `docs/PUBLICATION_CHECKLIST.md`.

`publishedBrands()` and `publishedProjects()` still filter out any entry without approval, permission, evidence or attribution, so a half-finished entry does not render even if the section is enabled.
