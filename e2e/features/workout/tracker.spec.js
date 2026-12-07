// Feature: the tracker fills in by itself; tapping a circle only fixes mistakes,
// for halves up to today. Its history is kept: there is no "Clear tracker".
import { test, expect, goto, card, slot, today } from '../../support.js';

test.describe('Feature: Tracker', () => {
  test.fixme('Scenario: the half in progress is the one marked on the tracker', async ({ page, seed }) => {
    await test.step('Given it is Mon 7 Dec and its first half is done', async () => {
      await today(page, '2026-12-07');
      await seed.ticks(['2026-12-07-1']);
      await goto(page);
    });
    await test.step('Then only its second half is marked current', async () => {
      await expect(slot(page, '2026-12-07-2')).toHaveAttribute('data-current', 'true');
      await expect(page.locator('[data-current="true"]')).toHaveCount(1);
    });
  });

  test.fixme('Scenario: the tracker has a row per week and a column per workout day', async ({ page }) => {
    await test.step('Given it is Mon 7 Dec, with Mon, Thu and Fri as workout days', async () => {
      await today(page, '2026-12-07');
      await goto(page);
    });
    await test.step('Then it shows 4 weeks of Mon, Thu and Fri, two halves each', async () => {
      await expect(page.getByTestId('tracker-day')).toHaveText(['Mon', 'Thu', 'Fri']);
      await expect(page.getByTestId('tracker-week')).toHaveText([/^Week 1\s*7 Dec$/, /^Week 2\s*14 Dec$/, /^Week 3\s*21 Dec$/, /^Week 4\s*28 Dec$/]);
      await expect(page.getByTestId('tracker-count')).toHaveText('0 of 24 halves done');
    });
  });

  test.fixme('Scenario: tapping an empty circle up to today ticks it and the card moves on', async ({ page }) => {
    await test.step('Given it is Mon 7 Dec and nothing is done', async () => {
      await today(page, '2026-12-07');
      await goto(page);
    });
    await test.step('When I tap the circle of Mon 7 Dec, half 1', async () => {
      await slot(page, '2026-12-07-1').click();
    });
    await test.step('Then it is ticked and the card shows half 2', async () => {
      await expect(slot(page, '2026-12-07-1')).toHaveAttribute('data-state', 'done');
      await expect(page.getByTestId('tracker-count')).toHaveText('1 of 24 halves done');
      await expect(card(page)).toHaveAttribute('data-slot', '2026-12-07-2');
    });
  });

  test.fixme('Scenario: tapping a ticked circle unticks it and the card goes back to it', async ({ page, seed }) => {
    await test.step('Given it is Mon 7 Dec and both its halves are done', async () => {
      await today(page, '2026-12-07');
      await seed.ticks(['2026-12-07-1', '2026-12-07-2']);
      await goto(page);
    });
    await test.step('When I tap the circle of Mon 7 Dec, half 2', async () => {
      await slot(page, '2026-12-07-2').click();
    });
    await test.step('Then it is unticked and the card shows it again', async () => {
      await expect(slot(page, '2026-12-07-2')).toHaveAttribute('data-state', 'upcoming');
      await expect(card(page)).toHaveAttribute('data-slot', '2026-12-07-2');
    });
  });

  test.fixme('Scenario: circles after today can’t be tapped', async ({ page }) => {
    await test.step('Given it is Mon 7 Dec', async () => {
      await today(page, '2026-12-07');
      await goto(page);
    });
    await test.step('Then the circles of Thu 10 Dec are disabled', async () => {
      await expect(slot(page, '2026-12-10-1')).toBeDisabled();
      await expect(slot(page, '2026-12-10-2')).toBeDisabled();
      await expect(slot(page, '2026-12-07-1')).toBeEnabled();
    });
  });

  test.fixme('Scenario: there is no way to clear the whole tracker', async ({ page }) => {
    await test.step('When I open the page', async () => {
      await today(page, '2026-12-07');
      await goto(page);
    });
    await test.step('Then there is no "Clear tracker" button', async () => {
      await expect(page.getByTestId('clear-tracker')).toHaveCount(0);
    });
  });
});
