// Feature: the Up next card walks through the first half that is neither done,
// skipped nor missed, one step at a time. Halves have dates (schedule.spec.js).
import { test, expect, goto, card, slot, next, today } from '../../support.js';

const WEEK_1 = ['2026-12-07-1', '2026-12-07-2', '2026-12-10-1', '2026-12-10-2', '2026-12-11-1', '2026-12-11-2'];

test.describe('Feature: Up next', () => {
  test.fixme('Scenario: the card opens on the start screen of the first half not done', async ({ page, seed }) => {
    await test.step('Given it is Mon 7 Dec and its first half is done', async () => {
      await today(page, '2026-12-07');
      await seed.ticks(['2026-12-07-1']);
    });
    await test.step('When I open the page', async () => {
      await goto(page);
    });
    await test.step('Then the card shows the second half of Workout A on its start screen', async () => {
      await expect(card(page)).toHaveAttribute('data-slot', '2026-12-07-2');
      await expect(card(page)).toHaveAttribute('data-step', 'intro');
      await expect(card(page)).toContainText('Week 1 · Mon 7 Dec · afternoon');
      await expect(card(page)).toContainText('Workout A · Half 2');
      await expect(card(page)).toContainText('✓ Half 1 done. This is the second half.');
      await expect(card(page)).toContainText('legs + core · 1–2 rounds');
      await expect(card(page).getByRole('listitem')).toHaveText([/^Half lunge\s*5–8 each leg$/, /^Back press \+ small curl\s*8–10$/]);
    });
  });

  test.fixme('Scenario: a half in Week 1 can end after one round', async ({ page }) => {
    await test.step('Given it is Mon 7 Dec and nothing is done', async () => {
      await today(page, '2026-12-07');
      await goto(page);
    });
    await test.step('When I go through the warm-up and round 1', async () => {
      await next(page).click();
      await expect(card(page)).toHaveAttribute('data-step', 'warm');
      await expect(card(page)).toContainText('20 arm circles each way');
      await next(page).click();
      await expect(card(page)).toHaveAttribute('data-step', 'exercise');
      await expect(card(page)).toContainText('Round 1 · exercise 1 of 2');
      await expect(card(page)).toContainText('Dumbbell row, 5 kg');
      await expect(card(page)).toContainText('8–10 each arm');
      await next(page).click();
      await expect(card(page)).toContainText('Downward dog');
      await next(page).click();
    });
    await test.step('Then I can rest and start round 2, or cool down', async () => {
      await expect(card(page)).toHaveAttribute('data-step', 'choice');
      await expect(card(page)).toContainText('Rest 30–60 s');
      await expect(next(page)).toHaveText('Start round 2');
      await expect(page.getByTestId('step-cool-down')).toHaveText('Cool down');
    });
    await test.step('When I cool down and finish the half', async () => {
      await page.getByTestId('step-cool-down').click();
      await expect(card(page)).toHaveAttribute('data-step', 'cool');
      await page.getByTestId('finish-half').click();
    });
    await test.step('Then the tracker ticks it and the card moves to the second half', async () => {
      await expect(slot(page, '2026-12-07-1')).toHaveAttribute('data-state', 'done');
      await expect(page.getByTestId('tracker-count')).toHaveText('1 of 24 halves done');
      await expect(card(page)).toHaveAttribute('data-slot', '2026-12-07-2');
      await expect(card(page)).toHaveAttribute('data-step', 'intro');
    });
  });

  test.fixme('Scenario: the optional round 2 in Week 1', async ({ page, seed }) => {
    await test.step('Given I am resting after round 1 of Mon 7 Dec, half 1', async () => {
      await today(page, '2026-12-07');
      await seed.place('2026-12-07-1', 4);
      await goto(page);
      await expect(card(page)).toHaveAttribute('data-step', 'choice');
    });
    await test.step('When I start round 2', async () => {
      await next(page).click();
    });
    await test.step('Then round 2 starts with the first exercise', async () => {
      await expect(card(page)).toHaveAttribute('data-step', 'exercise');
      await expect(card(page)).toContainText('Round 2 · exercise 1 of 2');
      await expect(card(page)).toContainText('Dumbbell row, 5 kg');
    });
  });

  test.fixme('Scenario: in Week 2 both rounds are done, so the rest has no cool-down choice', async ({ page, seed }) => {
    await test.step('Given it is Mon 14 Dec and Week 1 is done', async () => {
      await today(page, '2026-12-14');
      await seed.ticks(WEEK_1);
      await goto(page);
      await expect(card(page)).toContainText('Workout B · Half 1');
    });
    await test.step('When I finish round 1', async () => {
      await next(page).click();
      await next(page).click();
      await expect(card(page)).toContainText('Wall push-up');
      await next(page).click();
      await expect(card(page)).toContainText('Glute bridge');
      await next(page).click();
    });
    await test.step('Then the rest leads only to round 2', async () => {
      await expect(card(page)).toHaveAttribute('data-step', 'rest');
      await expect(next(page)).toHaveText('Start round 2');
      await expect(page.getByTestId('step-cool-down')).toHaveCount(0);
    });
  });

  test.fixme('Scenario: Back from the cool-down returns to the last exercise done', async ({ page, seed }) => {
    await test.step('Given I cooled down after round 1 on Mon 7 Dec', async () => {
      await today(page, '2026-12-07');
      await seed.place('2026-12-07-1', 4);
      await goto(page);
      await page.getByTestId('step-cool-down').click();
    });
    await test.step('When I tap Back', async () => {
      await page.getByTestId('step-back').click();
    });
    await test.step('Then round 1’s last exercise is shown', async () => {
      await expect(card(page)).toHaveAttribute('data-step', 'exercise');
      await expect(card(page)).toContainText('Round 1 · exercise 2 of 2');
    });
  });

  test.fixme('Scenario: my place in a half is kept when the page is opened again', async ({ page }) => {
    await test.step('Given I am at the first exercise of a half', async () => {
      await today(page, '2026-12-07');
      await goto(page);
      await next(page).click();
      await next(page).click();
      await expect(card(page)).toContainText('Round 1 · exercise 1 of 2');
    });
    await test.step('When I open the page again', async () => {
      await page.reload();
    });
    await test.step('Then the card is at the same step', async () => {
      await expect(card(page)).toHaveAttribute('data-step', 'exercise');
      await expect(card(page)).toContainText('Round 1 · exercise 1 of 2');
    });
  });
});
