import {language, theme, setLanguage, applyTheme, localize, translate} from './preferences.mjs';
import {readStored, escapeHtml as e, filterQuestions, TYPES} from './lib.mjs';
import {loadBiology, loadEconomics, libraryLink} from './questions.mjs';

const languageSelect = document.querySelector('#hub-language');
const themeSelect = document.querySelector('#hub-theme');
const input = document.querySelector('#bank-query');
const results = document.querySelector('#search-results');
const resume = document.querySelector('#resume');
const subjects = [
  {key:'biology', title:'Biology', entry:'biology-index.html', load:loadBiology},
  {key:'economics', title:'Economics', entry:'economics.html', load:loadEconomics},
];
const icon = name => `<i data-lucide="${name}" aria-hidden="true"></i>`;

function stored(key) {
  try { return JSON.parse(readStored(key)); } catch { return null; }
}

function refreshProgress() {
  const active = [];
  for (const {key, title, entry} of subjects) {
    const bookmarks = stored(`${key}-bank-v1`)?.bookmarks;
    document.querySelector(`.${key} .saved-total`).textContent = Array.isArray(bookmarks) && bookmarks.length ? bookmarks.length : '';
    const quiz = stored(`${key}-quiz-v1`);
    if (!Array.isArray(quiz?.ids) || !quiz.ids.length || quiz.finished || !quiz.responses) continue;
    const count = quiz.ids.filter(id => String(quiz.responses[id] || '').trim()).length;
    active.push(`<a class="resume-link ${key}" href="${entry}#quiz">
      ${icon('notebook-pen')}<strong>${title}</strong>
      <span>${count} of ${quiz.ids.length} answered</span>
      <b>Resume quiz ${icon('arrow-right')}</b></a>`);
  }
  resume.innerHTML = active.join('');
  resume.hidden = !active.length;
  window.lucide?.createIcons();
}

async function searchSubject(subject, search) {
  const {key, title, entry} = subject;
  const href = entry + libraryLink(search);
  try {
    // Load each bank only on the first search, keeping ordinary visits lightweight.
    subject.bank ??= subject.load();
    const {questions} = await subject.bank;
    const overrides = stored(`${key}-bank-v1`)?.overrides || {};
    const matches = filterQuestions(questions, {search, overrides});
    if (!matches.length) return '';
    return `<section class="matches ${key}">
      <h2>${title} <span>${matches.length.toLocaleString()} questions</span></h2>
      ${matches.slice(0,3).map(q => `<a class="match" href="${e(entry + libraryLink(search, q.id))}">
        <small>${e(TYPES[overrides[q.id]?.type || q.type])} · ${e(q.code)}</small>
        <span data-content>${e(q.text.trim().slice(0,280))}</span>${icon('chevron-right')}
      </a>`).join('')}
      <a class="all-matches" href="${e(href)}">View all ${icon('arrow-right')}</a>
    </section>`;
  } catch {
    subject.bank = null;
    return `<section class="matches ${key}"><h2>${title}</h2><p>The library could not be loaded</p><a class="all-matches" href="${e(href)}">Open library ${icon('arrow-right')}</a></section>`;
  }
}

async function showResults() {
  const search = new URLSearchParams(location.hash.slice(1)).get('search')?.trim() || '';
  input.value = search;
  results.hidden = !search;
  if (!search) { results.replaceChildren(); return; }
  results.innerHTML = `<p>Searching questions…</p>`;
  const groups = await Promise.all(subjects.map(subject => searchSubject(subject, search)));
  if (search !== new URLSearchParams(location.hash.slice(1)).get('search')?.trim()) return;
  results.innerHTML = `<div class="result-head"><strong>Search results</strong><button type="button">${icon('x')}Clear</button></div>
    ${groups.join('') || '<p>No matching questions</p>'}`;
  results.querySelector('button').onclick = () => { clearSearch(); input.focus(); };
  window.lucide?.createIcons();
}

function clearSearch() {
  history.replaceState(null, '', location.pathname + location.search);
  showResults();
}

input.form.addEventListener('submit', event => {
  event.preventDefault();
  const search = input.value.trim();
  if (search) location.hash = new URLSearchParams({search}).toString();
  else clearSearch();
});
input.addEventListener('input', () => { if (!input.value) clearSearch(); });
for (const button of document.querySelectorAll('.suggestions button')) {
  const keyword = button.textContent;
  button.addEventListener('click', () => { input.value = keyword; input.form.requestSubmit(); });
}
window.addEventListener('hashchange', showResults);
window.addEventListener('pageshow', refreshProgress);
window.addEventListener('storage', refreshProgress);

function renderPreferences() {
  localize();
  document.title = translate('DSE Study Library');
  languageSelect.value = language;
  themeSelect.value = theme;
}

languageSelect.addEventListener('change', () => {
  setLanguage(languageSelect.value);
  renderPreferences();
});
themeSelect.addEventListener('change', () => applyTheme(themeSelect.value));
showResults();
renderPreferences();
