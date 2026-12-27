import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const origin = process.env.TEST_URL || 'http://127.0.0.1:4174/';
const browser = await chromium.launch({headless: true, channel: process.env.BROWSER_CHANNEL || 'msedge'});
const context = await browser.newContext({viewport: {width: 1440, height: 1000}, acceptDownloads: true});
const page = await context.newPage();
const errors = [];
page.on('pageerror', error => errors.push(error.message));
page.on('response', response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
const action = name => page.locator(`[data-action="${name}"]`);

async function download(locator, expectedExtension) {
  const pending = page.waitForEvent('download');
  await locator.click();
  const item = await pending;
  assert.equal(await item.failure(), null);
  assert.match(item.suggestedFilename(), new RegExp(`\\${expectedExtension}$`));
  return item;
}

try {
  await page.goto(origin);
  await page.locator('.economics-card').waitFor();
  assert.equal(await page.locator('.subject-card').count(), 2);
  await page.locator('.economics-card').click();
  await page.locator('main h1').waitFor();
  assert.equal(await page.locator('main h1').textContent(), 'Economics');
  assert.equal(await page.locator('.hub-tile').count(), 4);
  assert.equal((await page.locator('.book-cover strong').first().textContent()).trim(), '101');

  await page.goto(origin + 'economics/#library');
  await page.locator('.question-card').first().waitFor();
  assert.equal(await page.locator('#topic-filter option').count(), 36);
  assert.match(await page.locator('#topic-filter option').nth(1).textContent(), /^B1 · Ch101 ·/);
  await page.locator('#topic-filter').selectOption({index: 1});
  await action('type-filter').filter({hasText: 'Multiple choice'}).click();
  assert.ok(await page.locator('.question-card').count() > 0);
  await page.locator('#topic-filter').selectOption({label: 'B6 · Ch607 · Money and banking'});
  await action('library-mode').filter({hasText: 'Files'}).click();
  assert.equal(await page.locator('.file-item').count(), 1);
  assert.equal(await page.locator('.file-item .source-pdf').getAttribute('href'), 'bank/economics/pdf/607.pdf');
  await page.locator('#topic-filter').selectOption('');
  await page.locator('#source-search').fill('608.pdf');
  assert.equal(await page.locator('.file-item').count(), 1);
  assert.match(await page.locator('.file-item-title').textContent(), /Ch608 · Money supply and money creation/);
  await page.locator('#source-search').clear();
  await action('library-mode').filter({hasText: 'Questions'}).click();

  await action('quiz-config').click();
  await page.locator('#quiz-all-topics').check();
  await page.locator('.quiz-advanced summary').click();
  assert.equal(await page.locator('[data-form="quiz"] [name="type"]').inputValue(), 'MC');
  assert.match(await page.locator('.quiz-topic-list label').first().textContent(), /^B1 · Ch101 ·/);
  await page.locator('[data-form="quiz"] [name="type"]').selectOption('MC');
  await page.locator('[data-form="quiz"] [name="count"]').fill('2');
  await page.locator('[data-form="quiz"] button[type="submit"]').click();
  await page.locator('.quiz-numbers').waitFor();
  assert.equal(await page.locator('.quiz-numbers button').count(), 2);
  const quizBookmark = action('bookmark');
  assert.equal(await page.locator('.quiz-question-heading .quiz-bookmark').count(), 1);
  assert.equal(await quizBookmark.evaluate(button => getComputedStyle(button).backgroundColor), 'rgb(255, 255, 255)');
  const inactiveStroke = await quizBookmark.evaluate(button => getComputedStyle(button.querySelector('svg')).stroke);
  assert.notEqual(inactiveStroke, 'rgb(244, 197, 66)');
  await quizBookmark.click();
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.quiz-bookmark svg')).stroke === 'rgb(244, 197, 66)');
  assert.equal(await action('bookmark').evaluate(button => getComputedStyle(button).backgroundColor), 'rgb(255, 255, 255)');
  assert.equal(await action('bookmark').evaluate(button => getComputedStyle(button.querySelector('svg')).stroke), 'rgb(244, 197, 66)');
  await action('bookmark').click();
  await page.waitForFunction(color => getComputedStyle(document.querySelector('.quiz-bookmark svg')).stroke === color, inactiveStroke);
  assert.equal(await action('bookmark').evaluate(button => getComputedStyle(button).backgroundColor), 'rgb(255, 255, 255)');
  assert.notEqual(await action('bookmark').evaluate(button => getComputedStyle(button.querySelector('svg')).stroke), 'rgb(244, 197, 66)');
  await action('bookmark').click();
  await page.goto(origin + 'economics/#saved');
  await page.locator('.question-card').first().waitFor();
  assert.equal(await page.locator('.question-card').count(), 1);

  await page.goto(origin + 'economics/#sources');
  await page.locator('.file-item').first().waitFor();
  assert.equal(await page.locator('.file-item').count(), 35);
  const chapterOptions = (await page.locator('#source-topic option').allTextContents()).slice(1).map(label => Number(label.match(/Ch(\d+)/)[1]));
  const fileOrder = (await page.locator('.file-item-title').allTextContents()).map(label => parseInt(label, 10));
  assert.deepEqual(fileOrder, chapterOptions);
  assert.deepEqual(fileOrder, [...fileOrder].sort((a, b) => a - b));
  await page.locator('#source-topic').selectOption({label: 'B6 · Ch607 · Money and banking'});
  assert.equal(await page.locator('.file-item').count(), 1);
  assert.match(await page.locator('.file-item-title').textContent(), /^607\.pdf/);
  await page.locator('#source-topic').selectOption('');
  assert.match(await page.locator('.file-item .source-word').first().getAttribute('href'), /\.docx$/);
  assert.match(await page.locator('.file-item .source-original').first().getAttribute('href'), /\.doc$/);
  await download(page.locator('.file-item .source-word').first(), '.docx');
  await download(page.locator('.file-item .source-original').first(), '.doc');
  const sourcePdf = page.locator('.file-item .source-pdf').first();
  assert.equal(await sourcePdf.getAttribute('href'), 'bank/economics/pdf/101.pdf');
  const pdf = await download(sourcePdf, '.pdf');
  const pdfBytes = await fs.readFile(await pdf.path());
  const expectedPdf = await fs.readFile(new URL('../bank/economics/pdf/101.pdf', import.meta.url));
  assert.ok(pdfBytes.equals(expectedPdf));
  await page.locator('.file-item-title').first().click();
  await page.locator('.document-page-image[alt="101.pdf · Page 1"]').waitFor();
  await action('document-next').click();
  await page.locator('.document-page-image[alt="101.pdf · Page 2"]').waitFor();
  assert.equal(await page.locator('.document-actions .source-original').count(), 1);
  await download(page.locator('.document-actions .source-pdf'), '.pdf');

  await page.setViewportSize({width: 375, height: 844});
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.ok(await page.locator('#document-content').evaluate(element => element.scrollWidth <= element.clientWidth + 1));
  const privateContext = await browser.newContext({viewport: {width: 1440, height: 1000}});
  await privateContext.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {get() { throw new DOMException('Unavailable', 'SecurityError'); }});
    Object.defineProperty(window, 'sessionStorage', {get() { throw new DOMException('Unavailable', 'SecurityError'); }});
  });
  const privatePage = await privateContext.newPage();
  await privatePage.goto(origin + 'economics/#library');
  await privatePage.locator('.question-card').first().waitFor();
  await privatePage.locator('.bookmark').first().click();
  assert.equal(await privatePage.locator('#saved-metric').textContent(), '1');
  assert.ok(await privatePage.evaluate(() => document.cookie.includes('dse-economics-bank-v1.')));
  await privatePage.reload();
  await privatePage.locator('.question-card').first().waitFor();
  assert.equal(await privatePage.locator('#saved-metric').textContent(), '1', 'Economics cookie data survives reload');
  await privateContext.close();

  const graphQuestion = 'econ-505-B5C05Q004';
  await page.evaluate(id => localStorage.setItem('economics-quiz-v1', JSON.stringify({
    ids: [id], responses: {}, current: 0, mode: 'exam', finished: false,
  })), graphQuestion);
  await page.goto(origin + 'economics/#quiz');
  await page.reload();
  const graph = page.locator('#economics-quiz-render .question-image');
  await graph.waitFor();
  await page.waitForFunction(() => document.querySelector('#economics-quiz-render img')?.naturalWidth > 0);
  assert.equal(await page.locator('.quiz-question .source-pdf').count(), 0);
  assert.equal(await page.locator('#quiz-feedback').isVisible(), false);
  await page.locator('input[name="quiz-answer"][value="B"]').check();
  await action('quiz-next').click();
  assert.match(await page.locator('#quiz-feedback > h3').textContent(), /Correct answer: B/);
  const graphPdf = await download(page.locator('#quiz-feedback .source-pdf'), '.pdf');
  assert.equal(graphPdf.suggestedFilename(), '505.pdf');
  assert.ok((await fs.readFile(await graphPdf.path())).equals(await fs.readFile(new URL('../bank/economics/pdf/505.pdf', import.meta.url))));

  await action('new-quiz').click();
  const quizForm = page.locator('[data-form="quiz"]');
  await quizForm.locator('#quiz-all-topics').check();
  await quizForm.locator('.quiz-advanced summary').click();
  await quizForm.locator('[name="count"]').fill('3');
  await quizForm.locator('button[type="submit"]').click();
  await page.locator('h1', { hasText: 'Economics practice' }).waitFor({ timeout: 5000 });
  assert.equal(new URL(page.url()).hash, '#quiz');
  assert.equal(await page.locator('.quiz-numbers button').count(), 3);
  assert.equal(await quizForm.isVisible(), false);
  assert.equal(await page.locator('#quiz-feedback').isVisible(), false);

  async function openMultipageQuiz(mode) {
    await page.evaluate(mode => localStorage.setItem('economics-quiz-v1', JSON.stringify({
      ids: ['econ-103-B1C03Q031'], responses: {}, current: 0, mode, finished: false,
    })), mode);
    await page.reload();
    await page.waitForFunction(() => {
      const images = Array.from(document.querySelectorAll('#economics-quiz-render img'));
      return images.length === 2 && images.every(image => image.complete && image.naturalWidth > 0);
    });
    return page.locator('#economics-quiz-render img').evaluateAll(images => images.map(image => image.src));
  }

  const examPages = await openMultipageQuiz('exam');
  assert.equal(await page.locator('#quiz-feedback').isVisible(), false);
  await page.setViewportSize({width: 375, height: 844});
  assert.deepEqual(await openMultipageQuiz('exercise'), examPages, 'Both modes use the same PDF page images');
  const zoom = page.getByRole('button', {name: 'Enlarge PDF question'});
  await zoom.click();
  assert.equal(await zoom.getAttribute('aria-pressed'), 'true');
  assert.ok(await page.locator('#economics-quiz-render').evaluate(paper => paper.scrollWidth > paper.clientWidth));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.locator('input[name="quiz-answer"][value="A"]').check();
  assert.equal(await page.locator('#quiz-feedback').isVisible(), true);
  assert.equal(await zoom.getAttribute('aria-pressed'), 'true', 'Checking an answer keeps the PDF zoom');
  await zoom.click();
  assert.ok(await page.locator('#economics-quiz-render').evaluate(paper => paper.scrollWidth <= paper.clientWidth + 1));

  assert.deepEqual(errors, []);
  console.log('Economics browser checks passed: quizzes with PDF figures, saved questions, source downloads and mobile layout.');
} finally {
  await browser.close();
}
