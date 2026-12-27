import {escapeHtml as e, TYPES} from './lib.mjs';
import {libraryLink} from './questions.mjs';
import {language, theme, translate} from './preferences.mjs';

const icon = name => `<i data-lucide="${name}" aria-hidden="true"></i>`;

function preferences() {
  return `<div class="topbar-end">
    <label class="preference-control">
      ${icon('globe')}
      <select id="language-select" aria-label="Language">
        <option value="en" ${language==='en'?'selected':''}>English</option>
        <option value="zh" ${language==='zh'?'selected':''}>繁體中文</option>
      </select>${icon('chevron-down')}
    </label>
    <label class="preference-control theme-control">
      ${icon('monitor')}${icon('sun')}${icon('moon')}
      <select id="theme-select" aria-label="Appearance">
        ${['light','dark','system'].map(value => `<option value="${value}" ${theme===value?'selected':''}>${value[0].toUpperCase()+value.slice(1)}</option>`).join('')}
      </select>${icon('chevron-down')}
    </label>
  </div>`;
}

export function renderWorkspace(subject, {bank, personal, view, collectionId}) {
  const pages = [
    ['home','Home','house'],
    ['library','Question library','library',bank.questions.length],
    ['quiz','Practice quizzes','notebook-pen'],
    ['saved','Saved questions','bookmark',personal.bookmarks.length],
    ['sources','Source documents','files',bank.sources.length],
  ];
  const title = pages.find(([key]) => key===view)?.[1] || (view==='collection'?'Collections':'Settings');
  const navItem = ([key,label,symbol,count]) => `
    <button class="nav-item ${view===key?'active':''}" data-action="navigate" data-view="${key}" ${view===key?'aria-current="page"':''}>
      ${icon(symbol)}<span>${label}</span>${count===undefined?'':`<span class="nav-count" ${key==='saved'?'id="saved-metric"':''}>${count.toLocaleString()}</span>`}
    </button>`;
  const folders = personal.collections.map(collection => {
    const active = view==='collection' && collectionId===collection.id;
    return `<button class="nav-item ${active?'active':''}" data-action="open-collection" data-id="${e(collection.id)}" ${active?'aria-current="page"':''}>
      ${icon('folder')}<span data-content>${e(collection.name)}</span><span class="nav-count">${collection.ids.length}</span>
    </button>`;
  });
  document.title = translate(`${subject} Bank | DSE Study Library`);
  document.querySelector('#app').innerHTML = `
    <div class="sidebar-backdrop" data-action="close-nav"></div>
    <aside class="sidebar" id="navigation" aria-label="Main navigation">
      <a class="brand" href="./"><img src="assets/favicon.svg" width="31" height="31" alt="">DSE Study Library</a>
      <a class="subject-switch" href="./" title="Switch subject">
        <img src="assets/${subject.toLowerCase()}.webp" width="1200" height="520" alt="">
        <span><strong>${subject}</strong><small>Switch subject</small>${icon('arrow-left-right')}</span>
      </a>
      <nav>${pages.map(navItem).join('')}</nav>
      <div class="nav-label collection-label">Collections
        <button class="icon-button" data-action="new-collection" title="New collection" aria-label="New collection">${icon('plus')}</button>
      </div>
      <div id="collection-nav">${folders.join('') || '<p class="sidebar-empty">No collections yet</p>'}</div>
      <div class="sidebar-bottom">
        ${navItem(['settings','Settings & backup','settings-2'])}
        <div class="library-status">${icon('shield-check')}<span>Saved on this device</span></div>
      </div>
    </aside>
    <div class="workspace">
      <header class="topbar">
        <div class="breadcrumb">
          <button class="icon-button" data-action="toggle-nav" aria-controls="navigation" title="Open navigation" aria-label="Open navigation">${icon('menu')}</button>
          <a href="#home">${subject}</a>${icon('chevron-right')}<strong>${title}</strong>
        </div>
        ${preferences()}
      </header>
      <main id="main" tabindex="-1"></main>
      <nav class="mobile-nav" aria-label="Study tools">
        ${pages.map(([key,,symbol],i)=>`<a href="#${key}" ${view===key?'aria-current="page"':''}>${icon(symbol)}${['Home','Library','Quizzes','Saved','Files'][i]}</a>`).join('')}
      </nav>
    </div>`;
}

