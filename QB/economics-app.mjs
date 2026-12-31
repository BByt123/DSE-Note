import {loadEconomics} from './questions.mjs';
import {configureQuiz, quizNavigation, quizNoteMarkup, quizProgress, quizAiPanelMarkup, setQuizFocus, toggleQuizAi, recordQuizAnswer, revealQuizNumber, saveQuizNote} from './practice.mjs';
import {quizIntro,readRoute,emptyFilters,libraryScreen,questionResults,renderWorkspace,studyTools,bookList,paperLink,updatePaperShortcut} from './workspace.mjs';
import {TYPES,escapeHtml as e,filterQuestions,scoreQuiz,addIncorrectAnswersToNotebook,findMistakeNotebook,MISTAKE_NOTEBOOK_NAME,restoreQuiz,validateBackup,readStored,writeStored,removeStored} from './lib.mjs';
import {language,theme,setLanguage,applyTheme,translate} from './preferences.mjs';
import {exportPaper} from './exports.mjs';
import {renderQuestion,sourcePage,sourcePageCount} from './rendering.mjs';
import {disposeQuestionInk,mountQuestionInk,quizInkToolbarMarkup} from './question-ink.mjs';
import {renderWordTextPreview} from './word-preview.mjs';
import {bindDeepSeekControls,createDeepSeekTutor,deepSeekSettingsMarkup,readDeepSeekApiKey} from './deepseek.mjs';

