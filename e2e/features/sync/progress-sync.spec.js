// Feature: with a token, every tick is a commit on the progress branch, so all
// devices show the same tracker. The place inside a half stays on the device.
import { test, expect, goto, card, slot, next, TOKEN } from '../../support.js';

const status = (page) => page.getByTestId('sync-status');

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
  test('Scenario: without a token, ticks stay on this device', async ({ page, github }) => {
    await test.step('Given no token is saved', async () => {
      await goto(page);
    });
    await test.step('When I finish a half', async () => {
      await finishFirstHalfAfterOneRound(page);
    });
    await test.step('Then the page says so and nothing is sent to GitHub', async () => {
      await expect(status(page)).toHaveAttribute('data-sync', 'off');
      await expect(status(page)).toContainText('Ticks are saved on this device only.');
      await expect(page.getByTestId('sync-connect')).toHaveText('Sync across devices');
      expect(github.requests()).toEqual([]);
    });
  });

  test('Scenario: on a new device, saving the token brings the progress back', async ({ page, github }) => {
    await test.step('Given Week 1 Mon is done on the progress branch, and this device has nothing', async () => {
      github.has(['0-0-1', '0-0-2']);
      await goto(page);
    });
    await test.step('When I save the token', async () => {
      await saveToken(page, TOKEN);
    });
    await test.step('Then the tracker shows Week 1 Mon done and the card is at Week 1 Thu', async () => {
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
      await expect(status(page)).toContainText('Synced with GitHub.');
      await expect(slot(page, '0-0-2')).toHaveAttribute('aria-pressed', 'true');
      await expect(card(page)).toHaveAttribute('data-slot', '0-1-1');
      expect(github.commits()).toEqual([]);
    });
  });

  test('Scenario: progress done on another device shows when the page opens', async ({ page, seed, github }) => {
    await test.step('Given a token is saved, and the branch has Week 1 Mon, half 1 skipped and half 2 done', async () => {
      await seed.token(TOKEN);
      github.has(['0-0-2'], ['0-0-1']);
    });
    await test.step('When I open the page', async () => {
      await goto(page);
    });
    await test.step('Then the tracker shows both, and the card is at Week 1 Thu', async () => {
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
      await expect(slot(page, '0-0-1')).toHaveAttribute('data-skipped', 'true');
      await expect(slot(page, '0-0-2')).toHaveAttribute('aria-pressed', 'true');
      await expect(card(page)).toHaveAttribute('data-slot', '0-1-1');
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
      expect(github.commits()).toEqual([{ message: 'Done: Week 1 Mon, half 1', done: ['0-0-1'], skipped: [] }]);
    });
  });

  test('Scenario: unticking a circle is saved as a commit', async ({ page, seed, github }) => {
    await test.step('Given a token is saved and the branch has Week 1 Mon done', async () => {
      await seed.token(TOKEN);
      github.has(['0-0-1', '0-0-2']);
      await goto(page);
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
    });
    await test.step('When I tap the circle of Week 1 Mon, half 2', async () => {
      await slot(page, '0-0-2').click();
    });
    await test.step('Then a commit removes it', async () => {
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
      expect(github.commits()).toEqual([{ message: 'Undone: Week 1 Mon, half 2', done: ['0-0-1'], skipped: [] }]);
    });
  });

  test('Scenario: clearing the tracker is saved as a commit', async ({ page, seed, github }) => {
    await test.step('Given a token is saved and the branch has Week 1 Mon done', async () => {
      await seed.token(TOKEN);
      github.has(['0-0-1', '0-0-2']);
      await goto(page);
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
    });
    await test.step('When I clear the tracker', async () => {
      await page.getByTestId('clear-tracker').click();
      await page.getByTestId('clear-tracker').click();
    });
    await test.step('Then a commit empties the list', async () => {
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
      expect(github.commits()).toEqual([{ message: 'Clear tracker', done: [], skipped: [] }]);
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
      expect(github.commits()).toEqual([{ message: 'Skipped: Week 1 Mon, half 1', done: [], skipped: ['0-0-1'] }]);
    });
  });

  test('Scenario: undoing a skip is saved as a commit', async ({ page, seed, github }) => {
    await test.step('Given a token is saved and the branch has Week 1 Mon, half 1 skipped', async () => {
      await seed.token(TOKEN);
      github.has([], ['0-0-1']);
      await goto(page);
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
    });
    await test.step('When I tap its circle', async () => {
      await slot(page, '0-0-1').click();
    });
    await test.step('Then a commit removes the skip', async () => {
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
      expect(github.commits()).toEqual([{ message: 'Unskipped: Week 1 Mon, half 1', done: [], skipped: [] }]);
    });
  });

  test('Scenario: a tick saved by another device meanwhile is kept', async ({ page, seed, github }) => {
    await test.step('Given a token is saved, and another device ticks Week 1 Mon, half 2 just before my next save', async () => {
      await seed.token(TOKEN);
      await goto(page);
      github.anotherDeviceTicksBeforeNextWrite('0-0-2');
    });
    await test.step('When I finish Week 1 Mon, half 1', async () => {
      await finishFirstHalfAfterOneRound(page);
    });
    await test.step('Then the branch has both, and so does the tracker', async () => {
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
      expect(github.commits()).toEqual([{ message: 'Done: Week 1 Mon, half 1', done: ['0-0-1', '0-0-2'], skipped: [] }]);
      await expect(slot(page, '0-0-2')).toHaveAttribute('aria-pressed', 'true');
      await expect(card(page)).toHaveAttribute('data-slot', '0-1-1');
    });
  });

  test('Scenario: ticks made on this device before the token are added to the branch', async ({ page, seed, github }) => {
    await test.step('Given this device has Week 1 Mon, half 1 done and no token, and the branch has Week 1 Mon, half 2', async () => {
      await seed.ticks(['0-0-1']);
      github.has(['0-0-2']);
      await goto(page);
    });
    await test.step('When I save the token', async () => {
      await saveToken(page, TOKEN);
    });
    await test.step('Then the branch and the tracker have both', async () => {
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
      expect(github.commits()).toEqual([{ message: 'Done: Week 1 Mon, half 1', done: ['0-0-1', '0-0-2'], skipped: [] }]);
      await expect(card(page)).toHaveAttribute('data-slot', '0-1-1');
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
      await expect(slot(page, '0-0-1')).toHaveAttribute('aria-pressed', 'true');
      await expect(status(page)).toHaveAttribute('data-sync', 'unsynced');
      await expect(status(page)).toContainText('Not synced: 1 change waiting.');
    });
    await test.step('When the connection is back and I tap Retry', async () => {
      github.comesBack();
      await page.getByTestId('sync-retry').click();
    });
    await test.step('Then the change is committed', async () => {
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
      expect(github.commits()).toEqual([{ message: 'Done: Week 1 Mon, half 1', done: ['0-0-1'], skipped: [] }]);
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
      expect(github.commits()).toEqual([{ message: 'Done: Week 1 Mon, half 1', done: ['0-0-1'], skipped: [] }]);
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
      await expect(slot(page, '0-0-1')).toHaveAttribute('aria-pressed', 'true');
    });
    await test.step('When I save a valid token', async () => {
      await page.getByTestId('sync-token').fill(TOKEN);
      await page.getByTestId('sync-save').click();
    });
    await test.step('Then the waiting change is committed', async () => {
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
      expect(github.commits()).toEqual([{ message: 'Done: Week 1 Mon, half 1', done: ['0-0-1'], skipped: [] }]);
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
});
