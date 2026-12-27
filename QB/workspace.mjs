import {escapeHtml as e} from './lib.mjs';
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
      ${icon(symbol)}<span>${label}</span>${count===undefined?'':`<span class="nav-count">${count.toLocaleString()}</span>`}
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
      <a class="brand" href="#home"><img src="assets/favicon.svg" width="31" height="31" alt="">DSE Study Library</a>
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
    </div>`;
}

export function studyTools(quiz, personal) {
  const tools = [
    ['library','library','Question library','mint'],
    ['quiz','notebook-pen','Practice quizzes','blue'],
    ['saved','bookmark','Saved questions','rose'],
    ['sources','files','Source documents','lilac'],
  ];
  return `<section class="hub-section" aria-label="Study tools">
    <div class="section-title"><h2>Study tools</h2>
      ${quiz && !quiz.finished?`<button class="text-button" data-action="navigate" data-view="quiz">${icon('play')}Continue quiz</button>`:''}
    </div>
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
