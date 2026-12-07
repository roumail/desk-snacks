// Feature: a half can be skipped from its start screen; the circle shows it
// was skipped, not done.
import { test, expect, goto, card, slot, next } from '../../support.js';

const skip = (page) => page.getByTestId('skip-half');

test.describe('Feature: Skipping a half', () => {
  test.fixme('Scenario: skipping a half moves the card to the next one', async ({ page }) => {
    await test.step('Given nothing is done', async () => {
      await goto(page);
      await expect(card(page)).toHaveAttribute('data-step', 'intro');
    });
    await test.step('When I tap "Skip this half"', async () => {
      await expect(skip(page)).toHaveText('Skip this half');
      await skip(page).click();
    });
    await test.step('Then the card shows the second half, and the first is marked skipped, not done', async () => {
      await expect(card(page)).toHaveAttribute('data-slot', '0-0-2');
      await expect(card(page)).toHaveAttribute('data-step', 'intro');
      await expect(slot(page, '0-0-1')).toHaveAttribute('data-skipped', 'true');
      await expect(slot(page, '0-0-1')).toHaveAttribute('aria-pressed', 'false');
      await expect(page.getByTestId('tracker-count')).toHaveText('0 of 24 halves done');
    });
  });

  test.fixme('Scenario: a half can only be skipped from its start screen', async ({ page }) => {
    await test.step('Given I started the warm-up', async () => {
      await goto(page);
      await next(page).click();
    });
    await test.step('Then there is no skip button', async () => {
      await expect(card(page)).toHaveAttribute('data-step', 'warm');
      await expect(skip(page)).toHaveCount(0);
    });
  });

  test.fixme('Scenario: tapping a skipped circle undoes the skip', async ({ page, seed }) => {
    await test.step('Given Week 1 Mon, half 1 was skipped', async () => {
      await seed.skips(['0-0-1']);
      await goto(page);
      await expect(card(page)).toHaveAttribute('data-slot', '0-0-2');
    });
    await test.step('When I tap its circle', async () => {
      await slot(page, '0-0-1').click();
    });
    await test.step('Then it is no longer skipped and the card goes back to it', async () => {
      await expect(slot(page, '0-0-1')).toHaveAttribute('data-skipped', 'false');
      await expect(slot(page, '0-0-1')).toHaveAttribute('aria-pressed', 'false');
      await expect(card(page)).toHaveAttribute('data-slot', '0-0-1');
    });
  });

  test.fixme('Scenario: clearing the tracker also clears skips', async ({ page, seed }) => {
    await test.step('Given Week 1 Mon, half 1 was skipped', async () => {
      await seed.skips(['0-0-1']);
      await goto(page);
    });
    await test.step('When I clear the tracker', async () => {
      await page.getByTestId('clear-tracker').click();
      await page.getByTestId('clear-tracker').click();
    });
    await test.step('Then the card is back at Week 1 Mon, half 1', async () => {
      await expect(slot(page, '0-0-1')).toHaveAttribute('data-skipped', 'false');
      await expect(card(page)).toHaveAttribute('data-slot', '0-0-1');
    });
  });
});
