import { test as base, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

export { expect };

const PROGRESS = 'https://api.github.com/repos/roumail/desk-snacks/contents/progress.json';
export const TOKEN = 'test-token';
const CORS = { 'Access-Control-Allow-Origin': '*' };

const ticks = (keys) => JSON.stringify(Object.fromEntries(keys.map((k) => [k, true])));

// The first block: Mon, Thu and Fri from Mon 7 Dec 2026 (UTC in every test).
export const FIRST_BLOCK = { start: '2026-12-07', days: ['Mon', 'Thu', 'Fri'] };

// The page's "today": 9:00 on that date. Call before opening the page.
export const today = (page, date) => page.clock.setFixedTime(new Date(`${date}T09:00:00Z`));

export const test = base.extend({
  // Arranges the persisted keys once per test; a reload keeps what the page saved.
  seed: async ({ page }, use) => {
    const put = (key, value) => page.addInitScript(([k, v]) => {
      if (sessionStorage.getItem(`seeded:${k}`)) return;
      sessionStorage.setItem(`seeded:${k}`, '1');
      localStorage.setItem(k, v);
    }, [key, value]);
    await use({
      ticks: (keys) => put('desk-snacks-v1', ticks(keys)),
      skips: (keys) => put('desk-snacks-skipped', JSON.stringify(keys)),
      blocks: (blocks) => put('desk-snacks-blocks', JSON.stringify(blocks)),
      madeUp: (halves) => put('desk-snacks-madeup', JSON.stringify(halves)),
      times: (seconds) => put('desk-snacks-times', JSON.stringify(seconds)),
      place: (slot, step) => put('desk-snacks-pos', JSON.stringify({ k: slot, i: step })),
      token: (token) => put('desk-snacks-token', token),
    });
  },

  // The progress branch on GitHub, faked at the network boundary.
  github: async ({ page }, use) => {
    let file = { done: [], skipped: [], blocks: [FIRST_BLOCK] };
    let sha = 1;
    let offline = false;
    let tickBeforeNextWrite = null;
    const commits = [];
    const requests = [];
    await page.route('https://api.github.com/**', async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      if (offline) return route.abort('internetdisconnected');
      if (req.method() === 'OPTIONS') {
        return route.fulfill({ status: 204, headers: { ...CORS, 'Access-Control-Allow-Methods': 'GET, PUT', 'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept, X-GitHub-Api-Version' } });
      }
      requests.push(`${req.method()} ${url.pathname}`);
      const reply = (status, json) => route.fulfill({ status, json, headers: CORS });
      if (req.headers().authorization !== `Bearer ${TOKEN}`) return reply(401, { message: 'Bad credentials' });
      if (`${url.origin}${url.pathname}` !== PROGRESS) return reply(404, { message: 'Not Found' });
      if (req.method() === 'GET' && url.searchParams.get('ref') === 'progress') {
        const content = Buffer.from(`${JSON.stringify(file)}\n`).toString('base64');
        return reply(200, { sha: String(sha), encoding: 'base64', content });
      }
      if (req.method() === 'PUT' && req.postDataJSON().branch === 'progress') {
        if (tickBeforeNextWrite) {
          file = { ...file, done: [...file.done, tickBeforeNextWrite] };
          sha += 1;
          commits.push({ message: 'from another device', ...file });
          tickBeforeNextWrite = null;
        }
        const body = req.postDataJSON();
        if (body.sha !== String(sha)) return reply(409, { message: 'conflict' });
        file = JSON.parse(Buffer.from(body.content, 'base64').toString());
        sha += 1;
        commits.push({ message: body.message, ...file });
        return reply(200, { content: { sha: String(sha) } });
      }
      return reply(422, { message: 'Unexpected request' });
    });
    await use({
      // progress.json as it is on the branch, written as given (an old file has no blocks).
      has: (progress) => { file = progress; sha += 1; },
      anotherDeviceTicksBeforeNextWrite: (key) => { tickBeforeNextWrite = key; },
      goesOffline: () => { offline = true; },
      comesBack: () => { offline = false; },
      commits: () => commits.filter((c) => c.message !== 'from another device'),
      requests: () => requests,
    });
  },
  // Google: the site's google.json, Google's sign-in script, and the Drive API
  // with the Desk Snacks folder. Every file on it holds the clip CI prepared
  // with the shelfvideo image (ci.yml, job "fixtures").
  google: async ({ page }, use) => {
    const clip = await readFile(new URL('fixtures/bodyrow.shelfvideo', import.meta.url));
    let setUp = true;
    let signInCloses = false;
    let signIns = 0;
    const weeks = {}; // week number -> file names in its "Week N" folder
    let shelf = ['bodyrow.shelfvideo', 'pike-stand.shelfvideo', 'lunge.shelfvideo', 'hollow-body-crunch.shelfvideo',
      'incline-push-up.shelfvideo', 'easy-bridge-raise.shelfvideo', 'squat.shelfvideo', 'plank.shelfvideo'];
    await page.route('**/google.json', (route) => (setUp
      ? route.fulfill({ json: { clientId: 'test-client.apps.googleusercontent.com' } })
      : route.fulfill({ status: 404, body: '' })));
    await page.route('**/__google-sign-in', (route) => {
      signIns += 1;
      return route.fulfill({ json: { closed: signInCloses } });
    });
    await page.route('https://accounts.google.com/gsi/client', (route) => route.fulfill({
      contentType: 'text/javascript',
      body: `window.google = { accounts: { oauth2: { initTokenClient: (c) => ({ requestAccessToken: () => {
        fetch('/__google-sign-in').then((r) => r.json()).then((o) => (o.closed ? c.error_callback({ type: 'popup_closed' })
          : c.callback({ access_token: 'drive-token', expires_in: 3600 }))); // hygiene:allow (the fake sign-in's made-up value)
      } }) } } };`,
    }));
    await page.route('https://www.googleapis.com/drive/v3/files**', async (route) => {
      const req = route.request();
      const headers = { ...CORS, 'Access-Control-Allow-Headers': 'Authorization, Range', 'Access-Control-Expose-Headers': 'Content-Range' };
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
      if (req.headers().authorization !== 'Bearer drive-token') return route.fulfill({ status: 401, headers, json: {} });
      const url = new URL(req.url());
      if (url.searchParams.get('alt') === 'media') {
        const [, from, to] = /bytes=(\d+)-(\d+)/.exec(req.headers().range);
        return route.fulfill({ status: 206, headers, body: clip.subarray(Number(from), Number(to) + 1) });
      }
      if ((url.searchParams.get('q') ?? '').includes("name = 'Desk Snacks'")) {
        return route.fulfill({ headers, json: { files: [{ id: 'desk-snacks-folder', name: 'Desk Snacks' }] } });
      }
      const week = /'week-(\d)' in parents/.exec(url.searchParams.get('q') ?? '');
      if (week) {
        return route.fulfill({ headers, json: { files: weeks[week[1]].map((name, i) => ({ id: `week-${week[1]}-file-${i}`, name, size: String(clip.length) })) } });
      }
      const folders = Object.keys(weeks).map((n) => ({ id: `week-${n}`, name: `Week ${n}`, mimeType: 'application/vnd.google-apps.folder' }));
      return route.fulfill({ headers, json: { files: [...shelf.map((name, i) => ({ id: `file-${i}`, name, size: String(clip.length) })), ...folders] } });
    });
    await use({
      notSetUp: () => { setUp = false; },
      signInWillClose: () => { signInCloses = true; },
      signIns: () => signIns,
      shelfHasOnly: (names) => { shelf = names; },
      weekFolderHas: (n, names) => { weeks[n] = names; },
    });
  },
});

export const goto = (page) => page.goto('/');
export const card = (page) => page.getByTestId('up-next');
export const slot = (page, key) => page.getByTestId(`slot-${key}`);
export const next = (page) => page.getByTestId('step-next');
