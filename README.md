# Desk Snacks

A one-page home strength program for work-from-home days: two 10-minute
halves a day on Mon, Thu and Fri, for 4 weeks. The page says what to do next,
one step at a time, and ticks off each half when it's done. One person uses it,
on a laptop and a phone.

## Words

| Word | Meaning |
|---|---|
| **Half** | One 10-minute block: warm-up, 1–3 rounds of two exercises, cool-down. Two halves make a day's workout. |
| **Workout A / B** | The two workouts. Each has a first and a second half. |
| **Slot** | One half on one day of one week, such as Week 1, Mon, half 1. There are 24. Its key is `<week>-<day>-<half>`, counted from 0, 0 and 1: `0-0-1`. |
| **Up next card** | The card that walks through the first slot neither done nor skipped, one step at a time. |
| **Tracker** | The grid of 24 circles, one per slot. A circle fills when its half is finished. |
| **Skipped** | A half you chose not to do, from its start screen. Its circle shows it, it doesn't count as done, and the card moves on. Tapping the circle undoes it. |
| **Place** | The step you're at inside the half in progress. It stays on the device. |
| **Progress branch** | The `progress` branch of this repo. Its `progress.json` lists the slots done and skipped, each in tracker order: `{"done":["0-0-2"],"skipped":["0-0-1"]}`. Each change is one commit, so the branch history is the training log. |
| **Token** | A GitHub fine-grained token that lets the page write to this repo. You enter it once on each device. |

## Why it's built this way

- **One page, no build step.** `app/index.html` is the whole app. It works from
  the site, or opened as a file from a folder that also holds `videos/` (then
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
