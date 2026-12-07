// Feature: on a day that isn't a workout day, the card offers this week's
// oldest missed half to make up. A made-up half counts like done in the
// totals, on both dates, but not for the streak (on-the-day only).
// No make-ups on workout days.
import { test, expect, goto, card, slot, next, today, TOKEN, FIRST_BLOCK } from '../../support.js';

const finishAfterOneRound = async (page) => {
  await next(page).click();
  await next(page).click();
  await next(page).click();
  await next(page).click();
  await page.getByTestId('step-cool-down').click();
  await page.getByTestId('finish-half').click();
};

test.describe('Feature: Make-ups', () => {
  test('Scenario: on a day off, the card offers this week’s oldest missed half', async ({ page }) => {
    await test.step('Given nothing was done in the first week, and it is Sat 12 Dec, not a workout day', async () => {
      await today(page, '2026-12-12');
    });
    await test.step('When I open the page', async () => {
      await goto(page);
    });
    await test.step('Then the card offers to make up Mon 7 Dec, half 1', async () => {
      await expect(card(page)).toHaveAttribute('data-slot', '2026-12-07-1');
      await expect(card(page)).toHaveAttribute('data-makeup', 'true');
      await expect(card(page)).toContainText('Week 1 · Make up Mon 7 Dec · morning');
      await expect(card(page)).toContainText('Workout A · Half 1');
    });
  });

  test('Scenario: a made-up half is marked on the tracker, and the card offers the next one', async ({ page }) => {
    await test.step('Given it is Sat 12 Dec and nothing was done this week', async () => {
      await today(page, '2026-12-12');
      await goto(page);
    });
    await test.step('When I make up Mon 7 Dec, half 1', async () => {
      await finishAfterOneRound(page);
    });
    await test.step('Then it is made up, counts as done, and the card offers half 2', async () => {
      await expect(slot(page, '2026-12-07-1')).toHaveAttribute('data-state', 'madeup');
      await expect(page.getByTestId('tracker-count')).toHaveText('1 of 24 halves done');
      await expect(card(page)).toHaveAttribute('data-slot', '2026-12-07-2');
    });
    await test.step('And the dashboard shows it on both dates', async () => {
      await page.getByTestId('open-dashboard').click();
      await expect(page.getByTestId('day-2026-12-07')).toHaveAttribute('data-halves', 'madeup missed');
      await expect(page.getByTestId('day-2026-12-12')).toHaveAttribute('data-made-up', '2026-12-07-1');
    });
  });

  test('Scenario: only this week’s missed halves are offered', async ({ page, seed }) => {
    await test.step('Given the first week was missed, Mon 14 Dec was done, and it is Tue 15 Dec', async () => {
      await today(page, '2026-12-15');
      await seed.ticks(['2026-12-14-1', '2026-12-14-2']);
    });
    await test.step('When I open the page', async () => {
      await goto(page);
    });
    await test.step('Then the card shows the next workout, Thu 17 Dec, not a make-up', async () => {
      await expect(card(page)).toHaveAttribute('data-slot', '2026-12-17-1');
      await expect(card(page)).toHaveAttribute('data-makeup', 'false');
    });
  });

  test('Scenario: there are no make-ups on a workout day', async ({ page }) => {
    await test.step('Given Mon 7 Dec was missed, and it is Thu 10 Dec, a workout day', async () => {
      await today(page, '2026-12-10');
    });
    await test.step('When I open the page', async () => {
      await goto(page);
    });
    await test.step('Then the card shows today’s first half', async () => {
      await expect(card(page)).toHaveAttribute('data-slot', '2026-12-10-1');
      await expect(card(page)).toHaveAttribute('data-makeup', 'false');
    });
  });

  test('Scenario: made-up halves count in the weekly totals but not for the streak', async ({ page, seed }) => {
    await test.step('Given Mon 7 Dec was made up on Tue 8 Dec, Thu 10 and Fri 11 Dec were done, and it is Mon 14 Dec', async () => {
      await today(page, '2026-12-14');
      await seed.madeUp({ '2026-12-07-1': '2026-12-08', '2026-12-07-2': '2026-12-08' });
      await seed.ticks(['2026-12-10-1', '2026-12-10-2', '2026-12-11-1', '2026-12-11-2']);
    });
    await test.step('When I open the dashboard', async () => {
      await goto(page);
      await page.getByTestId('open-dashboard').click();
    });
    await test.step('Then the first week has 6 of 6, and the streak starts after Mon 7 Dec', async () => {
      await expect(page.getByTestId('week-2026-12-07')).toHaveText(/6 of 6 halves done/);
      await expect(page.getByTestId('streak')).toHaveText('2 workout days in a row');
    });
  });

  test('Scenario: tapping a made-up circle undoes the make-up', async ({ page, seed }) => {
    await test.step('Given Mon 7 Dec, half 1 was made up, and it is Sat 12 Dec', async () => {
      await today(page, '2026-12-12');
      await seed.madeUp({ '2026-12-07-1': '2026-12-12' });
      await goto(page);
    });
    await test.step('When I tap its circle', async () => {
      await slot(page, '2026-12-07-1').click();
    });
    await test.step('Then it is missed again, and the card offers it', async () => {
      await expect(slot(page, '2026-12-07-1')).toHaveAttribute('data-state', 'missed');
      await expect(card(page)).toHaveAttribute('data-slot', '2026-12-07-1');
    });
  });

  test('Scenario: a make-up is a commit naming both dates', async ({ page, seed, github }) => {
    await test.step('Given a token is saved, and it is Sat 12 Dec', async () => {
      await today(page, '2026-12-12');
      await seed.token(TOKEN);
      await goto(page);
      await expect(page.getByTestId('sync-status')).toHaveAttribute('data-sync', 'synced');
    });
    await test.step('When I make up Mon 7 Dec, half 1', async () => {
      await finishAfterOneRound(page);
    });
    await test.step('Then one commit records it', async () => {
      await expect(page.getByTestId('sync-status')).toHaveAttribute('data-sync', 'synced');
      expect(github.commits()).toEqual([{
        message: 'Made up: Mon 7 Dec, half 1, on Sat 12 Dec', done: [], skipped: [], blocks: [FIRST_BLOCK], madeUp: { '2026-12-07-1': '2026-12-12' },
      }]);
    });
  });
});
