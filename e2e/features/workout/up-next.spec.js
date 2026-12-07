// Feature: the Up next card walks through the first half not done, one step at a time.
import { test, expect, goto, card, slot, next } from '../../support.js';

const WEEK_1 = ['0-0-1', '0-0-2', '0-1-1', '0-1-2', '0-2-1', '0-2-2'];

test.describe('Feature: Up next', () => {
  test.fixme('Scenario: the card opens on the start screen of the first half not done', async ({ page, seed }) => {
    await test.step('Given the first half of Week 1 Mon is done', async () => {
      await seed.ticks(['0-0-1']);
    });
    await test.step('When I open the page', async () => {
      await goto(page);
    });
    await test.step('Then the card shows the second half of Workout A on its start screen', async () => {
      await expect(card(page)).toHaveAttribute('data-slot', '0-0-2');
      await expect(card(page)).toHaveAttribute('data-step', 'intro');
      await expect(card(page)).toContainText('Week 1 · Mon · afternoon');
      await expect(card(page)).toContainText('Workout A · Half 2');
      await expect(card(page)).toContainText('✓ Half 1 done. This is the second half.');
      await expect(card(page)).toContainText('legs + core · 1–2 rounds');
      await expect(card(page).getByRole('listitem')).toHaveText([/^Half lunge\s*5–8 each leg$/, /^Back press \+ small curl\s*8–10$/]);
    });
  });

  test.fixme('Scenario: a half in Week 1 can end after one round', async ({ page }) => {
    await test.step('Given nothing is done', async () => {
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
      await expect(slot(page, '0-0-1')).toHaveAttribute('aria-pressed', 'true');
      await expect(page.getByTestId('tracker-count')).toHaveText('1 of 24 halves done');
      await expect(card(page)).toHaveAttribute('data-slot', '0-0-2');
      await expect(card(page)).toHaveAttribute('data-step', 'intro');
    });
  });

  test.fixme('Scenario: the optional round 2 in Week 1', async ({ page, seed }) => {
    await test.step('Given I am resting after round 1 of the first half', async () => {
      await seed.place('0-0-1', 4);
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
    await test.step('Given Week 1 is done', async () => {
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
    await test.step('Given I cooled down after round 1 in Week 1', async () => {
      await seed.place('0-0-1', 4);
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

  test.fixme('Scenario: after all 24 halves the card offers to start again', async ({ page, seed }) => {
    await test.step('Given all 24 halves are done', async () => {
      const all = [0, 1, 2, 3].flatMap((w) => [0, 1, 2].flatMap((d) => [`${w}-${d}-1`, `${w}-${d}-2`]));
      await seed.ticks(all);
      await goto(page);
    });
    await test.step('Then the card says the 4 weeks are complete', async () => {
      await expect(card(page)).toHaveAttribute('data-step', 'all-done');
      await expect(card(page)).toContainText('4 weeks complete');
      await expect(card(page)).toContainText('Repeat the 4 weeks using each exercise\'s next step.');
    });
    await test.step('When I tap "Clear the tracker and start again"', async () => {
      await page.getByTestId('start-again').click();
    });
    await test.step('Then the tracker is empty and the card is back at Week 1 Mon', async () => {
      await expect(page.getByTestId('tracker-count')).toHaveText('0 of 24 halves done');
      await expect(card(page)).toHaveAttribute('data-slot', '0-0-1');
    });
  });
});
