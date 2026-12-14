// Feature: the page itself: its version, and how it fits a phone. Exercise videos: videos.spec.js.
import { test, expect, goto } from '../../support.js';

test.describe('Feature: The page', () => {
  test('Scenario: the home screen shows the deployed version', async ({ page }) => {
    await test.step('Given the site was deployed as v1.2.0', async () => {
      await page.route('**/version.json', (route) => route.fulfill({ json: { version: 'v1.2.0', commit: '9f25bf7' } }));
    });
    await test.step('When I open the page', async () => {
      await goto(page);
    });
    await test.step('Then the version is next to the title', async () => {
      await expect(page.getByTestId('app-version')).toHaveText('v1.2.0');
    });
  });

  test('Scenario: a copy that wasn’t deployed shows "dev"', async ({ page }) => {
    await test.step('When I open a page that has no version.json', async () => {
      await goto(page);
    });
    await test.step('Then the version says dev', async () => {
      await expect(page.getByTestId('app-version')).toHaveText('dev');
    });
  });

  test('Scenario: on a laptop, the card has the top row to itself', async ({ page }) => {
    await test.step('When I open the page on a laptop', async () => {
      await goto(page);
    });
    await test.step('Then the tracker is on the page, below the card', async () => {
      await expect(page.getByTestId('up-next')).toBeInViewport();
      await expect(page.getByTestId('tracker-count')).toBeVisible();
      const card = await page.getByTestId('up-next').boundingBox();
      const tracker = await page.getByTestId('tracker-day').first().boundingBox();
      expect(tracker.y).toBeGreaterThanOrEqual(card.y + card.height);
    });
  });

  test('Scenario: the page fits the iPhone screen @iphone', async ({ page }) => {
    await test.step('When I open the page on an iPhone', async () => {
      await goto(page);
    });
    await test.step('Then it scrolls only up and down, and the card is on screen first', async () => {
      await expect(page.getByTestId('up-next')).toBeInViewport();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });
  });
});