const SUBJECT='Economics',STORAGE='economics-bank-v1',QUIZ_STORAGE='economics-quiz-v1';
const $=selector=>document.querySelector(selector),icon=name=>`<i data-lucide="${name}" aria-hidden="true"></i>`;
const iconButton=(action,name,label,extra='')=>`<button class="icon-button" data-action="${action}" title="${e(label)}" aria-label="${e(label)}" ${extra}>${icon(name)}</button>`;
let bank,questionsById,sourcesById,view='home',collectionId='',page=1,libraryMode='questions',selected=new Set(),quiz=null,activeQuestion=null,exporting=false;
let personal={version:1,bookmarks:[],collections:[],overrides:{},history:[]};
let deepSeekApiKey='';
const filtersByView = new Map();
let filters=emptyFilters(),fileSearch='';
let toastTimer,searchTimer;
const topicLabel=topic=>topic;
const topics=()=>bank?.topics || [];
const topicOptions=(value='',all='All topics')=>`<option value="">${e(all)}</option>${topics().map(t=>`<option value="${e(t)}" ${t===value?'selected':''}>${e(t)}</option>`).join('')}`;
const topicOrder=topic=>topics().indexOf(topic)<0?999:topics().indexOf(topic);
const effective=q=>({...q,...(personal.overrides[q.id] || {})});
const icons=()=>{if(view==='settings'&&!$('#deepseek-key-status'))$('#main .page-heading')?.insertAdjacentHTML('afterend',deepSeekSettingsMarkup(Boolean(deepSeekApiKey)));if(view==='saved'&&!$('#add-saved-category'))$('.heading-actions')?.insertAdjacentHTML('afterbegin',`<button id="add-saved-category" class="button secondary" data-action="new-collection">${icon('folder-plus')}New category</button>`);window.lucide?.createIcons();};
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),4200);}
function save(){personal.history=personal.history.map((h,index)=>({...h,id:typeof h.id==='string'&&h.id?h.id:`history-${h.date}-${index}`,started:typeof h.started==='string'?h.started:h.date,answered:Number.isFinite(h.answered)?h.answered:h.correct,status:h.status==='left'?'left':'completed',mode:h.mode==='exercise'?'exercise':'exam'}));if(!writeStored(STORAGE,JSON.stringify({...personal,selected:[...selected]})))toast('Browser storage is unavailable.');}
function saveQuiz(){
 if(quiz){if(!writeStored(QUIZ_STORAGE,JSON.stringify(quiz)))toast('Quiz progress could not be saved.');}
 else removeStored(QUIZ_STORAGE);
}
try{deepSeekApiKey=readDeepSeekApiKey();}catch{}
const aiTutor=createDeepSeekTutor({subject:SUBJECT,getQuiz:()=>quiz,getQuestion:id=>effective(questionsById.get(id)),getApiKey:()=>deepSeekApiKey,saveQuiz,renderActiveQuiz:()=>{if(view==='quiz'&&quiz)renderActiveQuiz();}});
bindDeepSeekControls({tutor:aiTutor,setApiKey:value=>{deepSeekApiKey=value;},openSettings:()=>navigate('settings'),refreshSettings:()=>{renderSettings();icons();},notify:toast});
try{deepSeekApiKey=readDeepSeekApiKey();}catch{}
function historyId(){return crypto.randomUUID?.() || `history-${Date.now()}-${Math.random().toString(36).slice(2)}`;}
function recordQuizHistory(status='completed'){
 if(!quiz)return;
 const score=scoreQuiz(quizQuestions(),quiz.responses),date=status==='completed'&&quiz.finishedAt?quiz.finishedAt:new Date().toISOString();
 personal.history.unshift({id:historyId(),date,started:quiz.started,count:score.count,answered:score.answered,correct:score.correct,total:score.total,mode:quiz.mode,status});
 personal.history=personal.history.slice(0,50);save();
}
function finishQuiz(){
 if(!quiz||quiz.finished)return;
 quiz.finished=true;quiz.finishedAt=new Date().toISOString();addIncorrectAnswersToNotebook(quizQuestions(),quiz.responses,personal);recordQuizHistory('completed');saveQuiz();renderActiveQuiz();
}
function leaveQuiz(){
 if(!quiz||quiz.finished)return;
 recordQuizHistory('left');quiz=null;saveQuiz();renderQuiz();toast('Quiz saved to history.');
}
function shell(){
 document.body.classList.toggle('quiz-focus',view==='quiz'&&Boolean(quiz?.focused));
 renderWorkspace('Economics',{bank,personal,view,collectionId});
 if(view==='home')renderHome();else if(['library','saved','collection'].includes(view))renderLibrary();else if(view==='quiz')renderQuiz();else if(view==='sources')renderSources();else renderSettings();icons();syncNav();
}
function syncNav(){const mobile=matchMedia('(max-width:760px)').matches,open=document.body.classList.contains('nav-open');const sidebar=$('.sidebar');if(sidebar)sidebar.inert=mobile&&!open;const button=$('[data-action="toggle-nav"]');button?.setAttribute('aria-expanded',String(mobile&&open));}
function closeNav(){document.body.classList.remove('nav-open');syncNav();}
function renderHome(){
 const books=bank.sources.slice(0,4).map(s=>({
  id:s.id, code:s.sourceCode, title:s.title.replace(/^B\d+ · Ch\d+ · /,''),
  edition:s.pdfPath?'PDF document':'Word preview',
 }));
 $('#main').innerHTML=`${studyTools('Economics',bank,quiz,personal)}
  ${bookList({books,publisher:'Pearson',heading:'Pearson by topic',browseLabel:'Browse files',browseAction:'data-action="navigate" data-view="sources"'})}
  ${paperLink('data-action="navigate" data-view="library"')}`;
}
function matchingQuestions(){const collection=personal.collections.find(c=>c.id===collectionId);return filterQuestions(bank.questions,{search:filters.search,topic:filters.topic,type:filters.type,publisher:filters.publisher,savedOnly:view==='saved',bookmarks:personal.bookmarks,collectionIds:view==='collection'?(collection?.ids||[]):null,overrides:personal.overrides}).map(effective).sort((a,b)=>filters.sort==='type'?(a.type.localeCompare(b.type)||a.code.localeCompare(b.code)):filters.sort==='source'?(a.publisher.localeCompare(b.publisher)||a.code.localeCompare(b.code)):(topicOrder(a.topic)-topicOrder(b.topic)||a.code.localeCompare(b.code)));}
function renderLibrary(){
 const collection=personal.collections.find(c=>c.id===collectionId);
 libraryScreen({view,collection,filters,libraryMode,topics:topicOptions(filters.topic),
  fileSearch,
 });
 renderResults();renderPaper();
}
function renderResults(){
 if(!$('#results') || !['library','saved','collection'].includes(view))return;
 if(view==='library' && libraryMode==='files'){renderFiles();return;}
 page=questionResults({items:matchingQuestions(),filters,page,selected,view,questionCard});
 icons();
}
function questionCard(q,number){const saved=personal.bookmarks.includes(q.id);return `<article class="question-card ${selected.has(q.id)?'selected':''}"><div class="question-card-top"><label class="question-check"><input type="checkbox" data-select="${e(q.id)}" ${selected.has(q.id)?'checked':''} aria-label="Select question ${e(q.code)}"><span class="question-number">${String(number).padStart(2,'0')}</span></label><span class="type-badge ${q.type.toLowerCase()}">${e(TYPES[q.type]||q.type)}</span><span class="source-label">${e(q.publisher)}</span><span class="card-spacer"></span><button class="icon-button bookmark ${saved?'is-saved':''}" data-action="bookmark" data-id="${e(q.id)}" aria-pressed="${saved}" title="${saved?'Remove bookmark':'Save question'}" aria-label="${saved?'Remove bookmark':'Save question'}">${icon('bookmark')}</button></div><button class="question-preview" data-action="view-question" data-id="${e(q.id)}">${e(q.text.replace(/\n/g,' ').slice(0,420))}</button><div class="question-card-bottom"><span class="question-topic">${icon('folder-open')}${e(topicLabel(q.topic))}</span><span class="question-code">${e(q.code)}</span><button class="open-question" data-action="view-question" data-id="${e(q.id)}" aria-label="Open question ${e(q.code)}" title="Open question">${icon('arrow-up-right')}</button></div></article>`;}
function renderPaper(){
 const target=$('#paper-content');if(!target)return;
 const items=[...selected].map(id=>questionsById.get(id)).filter(Boolean);
 updatePaperShortcut(items.length);
 const list=items.slice(0,8).map(q=>`<li><span><b>${e(q.type)}</b>${e(q.code)}</span>${iconButton('remove-paper','x',`Remove ${q.code}`,`data-id="${e(q.id)}"`)}</li>`).join('');
 const content=items.length?`<ol class="paper-list">${list}</ol><div class="paper-commands"><label>Title<input id="paper-title" value="Economics practice paper"></label><label class="checkbox-label"><input id="include-answers" type="checkbox">Include answers</label><div class="paper-export"><button class="button primary" data-action="export-pdf">${icon('file-down')}PDF</button><button class="button secondary" data-action="export-word">${icon('file-type-2')}Word</button></div></div>`:`<div class="paper-empty-art">${icon('file-stack')}</div>`;
 target.innerHTML=`<div class="paper-heading"><span class="paper-icon">${icon('file-stack')}</span><span class="count-badge">${items.length}</span></div><h2>Your question paper</h2><p class="quiet">${items.length?'A focused set, ready for practice.':'Select questions from the library.'}</p>${content}`;
 icons();
}
function fileFilters(topicId='source-topic'){
 return `<div class="filter-row source-filters"><label class="search-field">${icon('search')}<input type="search" id="source-search" value="${e(fileSearch)}" placeholder="Search chapter names or file numbers" aria-label="Search source documents"></label><label class="topic-select"><span class="filter-label">Chapter</span><select id="${e(topicId)}">${topicOptions(filters.topic,'All chapters')}</select></label></div>`;
}
function renderFiles(){
 const terms=fileSearch.toLowerCase().trim().split(/\s+/).filter(Boolean);
 const sources=bank.sources.filter(source=>{
  if(filters.topic&&source.topic!==filters.topic)return false;
  const text=[source.sourceCode,source.name,source.pdfName,source.original,source.topic].join(' ').toLowerCase();
  return terms.every(term=>text.includes(term));
 });
 $('#results').innerHTML=`<div class="results-toolbar"><span><strong>${sources.length}</strong> ${sources.length===1?'document':'documents'}</span></div>${sources.length?`<div class="file-list">${sources.map(sourceCard).join('')}</div>`:'<div class="empty-state"><h3>No matching files</h3></div>'}`;
 icons();
}
function sourceCard(source){const edition=source.pdfPath?'Pearson · PDF':source.wordEdition==='text'?'Pearson · Word text edition':'Pearson · Word edition';return `<article class="file-item"><span class="file-item-icon mint">${icon('file-type-2')}</span><div class="file-item-main"><span class="file-publisher">${edition}</span><button class="file-item-title source-title" data-action="view-source" data-id="${e(source.id)}">${e(source.pdfName||source.name)} · ${e(source.title)}</button><span class="quiet">${e(source.topic)}</span><small class="source-filename">${e(source.original)}</small></div><div class="file-item-actions"><button class="button secondary" data-action="view-source" data-id="${e(source.id)}">${icon('book-open')}<span>Preview</span></button>${sourcePdfLink(source)}${sourceWordLinks(source)}</div></article>`;}
function renderSources(){
 $('#main').innerHTML=`<section class="page-heading"><div><div class="eyebrow">FROM YOUR BOOKSHELF</div><h1>Source documents</h1></div><span class="source-total">${bank.sources.length} documents</span></section>${fileFilters()}<div id="source-results"><div id="results"></div></div>`;
 renderFiles();
}
function openModal(html,className='question-dialog'){const dialog=$('#dialog');dialog.className=className;dialog.innerHTML=html;dialog.showModal();icons();}
function modalHeader(title,subtitle=''){return `<div class="dialog-header"><div><h2 id="dialog-title">${e(title)}</h2>${subtitle?`<p>${e(subtitle)}</p>`:''}</div>${iconButton('close-dialog','x','Close')}</div>`;}
function showQuestion(id){
 const q=questionsById.get(id);if(!q)return;
 activeQuestion=id;
 const source=sourcesById.get(q.sourceId),saved=personal.bookmarks.includes(id);
 const answer=q.type==='MC'?`<p class="quiet">Answer: ${e(q.answer||'Not supplied')}</p>`:`<details><summary>Marking scheme</summary><div id="economics-library-answer" class="question-render"><p class="answer-text">${e(q.answerText||'Not supplied')}</p></div></details>`;
 openModal(`${modalHeader(q.code,q.topic)}<div class="question-dialog-meta"><span>${e(TYPES[q.type]||q.type)}</span><span>${e(q.publisher)}</span><span>${q.marks?`${q.marks} marks`:''}</span><button class="text-button" data-action="bookmark" data-id="${e(id)}">${icon('bookmark')}${saved?'Remove saved question':'Save question'}</button></div><div class="dialog-body"><div id="economics-library-question" class="question-render"></div>${answer}</div><div class="dialog-footer">${sourcePdfLink(source)}<button class="button secondary" data-action="close-dialog">Close</button></div>`);
 void renderQuestion($('#economics-library-question'),q,source);
 if(q.answerSegments.length){
  const target=$('#economics-library-answer');
  target?.parentElement.addEventListener('toggle',()=>{
   if(target.parentElement.open&&!target.dataset.rendered){
    target.dataset.rendered='true';void renderQuestion(target,q,source,true);
   }
  });
 }
}
function sourcePdfLink(source){
 return source?.pdfPath?`<a class="button secondary source-pdf" href="${e(source.pdfPath)}" download="${e(source.pdfName)}" title="${e(source.pdfName)}">${icon('file-down')}<span>Download PDF</span></a>`:'';
}
function sourceWordLinks(source){
 const word=`<a class="button secondary source-word" href="${e(source.downloadPath)}" download="${e(source.downloadName)}">${icon('file-down')}<span>Download DOCX</span></a>`;
 const original=source.originalDownloadPath?`<a class="button secondary source-original" href="${e(source.originalDownloadPath)}" download="${e(source.originalDownloadName||source.original)}">${icon('image')}<span>Original DOC</span></a>`:'';
 return word+original;
}
async function showDocument(id){
 const source=sourcesById.get(id);
 if(!source)return;
 const toolbar=source.pdfPath?`<div class="document-toolbar">${iconButton('document-prev','chevron-left','Previous page')}<label><span>Page</span><input id="document-page" aria-label="Document page" type="number" min="1" value="1" disabled><span id="document-page-count"></span></label>${iconButton('document-next','chevron-right','Next page')}<span class="toolbar-divider"></span>${iconButton('document-zoom-out','minus','Zoom out')}<output id="document-zoom">100%</output>${iconButton('document-zoom-in','plus','Zoom in')}${iconButton('document-fit','maximize','Fit width')}</div>`:'<p class="preview-notice">Word text edition</p>';
 openModal(`${modalHeader(source.pdfName||source.name,source.title)}<div class="document-actions"><span>${e(source.publisher)}</span>${sourcePdfLink(source)}${sourceWordLinks(source)}</div>${toolbar}<div id="document-content" class="document-content" aria-live="polite"><div class="loading"><span class="spinner"></span>Loading document...</div></div>`,'document-dialog');
 const dialog=$('#dialog'),content=$('#document-content');
 try{
  if(source.pdfPath)await previewSourcePdf({...source,path:source.pdfPath},dialog,content);
  else{
   const response=await fetch(new URL(source.textPath,document.baseURI));
   if(!response.ok)throw Error('Document could not be loaded.');
   const text=await response.text();
   if(content.isConnected&&dialog.open)renderWordTextPreview(content,text,{translate});
  }
 }catch{
  if(content.isConnected&&dialog.open)content.textContent='Document could not be loaded.';
 }
}
async function previewSourcePdf(source,dialog,content){
 const toolbar=dialog.querySelector('.document-toolbar'),pageInput=toolbar.querySelector('#document-page');
 const previous=toolbar.querySelector('[data-action="document-prev"]'),next=toolbar.querySelector('[data-action="document-next"]');
 const zoomOut=toolbar.querySelector('[data-action="document-zoom-out"]'),zoomIn=toolbar.querySelector('[data-action="document-zoom-in"]');
 let page=1,zoom=100,revision=0;
 toolbar.inert=true;
 const pages=await sourcePageCount(source);
 if(!content.isConnected||!dialog.open)return;
 pageInput.max=pages;pageInput.disabled=false;
 toolbar.querySelector('#document-page-count').textContent=`/ ${pages}`;
 async function renderPage(){
  const request=++revision;
  page=Math.max(1,Math.min(pages,page));
  pageInput.value=page;previous.disabled=page===1;next.disabled=page===pages;
  zoomOut.disabled=zoom===60;zoomIn.disabled=zoom===200;
  toolbar.querySelector('#document-zoom').textContent=`${zoom}%`;
  content.innerHTML='<div class="loading"><span class="spinner"></span>Loading page...</div>';
  try{
   const canvas=await sourcePage(source,page,Math.min(devicePixelRatio||1,2)*1.2*zoom/100);
   if(request!==revision||!content.isConnected||!dialog.open)return;
   const image=document.createElement('img');
   image.className='document-page-image';image.alt=`${source.pdfName} · Page ${page}`;
   image.style.width=`${zoom}%`;image.width=canvas.width;image.height=canvas.height;image.src=canvas.toDataURL('image/png');
   content.replaceChildren(image);
  }catch{
   if(request===revision&&content.isConnected&&dialog.open)content.textContent='Page could not be loaded.';
  }
 }
 pageInput.addEventListener('change',()=>{const value=pageInput.valueAsNumber;if(Number.isFinite(value))page=Math.trunc(value);void renderPage();});
 previous.addEventListener('click',()=>{page--;void renderPage();});
 next.addEventListener('click',()=>{page++;void renderPage();});
 zoomOut.addEventListener('click',()=>{zoom-=20;void renderPage();});
 zoomIn.addEventListener('click',()=>{zoom+=20;void renderPage();});
 toolbar.querySelector('[data-action="document-fit"]').addEventListener('click',()=>{zoom=100;void renderPage();});
 toolbar.inert=false;
 await renderPage();
}
function startSession(next, requested){
 if(!next.ids.length){toast('No matching questions');return;}
 quiz=next;saveQuiz();$('#dialog').close();navigate('quiz');
 if(next.ids.length<requested)toast(`Started with ${next.ids.length} available questions.`);
}
function quizConfig(){
 configureQuiz({biology:false,bank,personal,selected,filters,view,collectionId,effective,modalHeader,openModal,start:startSession});
}
function quizQuestions(){return (quiz?.ids||[]).map(id=>questionsById.get(id)).filter(Boolean).map(effective);}
function quizResponse(q){return String(quiz?.responses?.[q.id] || '').trim();}
function quizFeedbackVisible(q){return Boolean(quiz?.finished || (quiz?.mode==='exercise' && quizResponse(q)));}
function quizReviewMarkup(q,reveal){
 const max=Number.isFinite(Number(q.marks))&&Number(q.marks)>0?Number(q.marks):'';
 const response=quizResponse(q),incorrect=reveal&&q.type==='MC'&&/^[A-D]$/.test(q.answer||'')&&/^[A-D]$/.test(response)&&response!==q.answer;
 const paperAction=incorrect?`<button class="button secondary mistake-paper-action" data-action="add-wrong-answer-to-paper" data-id="${e(q.id)}" ${selected.has(q.id)?'disabled':''}>${icon(selected.has(q.id)?'check':'plus')}${selected.has(q.id)?'Wrong answer added':'Add wrong answer to paper'}</button>`:'';
 return `<div id="quiz-feedback" class="quiz-review" ${reveal?'':'hidden'}><h3>${q.type==='MC'?(q.answer?`Correct answer: ${e(q.answer)}`:'Answer key'):'Marking scheme'}</h3>${paperAction}${q.type!=='MC'?`<label class="mark-input">Awarded mark${max?` (out of ${max})`:''}<input id="written-mark" type="number" min="0" ${max?`max="${max}"`:''} step="1" value="${quiz.marks?.[q.id] ?? ''}" aria-label="Awarded mark"></label><p class="quiet">Written answers are self-assessed against the marking scheme.</p>`:''}<div id="quiz-answer-render" class="question-render"><p class="answer-text">${e(q.answerText||'No explanation supplied.')}</p></div></div>`;
}
function showQuizFeedback(){
 const question=effective(questionsById.get(quiz.ids[quiz.current])),review=$('#quiz-feedback');
 if(!question||!review||!quizFeedbackVisible(question))return;
 review.hidden=false;
 if(review.dataset.rendered)return;
 review.dataset.rendered='true';
 if(question.answerSegments.length)void renderQuestion($('#quiz-answer-render'),question,sourcesById.get(question.sourceId),true);
}
function renderQuiz(){
 if(quiz && quizQuestions().length){renderActiveQuiz();return;}
 $('#main').innerHTML=quizIntro('Economics',personal.history);icons();
}
function renderSettings(){$('#main').innerHTML=`<section class="page-heading"><div><div class="eyebrow">YOUR WORKSPACE</div><h1>Settings & backup</h1></div></section><section class="settings-section"><div><h2>Personal library</h2><p>Bookmarks, collections and quiz history.</p></div><div class="settings-actions"><button class="button primary" data-action="backup">${icon('download')}Export backup</button><label class="button secondary file-button">${icon('upload')}Import backup<input id="import-backup" type="file" accept=".json,application/json"></label></div></section><section class="settings-section"><div><h2>Library details</h2><p>${bank.questions.length.toLocaleString()} questions · ${bank.sources.length} source documents · ${bank.topics.length} topics</p></div></section><section class="settings-section"><div><h2>Display preferences</h2><p>Question text stays in its original language.</p></div><div class="settings-preferences"><label>Language<select id="settings-language"><option value="en" ${language==='en'?'selected':''}>English</option><option value="zh" ${language==='zh'?'selected':''}>繁體中文</option></select></label><label>Appearance<select id="settings-theme">${['light','dark','system'].map(v=>`<option value="${v}" ${theme===v?'selected':''}>${v[0].toUpperCase()+v.slice(1)}</option>`).join('')}</select></label></div></section><section class="settings-section"><div><h2>Device data</h2><p>${personal.bookmarks.length} saved questions · ${personal.collections.length} collections · ${personal.history.length} sessions</p></div><button class="button danger" data-action="reset-data">${icon('trash-2')}Reset personal data</button></section>`;icons();}
function navigate(target,id=''){
 closeNav();
 if(target==='library')libraryMode='questions';
 const hash=target==='collection'?`#collection/${encodeURIComponent(id)}`:`#${target}`;
 if(location.hash===hash)route();
 else location.hash=hash;
}
function route(){
 clearTimeout(searchTimer);
 const next=readRoute(personal);
 if(next.view!=='quiz')disposeQuestionInk();
 filtersByView.set(view==='collection'?'collection/'+collectionId:view,filters);
 view=next.view;collectionId=next.collectionId;
 filters=filtersByView.get(view==='collection'?'collection/'+collectionId:view) || emptyFilters();
 if(next.search!==null){filters=emptyFilters(next.search);libraryMode='questions';}
 page=1;closeNav();shell();window.scrollTo(0,0);
 if(next.open && questionsById.has(next.open))showQuestion(next.open);
}
async function handleExport(format){if(exporting)return;const items=[...selected].map(id=>questionsById.get(id)).filter(Boolean);if(!items.length){toast('Select at least one question.');return;}exporting=true;try{await exportPaper({questions:items,sources:bank.sources,title:$('#paper-title')?.value.trim()||'Economics practice paper',format,includeAnswers:$('#include-answers')?.checked,subjectLabel:'Economics',onProgress:(i,total)=>{const node=$('#export-progress');if(node)node.textContent=`Preparing ${i} of ${total} questions...`;}});toast(`${format==='pdf'?'PDF':'Word'} paper saved.`);}catch(error){if(error.name!=='AbortError')toast(`Export failed: ${error.message}`);}finally{exporting=false;renderPaper();}}
document.addEventListener('click',async event=>{const button=event.target.closest('[data-action]');if(!button||button.disabled)return;const action=button.dataset.action,id=button.dataset.id;if(action==='navigate')navigate(button.dataset.view);else if(action==='open-collection')navigate('collection',id);else if(action==='toggle-nav'){document.body.classList.toggle('nav-open');syncNav();}else if(action==='close-nav')closeNav();
else if(action==='browse-library'){libraryMode='questions';filtersByView.delete('library');navigate('library');}
else if(action==='clear-filters'){filters=emptyFilters();if(view==='library')history.replaceState(null,'','#library');page=1;renderLibrary();}
else if(action==='library-mode'){libraryMode=button.dataset.mode;page=1;renderLibrary();}
else if(action==='type-filter'){filters.type=button.dataset.type;page=1;renderLibrary();}else if(action==='view-question')showQuestion(id);else if(action==='view-source')showDocument(id);else if(action==='bookmark'){const index=personal.bookmarks.indexOf(id);if(index>=0)personal.bookmarks.splice(index,1);else personal.bookmarks.unshift(id);save();const quizBookmark=$('.quiz-question-heading .quiz-bookmark');if(quizBookmark?.dataset.id===id){const saved=personal.bookmarks.includes(id),label=saved?'Remove saved question':'Save question';quizBookmark.classList.toggle('is-saved',saved);quizBookmark.setAttribute('aria-pressed',String(saved));quizBookmark.setAttribute('aria-label',label);quizBookmark.title=label;}else if($('#dialog')?.open&&activeQuestion===id){$('#dialog').close();showQuestion(id);}else if($('#results'))renderResults();$('#saved-metric').textContent=personal.bookmarks.length;}else if(action==='previous-page'||action==='next-page'){page+=action==='next-page'?1:-1;renderResults();$('.question-library')?.scrollIntoView({block:'start'});}else if(action==='remove-paper'){selected.delete(id);save();renderLibrary();}else if(action==='export-pdf')handleExport('pdf');else if(action==='export-word')handleExport('word');
else if(action==='quiz-config'){
 if(quiz && !quiz.finished)openModal(`${modalHeader('Continue your quiz')}<div class="dialog-body"><p>You have a quiz in progress.</p><div class="form-actions"><button class="button secondary" data-action="new-quiz">Start a new quiz</button><button class="button primary" data-action="resume-quiz">Resume quiz</button></div></div>`,'');
 else quizConfig();
}
else if(action==='resume-quiz'){$('#dialog').close();navigate('quiz');}
else if(action==='quiz-jump' || action==='quiz-prev' || action==='quiz-next'){
 if(action==='quiz-next' && quiz.current===quiz.ids.length-1)finishQuiz();
 else {quiz.current=action==='quiz-jump'?Number(button.dataset.index):quiz.current+(action==='quiz-next'?1:-1);saveQuiz();renderActiveQuiz();}
}
else if(action==='finish-quiz')finishQuiz();
else if(action==='new-quiz')quizConfig();else if(action==='discard-quiz'){quiz=null;saveQuiz();route();}else if(action==='close-dialog')$('#dialog').close();else if(action==='new-collection'){openModal(`${modalHeader('New collection')}<form class="dialog-body" data-form="collection"><label>Collection name<input name="name" maxlength="80" required autofocus></label><button class="button primary" type="submit">${icon('folder-plus')}Create collection</button></form>`);}
});
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-action]');if(!button||button.disabled)return;
 const {action,id}=button.dataset;
 if(action==='save-exit'){saveQuiz();navigate('home');}
 else if(action==='quiz-focus')setQuizFocus(quiz,!quiz.focused,saveQuiz);
 else if(action==='quiz-ai')toggleQuizAi(button);
 else if(action==='leave-quiz')leaveQuiz();
 else if(action==='delete-history'){personal.history=personal.history.filter(h=>h.id!==id);save();renderQuiz();}
 else if(action==='clear-history')openModal(`${modalHeader('Delete quiz history')}<div class="dialog-body"><p>All saved quiz sessions will be removed from this device.</p><div class="form-actions"><button class="button secondary" data-action="close-dialog">Cancel</button><button class="button danger" data-action="confirm-clear-history">Delete all</button></div></div>`);
 else if(action==='confirm-clear-history'){personal.history=[];save();$('#dialog').close();renderQuiz();toast('Quiz history deleted.');}
});
document.addEventListener('input',event=>{
 const target=event.target;
 if(target.matches('[data-quiz-note]')&&quiz)saveQuizNote(quiz,target.dataset.quizNote,target.value,saveQuiz);
 else if(target.id==='search'){
  filters.search=target.value;
  if(location.hash.startsWith('#library?'))history.replaceState(null,'','#library');
  page=1;clearTimeout(searchTimer);searchTimer=setTimeout(renderResults,120);
 }else if(target.id==='source-search'){
  fileSearch=target.value;renderFiles();
 }else if(target.id==='written-answer'&&quiz&&!quiz.finished){
  recordQuizAnswer(quiz,target,{saveQuiz,showQuizFeedback,refreshExercise});
 }else if(target.id==='written-mark'&&quiz){
  const id=quizQuestions()[quiz.current]?.id;
  if(id){quiz.marks=quiz.marks||{};if(target.value==='')delete quiz.marks[id];else quiz.marks[id]=Number(target.value);saveQuiz();}
 }
}
);
document.addEventListener('change',async event=>{const target=event.target;if(target.id==='language-select'||target.id==='settings-language'){setLanguage(target.value);shell();}else if(target.id==='theme-select'||target.id==='settings-theme'){applyTheme(target.value);shell();}else if(target.id==='topic-filter'){filters.topic=target.value;page=1;renderResults();}else if(target.id==='source-topic'){filters.topic=target.value;renderFiles();}else if(target.id==='publisher-filter'){filters.publisher=target.value;page=1;renderResults();}else if(target.id==='sort'){filters.sort=target.value;page=1;renderResults();}else if(target.dataset.select){target.checked?selected.add(target.dataset.select):selected.delete(target.dataset.select);save();renderPaper();renderResults();}
else if(target.id==='select-page'){matchingQuestions().slice((page-1)*12,page*12).forEach(q=>target.checked?selected.add(q.id):selected.delete(q.id));save();renderPaper();renderResults();}
else if(target.name==='quiz-answer'&&quiz&&!quiz.finished){recordQuizAnswer(quiz,target,{saveQuiz,showQuizFeedback,refreshExercise});}else if(target.id==='import-backup'){try{const file=target.files[0];if(!file)return;const restored=validateBackup(JSON.parse(await file.text()),questionsById.keys());personal={...restored,bookmarks:[...new Set([...personal.bookmarks,...restored.bookmarks])]};save();shell();toast('Backup imported.');}catch(error){toast(error.message);}target.value='';}});
document.addEventListener('submit',event=>{const form=event.target;if(!form.dataset.form)return;event.preventDefault();if(form.dataset.form==='collection'){const name=new FormData(form).get('name').trim();if(name){personal.collections.push({id:crypto.randomUUID(),name,ids:[...selected]});save();$('#dialog').close();shell();}}});
document.querySelector('.skip-link').addEventListener('click',event=>{event.preventDefault();$('#main')?.focus();});
window.addEventListener('hashchange',route);window.addEventListener('resize',syncNav);document.addEventListener('keydown',event=>{if(event.key==='Escape'&&document.body.classList.contains('nav-open'))closeNav();});document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&quiz?.focused)setQuizFocus(quiz,false,saveQuiz);});
async function start(){try{bank=await loadEconomics();bank.sources.sort((a,b)=>Number(a.sourceCode)-Number(b.sourceCode));bank.topics=[...new Set(bank.sources.map(source=>source.topic))];questionsById=new Map(bank.questions.map(q=>[q.id,q]));sourcesById=new Map(bank.sources.map(s=>[s.id,s]));try{const raw=JSON.parse(readStored(STORAGE));if(raw){personal=validateBackup(raw,questionsById.keys());selected=new Set((raw.selected||[]).filter(id=>questionsById.has(id)));}}catch{}try{quiz=restoreQuiz(JSON.parse(readStored(QUIZ_STORAGE)),questionsById.keys());}catch{}route();}catch(error){console.error(error);$('#app').innerHTML=`<main class="startup"><span class="brand-symbol">${icon('trending-up')}</span><h1>Economics Bank could not load</h1><p>${e(error.message)}</p></main>`;icons();}}
start();

