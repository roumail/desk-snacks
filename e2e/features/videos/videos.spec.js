// Feature: exercise videos, outside a workout (the Videos view) and during one
// (Watch demo on the card). They stream from the Desk Snacks folder in Google
// Drive, prepared by shelfvideo; the device account signs in on the first play.
import { test, expect, goto, card, next, today } from '../../support.js';

const overlay = (page) => page.getByTestId('video-overlay');
const video = (page) => page.getByTestId('demo-video');

async function expectPlaying(page) {
  const time = () => video(page).evaluate((v) => v.currentTime);
  await expect.poll(() => video(page).evaluate((v) => v.paused)).toBe(false);
  const t0 = await time();
  await expect.poll(time).toBeGreaterThan(t0);
}

const openVideos = async (page) => {
  await today(page, '2026-12-07');
  await goto(page);
  await page.getByTestId('open-videos').click();
  await expect(page.getByTestId('videos')).toBeVisible();
};

test.describe('Feature: Exercise videos', () => {
  test('Scenario: the Videos view lists every exercise by workout half', async ({ page, google }) => {
    await test.step('When I open Videos', async () => {
      await openVideos(page);
    });
    await test.step('Then the 8 exercises are there, each with Play', async () => {
      await expect(page.getByTestId('video-row')).toHaveText([
        /Dumbbell row, 5 kg\s*Play/, /Downward dog\s*Play/, /Half lunge\s*Play/, /Back press \+ small curl\s*Play/,
        /Wall push-up\s*Play/, /Glute bridge\s*Play/, /Sit to stand\s*Play/, /Plank\s*Play/,
      ]);
      expect(google.signIns()).toBe(0);
    });
  });

  test('Scenario: the first Play signs in to Google, then the video plays', async ({ page, google }) => {
    await test.step('Given Videos is open', async () => {
      await openVideos(page);
    });
    await test.step('When I tap Play on Dumbbell row', async () => {
      await page.getByTestId('play-bodyrow').click();
    });
    await test.step('Then I sign in once, and its video plays in the overlay', async () => {
      await expect(overlay(page)).toBeVisible();
      await expect(overlay(page)).toContainText('Dumbbell row, 5 kg');
      await expectPlaying(page);
      expect(google.signIns()).toBe(1);
    });
  });

  test('Scenario: the sign-in lasts while the page is open', async ({ page, google }) => {
    await test.step('Given I watched one video and closed it', async () => {
      await openVideos(page);
      await page.getByTestId('play-bodyrow').click();
      await expectPlaying(page);
      await page.getByTestId('close-video').click();
    });
    await test.step('When I play another', async () => {
      await page.getByTestId('play-plank').click();
    });
    await test.step('Then it plays without signing in again', async () => {
      await expect(overlay(page)).toContainText('Plank');
      await expectPlaying(page);
      expect(google.signIns()).toBe(1);
    });
  });

  test('Scenario: closing the overlay stops the video', async ({ page, google }) => {
    await test.step('Given a video is playing', async () => {
      await openVideos(page);
      await page.getByTestId('play-bodyrow').click();
      await expectPlaying(page);
    });
    await test.step('When I tap Close', async () => {
      await page.getByTestId('close-video').click();
    });
    await test.step('Then the overlay is gone and the video stopped', async () => {
      await expect(overlay(page)).toBeHidden();
      await expect.poll(() => video(page).evaluate((v) => v.paused)).toBe(true);
      expect(google.signIns()).toBe(1);
    });
  });

  test('Scenario: Watch demo on the card plays the current exercise', async ({ page, google }) => {
    await test.step('Given I am at the first exercise of Mon 7 Dec, half 1', async () => {
      await today(page, '2026-12-07');
      await goto(page);
      await next(page).click();
      await next(page).click();
      await expect(card(page)).toContainText('Dumbbell row, 5 kg');
    });
    await test.step('When I tap Watch demo', async () => {
      await page.getByTestId('watch-demo').click();
    });
    await test.step('Then Dumbbell row plays, and the card is still at that exercise', async () => {
      await expect(overlay(page)).toContainText('Dumbbell row, 5 kg');
      await expectPlaying(page);
      await expect(card(page)).toHaveAttribute('data-step', 'exercise');
      expect(google.signIns()).toBe(1);
    });
  });

  test('Scenario: a closed sign-in plays nothing and says so', async ({ page, google }) => {
    await test.step('Given Videos is open, and I will close Google’s sign-in', async () => {
      google.signInWillClose();
      await openVideos(page);
    });
    await test.step('When I tap Play', async () => {
      await page.getByTestId('play-bodyrow').click();
    });
    await test.step('Then the overlay says the sign-in was closed', async () => {
      await expect(page.getByTestId('video-message')).toHaveText('The Google sign-in was closed.');
      await expect.poll(() => video(page).evaluate((v) => v.paused)).toBe(true);
    });
  });

  test('Scenario: an exercise without a video on the shelf says so', async ({ page, google }) => {
    await test.step('Given the shelf has only the Dumbbell row video', async () => {
      google.shelfHasOnly(['bodyrow.shelfvideo']);
      await openVideos(page);
    });
    await test.step('When I tap Play on Plank', async () => {
      await page.getByTestId('play-plank').click();
    });
    await test.step('Then the overlay says there is no video for it yet', async () => {
      await expect(page.getByTestId('video-message')).toHaveText('No video for Plank on the shelf yet.');
    });
  });

  test('Scenario: once the shelf has been read, exercises without a video are flagged', async ({ page, google }) => {
    await test.step('Given the shelf has only the Dumbbell row and Plank videos, and I played one', async () => {
      google.shelfHasOnly(['bodyrow.shelfvideo', 'plank.shelfvideo']);
      await openVideos(page);
      await page.getByTestId('play-bodyrow').click();
      await expectPlaying(page);
      await page.getByTestId('close-video').click();
    });
    await test.step('Then the six others say they are not on the shelf, and can’t be played', async () => {
      await expect(page.locator('[data-testid="video-row"][data-missing="true"]')).toHaveCount(6);
      const lunge = page.getByTestId('video-row').filter({ hasText: 'Half lunge' });
      await expect(lunge).toContainText('Not on the shelf');
      await expect(page.getByTestId('play-lunge')).toBeDisabled();
      await expect(page.getByTestId('play-plank')).toBeEnabled();
    });
  });

  test('Scenario: before the shelf has been read, nothing is flagged', async ({ page, google }) => {
    await test.step('Given the shelf has only the Dumbbell row video', async () => {
      google.shelfHasOnly(['bodyrow.shelfvideo']);
    });
    await test.step('When I open Videos, not signed in yet', async () => {
      await openVideos(page);
    });
    await test.step('Then every exercise can be played', async () => {
      await expect(page.locator('[data-testid="video-row"][data-missing="true"]')).toHaveCount(0);
      expect(google.signIns()).toBe(0);
    });
  });

  test('Scenario: Watch demo is flagged on an exercise without a video', async ({ page, google }) => {
    await test.step('Given the shelf has only the Plank video, and it was read when I played it', async () => {
      google.shelfHasOnly(['plank.shelfvideo']);
      await openVideos(page);
      await page.getByTestId('play-plank').click();
      await expectPlaying(page);
      await page.getByTestId('close-video').click();
      await page.getByTestId('back-to-plan').click();
    });
    await test.step('When I get to the first exercise, Dumbbell row', async () => {
      await next(page).click();
      await next(page).click();
      await expect(card(page)).toContainText('Dumbbell row, 5 kg');
    });
    await test.step('Then its Watch demo says there is no video, and is disabled', async () => {
      await expect(page.getByTestId('watch-demo')).toHaveText('No demo on the shelf');
      await expect(page.getByTestId('watch-demo')).toBeDisabled();
    });
  });

  test('Scenario: a video made before the rename plays too', async ({ page, google }) => {
    await test.step('Given the Dumbbell row video is a .kidsvideo file', async () => {
      google.shelfHasOnly(['bodyrow.kidsvideo']);
      await openVideos(page);
    });
    await test.step('When I tap Play on Dumbbell row', async () => {
      await page.getByTestId('play-bodyrow').click();
    });
    await test.step('Then it plays', async () => {
      await expectPlaying(page);
    });
  });

  test('Scenario: on a site without Google set up, Videos says so', async ({ page, google }) => {
    await test.step('Given the site has no google.json', async () => {
      google.notSetUp();
    });
    await test.step('When I open Videos', async () => {
      await openVideos(page);
    });
    await test.step('Then it says videos aren’t set up, with nothing to play', async () => {
      await expect(page.getByTestId('videos')).toContainText('Videos aren’t set up on this site yet.');
      await expect(page.locator('[data-testid^="play-"]')).toHaveCount(0);
    });
  });

  test('Scenario: going back from Videos returns to the plan', async ({ page, google }) => {
    await test.step('Given Videos is open', async () => {
      await openVideos(page);
    });
    await test.step('When I go back', async () => {
      await page.getByTestId('back-to-plan').click();
    });
    await test.step('Then the plan is shown', async () => {
      await expect(page.getByTestId('up-next')).toBeVisible();
      expect(google.signIns()).toBe(0);
    });
  });
});
