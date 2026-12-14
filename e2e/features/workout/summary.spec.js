// Feature: finishing a half ends on a summary of it, not on the next half. The
// half is ticked and saved at once; the summary only holds the card until I tap
// Continue. It isn't kept: opening the page again shows the next half.
import { test, expect, goto, card, slot, next, TOKEN, FIRST_BLOCK } from '../../support.js';

// 9:00 on that date; from then on time moves only when the test moves it.
const nineOClock = async (page, date) => {
  await page.clock.install({ time: new Date(`${date}T08:59:00Z`) });
  await page.clock.pauseAt(new Date(`${date}T09:00:00Z`));
};

// The card's half from its start screen, with one round, in 12:34.
const finishAfterOneRound = async (page) => {
  await next(page).click();
  await page.clock.runFor('12:34');
  await next(page).click();
  await next(page).click();
  await next(page).click();
  await page.getByTestId('step-cool-down').click();
  await page.getByTestId('finish-half').click();
};

test.describe('Feature: Summary of a finished half', () => {
  test('Scenario: finishing a half shows what I did', async ({ page }) => {
    await test.step('Given it is Mon 7 Dec and nothing is done', async () => {
      await nineOClock(page, '2026-12-07');
      await goto(page);
    });
    await test.step('When I finish the first half after one round, in 12:34', async () => {
      await finishAfterOneRound(page);
    });
    await test.step('Then the card stays on it: the time, the round and exercises, the block so far, and what comes next', async () => {
      await expect(card(page)).toHaveAttribute('data-step', 'summary');
      await expect(card(page)).toHaveAttribute('data-slot', '2026-12-07-1');
      await expect(card(page)).toContainText('Workout A · Half 1');
      await expect(page.getByTestId('summary-time')).toHaveText('12:34');
      await expect(page.getByTestId('summary-did')).toHaveText('1 round of Dumbbell row, 5 kg and Downward dog');
      await expect(page.getByTestId('summary-block')).toHaveText('1 of 24 halves done');
      await expect(page.getByTestId('summary-next')).toHaveText('Next: Mon 7 Dec · Workout A · Half 2');
      await expect(slot(page, '2026-12-07-1')).toHaveAttribute('data-state', 'done');
    });
    await test.step('When I tap Continue', async () => {
      await expect(next(page)).toHaveText('Continue');
      await next(page).click();
    });
    await test.step('Then the card shows the second half’s start screen', async () => {
      await expect(card(page)).toHaveAttribute('data-slot', '2026-12-07-2');
      await expect(card(page)).toHaveAttribute('data-step', 'intro');
    });
  });

  test('Scenario: the half is saved without waiting for Continue', async ({ page, seed, github }) => {
    await test.step('Given a token is saved', async () => {
      await nineOClock(page, '2026-12-07');
      await seed.token(TOKEN);
      await goto(page);
      await expect(page.getByTestId('sync-status')).toHaveAttribute('data-sync', 'synced');
    });
    await test.step('When I finish a half and leave the summary open', async () => {
      await finishAfterOneRound(page);
    });
    await test.step('Then it is committed, and the summary is still there', async () => {
      await expect(page.getByTestId('sync-status')).toHaveAttribute('data-sync', 'synced');
      expect(github.commits()).toEqual([{
        message: 'Done: Mon 7 Dec, half 1, in 12:34', done: ['2026-12-07-1'], skipped: [], blocks: [FIRST_BLOCK], times: { '2026-12-07-1': 754 }, steps: { '2026-12-07-1': { warm: 754 } },
      }]);
      await expect(card(page)).toHaveAttribute('data-step', 'summary');
    });
  });

  test('Scenario: opening the page again goes on to the next half', async ({ page }) => {
    await test.step('Given the summary of Mon 7 Dec, half 1 is shown', async () => {
      await nineOClock(page, '2026-12-07');
      await goto(page);
      await finishAfterOneRound(page);
      await expect(card(page)).toHaveAttribute('data-step', 'summary');
    });
    await test.step('When I open the page again', async () => {
      await page.reload();
    });
    await test.step('Then the card shows the second half’s start screen', async () => {
      await expect(card(page)).toHaveAttribute('data-slot', '2026-12-07-2');
      await expect(card(page)).toHaveAttribute('data-step', 'intro');
    });
  });

  test('Scenario: a make-up ends on a summary too', async ({ page }) => {
    await test.step('Given it is Sat 12 Dec and nothing was done this week', async () => {
      await nineOClock(page, '2026-12-12');
      await goto(page);
    });
    await test.step('When I make up Mon 7 Dec, half 1', async () => {
      await finishAfterOneRound(page);
    });
    await test.step('Then its summary says so, and that another missed half is next', async () => {
      await expect(card(page)).toHaveAttribute('data-step', 'summary');
      await expect(card(page)).toContainText('Week 1 · Make up Mon 7 Dec · morning');
      await expect(page.getByTestId('summary-next')).toHaveText('Next: Make up Mon 7 Dec · Workout A · Half 2');
    });
  });

  test('Scenario: the last half of the block ends on a summary before the new block', async ({ page, seed }) => {
    await test.step('Given only Fri 1 Jan, half 2 is left of the block, at its cool-down', async () => {
      const done = ['2026-12-07', '2026-12-10', '2026-12-11', '2026-12-14', '2026-12-17', '2026-12-18',
        '2026-12-21', '2026-12-24', '2026-12-25', '2026-12-28', '2026-12-31'].flatMap((d) => [`${d}-1`, `${d}-2`]);
      await nineOClock(page, '2027-01-01');
      await seed.ticks([...done, '2027-01-01-1']);
      await seed.place('2027-01-01-2', 10);
      await goto(page);
      await expect(card(page)).toHaveAttribute('data-step', 'cool');
    });
    await test.step('When I finish it', async () => {
      await page.getByTestId('finish-half').click();
    });
    await test.step('Then the summary counts the whole block, with nothing next, and no time as none was kept', async () => {
      await expect(page.getByTestId('summary-block')).toHaveText('24 of 24 halves done');
      await expect(page.getByTestId('summary-next')).toHaveCount(0);
      await expect(page.getByTestId('summary-time')).toHaveCount(0);
    });
    await test.step('When I tap Continue', async () => {
      await next(page).click();
    });
    await test.step('Then the card offers a new block', async () => {
      await expect(card(page)).toHaveAttribute('data-step', 'block-done');
    });
  });

  test('Scenario: only finishing shows a summary, and unticking the half closes it', async ({ page }) => {
    await test.step('Given the summary of Mon 7 Dec, half 1 is shown', async () => {
      await nineOClock(page, '2026-12-07');
      await goto(page);
      await finishAfterOneRound(page);
      await expect(card(page)).toHaveAttribute('data-step', 'summary');
    });
    await test.step('When I tap its circle', async () => {
      await slot(page, '2026-12-07-1').click();
    });
    await test.step('Then the half is to do again, on its start screen', async () => {
      await expect(card(page)).toHaveAttribute('data-slot', '2026-12-07-1');
      await expect(card(page)).toHaveAttribute('data-step', 'intro');
    });
    await test.step('When I tick it by hand', async () => {
      await slot(page, '2026-12-07-1').click();
    });
    await test.step('Then the card goes straight to the second half', async () => {
      await expect(card(page)).toHaveAttribute('data-slot', '2026-12-07-2');
      await expect(card(page)).toHaveAttribute('data-step', 'intro');
    });
  });
});
