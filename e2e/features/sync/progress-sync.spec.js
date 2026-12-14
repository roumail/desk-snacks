// Feature: with a token, every change is a commit on the progress branch, so all
// devices show the same plan. The place inside a half stays on the device.
// progress.json: { done, skipped, blocks } (settings.spec.js for blocks).
import { test, expect, goto, card, slot, next, today, TOKEN, FIRST_BLOCK } from '../../support.js';

const status = (page) => page.getByTestId('sync-status');
const BLOCKS = [FIRST_BLOCK];

const saveToken = async (page, token) => {
  await page.getByTestId('sync-connect').click();
  await page.getByTestId('sync-token').fill(token);
  await page.getByTestId('sync-save').click();
};

const finishFirstHalfAfterOneRound = async (page) => {
  await next(page).click();
  await next(page).click();
  await next(page).click();
  await next(page).click();
  await page.getByTestId('step-cool-down').click();
  await page.getByTestId('finish-half').click();
};

test.describe('Feature: Progress sync', () => {
  test.beforeEach(async ({ page }) => {
    await today(page, '2026-12-07');
  });

  test('Scenario: without a token, ticks stay on this device', async ({ page, github }) => {
    await test.step('Given no token is saved', async () => {
      await goto(page);
    });
    await test.step('When I finish a half', async () => {
      await finishFirstHalfAfterOneRound(page);
    });
    await test.step('Then the page says this device isn’t synced, and nothing is sent to GitHub', async () => {
      await expect(status(page)).toHaveAttribute('data-sync', 'off');
      await expect(status(page)).toContainText('Not synced: ticks stay on this device.');
      await expect(page.getByTestId('sync-connect')).toHaveText('Add token');
      expect(github.requests()).toEqual([]);
    });
  });

  test('Scenario: on a new device, saving the token brings the progress back', async ({ page, github }) => {
    await test.step('Given Mon 7 Dec is done on the progress branch, this device has nothing, and it is Thu 10 Dec', async () => {
      await today(page, '2026-12-10');
      github.has({ done: ['2026-12-07-1', '2026-12-07-2'], skipped: [], blocks: BLOCKS });
      await goto(page);
    });
    await test.step('When I save the token', async () => {
      await saveToken(page, TOKEN);
    });
    await test.step('Then the tracker shows Mon 7 Dec done and the card is at Thu 10 Dec', async () => {
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
      await expect(status(page)).toHaveText('✓ Synced');
      await expect(page.getByTestId('sync-connect')).toHaveCount(0);
      await expect(slot(page, '2026-12-07-2')).toHaveAttribute('data-state', 'done');
      await expect(card(page)).toHaveAttribute('data-slot', '2026-12-10-1');
      expect(github.commits()).toEqual([]);
    });
  });

  test('Scenario: the sync status is at the top of the page @iphone', async ({ page, seed, github }) => {
    github.has({ done: [], skipped: [], blocks: BLOCKS });
    await test.step('Given a token is saved', async () => {
      await seed.token(TOKEN);
    });
    await test.step('When I open the page', async () => {
      await goto(page);
    });
    await test.step('Then the first screen says it is synced', async () => {
      await expect(status(page)).toHaveText('✓ Synced');
      await expect(status(page)).toBeInViewport();
    });
  });

  test('Scenario: progress from another device shows when the page opens', async ({ page, seed, github }) => {
    await test.step('Given a token is saved, and the branch has Mon 7 Dec, half 1 skipped and half 2 done', async () => {
      await seed.token(TOKEN);
      github.has({ done: ['2026-12-07-2'], skipped: ['2026-12-07-1'], blocks: BLOCKS });
    });
    await test.step('When I open the page', async () => {
      await goto(page);
    });
    await test.step('Then the tracker shows both, and the card is at Thu 10 Dec', async () => {
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
      await expect(slot(page, '2026-12-07-1')).toHaveAttribute('data-state', 'skipped');
      await expect(slot(page, '2026-12-07-2')).toHaveAttribute('data-state', 'done');
      await expect(card(page)).toHaveAttribute('data-slot', '2026-12-10-1');
    });
  });

  test('Scenario: finishing a half is saved as a commit', async ({ page, seed, github }) => {
    await test.step('Given a token is saved and nothing is done', async () => {
      await seed.token(TOKEN);
      await goto(page);
    });
    await test.step('When I finish the first half', async () => {
      await finishFirstHalfAfterOneRound(page);
    });
    await test.step('Then one commit on the branch records it', async () => {
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
      expect(github.commits()).toEqual([{ message: 'Done: Mon 7 Dec, half 1, in 00:00', done: ['2026-12-07-1'], skipped: [], blocks: BLOCKS, times: { '2026-12-07-1': 0 } }]);
    });
  });

  test('Scenario: unticking a circle is saved as a commit', async ({ page, seed, github }) => {
    await test.step('Given a token is saved and the branch has Mon 7 Dec done', async () => {
      await seed.token(TOKEN);
      github.has({ done: ['2026-12-07-1', '2026-12-07-2'], skipped: [], blocks: BLOCKS });
      await goto(page);
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
    });
    await test.step('When I tap the circle of Mon 7 Dec, half 2', async () => {
      await slot(page, '2026-12-07-2').click();
    });
    await test.step('Then a commit removes it', async () => {
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
      expect(github.commits()).toEqual([{ message: 'Undone: Mon 7 Dec, half 2', done: ['2026-12-07-1'], skipped: [], blocks: BLOCKS }]);
    });
  });

  test('Scenario: skipping a half is saved as a commit', async ({ page, seed, github }) => {
    await test.step('Given a token is saved and nothing is done', async () => {
      await seed.token(TOKEN);
      await goto(page);
    });
    await test.step('When I skip the first half', async () => {
      await page.getByTestId('skip-half').click();
    });
    await test.step('Then one commit records the skip', async () => {
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
      expect(github.commits()).toEqual([{ message: 'Skipped: Mon 7 Dec, half 1', done: [], skipped: ['2026-12-07-1'], blocks: BLOCKS }]);
    });
  });

  test('Scenario: undoing a skip is saved as a commit', async ({ page, seed, github }) => {
    await test.step('Given a token is saved and the branch has Mon 7 Dec, half 1 skipped', async () => {
      await seed.token(TOKEN);
      github.has({ done: [], skipped: ['2026-12-07-1'], blocks: BLOCKS });
      await goto(page);
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
    });
    await test.step('When I tap its circle', async () => {
      await slot(page, '2026-12-07-1').click();
    });
    await test.step('Then a commit removes the skip', async () => {
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
      expect(github.commits()).toEqual([{ message: 'Unskipped: Mon 7 Dec, half 1', done: [], skipped: [], blocks: BLOCKS }]);
    });
  });

  test('Scenario: a tick saved by another device meanwhile is kept', async ({ page, seed, github }) => {
    await test.step('Given a token is saved, and another device ticks Mon 7 Dec, half 2 just before my next save', async () => {
      await seed.token(TOKEN);
      await goto(page);
      github.anotherDeviceTicksBeforeNextWrite('2026-12-07-2');
    });
    await test.step('When I finish Mon 7 Dec, half 1', async () => {
      await finishFirstHalfAfterOneRound(page);
    });
    await test.step('Then the branch has both, and so does the tracker', async () => {
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
      expect(github.commits()).toEqual([{ message: 'Done: Mon 7 Dec, half 1, in 00:00', done: ['2026-12-07-1', '2026-12-07-2'], skipped: [], blocks: BLOCKS, times: { '2026-12-07-1': 0 } }]);
      await expect(slot(page, '2026-12-07-2')).toHaveAttribute('data-state', 'done');
      await next(page).click(); // past the summary
      await expect(card(page)).toHaveAttribute('data-slot', '2026-12-10-1');
    });
  });

  test('Scenario: ticks made on this device before the token are added to the branch', async ({ page, seed, github }) => {
    await test.step('Given this device has Mon 7 Dec, half 1 done and no token, and the branch has half 2', async () => {
      await seed.ticks(['2026-12-07-1']);
      github.has({ done: ['2026-12-07-2'], skipped: [], blocks: BLOCKS });
      await goto(page);
    });
    await test.step('When I save the token', async () => {
      await saveToken(page, TOKEN);
    });
    await test.step('Then the branch and the tracker have both', async () => {
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
      expect(github.commits()).toEqual([{ message: 'Done: Mon 7 Dec, half 1', done: ['2026-12-07-1', '2026-12-07-2'], skipped: [], blocks: BLOCKS }]);
      await expect(card(page)).toHaveAttribute('data-slot', '2026-12-10-1');
    });
  });

  test('Scenario: a change made offline waits, and Retry sends it', async ({ page, seed, github }) => {
    await test.step('Given a token is saved and the connection is down', async () => {
      await seed.token(TOKEN);
      await goto(page);
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
      github.goesOffline();
    });
    await test.step('When I finish a half', async () => {
      await finishFirstHalfAfterOneRound(page);
    });
    await test.step('Then the tick is on the tracker, and the page says it is waiting', async () => {
      await expect(slot(page, '2026-12-07-1')).toHaveAttribute('data-state', 'done');
      await expect(status(page)).toHaveAttribute('data-sync', 'unsynced');
      await expect(status(page)).toContainText('Not synced: 1 change waiting.');
    });
    await test.step('When the connection is back and I tap Retry', async () => {
      github.comesBack();
      await page.getByTestId('sync-retry').click();
    });
    await test.step('Then the change is committed', async () => {
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
      expect(github.commits()).toEqual([{ message: 'Done: Mon 7 Dec, half 1, in 00:00', done: ['2026-12-07-1'], skipped: [], blocks: BLOCKS, times: { '2026-12-07-1': 0 } }]);
    });
  });

  test('Scenario: a change still waiting is sent when the page opens again', async ({ page, seed, github }) => {
    await test.step('Given a half was finished while offline', async () => {
      await seed.token(TOKEN);
      await goto(page);
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
      github.goesOffline();
      await finishFirstHalfAfterOneRound(page);
      await expect(status(page)).toHaveAttribute('data-sync', 'unsynced');
    });
    await test.step('When the connection is back and I open the page again', async () => {
      github.comesBack();
      await page.reload();
    });
    await test.step('Then the change is committed', async () => {
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
      expect(github.commits()).toEqual([{ message: 'Done: Mon 7 Dec, half 1, in 00:00', done: ['2026-12-07-1'], skipped: [], blocks: BLOCKS, times: { '2026-12-07-1': 0 } }]);
    });
  });

  test('Scenario: a token GitHub refuses is asked for again, and nothing is lost', async ({ page, seed, github }) => {
    await test.step('Given an expired token is saved, and I finished a half', async () => {
      await seed.token('expired-token');
      await goto(page);
      await finishFirstHalfAfterOneRound(page);
    });
    await test.step('Then the page asks for a new token and keeps the tick', async () => {
      await expect(status(page)).toHaveAttribute('data-sync', 'rejected');
      await expect(status(page)).toContainText('GitHub didn\'t accept the token.');
      await expect(page.getByTestId('sync-token')).toBeVisible();
      await expect(slot(page, '2026-12-07-1')).toHaveAttribute('data-state', 'done');
    });
    await test.step('When I save a valid token', async () => {
      await page.getByTestId('sync-token').fill(TOKEN);
      await page.getByTestId('sync-save').click();
    });
    await test.step('Then the waiting change is committed', async () => {
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
      expect(github.commits()).toEqual([{ message: 'Done: Mon 7 Dec, half 1, in 00:00', done: ['2026-12-07-1'], skipped: [], blocks: BLOCKS, times: { '2026-12-07-1': 0 } }]);
    });
  });

  test('Scenario: moving through a half sends nothing', async ({ page, seed, github }) => {
    await test.step('Given a token is saved and the page has loaded the branch', async () => {
      await seed.token(TOKEN);
      await goto(page);
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
    });
    await test.step('When I go to the first exercise', async () => {
      await next(page).click();
      await next(page).click();
      await expect(card(page)).toHaveAttribute('data-step', 'exercise');
    });
    await test.step('Then the only request was reading the branch', async () => {
      expect(github.requests()).toEqual(['GET /repos/roumail/desk-snacks/contents/progress.json']);
    });
  });

  test('Scenario: ticks saved before halves had dates are moved to their dates, in one commit', async ({ page, seed, github }) => {
    await test.step('Given a token is saved, the branch still has week-day-half ticks and no blocks, and it is Thu 10 Dec', async () => {
      await today(page, '2026-12-10');
      await seed.token(TOKEN);
      github.has({ done: ['0-0-1', '0-0-2'], skipped: ['0-1-1'] });
    });
    await test.step('When I open the page', async () => {
      await goto(page);
    });
    await test.step('Then they become Mon 7 Dec and Thu 10 Dec, in the first block', async () => {
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
      expect(github.commits()).toEqual([{
        message: 'Ticks moved to their dates', done: ['2026-12-07-1', '2026-12-07-2'], skipped: ['2026-12-10-1'], blocks: BLOCKS,
      }]);
      await expect(slot(page, '2026-12-10-1')).toHaveAttribute('data-state', 'skipped');
      await expect(card(page)).toHaveAttribute('data-slot', '2026-12-10-2');
    });
  });

  test('Scenario: ticks on this device from before dates are moved to their dates', async ({ page, seed }) => {
    await test.step('Given this device has the week-day-half tick 0-0-1 and no token', async () => {
      await seed.ticks(['0-0-1']);
    });
    await test.step('When I open the page', async () => {
      await goto(page);
    });
    await test.step('Then Mon 7 Dec, half 1 is done', async () => {
      await expect(slot(page, '2026-12-07-1')).toHaveAttribute('data-state', 'done');
      await expect(card(page)).toHaveAttribute('data-slot', '2026-12-07-2');
    });
  });
});
