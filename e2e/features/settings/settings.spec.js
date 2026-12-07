// Feature: Settings — the workout days and the start date of the current block.
// With a token they are synced like ticks (progress.json's blocks).
import { test, expect, goto, card, today, TOKEN, FIRST_BLOCK } from '../../support.js';

const status = (page) => page.getByTestId('sync-status');
const day = (page, name) => page.getByTestId(`weekday-${name}`);

test.describe('Feature: Settings', () => {
  test.fixme('Scenario: settings show the current workout days and start date', async ({ page }) => {
    await test.step('Given it is Mon 7 Dec, in the first block', async () => {
      await today(page, '2026-12-07');
      await goto(page);
    });
    await test.step('When I open settings', async () => {
      await page.getByTestId('open-settings').click();
    });
    await test.step('Then Mon, Thu and Fri are ticked, and the block starts on 7 Dec', async () => {
      await expect(page.getByTestId('settings')).toBeVisible();
      for (const d of ['Mon', 'Thu', 'Fri']) await expect(day(page, d)).toBeChecked();
      for (const d of ['Tue', 'Wed', 'Sat', 'Sun']) await expect(day(page, d)).not.toBeChecked();
      await expect(page.getByTestId('start-date')).toHaveValue('2026-12-07');
    });
  });

  test.fixme('Scenario: new workout days and start date reshape the plan', async ({ page }) => {
    await test.step('Given it is Tue 8 Dec and settings are open', async () => {
      await today(page, '2026-12-08');
      await goto(page);
      await page.getByTestId('open-settings').click();
    });
    await test.step('When I choose Tue and Sat from 8 Dec and save', async () => {
      for (const d of ['Mon', 'Thu', 'Fri']) await day(page, d).uncheck();
      for (const d of ['Tue', 'Sat']) await day(page, d).check();
      await page.getByTestId('start-date').fill('2026-12-08');
      await page.getByTestId('save-settings').click();
    });
    await test.step('Then the plan has Tue and Sat columns and today’s first half', async () => {
      await expect(page.getByTestId('tracker-day')).toHaveText(['Tue', 'Sat']);
      await expect(page.getByTestId('tracker-count')).toHaveText('0 of 16 halves done');
      await expect(card(page)).toHaveAttribute('data-slot', '2026-12-08-1');
    });
  });

  test.fixme('Scenario: at least one workout day is needed', async ({ page }) => {
    await test.step('Given settings are open', async () => {
      await today(page, '2026-12-07');
      await goto(page);
      await page.getByTestId('open-settings').click();
    });
    await test.step('When I untick every day and save', async () => {
      for (const d of ['Mon', 'Thu', 'Fri']) await day(page, d).uncheck();
      await page.getByTestId('save-settings').click();
    });
    await test.step('Then settings stay open and say why', async () => {
      await expect(page.getByTestId('settings-error')).toHaveText('Pick at least one workout day.');
      await expect(page.getByTestId('settings')).toBeVisible();
    });
  });

  test.fixme('Scenario: going back leaves the settings unchanged', async ({ page }) => {
    await test.step('Given I unticked Thu in settings, without saving', async () => {
      await today(page, '2026-12-07');
      await goto(page);
      await page.getByTestId('open-settings').click();
      await day(page, 'Thu').uncheck();
    });
    await test.step('When I go back to the plan', async () => {
      await page.getByTestId('back-to-plan').click();
    });
    await test.step('Then Thu is still a workout day', async () => {
      await expect(page.getByTestId('tracker-day')).toHaveText(['Mon', 'Thu', 'Fri']);
    });
  });

  test.fixme('Scenario: saved settings are a commit on the progress branch', async ({ page, seed, github }) => {
    await test.step('Given a token is saved and it is Tue 8 Dec', async () => {
      await today(page, '2026-12-08');
      await seed.token(TOKEN);
      await goto(page);
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
    });
    await test.step('When I save Tue and Sat from 8 Dec', async () => {
      await page.getByTestId('open-settings').click();
      for (const d of ['Mon', 'Thu', 'Fri']) await day(page, d).uncheck();
      for (const d of ['Tue', 'Sat']) await day(page, d).check();
      await page.getByTestId('start-date').fill('2026-12-08');
      await page.getByTestId('save-settings').click();
    });
    await test.step('Then one commit replaces the current block', async () => {
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
      expect(github.commits()).toEqual([{
        message: 'Settings: Tue, Sat from 8 Dec 2026', done: [], skipped: [], blocks: [{ start: '2026-12-08', days: ['Tue', 'Sat'] }],
      }]);
    });
  });

  test.fixme('Scenario: settings saved on another device show when the page opens', async ({ page, seed, github }) => {
    await test.step('Given a token is saved, and the branch has Tue and Sat from 8 Dec', async () => {
      await today(page, '2026-12-08');
      await seed.token(TOKEN);
      github.has({ done: [], skipped: [], blocks: [{ start: '2026-12-08', days: ['Tue', 'Sat'] }] });
    });
    await test.step('When I open the page', async () => {
      await goto(page);
    });
    await test.step('Then the plan has Tue and Sat columns', async () => {
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
      await expect(page.getByTestId('tracker-day')).toHaveText(['Tue', 'Sat']);
    });
  });

  test.fixme('Scenario: a new block is a commit that keeps the earlier one', async ({ page, seed, github }) => {
    await test.step('Given a token is saved, the first block is over, and it is Mon 4 Jan', async () => {
      await today(page, '2027-01-04');
      await seed.token(TOKEN);
      await goto(page);
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
    });
    await test.step('When I start a new block', async () => {
      await page.getByTestId('new-block').click();
    });
    await test.step('Then one commit adds it after the first', async () => {
      await expect(status(page)).toHaveAttribute('data-sync', 'synced');
      expect(github.commits()).toEqual([{
        message: 'New block from 4 Jan 2027', done: [], skipped: [], blocks: [FIRST_BLOCK, { start: '2027-01-04', days: ['Mon', 'Thu', 'Fri'] }],
      }]);
    });
  });
});
