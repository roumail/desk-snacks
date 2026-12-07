// Feature: the page, opened from the site or as a file next to videos/.
import { test, expect, goto } from '../../support.js';

const asFile = new URL('../../../app/index.html', import.meta.url).href;

test.describe('Feature: The page', () => {
  test.fixme('Scenario: opened as a file, each exercise links to its demo clip', async ({ page }) => {
    await test.step('When I open the page as a file', async () => {
      await page.goto(asFile);
    });
    await test.step('Then the Progression list links each exercise to videos/', async () => {
      await page.getByText('Progression').click();
      await expect(page.getByRole('link', { name: 'Demo ▸' })).toHaveCount(8);
      await expect(page.getByRole('link', { name: 'Demo ▸' }).first()).toHaveAttribute('href', 'videos/bodyrow.mp4');
    });
  });

  test.fixme('Scenario: on the site there are no demo links', async ({ page }) => {
    await test.step('When I open the page from the site', async () => {
      await goto(page);
    });
    await test.step('Then the Progression list has no demo links', async () => {
      await page.getByText('Progression').click();
      await expect(page.getByTestId('workouts')).toContainText('Dumbbell row, 5 kg');
      await expect(page.getByRole('link', { name: 'Demo ▸' })).toHaveCount(0);
    });
  });

  test.fixme('Scenario: the page fits the iPhone screen @iphone', async ({ page }) => {
    await test.step('When I open the page on an iPhone', async () => {
      await goto(page);
    });
    await test.step('Then it scrolls only up and down, and the card is on screen first', async () => {
      await expect(page.getByTestId('up-next')).toBeInViewport();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });
  });
});
