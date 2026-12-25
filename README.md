# Desk Snacks

A one-page home strength program for work-from-home days: two 10-minute
halves a day on the workout days you choose, in blocks of 4 weeks. The page says what to do next,
one step at a time, and ticks off each half when it's done. One person uses it,
on a laptop and a phone.

## Words

| Word | Meaning |
|---|---|
| **Half** | One 10-minute block: warm-up, 1–3 rounds of two exercises, cool-down. Two halves make a day's workout. |
| **Workout A / B** | The two workouts. Each has a first and a second half. |
| **Block** | 4 weeks of the chosen workout days from a start date; its workouts alternate A and B, and its rounds per week are 1–2, 2, 2 and 2–3. The first block is Mon, Thu and Fri from 7 Dec 2026. |
| **Slot** | One half on one date, such as Mon 7 Dec, half 1. Its key is `<date>-<half>`: `2026-12-07-1`. |
| **Missed** | A half neither done nor skipped by the end of its day. It stays owed until the block ends, and the card offers it to make up. |
| **Made up** | A missed half done on a later day. It counts as done in the totals, but not for the streak. |
| **Up next card** | The card that walks through the next half to do, one step at a time: today's halves first, then the block's oldest missed half, then the next upcoming one. |
| **Tracker** | The current block as a grid: a row per week, a column per workout day, a circle per half. Green means done, for both workouts; the letter says which workout it is, and a key under the grid names every kind of circle. Circles up to today can be tapped to fix a mistake. |
| **Settings** | The workout days and the start date of the current block. |
| **Dashboard** | The workouts done, over every block: a streak, a calendar and weekly totals. |
| **Skipped** | A half you chose not to do, from its start screen. Its circle shows it, it doesn't count as done, and the card moves on. Tapping the circle undoes it. |
| **Time** | How long a half took, from "Start warm-up" to "Done, finish this half". The clock on the card never pauses. A half ticked by hand, or finished on a later day than it was started, has none. |
| **Step times** | A half's time split by step: warm-up, each exercise of each round, rests, cool-down. A step's time runs until you move on. |
| **Summary** | What the card shows once a half is finished: its time and step times, the rounds and exercises done, the block so far and what's next, until you tap Continue. |
| **Place** | The step you're at inside the half in progress. It stays on the device. |
| **Progress branch** | The `progress` branch of this repo. Its `progress.json` lists the slots done and skipped, in date order, the blocks, and the halves' times and step times in seconds (`"times":{"2026-12-07-2":410},"steps":{"2026-12-07-2":{"warm":190,"1-1":60,"rest-1":40,"cool":120}}`): `{"done":["2026-12-07-2"],"skipped":["2026-12-07-1"],"blocks":[{"start":"2026-12-07","days":["Mon","Thu","Fri"]}]}`. Each change is one commit, so the branch history is the training log. |
| **Token** | A GitHub fine-grained token that lets the page write to this repo. You enter it once on each device. |

## Why it's built this way

- **One page, no build step.** `app/index.html` is the page and `app/app.js` its
  code, in its own file so the page's Content Security Policy can refuse any
  script written into the page: the token is in the browser's storage. It works
  from the site, or opened as a file from a folder that also holds `videos/` (then
  each exercise links to its demo clip).
- **Progress in git.** Ticks used to live only in one browser's storage, so
  another browser, or cleared site data, lost them. With a token, every tick
  is a commit on the progress branch: any device shows the same tracker, and
  nothing is lost when a browser forgets. Workout ticks aren't sensitive, so
  they're stored as plain JSON in this public repo.
- **No token, no sync.** Without a token the page keeps ticks on the device,
  as before.

## Setting up sync on a device

1. On GitHub, create a fine-grained token for this repository only, with
   **Contents: read and write**.
2. On the page, tap **Sync across devices**, paste the token and tap **Save**.

## The repo

- `app/`: the page, deployed to GitHub Pages when a release is published.
- `e2e/features/`: the behaviour specs, the source of truth (see `AGENTS.md`).
- `journal/` and `videos/` are kept next to the page on the Mac and are never
  committed.
