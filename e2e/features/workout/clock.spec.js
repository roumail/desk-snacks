// Feature: a small clock on the Up next card counts from "Start warm-up" to
// "Done, finish this half", so I can see how long a half takes and add
// exercises as I get faster. It is plain elapsed time: it never pauses, so
// rests and distractions count. A finished half keeps its time, in seconds,
// and the dashboard shows the average per week.
// Persisted: the start, with the place (on this device); desk-snacks-times and
// "times" in progress.json: { "<slot>": <seconds> }, only once there are any.
import { test, expect, goto, card, slot, next, TOKEN, FIRST_BLOCK } from '../../support.js';

const clock = (page) => page.getByTestId('half-clock');

// 9:00 on that date; from then on time moves only when the test moves it.
const nineOClock = async (page, date) => {
  await page.clock.install({ time: new Date(`${date}T08:59:00Z`) });
  await page.clock.pauseAt(new Date(`${date}T09:00:00Z`));
};

const finishAfterOneRound = async (page) => {
  await next(page).click();
  await next(page).click();
  await next(page).click();
  await page.getByTestId('step-cool-down').click();
  await page.getByTestId('finish-half').click();
};

test.describe('Feature: Workout clock', () => {
  test('Scenario: the clock starts with the warm-up', async ({ page }) => {
    await test.step('Given it is Mon 7 Dec and the card is on its start screen, with no clock', async () => {
      await nineOClock(page, '2026-12-07');
      await goto(page);
      await expect(card(page)).toHaveAttribute('data-step', 'intro');
      await expect(clock(page)).toHaveCount(0);
    });
    await test.step('When I start the warm-up', async () => {
      await next(page).click();
    });
    await test.step('Then the clock counts up from 00:00, without being read out every second', async () => {
      await expect(clock(page)).toHaveText('00:00');
      await expect(clock(page)).toHaveAttribute('role', 'timer');
      await page.clock.runFor('01:15');
      await expect(clock(page)).toHaveText('01:15');
    });
  });

  test('Scenario: the clock keeps counting between steps and while the page is closed', async ({ page }) => {
    await test.step('Given I started the warm-up 4 minutes ago', async () => {
      await nineOClock(page, '2026-12-07');
      await goto(page);
      await next(page).click();
      await page.clock.runFor('04:00');
    });
    await test.step('When I start round 1, get distracted for 5 minutes, and open the page again', async () => {
      await next(page).click();
      await expect(clock(page)).toHaveText('04:00');
      await page.clock.fastForward('05:00');
      await page.reload();
    });
    await test.step('Then I am at the same step, and the clock says 09:00', async () => {
      await expect(card(page)).toHaveAttribute('data-step', 'exercise');
      await expect(clock(page)).toHaveText('09:00');
    });
  });

  test('Scenario: going back to the start screen resets the clock', async ({ page }) => {
    await test.step('Given I started the warm-up 2 minutes ago', async () => {
      await nineOClock(page, '2026-12-07');
      await goto(page);
      await next(page).click();
      await page.clock.runFor('02:00');
    });
    await test.step('When I go back to the start screen and start again', async () => {
      await page.getByTestId('step-back').click();
      await expect(clock(page)).toHaveCount(0);
      await next(page).click();
    });
    await test.step('Then the clock counts from 00:00 again', async () => {
      await expect(clock(page)).toHaveText('00:00');
    });
  });

  test('Scenario: finishing a half shows how long it took', async ({ page }) => {
    await test.step('Given I started the first half of Mon 7 Dec 12 minutes and 34 seconds ago', async () => {
      await nineOClock(page, '2026-12-07');
      await goto(page);
      await next(page).click();
      await page.clock.runFor('12:34');
    });
    await test.step('When I finish it', async () => {
      await finishAfterOneRound(page);
    });
    await test.step('Then the second half’s start screen says the first took 12:34', async () => {
      await next(page).click(); // past the summary
      await expect(card(page)).toHaveAttribute('data-slot', '2026-12-07-2');
      await expect(card(page)).toContainText('✓ Half 1 done in 12:34');
      await expect(clock(page)).toHaveCount(0);
    });
  });

  test('Scenario: a finished half’s time is saved in its commit', async ({ page, seed, github }) => {
    await test.step('Given a token is saved, and I started the first half of Mon 7 Dec 12 minutes and 34 seconds ago', async () => {
      await nineOClock(page, '2026-12-07');
      await seed.token(TOKEN);
      await goto(page);
      await expect(page.getByTestId('sync-status')).toHaveAttribute('data-sync', 'synced');
      await next(page).click();
      await page.clock.runFor('12:34');
    });
    await test.step('When I finish it', async () => {
      await finishAfterOneRound(page);
    });
    await test.step('Then one commit records the half and its time', async () => {
      await expect(page.getByTestId('sync-status')).toHaveAttribute('data-sync', 'synced');
      expect(github.commits()).toEqual([{
        message: 'Done: Mon 7 Dec, half 1, in 12:34', done: ['2026-12-07-1'], skipped: [], blocks: [FIRST_BLOCK], times: { '2026-12-07-1': 754 }, steps: { '2026-12-07-1': { warm: 754 } },
      }]);
    });
  });

  test('Scenario: a half finished on a later day than it was started has no time', async ({ page, seed, github }) => {
    await test.step('Given I started the first half of Mon 7 Dec, left it, and it is now Tue 8 Dec', async () => {
      await nineOClock(page, '2026-12-07');
      await seed.token(TOKEN);
      await goto(page);
      await next(page).click();
      await page.clock.fastForward('24:00:00');
      await page.reload();
      await expect(card(page)).toHaveAttribute('data-makeup', 'true');
      await expect(card(page)).toHaveAttribute('data-step', 'warm');
    });
    await test.step('When I finish it', async () => {
      await finishAfterOneRound(page);
    });
    await test.step('Then it is made up, without a time', async () => {
      await expect(page.getByTestId('sync-status')).toHaveAttribute('data-sync', 'synced');
      expect(github.commits()).toEqual([{
        message: 'Made up: Mon 7 Dec, half 1, on Tue 8 Dec', done: [], skipped: [], blocks: [FIRST_BLOCK], madeUp: { '2026-12-07-1': '2026-12-08' },
      }]);
    });
  });

  test('Scenario: unticking a half drops its time, and ticking it by hand gives it none', async ({ page, seed }) => {
    await test.step('Given the first half of Mon 7 Dec is done, in 12:34', async () => {
      await nineOClock(page, '2026-12-07');
      await seed.ticks(['2026-12-07-1']);
      await seed.times({ '2026-12-07-1': 754 });
      await goto(page);
      await expect(card(page)).toContainText('✓ Half 1 done in 12:34');
    });
    await test.step('When I tap its circle twice', async () => {
      await slot(page, '2026-12-07-1').click();
      await expect(slot(page, '2026-12-07-1')).toHaveAttribute('data-state', 'upcoming');
      await slot(page, '2026-12-07-1').click();
    });
    await test.step('Then it is done, without a time', async () => {
      await expect(slot(page, '2026-12-07-1')).toHaveAttribute('data-state', 'done');
      await expect(card(page)).toContainText('✓ Half 1 done');
      await expect(card(page)).not.toContainText('done in');
    });
  });

  test('Scenario: the dashboard shows the average time of a half, week by week', async ({ page, seed }) => {
    await test.step('Given last week’s timed halves took 12 and 14 minutes, a third has no time, and it is Mon 14 Dec', async () => {
      await nineOClock(page, '2026-12-14');
      await seed.ticks(['2026-12-07-1', '2026-12-07-2', '2026-12-10-1']);
      await seed.times({ '2026-12-07-1': 720, '2026-12-07-2': 840 });
    });
    await test.step('When I open the dashboard', async () => {
      await goto(page);
      await page.getByTestId('open-dashboard').click();
    });
    await test.step('Then last week says 13 min a half, and this week, with none timed, says nothing', async () => {
      await expect(page.getByTestId('week-2026-12-07')).toHaveText(/3 of 6 halves done · 13 min a half/);
      await expect(page.getByTestId('week-2026-12-14')).not.toContainText('min a half');
    });
  });
});
