// Feature: the tracker fills in by itself; tapping a circle only fixes mistakes.
import { test, expect, goto, card, slot } from '../../support.js';

test.describe('Feature: Tracker', () => {
  test.fixme('Scenario: the half in progress is the one marked on the tracker', async ({ page, seed }) => {
    await test.step('Given the first half of Week 1 Mon is done', async () => {
      await seed.ticks(['0-0-1']);
      await goto(page);
    });
    await test.step('Then only the second half of Week 1 Mon is marked current', async () => {
      await expect(slot(page, '0-0-2')).toHaveAttribute('data-current', 'true');
      await expect(page.locator('[data-current="true"]')).toHaveCount(1);
    });
  });

  test.fixme('Scenario: tapping an empty circle ticks it and the card moves on', async ({ page }) => {
    await test.step('Given nothing is done', async () => {
      await goto(page);
    });
    await test.step('When I tap the circle of Week 1 Mon, half 1', async () => {
      await slot(page, '0-0-1').click();
    });
    await test.step('Then it is ticked and the card shows half 2', async () => {
      await expect(slot(page, '0-0-1')).toHaveAttribute('aria-pressed', 'true');
      await expect(page.getByTestId('tracker-count')).toHaveText('1 of 24 halves done');
      await expect(card(page)).toHaveAttribute('data-slot', '0-0-2');
    });
  });

  test.fixme('Scenario: tapping a ticked circle unticks it and the card goes back to it', async ({ page, seed }) => {
    await test.step('Given Week 1 Mon is done', async () => {
      await seed.ticks(['0-0-1', '0-0-2']);
      await goto(page);
    });
    await test.step('When I tap the circle of Week 1 Mon, half 2', async () => {
      await slot(page, '0-0-2').click();
    });
    await test.step('Then it is unticked and the card shows it again', async () => {
      await expect(slot(page, '0-0-2')).toHaveAttribute('aria-pressed', 'false');
      await expect(card(page)).toHaveAttribute('data-slot', '0-0-2');
    });
  });

  test.fixme('Scenario: clearing the tracker takes a second tap within 3 seconds', async ({ page, seed }) => {
    await test.step('Given Week 1 Mon is done', async () => {
      await page.clock.install();
      await seed.ticks(['0-0-1', '0-0-2']);
      await goto(page);
    });
    await test.step('When I tap "Clear tracker" once and wait 3 seconds', async () => {
      await page.getByTestId('clear-tracker').click();
      await expect(page.getByTestId('clear-tracker')).toHaveText('Tap again to clear everything');
      await page.clock.runFor(3000);
    });
    await test.step('Then nothing is cleared and the button resets', async () => {
      await expect(page.getByTestId('clear-tracker')).toHaveText('Clear tracker');
      await expect(page.getByTestId('tracker-count')).toHaveText('2 of 24 halves done');
    });
    await test.step('When I tap it twice', async () => {
      await page.getByTestId('clear-tracker').click();
      await page.getByTestId('clear-tracker').click();
    });
    await test.step('Then the tracker is empty', async () => {
      await expect(page.getByTestId('tracker-count')).toHaveText('0 of 24 halves done');
      await expect(card(page)).toHaveAttribute('data-slot', '0-0-1');
    });
  });
});
