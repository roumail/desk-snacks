import { test as base, expect } from '@playwright/test';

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
});

export const goto = (page) => page.goto('/');
export const card = (page) => page.getByTestId('up-next');
export const slot = (page, key) => page.getByTestId(`slot-${key}`);
export const next = (page) => page.getByTestId('step-next');
