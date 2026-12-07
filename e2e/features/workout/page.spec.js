// Feature: the page on a phone. Exercise videos: videos.spec.js.
import { test, expect, goto } from '../../support.js';

test.describe('Feature: The page', () => {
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
