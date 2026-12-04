# morsecq-site

Release download metadata is generated from `release-manifest.json`. Use `python3 tool/release_manifest.py sync`, then regenerate language pages; [release synchronization](RELEASE_SYNC.md) documents the automatic PR workflow and offline checks.

Official website of [MorseCQ](https://github.com/agentx-icu/morsecq) — an account-free,
offline Morse code trainer — served at
**https://morsecq.agentx.icu**.

A static site in two languages, each its own page:

- https://morsecq.agentx.icu/en/ — English
- https://morsecq.agentx.icu/zh/ — 简体中文
- https://morsecq.agentx.icu/ — redirects by `?lang=en|zh`, then the visitor's
  last choice, then the browser language

No framework and no external fonts or scripts; a small Python script splits the
bilingual source into the two pages. Morse chat is provided by DitMesh.

| Path | What |
|------|------|
| `src/index.html` | The page source. Every string appears twice, `<span lang="en">` and `<span lang="zh">`; attribute text has a `data-alt-zh` / `data-label-zh` twin. Edit both languages here. |
| `index.html` | Generated homepage that redirects visitors to their preferred language. |
| `en/index.html`, `zh/index.html` | Generated pages, each with its own language, search metadata and `SoftwareApplication` JSON-LD. |
| `404.html`, `sitemap.xml`, `robots.txt` | Generated bilingual error page and crawler files. |
| `tool/build.py` | Regenerates the checked-in site files with `--write`, verifies them with `--check`, or builds a deployable copy in `_site/` by default. |
| `tool/check_release.py` | Fails when the static release fallback in `src/index.html` (version, date, links, file names, sizes, SHA-256 list) no longer matches the latest release. |
| `tool/og.html` | Template for the 1200×630 social preview images `assets/img/{en,zh}/og.jpg`. |
| `assets/style.css` | Styles, light and dark (follows the system). |
| `assets/main.js` | The phone menu, the full-size screenshot viewer, OS detection (hero download button, "your device" card, install-guide tab), live release lookup, the in-browser Morse player, tabs, copy buttons on install commands, and remembering the language picked with the switch. |
| `assets/img/{en,zh}/` | MorseCQ screenshots copied from `morsecq/doc/screenshots/{macos,ios}/<lang>/` (JPEG, phones scaled to 900 px). |
| `CNAME` | Custom domain for GitHub Pages. |
| `.github/workflows/pages.yml` | Runs `tool/build.py` and deploys `_site/` to GitHub Pages on every push to `master`. |
| `.github/workflows/check.yml` | Checks the generated files and runs `tool/check_release.py` on pushes, pull requests and weekly. |

## Browser first lesson

The “Try it” section now offers guided K/M examples and six listen-first questions,
then an honest score, replay count and app continuation. The existing free text
player remains below it. Both players require an explicit click and stop each other;
page departure or an audio-context interruption cancels the lesson sound without
crediting an incomplete listen. Answers live only in the current tab: no storage,
telemetry or progress transfer to the app.

Run the dependency-free state tests with `node --test test/first_lesson.test.js`.
For actual Web Audio and keyboard/browser checks, provide an installed Playwright
module and optionally a browser executable:

```sh
PLAYWRIGHT_MODULE=/path/to/playwright CHROME_PATH=/path/to/chrome \
  node --test test/browser_first_lesson.js
```

The browser tests serve the site on a temporary local port, block the GitHub release
API to exercise the static fallback and use isolated browser profiles. They do not
install or modify the user's browser profile.

## Downloads

The download cards in `src/index.html` are the fallback: they point at the
current stable release (v1.0.1) with its file names, sizes and SHA-256 list, so
the page works without JavaScript or when the GitHub API is rate-limited. On
load, `main.js` asks the GitHub API for the newest non-draft release of
`agentx-icu/morsecq` and rewrites every element whose `data-asset` /
`data-file` suffix (`macos-universal2.pkg`, `windows-x64.msi`,
`linux-x86_64.deb`, `android.apk`, `ios-unsigned.ipa`, …) matches an asset name:
links, file names, sizes, the install-guide commands and the checksum list
(from each asset's `digest`). The hero button links straight to the package for
the visitor's OS.

After a published stable release, run `python3 tool/release_manifest.py sync` and regenerate the language pages, or use the automatic release-sync PR. The validated inventory updates links, filenames, sizes, dates, checksums and fallbacks together. If asset naming changes, review the `data-asset` / `data-file` attributes. See [release synchronization](RELEASE_SYNC.md). The existing weekly `check_release.py` check still detects drift.

## Preview locally

```bash
python3 -m http.server 8000
# http://localhost:8000/  ·  /en/  ·  /zh/
```

After editing `src/index.html` or the generator, run `python3 tool/build.py --write`
and commit the updated generated files. Edit the template for content changes.

## Refreshing screenshots

The gallery uses MorseCQ 1.1.0+3 development captures from December 4, 2026.
The download section uses the stable release from the release inventory. When
refreshing the images, update the gallery caption with the capture version and
date. [Capture source](https://github.com/agentx-icu/morsecq/commit/381a092a7890f11f5f0368ac00dead414a5fea08)

Use macOS images for desktop frames and iPhone images for phone frames. Run the
conversion on a Mac for `sips`.

```bash
S=../morsecq/doc/screenshots
for l in en zh; do
  for s in learn_home stats reference listen translator receive_summary; do
    sips -s format jpeg -s formatOptions 82 $S/macos/$l/$s.png --out assets/img/$l/desktop-$s.jpg
  done
  for s in first_lesson receive_drill guided_send send_practice receive_summary translator listen stats reference me; do
    sips -Z 900 -s format jpeg -s formatOptions 82 $S/ios/$l/$s.png --out assets/img/$l/phone-$s.jpg
  done
done
```

Desktop images are 1280 × 800 and phone images 414 × 900. If either size changes,
update the `width` and `height` attributes in `src/index.html`.

## Social preview

`og:image` is `assets/img/{en,zh}/og.jpg` (1200×630), a screenshot of
`tool/og.html?lang=en` / `?lang=zh` at that viewport. Re-render it after changing
the template or `phone-reference.jpg`, for example with Playwright:

```js
const page = await (await chromium.launch()).newPage({ viewport: { width: 1200, height: 630 } });
for (const l of ['en', 'zh']) {
  await page.goto(`file://${process.cwd()}/tool/og.html?lang=${l}`);
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: `assets/img/${l}/og.jpg`, type: 'jpeg', quality: 86 });
}
```

## Deployment

1. Repository → Settings → Pages → Source: **GitHub Actions**; custom domain
   `morsecq.agentx.icu`, enforce HTTPS.
2. DNS: `morsecq.agentx.icu  CNAME  agentx-icu.github.io.`

## Licence

GPL-3.0, same as MorseCQ. See [LICENSE](LICENSE).
