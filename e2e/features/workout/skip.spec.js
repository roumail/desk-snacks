// Feature: a half can be skipped from its start screen; the circle shows it
// was skipped, not done.
import { test, expect, goto, card, slot, next, today } from '../../support.js';

const skip = (page) => page.getByTestId('skip-half');

test.describe('Feature: Skipping a half', () => {
  test.fixme('Scenario: skipping a half moves the card to the next one', async ({ page }) => {
    await test.step('Given it is Mon 7 Dec and nothing is done', async () => {
      await today(page, '2026-12-07');
      await goto(page);
      await expect(card(page)).toHaveAttribute('data-step', 'intro');
    });
    await test.step('When I tap "Skip this half"', async () => {
      await expect(skip(page)).toHaveText('Skip this half');
      await skip(page).click();
    });
    await test.step('Then the card shows the second half, and the first is marked skipped, not done', async () => {
      await expect(card(page)).toHaveAttribute('data-slot', '2026-12-07-2');
      await expect(card(page)).toHaveAttribute('data-step', 'intro');
      await expect(slot(page, '2026-12-07-1')).toHaveAttribute('data-state', 'skipped');
      await expect(page.getByTestId('tracker-count')).toHaveText('0 of 24 halves done');
    });
  });

  test.fixme('Scenario: a half can only be skipped from its start screen', async ({ page }) => {
    await test.step('Given I started the warm-up', async () => {
      await today(page, '2026-12-07');
      await goto(page);
      await next(page).click();
    });
    await test.step('Then there is no skip button', async () => {
      await expect(card(page)).toHaveAttribute('data-step', 'warm');
      await expect(skip(page)).toHaveCount(0);
    });
  });

  test.fixme('Scenario: tapping a skipped circle undoes the skip', async ({ page, seed }) => {
    await test.step('Given it is Mon 7 Dec and its first half was skipped', async () => {
      await today(page, '2026-12-07');
      await seed.skips(['2026-12-07-1']);
      await goto(page);
      await expect(card(page)).toHaveAttribute('data-slot', '2026-12-07-2');
    });
    await test.step('When I tap its circle', async () => {
      await slot(page, '2026-12-07-1').click();
    });
    await test.step('Then it is no longer skipped and the card goes back to it', async () => {
      await expect(slot(page, '2026-12-07-1')).toHaveAttribute('data-state', 'upcoming');
      await expect(card(page)).toHaveAttribute('data-slot', '2026-12-07-1');
    });
  });
});
