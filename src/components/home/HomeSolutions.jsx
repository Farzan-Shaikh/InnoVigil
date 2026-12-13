import { useLayoutEffect, useRef, useState } from 'react';
import Reveal from '../motion/Reveal.jsx';
import ImageReveal from '../motion/ImageReveal.jsx';
import { TransitionLink } from '../motion/PageTransition.jsx';
import Section from '../ui/Section.jsx';
import Heading from '../ui/Heading.jsx';
import ArrowLink, { Arrow } from '../ui/ArrowLink.jsx';
import Photo from '../ui/Photo.jsx';
import { sentenceCase } from '../ui/sentenceCase.js';
import { home } from '../../content/pages.js';
import { solutions } from '../../content/solutions.js';
import { solutionPhotos } from '../../content/photography.js';

/**
 * Desktop preview: the photograph of the solution under the pointer or focus.
 * A photograph mounts the first time its solution is active (so only the ones
 * asked for are downloaded) and then stays mounted; the current one fades in
 * over the previous one once it has loaded, so the frame never flashes empty.
 * All share the 3:2 frame (the AI video analytics photograph needs 3:2 or 16:9).
 */
function PreviewPhotos({ activeId }) {
  const ref = useRef(null);
  const [mounted, setMounted] = useState(() => [activeId]);
  const [loaded, setLoaded] = useState(() => new Set());
  const [shown, setShown] = useState(null);
  if (!mounted.includes(activeId)) setMounted([...mounted, activeId]);
  if (loaded.has(activeId) && shown !== activeId) setShown(activeId);

  // load does not bubble, but a capturing listener on the frame sees every image in it.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const onLoad = (e) => {
      const id = e.target instanceof HTMLImageElement ? e.target.closest('[data-solution]')?.dataset.solution : null;
      if (id) setLoaded((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));
    };
    el.addEventListener('load', onLoad, true);
    return () => el.removeEventListener('load', onLoad, true);
  }, []);

  return (
    <ImageReveal className="aspect-[3/2] bg-paper-200">
      <div ref={ref} className="grid h-full w-full">
        {mounted.map((id) => (
          <div
            key={id}
            data-solution={id}
            // The outgoing photograph stays opaque underneath until the new one has faded in.
            className={`[grid-area:1/1] transition-opacity ease-[var(--ease-out-expo)] ${
              id === shown ? 'z-[1] opacity-100 duration-700' : 'opacity-0 delay-700 duration-0'
            }`}
          >
            <Photo id={solutionPhotos[id]} aspect="3/2" reveal={false} sizes="(min-width: 1680px) 32rem, 30vw" />
          </div>
        ))}
      </div>
    </ImageReveal>
  );
}

/**
 * The ten solutions as a plain index. Desktop: a sticky photograph of the
 * solution under the pointer. Phones and tablets: a small photograph per row.
 */
export default function HomeSolutions() {
  const s = home.solutions;
  const [active, setActive] = useState(solutions[0].id);
  const current = solutions.find((x) => x.id === active) || solutions[0];

  return (
    <Section theme="light" orbs="light" className="py-section" aria-labelledby="solutions-title">
      <div className="shell">
        <div className="grid gap-y-8 lg:grid-cols-12 lg:gap-x-6">
          <Heading id="solutions-title" text={s.title} className="md:max-w-[20ch] lg:col-span-7" />
          <Reveal className="lg:col-span-4 lg:col-start-9 lg:self-end">
            <p className="max-w-[34rem] text-muted text-pretty">{s.intro}</p>
            <ArrowLink to={s.link.to} className="mt-5">
              {s.link.label}
            </ArrowLink>
          </Reveal>
        </div>

        <div className="mt-14 grid gap-10 md:mt-20 lg:grid-cols-12 lg:gap-x-6">
          <ol className="border-t border-line-ink-strong lg:col-span-7">
            {solutions.map((item) => {
              const on = item.id === active;
              return (
                <li key={item.id} className="border-b border-line-ink-strong">
                  <TransitionLink
                    to={`/solutions#${item.id}`}
                    onMouseEnter={() => setActive(item.id)}
                    onFocus={() => setActive(item.id)}
                    className="group grid grid-cols-[4rem_minmax(0,1fr)_auto] items-center gap-x-4 py-4 sm:grid-cols-[6rem_minmax(0,1fr)_auto] sm:gap-x-5 md:grid-cols-[7rem_minmax(0,1fr)_15rem_auto] lg:grid-cols-[minmax(0,1fr)_auto] lg:py-6 xl:grid-cols-[minmax(0,1fr)_15rem_auto]"
                  >
                    {/* Decorative here: the title names the solution, so the photograph stays out of the link name. */}
                    <span aria-hidden="true" className="block lg:hidden">
                      <Photo id={solutionPhotos[item.id]} aspect="3/2" sizes="(min-width: 768px) 7rem, (min-width: 640px) 6rem, 4rem" />
                    </span>
                    <span className="type-heading text-heading-md transition-transform duration-500 ease-[var(--ease-out-expo)] pointer-fine:group-hover:translate-x-1.5">
                      {sentenceCase(item.title)}
                    </span>
                    <span className="hidden text-small text-muted md:block lg:hidden xl:block">{item.offerings.slice(0, 3).join(', ')}</span>
                    <Arrow
                      className={`h-3 transition-[opacity,transform,color] duration-500 ease-[var(--ease-out-expo)] ${
                        on ? 'translate-x-0 text-accent opacity-100' : '-translate-x-1.5 opacity-35'
                      } group-hover:translate-x-0 group-hover:opacity-100`}
                    />
                  </TransitionLink>
                </li>
              );
            })}
          </ol>

          <aside aria-hidden="true" className="hidden lg:col-span-4 lg:col-start-9 lg:block">
            <div className="sticky top-[calc(var(--header-safe)+2rem)]">
              <PreviewPhotos activeId={current.id} />
              <p className="type-kicker mt-5 text-ink">{sentenceCase(current.title)}</p>
              <p className="mt-2 max-w-[30rem] text-small text-muted">{current.summary}</p>
            </div>
          </aside>
        </div>
      </div>
    </Section>
  );
}
