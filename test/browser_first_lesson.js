'use strict';
// Optional browser check: PLAYWRIGHT_MODULE=/path/to/playwright node --test test/browser_first_lesson.js
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..');
let browser, server, origin;

test.before(async () => {
  server = http.createServer(async (req, res) => {
    try {
      const pathname = new URL(req.url, 'http://localhost').pathname;
      const file = path.resolve(root, '.' + pathname, pathname.endsWith('/') ? 'index.html' : '');
      if (!file.startsWith(root + path.sep)) { res.writeHead(403); res.end(); return; }
      const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png' };
      res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
      res.end(await fs.readFile(file));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  origin = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch({ headless: true, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
});
test.after(async () => {
  if (browser) await browser.close();
  if (server) await new Promise(resolve => server.close(resolve));
});

async function pageFor(locale, options = {}, init) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  await page.route('https://api.github.com/**', route => route.abort());
  await page.addInitScript(() => { Math.random = () => 0.5; });
  if (init) await page.addInitScript(init);
  await page.goto(origin + '/' + locale + '/');
  return { context, page };
}
async function example(page, letter) {
  await page.locator('#lesson' + letter).click();
  await page.waitForFunction(() => !document.getElementById('lessonK').disabled);
}

test('keyboard start, real Web Audio, six honest answers, continuation and restart', async () => {
  const { context, page } = await pageFor('en');
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.locator('#lessonStart').focus();
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('#lessonExamples').isVisible(), true);
    assert.equal(await page.locator('#lessonBeginQuiz').isDisabled(), true);
    await example(page, 'K');
    assert.equal(await page.locator('#lessonBeginQuiz').isDisabled(), true);
    await example(page, 'M');
    await page.locator('#lessonBeginQuiz').click();
    assert.equal(await page.locator('#lessonAnswerK').isDisabled(), true);
    const questions = ['K', 'M', 'M', 'K', 'K', 'M'];
    for (const [index, letter] of questions.entries()) {
      await page.locator('#lessonPrompt').click();
      assert.equal(await page.locator('#lessonAnswerK').isDisabled(), true);
      await page.waitForFunction(() => !document.getElementById('lessonAnswerK').disabled);
      assert.doesNotMatch(await page.locator('#lessonAudioStatus').textContent(), /that was [KM]/);
      await page.locator('#lessonAnswer' + letter).click();
      assert.equal(await page.locator('#lessonAnswerM').isDisabled(), true);
      assert.match(await page.locator('#lessonFeedback').textContent(), /Yes/);
      await page.locator('#lessonNext').click();
      if (index < 5) assert.equal(await page.locator('#lessonAnswerK').isDisabled(), true);
    }
    assert.equal(await page.locator('#lessonResult').isVisible(), true);
    assert.match(await page.locator('#lessonScore').textContent(), /6 of 6/);
    assert.equal(await page.locator('#lessonResult a').getAttribute('href'), '#download');
    await page.locator('#lessonRestart').click();
    assert.equal(await page.locator('#lessonExamples').isVisible(), true);
    assert.equal(await page.locator('#lessonBeginQuiz').isDisabled(), true);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('Chinese narrow and dark pages fit; the original player cancels the lesson', async () => {
  const { context, page } = await pageFor('zh', { viewport: { width: 320, height: 900 }, colorScheme: 'dark' });
  try {
    await page.locator('#lessonStart').click();
    await page.locator('#lessonK').click();
    await page.locator('#demoPlay').click();
    assert.match(await page.locator('#lessonAudioStatus').textContent(), /已停止/);
    assert.equal(await page.locator('#lessonBeginQuiz').isDisabled(), true);
    const width = await page.evaluate(() => ({ content: document.documentElement.scrollWidth, viewport: innerWidth }));
    assert.ok(width.content <= width.viewport, JSON.stringify(width));
    await page.locator('#lessonM').click();
    assert.equal(await page.locator('.demo').evaluate(el => el.classList.contains('busy')), false);
    await page.waitForFunction(() => !document.getElementById('lessonM').disabled);
    assert.equal(await page.locator('#lessonBeginQuiz').isDisabled(), true, 'cancelled K did not count as heard');
    await example(page, 'K');
    assert.equal(await page.locator('#lessonBeginQuiz').isDisabled(), false);
  } finally { await context.close(); }
});

test('unavailable audio offers an explicit recovery without crediting a listen', async () => {
  const { context, page } = await pageFor('en');
  try {
    await page.evaluate(() => { window.AudioContext = undefined; window.webkitAudioContext = undefined; });
    await page.locator('#lessonStart').click();
    await page.locator('#lessonK').click();
    assert.match(await page.locator('#lessonAudioStatus').textContent(), /Audio could not start/);
    assert.equal(await page.locator('#lessonBeginQuiz').isDisabled(), true);
    assert.equal(await page.locator('#lessonK').isDisabled(), false);
  } finally { await context.close(); }
});


test('a real audio-context interruption releases controls without hearing credit', async () => {
  const { context, page } = await pageFor('en', {}, () => {
    const RealAudioContext = window.AudioContext;
    window.lessonAudioContexts = [];
    window.AudioContext = class extends RealAudioContext {
      constructor(...args) { super(...args); window.lessonAudioContexts.push(this); }
    };
  });
  try {
    await page.locator('#lessonStart').click();
    await page.locator('#lessonK').click();
    await page.evaluate(() => window.lessonAudioContexts[0].suspend());
    await page.waitForFunction(() => !document.getElementById('lessonK').disabled);
    assert.match(await page.locator('#lessonAudioStatus').textContent(), /Playback stopped/);
    assert.equal(await page.locator('#lessonBeginQuiz').isDisabled(), true);
    await example(page, 'M');
    assert.equal(await page.locator('#lessonBeginQuiz').isDisabled(), true);
    await example(page, 'K');
    assert.equal(await page.locator('#lessonBeginQuiz').isDisabled(), false);
  } finally { await context.close(); }
});
