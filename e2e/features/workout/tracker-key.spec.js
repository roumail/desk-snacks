// Feature: the tracker explains itself, and colours mean one thing. Green means
// done, on the tracker, the card and the dashboard; the letter alone says which workout it is, in a plain colour, so no colour
// has two meanings and red never marks something done. Missed stays grey: it is
// still owed, not an error. A key under the tracker shows every kind of circle.
import { test, expect, goto, card, next, slot, today } from '../../support.js';

const GREEN = 'rgb(29, 107, 87)'; // --grn on a light page

const key = (page, name) => page.getByTestId(`key-${name}`);
const letter = (page, date) => page.getByTestId(`tracker-workout-${date}`);

// What tells one kind of circle from another.
const look = (circle) => circle.evaluate((el) => {
  const s = getComputedStyle(el);
  return [s.backgroundColor, s.backgroundImage, s.borderTopStyle, s.borderTopColor, s.borderTopWidth, s.textDecorationLine].join(' | ');
});

test.describe('Feature: Tracker key and colours', () => {
  test.fixme('Scenario: done is the same green for both workouts', async ({ page, seed }) => {
    await test.step('Given Mon 7 Dec (Workout A) and Thu 10 Dec (Workout B) are done, and it is Fri 11 Dec', async () => {
      await today(page, '2026-12-11');
      await seed.ticks(['2026-12-07-1', '2026-12-07-2', '2026-12-10-1', '2026-12-10-2']);
    });
    await test.step('When I open the page', async () => {
      await goto(page);
    });
    await test.step('Then their circles are green', async () => {
      await expect(slot(page, '2026-12-07-1')).toHaveCSS('background-color', GREEN);
      await expect(slot(page, '2026-12-10-1')).toHaveCSS('background-color', GREEN);
    });
  });

  test.fixme('Scenario: the letters say which workout it is, in one plain colour', async ({ page }) => {
    await test.step('Given it is Mon 7 Dec', async () => {
      await today(page, '2026-12-07');
    });
    await test.step('When I open the page', async () => {
      await goto(page);
    });
    await test.step('Then A and B have the same colours, and neither is the green of done', async () => {
      await expect(letter(page, '2026-12-10')).toHaveText('B');
      await expect(letter(page, '2026-12-11')).toHaveText('A');
      const colours = (el) => { const s = getComputedStyle(el); return [s.color, s.backgroundColor]; };
      const b = await letter(page, '2026-12-10').evaluate(colours);
      expect(await letter(page, '2026-12-11').evaluate(colours)).toEqual(b);
      expect(b).not.toContain(GREEN);
    });
  });

  test.fixme('Scenario: the key under the tracker names every kind of circle', async ({ page }) => {
    await test.step('When I open the page', async () => {
      await today(page, '2026-12-07');
      await goto(page);
    });
    await test.step('Then the key says what the circles, the letters and the numbers mean', async () => {
      await expect(page.getByTestId('tracker-key').getByRole('listitem')).toHaveText([
        'Done', 'Made up later', 'Missed, still to make up', 'Skipped', 'Next on the card', 'To come',
      ]);
      await expect(page.getByTestId('tracker-key')).toContainText('A and B are the two workouts; 1 and 2 are their halves.');
      await expect(page.getByTestId('tracker-key')).toContainText('Tap a circle to fix it.');
    });
  });

  test.fixme('Scenario: each circle in the key looks like the ones on the tracker', async ({ page, seed }) => {
    await test.step('Given it is Mon 14 Dec, and the first week has a half done, skipped, made up and missed', async () => {
      await today(page, '2026-12-14');
      await seed.ticks(['2026-12-07-1']);
      await seed.skips(['2026-12-07-2']);
      await seed.madeUp({ '2026-12-10-1': '2026-12-12' });
    });
    await test.step('When I open the page', async () => {
      await goto(page);
    });
    await test.step('Then the key matches them, and today’s halves: the next one and the one to come', async () => {
      const same = {
        done: '2026-12-07-1', skipped: '2026-12-07-2', madeup: '2026-12-10-1', missed: '2026-12-10-2', next: '2026-12-14-1', upcoming: '2026-12-14-2',
      };
      const looks = [];
      for (const [name, k] of Object.entries(same)) {
        const shown = await look(slot(page, k));
        expect(await look(key(page, name)), name).toBe(shown);
        looks.push(shown);
      }
      expect(new Set(looks).size).toBe(6);
    });
  });

  test.fixme('Scenario: the key fits the iPhone screen @iphone', async ({ page }) => {
    await test.step('When I open the page on an iPhone', async () => {
      await goto(page);
    });
    await test.step('Then the key is there, and the page scrolls only up and down', async () => {
      await expect(page.getByTestId('tracker-key')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });
  });

  test.fixme('Scenario: the card looks the same for both workouts', async ({ page, seed }) => {
    const nextColour = () => next(page).evaluate((el) => getComputedStyle(el).backgroundColor);
    let workoutA;
    await test.step('Given I am at the first exercise of Mon 7 Dec, Workout A', async () => {
      await today(page, '2026-12-07');
      await seed.place('2026-12-07-1', 2);
      await goto(page);
      await expect(card(page)).toContainText('Workout A');
      await expect(card(page)).toHaveAttribute('data-step', 'exercise');
      workoutA = await nextColour();
    });
    await test.step('When I get to the first exercise of Thu 10 Dec, Workout B', async () => {
      await today(page, '2026-12-10');
      await page.reload();
      await expect(card(page)).toContainText('Workout B');
      await next(page).click();
      await next(page).click();
      await expect(card(page)).toHaveAttribute('data-step', 'exercise');
    });
    await test.step('Then its button has the same colour, and not the green of done', async () => {
      expect(await nextColour()).toBe(workoutA);
      expect(workoutA).not.toBe(GREEN);
    });
  });

  test.fixme('Scenario: the steps I finished are green on the card, and a round I left out isn’t', async ({ page, seed }) => {
    const part = (name) => page.getByTestId('step-bar').locator('[data-part]').filter({ hasText: name }).locator('b').first();
    await test.step('Given I am resting after round 1 of Mon 7 Dec, half 1', async () => {
      await today(page, '2026-12-07');
      await seed.place('2026-12-07-1', 4);
      await goto(page);
    });
    await test.step('Then the warm-up and round 1 are green, and round 2 isn’t', async () => {
      await expect(part('Warm-up')).toHaveCSS('background-color', GREEN);
      await expect(part('Round 1')).toHaveCSS('background-color', GREEN);
      await expect(part('Round 2')).not.toHaveCSS('background-color', GREEN);
    });
    await test.step('When I cool down instead of doing round 2', async () => {
      await page.getByTestId('step-cool-down').click();
    });
    await test.step('Then round 2 still isn’t green', async () => {
      await expect(card(page)).toHaveAttribute('data-step', 'cool');
      await expect(part('Round 1')).toHaveCSS('background-color', GREEN);
      await expect(part('Round 2')).not.toHaveCSS('background-color', GREEN);
    });
  });

  test.fixme('Scenario: done is green on the dashboard too', async ({ page, seed }) => {
    await test.step('Given Mon 7 Dec is done, and it is Mon 7 Dec', async () => {
      await today(page, '2026-12-07');
      await seed.ticks(['2026-12-07-1', '2026-12-07-2']);
    });
    await test.step('When I open the dashboard', async () => {
      await goto(page);
      await page.getByTestId('open-dashboard').click();
    });
    await test.step('Then its dots on the calendar and the week’s bar are green', async () => {
      await expect(page.getByTestId('day-2026-12-07').locator('i').first()).toHaveCSS('background-color', GREEN);
      await expect(page.getByTestId('week-2026-12-07').locator('s')).toHaveCSS('background-color', GREEN);
    });
  });
});