function renderQuizLayout(aiOpen){
 const items=quizQuestions();
 if(!items.length)return;
 quiz.current=Math.max(0,Math.min(quiz.current||0,items.length-1));
 const q=items[quiz.current],score=scoreQuiz(items,quiz.responses),reveal=quizFeedbackVisible(q),atEnd=quiz.current===items.length-1;
 $('#main').innerHTML=`<section class="page-heading quiz-session-heading"><div><div class="eyebrow">${quiz.finished?'SESSION COMPLETE':'IN PRACTICE'}</div><h1>${quiz.finished?'Your quiz results':'Economics practice'}</h1><p>${items.length} questions · ${[...new Set(items.map(item=>item.topic))].length} topics · ${quiz.mode==='exercise'?'Exercise':'Exam'} mode</p></div><div class="heading-actions"><button class="button ${quiz.finished?'secondary':'primary'}" data-action="${quiz.finished?'new-quiz':'finish-quiz'}">${icon(quiz.finished?'plus':'flag')}${quiz.finished?'New quiz':'Finish quiz'}</button></div></section>${quiz.finished?`<section class="quiz-score"><div><strong>${score.percent===null?'Complete':score.percent+'%'}</strong><span>Multiple-choice score</span></div><div><strong>${score.answered} / ${score.count}</strong><span>Answered</span></div></section>`:''}${quiz.finished?'':quizProgress(score)}
    <div class="quiz-workspace">${quizNavigation(quiz,items)}<section class="quiz-question"><div class="quiz-question-heading"><span class="type-badge ${q.type.toLowerCase()}">${e(TYPES[q.type]||q.type)}</span><span>Question ${quiz.current+1} of ${items.length}</span><span class="quiet">${e(q.code)}</span></div>${sourcesById.get(q.sourceId)?.pdfPath&&q.segments.length?'':quizInkToolbarMarkup(q.id,quiz,aiOpen)}<div id="economics-quiz-render" class="question-render"></div>${q.type==='MC'?`<fieldset class="answer-options"><legend>Your answer</legend>${['A','B','C','D'].map(letter=>{const state=reveal&&q.answer?(q.answer===letter?'correct-option':quiz.responses[q.id]===letter?'incorrect-option':''):'';return `<label class="answer-option ${quiz.responses[q.id]===letter?'chosen':''} ${state}"><input type="radio" name="quiz-answer" value="${letter}" ${quiz.responses[q.id]===letter?'checked':''} ${quiz.finished?'disabled':''}><span>${letter}</span>${reveal&&q.answer===letter?icon('check'):''}</label>`;}).join('')}</fieldset>`:`<label class="written-answer">Your answer<textarea id="written-answer" rows="6" ${quiz.finished?'readonly':''}>${e(quiz.responses[q.id]||'')}</textarea></label>`}${quizReviewMarkup(q,reveal)}${quizAiPanelMarkup(quiz,q,aiTutor.markup(q),aiOpen)}<div class="quiz-question-footer"><button class="button secondary" data-action="quiz-prev" ${quiz.current===0?'disabled':''}>${icon('chevron-left')}Previous</button><button class="button secondary" data-action="quiz-next">${atEnd?icon('check')+'Submit quiz':'Next'+icon('chevron-right')}</button></div></section></div>`;
 icons();
 const savedInQuiz=personal.bookmarks.includes(q.id),bookmarkLabel=savedInQuiz?'Remove saved question':'Save question';
 $('.quiz-question-heading').insertAdjacentHTML('beforeend',`<button class="icon-button bookmark quiz-bookmark ${savedInQuiz?'is-saved':''}" data-action="bookmark" data-id="${e(q.id)}" aria-pressed="${savedInQuiz}" title="${e(bookmarkLabel)}" aria-label="${e(bookmarkLabel)}">${icon('bookmark')}</button>`);
 icons();
}
function addMistakeNotebookShortcut(){
 const notebook=findMistakeNotebook(personal);
 if(!quiz?.finished||!notebook||!quiz.ids.some(id=>notebook.ids.includes(id)))return;
 $('.quiz-score')?.insertAdjacentHTML('beforeend',`<button class="button secondary" data-action="open-collection" data-id="${e(notebook.id)}">${icon('book-open')}Open ${e(MISTAKE_NOTEBOOK_NAME)}</button>`);
}
function showQuizQuestion(question,previousPaper,aiOpen){
 const target=$('#economics-quiz-render'),source=sourcesById.get(question.sourceId);
 if(!source?.pdfPath||!question.segments.length){
  void renderQuestion(target,question,source).then(()=>mountQuestionInk(target,quiz,question.id,saveQuiz));
  return;
 }
 // Keep the paper and its zoom when Exercise mode rerenders after an answer.
 if(previousPaper?.dataset.question===question.id&&previousPaper.dataset.sessionId===quiz.sessionId){target.replaceWith(previousPaper);return;}
 target.outerHTML=`<section class="quiz-pdf-paper" data-question="${e(question.id)}" data-session-id="${e(quiz.sessionId)}"><div class="quiz-pdf-toolbar"><span>${e(source.pdfName)}</span><button type="button" class="icon-button" aria-pressed="false" aria-label="Enlarge PDF question" title="Enlarge PDF question" aria-controls="economics-quiz-render">${icon('zoom-in')}</button></div>${quizInkToolbarMarkup(question.id,quiz,aiOpen)}<div id="economics-quiz-render" class="question-render quiz-pdf-scroll" role="region" aria-label="Question from the original PDF"></div></section>`;
 const paper=$('.quiz-pdf-paper'),viewer=$('#economics-quiz-render'),zoom=paper.querySelector('button');
 zoom.addEventListener('click',()=>{
  const enlarged=paper.classList.toggle('is-enlarged');
  zoom.setAttribute('aria-pressed',String(enlarged));
  zoom.title=enlarged?'Fit PDF question to width':'Enlarge PDF question';
  zoom.innerHTML=icon(enlarged?'zoom-out':'zoom-in');
  if(enlarged)viewer.tabIndex=0;
  else{viewer.removeAttribute('tabindex');viewer.scrollLeft=0;}
  icons();
 });
 void renderQuestion(viewer,question,source,false,{scale:2.6}).then(()=>mountQuestionInk(viewer,quiz,question.id,saveQuiz));
}
function renderActiveQuiz(){
 const aiOpen=Boolean($('#quiz-ai-panel')&&!$('#quiz-ai-panel').hidden);
 const previousPaper=$('.quiz-pdf-paper');
 renderQuizLayout(aiOpen);
 revealQuizNumber();
 if(quiz&&view==='quiz'){
  addMistakeNotebookShortcut();
  const question=effective(questionsById.get(quiz.ids[quiz.current]));
  if(question){
   showQuizQuestion(question,previousPaper,aiOpen);
   showQuizFeedback();
   if(quiz.finished){
    const source=sourcesById.get(question.sourceId);
    $('#quiz-feedback')?.insertAdjacentHTML('beforeend',sourcePdfLink(source));
   }
   $('#quiz-feedback')?.insertAdjacentHTML('beforebegin',quizNoteMarkup(quiz,question.id,quiz.current+1));
  }
  icons();
 }
 if(quiz && !quiz.finished){
  const finish=$('[data-action="finish-quiz"]');
  finish?.insertAdjacentHTML('beforebegin','<div class="heading-actions"></div>');
  $('.heading-actions')?.append(finish);
  $('.heading-actions')?.insertAdjacentHTML('beforeend',`<button class="button secondary" data-action="save-exit">${icon('log-out')}Save & exit</button>`);
  $('.quiz-navigation')?.insertAdjacentHTML('beforeend',`<button class="text-button" data-action="leave-quiz">${icon('square')}End early</button>`);
  icons();
 }
}
document.addEventListener('change',event=>{
 const target=event.target;
 if(target.id==='quiz-range'){quiz.current=Number(target.value);saveQuiz();renderActiveQuiz();}
});
function refreshExercise(){
 const question=effective(questionsById.get(quiz.ids[quiz.current]));
 if(addIncorrectAnswersToNotebook([question],quiz.responses,personal).length){save();shell();}
 else renderActiveQuiz();
}
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-action="add-wrong-answer-to-paper"]');
 if(!button||!quiz||!quiz.ids.includes(button.dataset.id))return;
 selected.add(button.dataset.id);save();renderPaper();renderActiveQuiz();toast('Wrong answer added to your paper.');
});
