import Page from '../components/layout/Page.jsx';
import HomeHero from '../components/home/HomeHero.jsx';
import HomeStatement from '../components/home/HomeStatement.jsx';
import HomeSolutions from '../components/home/HomeSolutions.jsx';
import HomeLifecycle from '../components/home/HomeLifecycle.jsx';
import HomeIndustries from '../components/home/HomeIndustries.jsx';
import HomeLeadership from '../components/home/HomeLeadership.jsx';
import ContactCTA from '../components/ui/ContactCTA.jsx';
import { organizationJsonLd } from '../content/seo.js';

export default function Home() {
  return (
    <Page route="/" jsonLd={organizationJsonLd()}>
      <HomeHero />
      <HomeStatement />
      <HomeSolutions />
      <HomeLifecycle />
      <HomeIndustries />
      <HomeLeadership />
      <ContactCTA index="06" />
    </Page>
  );
}