export function emptyFilters(search = '') {
  return {search, topic:'', type:'', publisher:'', sort:'topic'};
}

export function readRoute(personal) {
  const [path, query] = location.hash.slice(1).split('?');
  const [target, id] = path.split('/');
  let view = ['home','library','saved','quiz','sources','settings','collection'].includes(target) ? target : 'home';
  let collectionId = '';
  if (view === 'collection') {
    try { collectionId = decodeURIComponent(id || ''); } catch {}
    if (!personal.collections.some(c=>c.id===collectionId)) view = 'library';
  }
  const params = new URLSearchParams(view==='library' ? query : '');
  const search = params.get('q'), open = params.get('open');
  if (open) history.replaceState(null, '', libraryLink(search || ''));
  return {view, collectionId, search, open};
}

export function libraryScreen({view, collection, filters, libraryMode, topics, publishers, fileSearch, edit = ''}) {
  const files = view === 'library' && libraryMode === 'files';
  const separateFiles = files && fileSearch !== undefined;
  const title = view==='saved' ? 'Saved questions' : collection?.name || 'Question library';
  const tabs = view==='library' ? `<div class="library-view-tabs" role="group" aria-label="Library view">
    <button data-action="library-mode" data-mode="questions" class="${files?'':'active'}" aria-pressed="${!files}">${icon('list')}Questions</button>
    <button data-action="library-mode" data-mode="files" class="${files?'active':''}" aria-pressed="${files}">${icon('files')}Files</button>
  </div>` : '';
  const filterCount = [filters.publisher, filters.topic, !files && filters.type].filter(Boolean).length;
  const types = Object.entries(TYPES).filter(([key])=>publishers || key!=='Essay');
  const typeTabs = [['','All questions'], ...types].map(([key,label])=>
    `<button data-action="type-filter" data-type="${key}" aria-pressed="${filters.type===key}" class="${filters.type===key?'active':''}">${label}</button>`).join('');
  const placeholder = files ? 'Search files' : 'Search questions';
  document.querySelector('#main').innerHTML = `
    <section class="page-heading library-heading">
      <h1 ${collection?'data-content':''}>${e(title)}</h1>
      <div class="heading-actions">${edit}<button class="button primary" data-action="quiz-config">${icon('shuffle')}Create a quiz</button></div>
    </section>
    <div class="library-layout">
      <section class="question-library" aria-label="Question library">
        ${tabs}
        <div class="library-controls">
          <label class="search-field">${icon('search')}<input id="${separateFiles?'source-search':'search'}" type="search" value="${e(separateFiles?fileSearch:filters.search)}" placeholder="${placeholder}" aria-label="${files?'Search source documents':'Search questions'}"></label>
          <button class="filter-toggle button secondary" aria-expanded="${!!filterCount}" aria-controls="filter-options">${icon('sliders-horizontal')}Filters</button>
          <div id="filter-options">
            <select id="topic-filter" aria-label="${publishers?'Oxford chapters':'Topics'}">${topics}</select>
            ${publishers ? `<select id="publisher-filter" aria-label="Publisher"><option value="">All publishers</option>${publishers.map(p=>`<option value="${e(p)}" ${filters.publisher===p?'selected':''}>${e(p)}</option>`).join('')}</select>` : ''}
            ${files?'':`<div class="type-tabs" role="group" aria-label="Question type">${typeTabs}</div>`}
          </div>
        </div>
        <div id="results"></div>
      </section>
      <aside class="paper-panel" aria-label="Your question paper"><div id="paper-content"></div></aside>
    </div>`;
  const toggle = document.querySelector('.filter-toggle');
  toggle.onclick = () => toggle.setAttribute('aria-expanded', String(toggle.getAttribute('aria-expanded')!=='true'));
}

