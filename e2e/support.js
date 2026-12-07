import { test as base, expect } from '@playwright/test';

export { expect };

const PROGRESS = 'https://api.github.com/repos/roumail/desk-snacks/contents/progress.json';
export const TOKEN = 'test-token';

const ticks = (keys) => JSON.stringify(Object.fromEntries(keys.map((k) => [k, true])));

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
      place: (slot, step) => put('desk-snacks-pos', JSON.stringify({ k: slot, i: step })),
      token: (token) => put('desk-snacks-token', token),
    });
  },

  // The progress branch on GitHub, faked at the network boundary.
  github: async ({ page }, use) => {
    let done = [];
    let skipped = [];
    let sha = 1;
    let offline = false;
    let tickBeforeNextWrite = null;
    const commits = [];
    const requests = [];
    await page.route('https://api.github.com/**', async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      requests.push(`${req.method()} ${url.pathname}`);
      if (offline) return route.abort('internetdisconnected');
      if (req.headers().authorization !== `Bearer ${TOKEN}`) {
        return route.fulfill({ status: 401, json: { message: 'Bad credentials' } });
      }
      if (`${url.origin}${url.pathname}` !== PROGRESS) return route.fulfill({ status: 404, json: { message: 'Not Found' } });
      if (req.method() === 'GET' && url.searchParams.get('ref') === 'progress') {
        const content = Buffer.from(`${JSON.stringify({ done, skipped })}\n`).toString('base64');
        return route.fulfill({ json: { sha: String(sha), encoding: 'base64', content } });
      }
      if (req.method() === 'PUT' && req.postDataJSON().branch === 'progress') {
        if (tickBeforeNextWrite) {
          done = [...done, tickBeforeNextWrite];
          sha += 1;
          commits.push({ message: 'from another device', done, skipped });
          tickBeforeNextWrite = null;
        }
        const body = req.postDataJSON();
        if (body.sha !== String(sha)) return route.fulfill({ status: 409, json: { message: 'conflict' } });
        ({ done, skipped } = JSON.parse(Buffer.from(body.content, 'base64').toString()));
        sha += 1;
        commits.push({ message: body.message, done, skipped });
        return route.fulfill({ json: { content: { sha: String(sha) } } });
      }
      return route.fulfill({ status: 422, json: { message: 'Unexpected request' } });
    });
    await use({
      has: (doneKeys, skippedKeys = []) => { done = [...doneKeys]; skipped = [...skippedKeys]; sha += 1; },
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
