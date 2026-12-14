// Feature: the time of a half, split by step, so the summary shows where it
// went: which exercise is slow, or where I got distracted. A step's time runs
// from when it is shown until I move on, so the steps add up to the half's time.
// Persisted: the steps so far, with the place (on this device); desk-snacks-steps
// and "steps" in progress.json: { "<slot>": { "warm", "<round>-<exercise>",
// "rest-<round>", "cool": <seconds> } }. A step tapped through in less than a
// second isn't kept. A half without a time has no steps either.
import { test, expect, goto, card, slot, next, TOKEN, FIRST_BLOCK } from '../../support.js';

const steps = (page) => page.getByTestId('summary-steps').getByRole('listitem');
const longest = (page) => page.getByTestId('summary-steps').locator('[data-longest="true"]');

// 9:00 on that date; from then on time moves only when the test moves it.
const nineOClock = async (page, date) => {
  await page.clock.install({ time: new Date(`${date}T08:59:00Z`) });
  await page.clock.pauseAt(new Date(`${date}T09:00:00Z`));
};

// Stays on the current step that long ("mm:ss"), then taps the button.
const spend = async (page, time, button = 'step-next') => {
  await page.clock.runFor(time);
  await page.getByTestId(button).click();
};

// Mon 7 Dec, half 1, after one round, in 06:50; downward dog is tapped through.
const finishInAlmostSeven = async (page) => {
  await next(page).click();
  await spend(page, '03:10');
  await spend(page, '01:00');
  await next(page).click();
  await spend(page, '00:40', 'step-cool-down');
  await spend(page, '02:00', 'finish-half');
};