export function questionResults({items, filters, page, selected, view, questionCard, size=12}) {
  const pages = Math.max(1,Math.ceil(items.length/size));
  page = Math.min(page, pages);
  const start = (page-1)*size, visible = items.slice(start, start+size);
  const filtered = filters.search || filters.type || filters.topic || filters.publisher;
  const saved = view==='saved', collection = view==='collection';
  const empty = !filtered && (saved || collection);
  const controls = `<div class="results-toolbar">
    <span role="status">${items.length.toLocaleString()} ${items.length===1?'question':'questions'}</span>
    ${filtered?'<button class="text-button" data-action="clear-filters">Clear filters</button>':''}
    ${items.length?`<label class="select-page"><input type="checkbox" id="select-page" ${visible.every(q=>selected.has(q.id))?'checked':''}>Select this page</label>
    <label class="sort-label">${icon('arrow-up-down')}<select id="sort" aria-label="Sort by">
      ${[['topic','Topic'],['type','Question type'],['source','Publisher']].map(([key,name])=>`<option value="${key}" ${filters.sort===key?'selected':''}>${name}</option>`).join('')}
    </select></label>`:''}
  </div>`;
  const list = `<div class="question-list">${visible.map((q,i)=>questionCard(q,start+i+1)).join('')}</div>
    <div class="pagination">
      <button class="button secondary" data-action="previous-page" ${page===1?'disabled':''}>${icon('chevron-left')}Previous</button>
      <span>Page <strong>${page}</strong> of ${pages}</span>
      <button class="button secondary" data-action="next-page" ${page===pages?'disabled':''}>Next${icon('chevron-right')}</button>
    </div>`;
  const message = `<div class="empty-state">${icon(empty?(saved?'bookmark':'folder'):'search-x')}
    <h3>${empty?(saved?'No saved questions yet':'This collection is empty'):'No matching questions'}</h3>
    ${empty?'<button class="button secondary" data-action="browse-library">Browse question library</button>':''}
  </div>`;
  document.querySelector('#results').innerHTML = controls + (items.length ? list : message);
  const selectPage = document.querySelector('#select-page');
  if (selectPage) selectPage.indeterminate = !selectPage.checked && visible.some(q=>selected.has(q.id));
  return page;
}

export function studyTools(subject, bank, quiz, personal) {
  const ongoing = quiz && !quiz.finished;
  const answered = ongoing && quiz.ids.filter(id=>String(quiz.responses[id] || '').trim()).length;
  const tools = [
    ['library','library','Question library','mint'],
    ['quiz','notebook-pen','Practice quizzes','blue'],
    ['saved','bookmark','Saved questions','rose'],
    ['sources','files','Source documents','lilac'],
  ];
  return `<section class="home-heading">
    <div class="section-title">
      <h1>${subject}</h1>
      <button class="button primary" data-action="${ongoing?'navigate':'quiz-config'}" ${ongoing?'data-view="quiz"':''}>${icon(ongoing?'play':'list-checks')}${ongoing?'Resume quiz':'Create a quiz'}</button>
    </div>
    <div class="home-stats">
      ${ongoing ? `<span>${answered} of ${quiz.ids.length} answered</span><progress value="${answered}" max="${quiz.ids.length}" aria-label="Questions answered"></progress>` : `<span>${bank.questions.length.toLocaleString()} questions</span><span>${bank.topics.length} topics</span><span>${bank.sources.length} documents</span>`}
    </div>
    <form class="home-search" role="search">
      <label class="search-field">${icon('search')}<input type="search" aria-label="Search questions" name="query" placeholder="Keyword, topic or ID" required></label>
      <button class="button secondary" type="submit">Search</button>
    </form>
  </section>
  <section class="hub-section" aria-label="Study tools">
    <div class="hub-grid">${tools.map(([view,symbol,label,color])=>`
      <button class="hub-tile" data-action="navigate" data-view="${view}">
        <span class="hub-icon ${color}">${icon(symbol)}</span>
        ${icon('arrow-up-right')}
        <strong>${label}</strong>
        ${view==='saved' && personal.bookmarks.length?`<span class="nav-count">${personal.bookmarks.length}</span>`:''}
      </button>`).join('')}
    </div>
  </section>`;
}

