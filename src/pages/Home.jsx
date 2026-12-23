import Page from '../components/layout/Page.jsx';
import HomeHero from '../components/home/HomeHero.jsx';
import TechnologyPartnersLens from '../components/home/TechnologyPartnersLens.jsx';
import HomeStatement from '../components/home/HomeStatement.jsx';
import HomeSolutions from '../components/home/HomeSolutions.jsx';
import HomeLifecycle from '../components/home/HomeLifecycle.jsx';
import HomeIndustries from '../components/home/HomeIndustries.jsx';
import BrandPortfolio from '../components/credibility/BrandPortfolio.jsx';
import ProjectExperience from '../components/credibility/ProjectExperience.jsx';
import ContactCTA from '../components/ui/ContactCTA.jsx';
import { organizationJsonLd } from '../content/seo.js';

/*
 * Home: the camera hero, who the company is, a selection of solutions, the
 * project lifecycle, the sectors, the technology partners, and the call to action. The founders are
 * introduced on the Leadership page (they are still named in the organisation's
 * structured data).
 */
export default function Home() {
  return (
    <Page route="/" jsonLd={organizationJsonLd()}>
      <HomeHero />
      <HomeStatement />
      <HomeSolutions />
      <HomeLifecycle />
      <HomeIndustries />
      {/* Both render nothing until the client approves entries (src/content/brands.js, projects.js). */}
      <BrandPortfolio />
      <ProjectExperience />
      <TechnologyPartnersLens />
      <ContactCTA />
    </Page>
  );
}