test.describe('Feature: Step times', () => {
  test.fixme('Scenario: the summary shows the time of each step, and the longest exercise or rest stands out', async ({ page }) => {
    await test.step('Given it is Mon 14 Dec, and I started Workout B, half 1', async () => {
      await nineOClock(page, '2026-12-14');
      await goto(page);
      await next(page).click();
    });
    await test.step('When I get distracted at the first exercise of round 2, and finish the half', async () => {
      await spend(page, '03:10');
      await spend(page, '01:05');
      await spend(page, '01:10');
      await spend(page, '00:50');
      await spend(page, '07:20');
      await spend(page, '01:05');
      await spend(page, '04:00', 'finish-half');
    });
    await test.step('Then the summary shows the total, and that the push-ups of round 2 took the longest', async () => {
      await expect(page.getByTestId('summary-time')).toHaveText('18:40');
      await expect(steps(page)).toHaveText([
        'Warm-up 03:10',
        'Round 1: Wall push-up 01:05 · Glute bridge 01:10',
        'Rest 00:50',
        'Round 2: Wall push-up 07:20 · Glute bridge 01:05',
        'Cool-down 04:00',
      ]);
      await expect(longest(page)).toHaveText(['Wall push-up 07:20']);
    });
  });

  test.fixme('Scenario: the warm-up and cool-down never stand out, and a round not done isn’t listed', async ({ page }) => {
    await test.step('Given it is Mon 7 Dec, in Week 1', async () => {
      await nineOClock(page, '2026-12-07');
      await goto(page);
    });
    await test.step('When I cool down after round 1, having tapped through the downward dog', async () => {
      await finishInAlmostSeven(page);
    });
    await test.step('Then only the steps I spent time on are listed, and the rows stand out, not the longer warm-up', async () => {
      await expect(page.getByTestId('summary-time')).toHaveText('06:50');
      await expect(steps(page)).toHaveText(['Warm-up 03:10', 'Round 1: Dumbbell row, 5 kg 01:00', 'Rest 00:40', 'Cool-down 02:00']);
      await expect(longest(page)).toHaveText(['Dumbbell row, 5 kg 01:00']);
    });
  });

  test.fixme('Scenario: going back to a step adds to its time', async ({ page }) => {
    await test.step('Given I did the warm-up for 3 minutes, and spent 10 seconds on the first exercise', async () => {
      await nineOClock(page, '2026-12-07');
      await goto(page);
      await next(page).click();
      await spend(page, '03:00');
    });
    await test.step('When I go back to the warm-up for another minute, then finish the half', async () => {
      await spend(page, '00:10', 'step-back');
      await spend(page, '01:00');
      await spend(page, '01:00');
      await spend(page, '01:00');
      await spend(page, '00:30', 'step-cool-down');
      await spend(page, '02:00', 'finish-half');
    });
    await test.step('Then the warm-up took 4 minutes, and the first exercise 1:10', async () => {
      await expect(page.getByTestId('summary-time')).toHaveText('08:40');
      await expect(steps(page)).toHaveText(['Warm-up 04:00', 'Round 1: Dumbbell row, 5 kg 01:10 · Downward dog 01:00', 'Rest 00:30', 'Cool-down 02:00']);
    });
  });

  test.fixme('Scenario: time with the page closed counts for the step I left it at', async ({ page }) => {
    await test.step('Given I did the warm-up for 3 minutes, and am at the first exercise', async () => {
      await nineOClock(page, '2026-12-07');
      await goto(page);
      await next(page).click();
      await spend(page, '03:00');
    });
    await test.step('When I open the page again 5 minutes later, and finish the half', async () => {
      await page.clock.fastForward('05:00');
      await page.reload();
      await spend(page, '01:00');
      await spend(page, '01:00');
      await spend(page, '00:30', 'step-cool-down');
      await spend(page, '02:00', 'finish-half');
    });
    await test.step('Then the first exercise took 6 minutes', async () => {
      await expect(steps(page)).toHaveText(['Warm-up 03:00', 'Round 1: Dumbbell row, 5 kg 06:00 · Downward dog 01:00', 'Rest 00:30', 'Cool-down 02:00']);
    });
  });

  test.fixme('Scenario: the step times are saved in the half’s commit, and unticking the half drops them', async ({ page, seed, github }) => {
    await test.step('Given a token is saved', async () => {
      await nineOClock(page, '2026-12-07');
      await seed.token(TOKEN);
      await goto(page);
      await expect(page.getByTestId('sync-status')).toHaveAttribute('data-sync', 'synced');
    });
    await test.step('When I finish a half', async () => {
      await finishInAlmostSeven(page);
    });
    await test.step('Then one commit has its time and its steps', async () => {
      await expect(page.getByTestId('sync-status')).toHaveAttribute('data-sync', 'synced');
      expect(github.commits()).toEqual([{
        message: 'Done: Mon 7 Dec, half 1, in 06:50', done: ['2026-12-07-1'], skipped: [], blocks: [FIRST_BLOCK],
        times: { '2026-12-07-1': 410 }, steps: { '2026-12-07-1': { warm: 190, '1-1': 60, 'rest-1': 40, cool: 120 } },
      }]);
    });
    await test.step('When I tap its circle', async () => {
      await slot(page, '2026-12-07-1').click();
      await expect(card(page)).toHaveAttribute('data-step', 'intro');
    });
    await test.step('Then the next commit has neither', async () => {
      await expect(page.getByTestId('sync-status')).toHaveAttribute('data-sync', 'synced');
      expect(github.commits()[1]).toEqual({ message: 'Undone: Mon 7 Dec, half 1', done: [], skipped: [], blocks: [FIRST_BLOCK] });
    });
  });

  test.fixme('Scenario: a half finished on a later day than it was started has no step times', async ({ page }) => {
    await test.step('Given I started the first half of Mon 7 Dec, left it at the warm-up, and it is now Tue 8 Dec', async () => {
      await nineOClock(page, '2026-12-07');
      await goto(page);
      await next(page).click();
      await page.clock.fastForward('24:00:00');
      await page.reload();
      await expect(card(page)).toHaveAttribute('data-step', 'warm');
    });
    await test.step('When I finish it', async () => {
      await next(page).click();
      await spend(page, '01:00');
      await spend(page, '01:00');
      await spend(page, '00:30', 'step-cool-down');
      await spend(page, '02:00', 'finish-half');
    });
    await test.step('Then its summary has no times', async () => {
      await expect(card(page)).toHaveAttribute('data-step', 'summary');
      await expect(page.getByTestId('summary-time')).toHaveCount(0);
      await expect(page.getByTestId('summary-steps')).toHaveCount(0);
    });
  });
});
