// Founder portraits, names, designations and verbatim biographies.
import { test, expect } from '@playwright/test';
import { leaders } from '../../src/content/leadership.js';
import { open } from './helpers.js';

const article = (page, leader) => page.locator(`main article[aria-labelledby="${leader.id}-name"]`);

test.describe('leadership (desktop 1440x900)', () => {
  for (const leader of leaders) {
    test(`${leader.name}: portrait, name, designation and biography`, async ({ page }) => {
      await open(page, '/leadership');
      const a = article(page, leader);
      await expect(a).toHaveCount(1);

      // Name as an h2 with the right accessible name (MaskLines splits it over two lines).
      await expect(a.getByRole('heading', { level: 2, name: leader.name, exact: true })).toHaveCount(1);
      const nameText = await a.locator(`#${leader.id}-name`).evaluate((el) => el.textContent.replace(/\s+/g, ' ').trim());
      expect(nameText.replace(/\s/g, '')).toBe(leader.name.replace(/\s/g, ''));

      await expect(a.getByText('Founder & Director', { exact: true }).first()).toBeVisible();
      await expect(a.locator('dd').first()).toHaveText(leader.role);

      // Biography paragraphs, verbatim from src/content/leadership.js.
      const paragraphs = await a.locator('p').evaluateAll((ps) => ps.map((p) => p.textContent));
      for (const para of leader.bio) expect(paragraphs, `bio paragraph present verbatim: "${para.slice(0, 40)}…"`).toContain(para);

      // Portrait: loads, cover-fit, 4:5 box, alt names the founder.
      const img = a.locator('img');
      await expect(img).toHaveCount(1);
      await img.scrollIntoViewIfNeeded();
      await expect.poll(() => img.evaluate((el) => el.complete && el.naturalWidth), { timeout: 10_000 }).toBeGreaterThan(0);
      const facts = await img.evaluate((el) => ({
        objectFit: getComputedStyle(el).objectFit,
        w: el.offsetWidth,
        h: el.offsetHeight,
        alt: el.alt,
        src: el.currentSrc,
        natural: [el.naturalWidth, el.naturalHeight],
      }));
      expect(facts.objectFit).toBe('cover');
      expect(facts.w / facts.h).toBeCloseTo(4 / 5, 1);
      expect(Math.abs(facts.w / facts.h - 0.8), `rendered aspect ${facts.w}x${facts.h}`).toBeLessThan(0.02);
      expect(facts.alt).toContain(leader.name);
      expect(facts.src).toMatch(new RegExp(`${leader.portrait.base.split('/').pop()}-\\d+\\.(avif|webp)$`));
    });
  }

  test('hover on a portrait removes the greyscale treatment (fine pointer)', async ({ page }) => {
    await open(page, '/leadership');
    const img = article(page, leaders[0]).locator('img');
    await img.scrollIntoViewIfNeeded();
    const before = await img.evaluate((el) => getComputedStyle(el).filter);
    expect(before).toMatch(/grayscale\(1\)/);
    await img.hover();
    await expect.poll(() => img.evaluate((el) => getComputedStyle(el).filter), { timeout: 3_000 }).not.toMatch(/grayscale\(1\)/);
  });
});

test.describe('leadership (phone 390x844)', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  for (const leader of leaders) {
    test(`${leader.name}: order is portrait, name, designation, biography`, async ({ page }) => {
      await open(page, '/leadership');
      const a = article(page, leader);
      await a.scrollIntoViewIfNeeded();
      const tops = await a.evaluate((el, bio0) => {
        const top = (n) => (n ? n.getBoundingClientRect().top + window.scrollY : null);
        const ps = [...el.querySelectorAll('p')];
        return {
          portrait: top(el.querySelector('img')?.closest('[class*="aspect-"]') || el.querySelector('img')),
          name: top(el.querySelector('h2')),
          designation: top([...el.querySelectorAll('dd')][0]),
          biography: top(ps.find((p) => p.textContent === bio0)),
        };
      }, leader.bio[0]);
      expect(tops.portrait).not.toBeNull();
      expect(tops.portrait).toBeLessThan(tops.name);
      expect(tops.name).toBeLessThan(tops.designation);
      expect(tops.designation).toBeLessThan(tops.biography);

      const img = a.locator('img');
      await img.scrollIntoViewIfNeeded();
      await expect.poll(() => img.evaluate((el) => el.complete && el.naturalWidth), { timeout: 10_000 }).toBeGreaterThan(0);
      const box = await img.evaluate((el) => ({ w: el.offsetWidth, h: el.offsetHeight, fit: getComputedStyle(el).objectFit }));
      expect(box.fit).toBe('cover');
      expect(Math.abs(box.w / box.h - 0.8)).toBeLessThan(0.02);
      // Touch devices keep the monochrome treatment (no hover to reveal colour) and that is by design.
    });
  }
});