document.addEventListener('submit', event => {
  if (!event.target.matches('.home-search')) return;
  event.preventDefault();
  location.hash = libraryLink(event.target.elements.query.value.trim());
});

export function quizIntro(subject, history) {
  return `<section class="page-heading"><h1>Practice quizzes</h1></section>
    <section class="quiz-intro">
      <div class="quiz-intro-art"><img src="assets/${subject.toLowerCase()}.webp" width="1200" height="520" alt=""></div>
      <div><h2>${subject} practice</h2>
        <button class="button primary" data-action="quiz-config">${icon('list-checks')}Set up a quiz</button>
      </div>
    </section>
    <section class="history-section">
      <div class="section-title"><h2>Recent sessions</h2>${history.length?`<button class="text-button danger-text" data-action="clear-history">${icon('trash-2')}Delete all</button>`:''}</div>
      ${history.length?`<div class="table-wrap"><table>
        <thead><tr><th>Date</th><th>Questions</th><th>Progress</th><th>Result</th><th><span class="sr-only">Actions</span></th></tr></thead>
        <tbody>${history.map(h=>`<tr><td>${e(new Date(h.date).toLocaleDateString())}</td><td>${e(h.count)}</td><td>${e(h.answered ?? 0)} / ${e(h.count)}</td><td>${h.status==='left'?'Left early':h.total?`${Math.round(h.correct/h.total*100)}%`:'Completed'}</td><td><button class="icon-button" data-action="delete-history" title="Delete session" aria-label="Delete session" data-id="${e(h.id)}">${icon('trash-2')}</button></td></tr>`).join('')}</tbody>
      </table></div>`:'<div class="empty-history">No recent sessions</div>'}
    </section>`;
}

export function bookList({books, publisher, heading, browseLabel, browseAction}) {
  return `<section class="home-documents">
    <div class="section-title"><h2>${heading}</h2>
      <button class="text-button" ${browseAction}>${browseLabel} ${icon('arrow-right')}</button>
    </div>
    <div class="book-grid">${books.map(({id,code,title,edition},index)=>`
      <button class="book-item" data-action="view-source" data-id="${e(id)}">
        <span class="book-cover cover-${index}"><span>${publisher}</span><strong>${e(code)}</strong></span>
        <strong class="source-title">${e(title)}</strong>
        <span class="quiet">${edition}</span>
        ${icon('arrow-up-right')}
      </button>`).join('')}
    </div>
  </section>`;
}

export function paperLink(action) {
  return `<section class="home-library">
    <img src="assets/question-preview.png" alt="" width="148" height="190">
    <div><h2>Question papers</h2><p class="quiet">PDF &amp; Word</p></div>
    <button class="button secondary" ${action}>${icon('file-stack')}Open library</button>
  </section>`;
}

export function updatePaperShortcut(count) {
  const panel = document.querySelector('.paper-panel');
  if (!panel) return;
  document.querySelector('.paper-jump')?.remove();
  if (!count) return;
  const jump = document.createElement('button');
  jump.className = 'button primary paper-jump';
  jump.innerHTML = `${icon('file-stack')}Your question paper <strong>${count}</strong>${icon('arrow-down')}`;
  jump.addEventListener('click', () => {
    panel.tabIndex = -1;
    panel.focus({preventScroll:true});
    panel.scrollIntoView({block:'start'});
  });
  panel.before(jump);
}
