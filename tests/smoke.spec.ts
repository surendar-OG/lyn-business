import { test, expect, type Page } from '@playwright/test';

const routes = [
  { path: '/', h1: /Hire the people/i },
  { path: '/about', h1: /A catalyst between/i },
  { path: '/recruitment-services', h1: /Hiring, run by people/i },
  { path: '/digital-marketing', h1: /easier to find/i },
  { path: '/hr-placement', h1: /HR training that sounds like the job/i },
  { path: '/current-openings', h1: /Roles, as clients brief us/i },
  { path: '/contact', h1: /One conversation is enough/i },
];

const collectErrors = (page: Page) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
};

test.describe('every page', () => {
  for (const route of routes) {
    test(`${route.path} renders one h1, no overflow, no console errors`, async ({ page }) => {
      const errors = collectErrors(page);
      await page.goto(route.path);
      await page.evaluate(() => document.fonts.ready);

      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('h1')).toHaveText(route.h1);

      const meta = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        title: document.title,
        canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? '',
        ogImage: document.querySelector('meta[property="og:image"]')?.getAttribute('content') ?? '',
        description: document.querySelector('meta[name="description"]')?.getAttribute('content') ?? '',
      }));

      expect(meta.overflow).toBeLessThanOrEqual(1);
      expect(meta.title.length).toBeGreaterThan(10);
      expect(meta.description.length).toBeGreaterThan(50);
      expect(meta.canonical).toContain('lynbusiness.com');
      expect(meta.ogImage).toContain('/og-image.jpg');
      expect(errors).toEqual([]);
    });
  }

  test('mobile 390px has no horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of routes) {
      await page.goto(route.path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${route.path} overflows at 390px`).toBeLessThanOrEqual(1);
    }
  });
});

test.describe('change orders', () => {
  test('primary nav is the five agreed links plus the two CTAs, and nothing else', async ({ page }) => {
    await page.goto('/');
    const labels = await page.locator('.nav-links > a').allInnerTexts();
    expect(labels.map((label) => label.trim())).toEqual(['Home', 'About', 'Recruitment', 'Openings', 'Contact']);

    await expect(page.locator('.nav-cta .btn')).toHaveText(['Hire talent', 'Post your résumé']);

    // The two out-of-nav services stay reachable from the footer.
    await expect(page.locator('footer a[href="/digital-marketing"]')).toHaveCount(1);
    await expect(page.locator('footer a[href="/hr-placement"]')).toHaveCount(1);
  });

  test('no utility bar and no vertical side rail anywhere', async ({ page }) => {
    for (const route of routes) {
      await page.goto(route.path);
      const found = await page.evaluate(() => {
        const suspicious = Array.from(document.querySelectorAll('[class]')).filter((el) =>
          /(^|[\s-])(topbar|top-bar|utility-bar|side-rail|rail|vertical-text|social-rail)([\s-]|$)/.test(
            el.getAttribute('class') ?? '',
          ),
        );
        return suspicious.map((el) => el.className);
      });
      expect(found, `${route.path} still has a bar or rail`).toEqual([]);
    }
  });

  test('hero is one centred column with no practice index', async ({ page }) => {
    await page.goto('/');
    const shape = await page.evaluate(() => {
      const hero = document.querySelector('.hero') as HTMLElement;
      return {
        asides: hero.querySelectorAll('aside').length,
        columns: hero.querySelectorAll('.hero__inner > *').length,
        badges: hero.querySelectorAll('.badge').length,
        indexLike: hero.querySelectorAll('[data-index], .index, .practice-index').length,
        heading: (hero.querySelector('h1') as HTMLElement).textContent?.replace(/\s+/g, ' ').trim(),
      };
    });
    expect(shape.asides).toBe(0);
    expect(shape.indexLike).toBe(0);
    expect(shape.badges).toBe(1);
    expect(shape.columns).toBe(4); // badge, h1, sub, actions
    expect(shape.heading).toBe('Hire the people who move you.');
  });
});

test.describe('behaviour', () => {
  test('the form refuses to fake success without an endpoint', async ({ page }) => {
    await page.goto('/contact');
    await page.getByLabel(/^Name/).fill('Priya Raman');
    await page.getByLabel(/^Email/).fill('priya@example.com');
    await page.getByLabel(/^Phone/).fill('+91 90000 00000');
    await page.getByLabel(/^Message/).fill('We need two site supervisors in Chennai.');
    await page.locator('input[type="checkbox"]').check();
    await page.getByRole('button', { name: /send enquiry/i }).click();

    const status = page.getByRole('status');
    await expect(status).toBeVisible();
    await expect(status).toContainText(/not connected to an inbox/i);
    await expect(status).not.toContainText(/thank you/i);
  });

  test('openings show the honest empty state and hide dead filters', async ({ page }) => {
    await page.goto('/current-openings');
    await expect(page.getByText('Nothing is listed right now.')).toBeVisible();
    await expect(page.locator('.filters')).toHaveCount(0);
  });

  test('reduced motion shows finished states, including both paths', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto('/');

    const state = await page.evaluate(() => {
      const job = document.querySelector('.ts-job') as HTMLElement | null;
      const stage = document.querySelector('.ts-stage') as HTMLElement | null;
      const words = document.querySelectorAll('.statement .word');
      return {
        clip: job ? getComputedStyle(job).clipPath : '',
        w: stage ? getComputedStyle(stage).getPropertyValue('--w').trim() : '',
        inert: job?.inert ?? false,
        reduced: document.documentElement.classList.contains('reduced'),
        hiddenWords: Array.from(words).filter((word) => Number(getComputedStyle(word).opacity) < 1).length,
      };
    });

    expect(state.reduced).toBe(true);
    expect(state.w).toBe('1');
    expect(state.inert).toBe(false);
    expect(state.clip).toContain('50%');
    expect(state.hiddenWords).toBe(0);
    await context.close();
  });

  test('skip link is the first stop for a keyboard user', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(() => document.activeElement?.className ?? '');
    expect(focused).toContain('skip-link');
  });

  test('mobile menu opens, traps escape and closes', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const button = page.locator('[data-menu-btn]');
    await expect(button).toHaveAttribute('aria-label', 'Open menu');
    await button.click();
    await expect(page.locator('#mobile-menu')).toBeVisible();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(button).toHaveAttribute('aria-label', 'Close menu');
    await page.keyboard.press('Escape');
    await expect(page.locator('#mobile-menu')).toBeHidden();
    await expect(button).toHaveAttribute('aria-expanded', 'false');
  });
});

test.describe('structured data', () => {
  test('home ships valid EmploymentAgency JSON-LD', async ({ page }) => {
    await page.goto('/');
    const raw = await page.locator('script[type="application/ld+json"]').first().textContent();
    const data = JSON.parse(raw ?? '{}');
    expect(data['@type']).toBe('EmploymentAgency');
    expect(data.name).toBe('LYN Business');
    expect(data.address.addressLocality).toBe('Chennai');
    expect(data.telephone).toMatch(/^\+91/);
  });
});
