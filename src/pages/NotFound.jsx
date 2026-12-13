import Page from '../components/layout/Page.jsx';
import Section from '../components/ui/Section.jsx';
import Button from '../components/ui/Button.jsx';
import BinaryReveal from '../components/motion/BinaryReveal.jsx';
import { notFound } from '../content/pages.js';
import { usePageLive } from '../hooks/usePageLive.js';

export default function NotFound() {
  const live = usePageLive();
  return (
    <Page route="*">
      <Section theme="dark" orbs="finale" className="flex min-h-[100svh] items-center">
        <div className="shell py-[calc(var(--header-safe)+4rem)]">
          <h1 className="overflow-x-clip">
            <BinaryReveal
              lines={notFound.lines}
              trigger="manual"
              play={live}
              className="type-display text-display-2xl"
              accentClassName="text-accent"
            />
          </h1>
          <p className="mt-10 max-w-[34rem] text-lede text-slate-300">{notFound.text}</p>
          <Button to={notFound.cta.to} className="mt-10">
            {notFound.cta.label}
          </Button>
        </div>
      </Section>
    </Page>
  );
}
