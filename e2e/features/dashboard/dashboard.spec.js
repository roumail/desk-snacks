// Feature: Dashboard — the workouts I did: a streak, a calendar of days and
// weekly totals, over every block so far.
import { test, expect, goto, today, FIRST_BLOCK } from '../../support.js';

const open = async (page) => {
  await goto(page);
  await page.getByTestId('open-dashboard').click();
  await expect(page.getByTestId('dashboard')).toBeVisible();
};

test.describe('Feature: Dashboard', () => {
  test.fixme('Scenario: the streak counts workout days in a row with both halves done', async ({ page, seed }) => {
    await test.step('Given Mon 7, Thu 10 and Fri 11 Dec are fully done, and it is Mon 14 Dec', async () => {
      await today(page, '2026-12-14');
      await seed.ticks(['2026-12-07-1', '2026-12-07-2', '2026-12-10-1', '2026-12-10-2', '2026-12-11-1', '2026-12-11-2']);
    });
    await test.step('When I open the dashboard', async () => {
      await open(page);
    });
    await test.step('Then the streak is 3, and today, still to do, doesn’t break it', async () => {
      await expect(page.getByTestId('streak')).toHaveText('3 workout days in a row');
    });
  });

  test.fixme('Scenario: a skipped or missed half ends the streak', async ({ page, seed }) => {
    await test.step('Given Mon 7 and Fri 11 Dec are fully done, Thu 10 Dec has a skipped half, and it is Mon 14 Dec', async () => {
      await today(page, '2026-12-14');
      await seed.ticks(['2026-12-07-1', '2026-12-07-2', '2026-12-10-1', '2026-12-11-1', '2026-12-11-2']);
      await seed.skips(['2026-12-10-2']);
    });
    await test.step('When I open the dashboard', async () => {
      await open(page);
    });
    await test.step('Then the streak is 1: Fri 11 Dec', async () => {
      await expect(page.getByTestId('streak')).toHaveText('1 workout day in a row');
    });
  });

  test.fixme('Scenario: the calendar shows each workout day’s halves', async ({ page, seed }) => {
    await test.step('Given on Mon 7 Dec both halves were done, Thu 10 Dec nothing, Fri 11 Dec one done and one skipped; it is Mon 14 Dec', async () => {
      await today(page, '2026-12-14');
      await seed.ticks(['2026-12-07-1', '2026-12-07-2', '2026-12-11-1']);
      await seed.skips(['2026-12-11-2']);
    });
    await test.step('When I open the dashboard', async () => {
      await open(page);
    });
    await test.step('Then December shows done, missed, skipped and still-to-do halves, and rest days blank', async () => {
      await expect(page.getByTestId('calendar-month')).toHaveText('December 2026');
      await expect(page.getByTestId('day-2026-12-07')).toHaveAttribute('data-halves', 'done done');
      await expect(page.getByTestId('day-2026-12-10')).toHaveAttribute('data-halves', 'missed missed');
      await expect(page.getByTestId('day-2026-12-11')).toHaveAttribute('data-halves', 'done skipped');
      await expect(page.getByTestId('day-2026-12-14')).toHaveAttribute('data-halves', 'upcoming upcoming');
      await expect(page.getByTestId('day-2026-12-08')).not.toHaveAttribute('data-halves', /./);
    });
  });

  test.fixme('Scenario: the calendar moves between months', async ({ page }) => {
    await test.step('Given the dashboard is open on Mon 14 Dec', async () => {
      await today(page, '2026-12-14');
      await open(page);
    });
    await test.step('When I go to the next month, then back twice', async () => {
      await page.getByTestId('month-next').click();
      await expect(page.getByTestId('calendar-month')).toHaveText('January 2027');
      await page.getByTestId('month-prev').click();
      await page.getByTestId('month-prev').click();
    });
    await test.step('Then it shows November 2026', async () => {
      await expect(page.getByTestId('calendar-month')).toHaveText('November 2026');
    });
  });

  test.fixme('Scenario: weekly totals count the halves done of those planned, up to this week', async ({ page, seed }) => {
    await test.step('Given four halves were done in the first week, and it is Mon 14 Dec', async () => {
      await today(page, '2026-12-14');
      await seed.ticks(['2026-12-07-1', '2026-12-07-2', '2026-12-11-1', '2026-12-11-2']);
    });
    await test.step('When I open the dashboard', async () => {
      await open(page);
    });
    await test.step('Then the first week has 4 of 6, this week 0 of 6, and no later weeks are shown', async () => {
      await expect(page.getByTestId('week-2026-12-07')).toHaveText(/4 of 6 halves done/);
      await expect(page.getByTestId('week-2026-12-14')).toHaveText(/0 of 6 halves done/);
      await expect(page.getByTestId('week-2026-12-21')).toHaveCount(0);
    });
  });

  test.fixme('Scenario: earlier blocks stay in the history', async ({ page, seed }) => {
    await test.step('Given a second block started on Mon 4 Jan, after a December with ticks, and it is Tue 5 Jan', async () => {
      await today(page, '2027-01-05');
      await seed.blocks([FIRST_BLOCK, { start: '2027-01-04', days: ['Mon', 'Thu', 'Fri'] }]);
      await seed.ticks(['2026-12-07-1', '2026-12-07-2', '2027-01-04-1']);
    });
    await test.step('When I open the dashboard and go back a month', async () => {
      await open(page);
      await page.getByTestId('month-prev').click();
    });
    await test.step('Then December and its weeks are still there', async () => {
      await expect(page.getByTestId('day-2026-12-07')).toHaveAttribute('data-halves', 'done done');
      await expect(page.getByTestId('week-2026-12-07')).toHaveText(/2 of 6 halves done/);
      await expect(page.getByTestId('week-2027-01-04')).toHaveText(/1 of 6 halves done/);
    });
  });

  test.fixme('Scenario: going back returns to the plan', async ({ page }) => {
    await test.step('Given the dashboard is open', async () => {
      await today(page, '2026-12-07');
      await open(page);
    });
    await test.step('When I go back', async () => {
      await page.getByTestId('back-to-plan').click();
    });
    await test.step('Then the plan is shown', async () => {
      await expect(page.getByTestId('up-next')).toBeVisible();
    });
  });
});
