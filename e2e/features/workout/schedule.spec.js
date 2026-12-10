// Feature: every half has a date. A block is 4 weeks of the chosen workout days
// from its start date (settings.spec.js); its workouts alternate A and B. A half
// not done or skipped by the end of its day is missed, and owed until the block
// ends (make-ups.spec.js).
import { test, expect, goto, card, slot, today } from '../../support.js';

const BLOCK_1 = ['07', '10', '11', '14', '17', '18', '21', '24', '25', '28', '31'].map((d) => `2026-12-${d}`).concat('2027-01-01')
  .flatMap((d) => [`${d}-1`, `${d}-2`]);

test.describe('Feature: Schedule', () => {
  test('Scenario: the card shows today’s first half, dated', async ({ page }) => {
    await test.step('Given it is Mon 7 Dec, the first day of the block', async () => {
      await today(page, '2026-12-07');
    });
    await test.step('When I open the page', async () => {
      await goto(page);
    });
    await test.step('Then the card shows Workout A, half 1, for Mon 7 Dec', async () => {
      await expect(card(page)).toHaveAttribute('data-slot', '2026-12-07-1');
      await expect(card(page)).toContainText('Week 1 · Mon 7 Dec · morning');
      await expect(card(page)).toContainText('Workout A · Half 1');
    });
  });

  test('Scenario: workouts alternate A and B across the workout days', async ({ page }) => {
    await test.step('When I open the page on Mon 7 Dec', async () => {
      await today(page, '2026-12-07');
      await goto(page);
    });
    await test.step('Then the first days are A, B, A, then B on Mon 14 Dec', async () => {
      for (const [date, workout] of [['2026-12-07', 'A'], ['2026-12-10', 'B'], ['2026-12-11', 'A'], ['2026-12-14', 'B']]) {
        await expect(page.getByTestId(`tracker-workout-${date}`)).toHaveText(workout);
      }
    });
  });

  test('Scenario: a half not done by the end of its day is missed, and the card moves on', async ({ page }) => {
    await test.step('Given nothing was done on Mon 7 Dec, and it is now Thu 10 Dec', async () => {
      await today(page, '2026-12-10');
    });
    await test.step('When I open the page', async () => {
      await goto(page);
    });
    await test.step('Then both halves of Mon 7 Dec are missed and the card shows Thu 10 Dec', async () => {
      await expect(slot(page, '2026-12-07-1')).toHaveAttribute('data-state', 'missed');
      await expect(slot(page, '2026-12-07-2')).toHaveAttribute('data-state', 'missed');
      await expect(card(page)).toHaveAttribute('data-slot', '2026-12-10-1');
      await expect(card(page)).toContainText('Workout B · Half 1');
    });
  });

  test('Scenario: a missed half I did after all can be ticked', async ({ page }) => {
    await test.step('Given it is Thu 10 Dec and Mon 7 Dec, half 1 is missed', async () => {
      await today(page, '2026-12-10');
      await goto(page);
      await expect(slot(page, '2026-12-07-1')).toHaveAttribute('data-state', 'missed');
    });
    await test.step('When I tap its circle', async () => {
      await slot(page, '2026-12-07-1').click();
    });
    await test.step('Then it is done, and the card stays on Thu 10 Dec', async () => {
      await expect(slot(page, '2026-12-07-1')).toHaveAttribute('data-state', 'done');
      await expect(card(page)).toHaveAttribute('data-slot', '2026-12-10-1');
    });
  });

  test('Scenario: after the 4 weeks the card offers a new block, and the old one stays in the history', async ({ page, seed }) => {
    await test.step('Given every half of the block is done, and it is Mon 4 Jan', async () => {
      await today(page, '2027-01-04');
      await seed.ticks(BLOCK_1);
      await goto(page);
    });
    await test.step('Then the card says the 4 weeks are complete', async () => {
      await expect(card(page)).toHaveAttribute('data-step', 'block-done');
      await expect(card(page)).toContainText('4 weeks complete');
      await expect(page.getByTestId('new-block')).toHaveText('Start a new block');
    });
    await test.step('When I start a new block', async () => {
      await page.getByTestId('new-block').click();
    });
    await test.step('Then the block starts today, on the same workout days', async () => {
      await expect(card(page)).toHaveAttribute('data-slot', '2027-01-04-1');
      await expect(page.getByTestId('tracker-week').first()).toHaveText(/^Week 1\s*4 Jan$/);
      await expect(page.getByTestId('tracker-count')).toHaveText('0 of 24 halves done');
    });
    await test.step('And the dashboard still has December', async () => {
      await page.getByTestId('open-dashboard').click();
      await expect(page.getByTestId('week-2026-12-07')).toHaveText(/6 of 6 halves done/);
    });
  });
});
