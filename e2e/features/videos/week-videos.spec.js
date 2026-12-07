// Feature: week videos — videos for one week of the block, in "Week 1" …
// "Week 4" folders inside the Desk Snacks folder in Google Drive (the file name
// is the title). They are listed once the shelf has been read: this week's
// first in the Videos view, and a count on each tracker week row.
import { test, expect, goto, today } from '../../support.js';

const video = (page) => page.getByTestId('demo-video');
const sections = (page) => page.locator('[data-testid^="week-section-"]');

async function expectPlaying(page) {
  const time = () => video(page).evaluate((v) => v.currentTime);
  await expect.poll(() => video(page).evaluate((v) => v.paused)).toBe(false);
  const t0 = await time();
  await expect.poll(time).toBeGreaterThan(t0);
}

// Opens Videos on that date, and reads the shelf with "Show this week's videos".
async function showWeekVideos(page, date) {
  await today(page, date);
  await goto(page);
  await page.getByTestId('open-videos').click();
  await page.getByTestId('load-shelf').click();
  await expect(sections(page).first()).toBeVisible();
}

test.describe('Feature: Week videos', () => {
  test('Scenario: before the shelf is read, Videos offers to show this week’s videos, without signing in', async ({ page, google }) => {
    await test.step('Given week 2 has videos', async () => {
      google.weekFolderHas(2, ['Rounds explained.shelfvideo']);
    });
    await test.step('When I open Videos on Mon 14 Dec', async () => {
      await today(page, '2026-12-14');
      await goto(page);
      await page.getByTestId('open-videos').click();
    });
    await test.step('Then it offers to show them, and hasn’t signed in', async () => {
      await expect(page.getByTestId('load-shelf')).toHaveText('Show this week’s videos');
      await expect(sections(page)).toHaveCount(0);
      expect(google.signIns()).toBe(0);
    });
  });

  test('Scenario: this week’s videos come first, by title, then the other weeks', async ({ page, google }) => {
    await test.step('Given week 1 has one video and week 2 two', async () => {
      google.weekFolderHas(1, ['Form check.shelfvideo']);
      google.weekFolderHas(2, ['Rounds explained.shelfvideo', 'Breathing.shelfvideo']);
    });
    await test.step('When I show this week’s videos on Mon 14 Dec, in week 2', async () => {
      await showWeekVideos(page, '2026-12-14');
    });
    await test.step('Then week 2 comes first as this week, then week 1', async () => {
      await expect(sections(page)).toHaveCount(2);
      await expect(sections(page).first()).toHaveAttribute('data-testid', 'week-section-2');
      await expect(page.getByTestId('week-section-2')).toContainText('This week · Week 2');
      await expect(page.getByTestId('week-section-2').getByTestId('week-video')).toHaveText([/^Breathing\s*Play$/, /^Rounds explained\s*Play$/]);
      await expect(page.getByTestId('week-section-1').getByTestId('week-video')).toHaveText([/^Form check\s*Play$/]);
      expect(google.signIns()).toBe(1);
    });
  });

  test('Scenario: a week video plays in the overlay', async ({ page, google }) => {
    await test.step('Given this week’s videos are shown', async () => {
      google.weekFolderHas(2, ['Rounds explained.shelfvideo']);
      await showWeekVideos(page, '2026-12-14');
    });
    await test.step('When I tap Play on "Rounds explained"', async () => {
      await page.getByTestId('week-video').filter({ hasText: 'Rounds explained' }).getByRole('button', { name: 'Play' }).click();
    });
    await test.step('Then it plays, under its title', async () => {
      await expect(page.getByTestId('video-overlay')).toContainText('Rounds explained');
      await expectPlaying(page);
    });
  });

  test('Scenario: a week with no videos yet says so', async ({ page, google }) => {
    await test.step('Given only week 1 has videos', async () => {
      google.weekFolderHas(1, ['Form check.shelfvideo']);
    });
    await test.step('When I show this week’s videos on Mon 21 Dec, in week 3', async () => {
      await showWeekVideos(page, '2026-12-21');
    });
    await test.step('Then this week is listed first, empty', async () => {
      await expect(sections(page).first()).toHaveAttribute('data-testid', 'week-section-3');
      await expect(page.getByTestId('week-section-3')).toContainText('This week · Week 3');
      await expect(page.getByTestId('week-section-3')).toContainText('No videos for this week yet.');
    });
  });

  test('Scenario: once read, each tracker week says how many videos it has', async ({ page, google }) => {
    await test.step('Given week 1 has one video and week 2 two, and the shelf has been read', async () => {
      google.weekFolderHas(1, ['Form check.shelfvideo']);
      google.weekFolderHas(2, ['Rounds explained.shelfvideo', 'Breathing.shelfvideo']);
      await showWeekVideos(page, '2026-12-14');
    });
    await test.step('When I go back to the plan', async () => {
      await page.getByTestId('back-to-plan').click();
    });
    await test.step('Then weeks 1 and 2 show their counts, and weeks 3 and 4 nothing', async () => {
      await expect(page.getByTestId('week-videos-1')).toHaveText('▶ 1 video');
      await expect(page.getByTestId('week-videos-2')).toHaveText('▶ 2 videos');
      await expect(page.getByTestId('week-videos-3')).toHaveCount(0);
      await expect(page.getByTestId('week-videos-4')).toHaveCount(0);
    });
  });

  test('Scenario: a tracker week’s count opens that week’s videos', async ({ page, google }) => {
    await test.step('Given week 1 has a video, and the shelf has been read', async () => {
      google.weekFolderHas(1, ['Form check.shelfvideo']);
      await showWeekVideos(page, '2026-12-14');
      await page.getByTestId('back-to-plan').click();
    });
    await test.step('When I tap week 1’s count', async () => {
      await page.getByTestId('week-videos-1').click();
    });
    await test.step('Then Videos opens on week 1', async () => {
      await expect(page.getByTestId('videos')).toBeVisible();
      await expect(page.getByTestId('week-section-1')).toBeInViewport();
    });
  });
});
