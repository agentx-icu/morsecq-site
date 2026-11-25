# Browser first lesson validation — 2026-11-25

[简体中文](first-lesson-validation.zh-CN.md)

The site keeps the existing free text player and adds a finite K/M listening lesson: explicit start, both examples heard to completion, six randomized questions containing three K and three M, feedback after the first answer, a replay disclosure, restart and app-download continuation. It creates no account, microphone request, local storage, telemetry or app-progress transfer.

## Executed checks

- Baseline: `python3 tool/build.py --check` and `node --check assets/main.js` passed before changes.
- Red: four model behavior tests failed against the initial empty model (examples gate, hearing requirement, bounded questions, restart). The implemented model passes those plus replay and invalid-answer guards.
- `node --test test/first_lesson.test.js`: **6 passed**.
- `PLAYWRIGHT_MODULE=/path/to/playwright CHROME_PATH=/path/to/chrome node --test test/browser_first_lesson.js`: **4 passed** using system Chrome and actual Web Audio. Tests cover keyboard start; six-question answers, feedback, result and restart; a 320 px Chinese dark page; cancellation between players; unavailable audio; and a real AudioContext suspension, resumption and retry without crediting an incomplete listen.
- The browser test server uses a random local port and isolated browser context. GitHub release API calls are blocked during the test to exercise the checked-in download fallback. No normal browser profile is used.
- Language pages are generated from `src/index.html` by `python3 tool/build.py --write`; verify with `--check` after release synchronization.

## Boundaries

The result is explicitly practice, not a course pass. A replayed question remains correct or incorrect based on its one submitted answer; replayed questions are disclosed separately. Page departure, another player starting, or an audio interruption cannot count an unfinished example/question as heard.

Browser automation is not a physical phone, Bluetooth headset or screen-reader trial. Use the app repository's [beginner trial protocol](https://github.com/agentx-icu/morsecq/blob/master/doc/testing/BEGINNER_TRIAL.md) and empty local CSV for actual first-day/seventh-day observation. No participant results were collected here. The official signed distribution status belongs to each release, not to these browser checks.
