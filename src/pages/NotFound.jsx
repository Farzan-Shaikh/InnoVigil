import Page from '../components/layout/Page.jsx';
import Section from '../components/ui/Section.jsx';
import Label from '../components/ui/Label.jsx';
import Button from '../components/ui/Button.jsx';
import BinaryReveal from '../components/motion/BinaryReveal.jsx';
import { notFound } from '../content/pages.js';
import { usePageLive } from '../hooks/usePageLive.js';

export default function NotFound() {
  const live = usePageLive();
  return (
    <Page route="*">
      <Section theme="dark" orbs="finale" className="flex min-h-[100svh] items-center">
        <div className="shell py-32">
          <Label index="404" tone="signal">
            Error
          </Label>
          <h1 className="mt-8">
            <BinaryReveal
              lines={notFound.lines}
              trigger="manual"
              play={live}
              className="type-display text-display-2xl"
              accentClassName="text-signal"
            />
          </h1>
          <p className="mt-10 max-w-md text-lede text-paper/75">{notFound.text}</p>
          <Button to="/" className="mt-10">
            Return home
          </Button>
        </div>
      </Section>
    </Page>
  );
}
