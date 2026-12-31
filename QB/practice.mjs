import {createQuizSessionId,escapeHtml as e, filterQuestions, sampleQuestions, TYPES} from './lib.mjs';
import {language, translate} from './preferences.mjs';
import {topicLabel} from './taxonomy.mjs';

export function quizProgress({answered, count, timed=false}) {
  return `<section class="quiz-progress">
    <div class="quiz-progress-stats" role="status" aria-atomic="true">
      <strong>${translate(`${answered} of ${count} answered`)}</strong>
      <span class="quiz-progress-left">${translate(`${count-answered} left`)}</span>
      ${timed?'<span class="timer"><i data-lucide="timer" aria-hidden="true"></i><span id="quiz-timer"></span></span>':''}
      <b>${progressPercent(answered, count)}</b>
    </div>
    <div class="quiz-track" role="progressbar" aria-label="Quiz progress" aria-valuemin="0" aria-valuemax="${count}" aria-valuenow="${answered}">
      <div class="quiz-fill" style="width:${100*answered/count}%"></div>
    </div>
  </section>`;
}

function progressPercent(answered, count) {
  if (answered && answered*100<count) return '&lt;1%';
  return `${answered===count ? 100 : Math.min(99,Math.round(100*answered/count))}%`;
}

export function quizFocusButton(quiz) {
  const focused=Boolean(quiz.focused),label=translate(focused?'Exit full screen':'Enter full screen');
  return `<button class="icon-button quiz-focus-button" data-action="quiz-focus" aria-pressed="${focused}" title="${label}" aria-label="${label}"><i data-lucide="${focused?'minimize-2':'maximize-2'}" aria-hidden="true"></i></button>`;
}

export function quizAiPanelMarkup(quiz, question, tutorMarkup, open=false) {
  if (tutorMarkup) return `<div id="quiz-ai-panel" class="quiz-ai-panel" ${open?'':'hidden'}>${tutorMarkup}</div>`;
  const message=quiz.mode==='exam'&&!quiz.finished
    ? 'Finish the exam to use the AI tutor.'
    : question.type==='MC'&&!quiz.responses?.[question.id]
      ? 'Choose an answer before asking the AI tutor.'
      : 'The AI tutor is unavailable for this question.';
  return `<div id="quiz-ai-panel" class="quiz-ai-panel" ${open?'':'hidden'}><section class="ai-tutor" aria-label="${translate('AI tutor')}"><p class="quiet">${translate(message)}</p></section></div>`;
}

export function toggleQuizAi(button) {
  const panel=document.getElementById(button.getAttribute('aria-controls'));
  if (!panel) return;
  const open=panel.hidden;
  panel.hidden=!open;
  button.setAttribute('aria-pressed',String(open));
  if (open) panel.scrollIntoView({block:'nearest'});
}

export function setQuizFocus(quiz, focused, saveQuiz) {
  if(!quiz)return;
  quiz.focused=focused;
  document.body.classList.toggle('quiz-focus',focused);
  const button=document.querySelector('.quiz-focus-button');
  if(button) {
    const label=translate(focused?'Exit full screen':'Enter full screen');
    button.setAttribute('aria-pressed',String(focused));
    button.setAttribute('aria-label',label);
    button.title=label;
    button.innerHTML=`<i data-lucide="${focused?'minimize-2':'maximize-2'}" aria-hidden="true"></i>`;
    window.lucide?.createIcons();
  }
  if(focused && !document.fullscreenElement)document.documentElement.requestFullscreen?.().catch(()=>{});
  else if(!focused && document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});
  saveQuiz();
}

// Exercise feedback replaces the question DOM. Animate the new bar from the previous position.
export function recordQuizAnswer(quiz, input, {saveQuiz, showQuizFeedback, refreshExercise}) {
  const id = quiz.ids[quiz.current];
  const hadAnswer = Boolean(quiz.responses[id]?.trim());
  const hasAnswer = Boolean(input.value.trim());
  const previous = Number(document.querySelector('.quiz-track').getAttribute('aria-valuenow'));
  quiz.responses[id] = input.value;
  saveQuiz();
  if (input.name==='quiz-answer' && quiz.mode==='exercise') {
    refreshExercise();
  } else {
    if (input.name==='quiz-answer') {
      document.querySelectorAll('.answer-option').forEach(label=>label.classList.toggle('chosen',label.querySelector('input').checked));
    } else if (quiz.mode==='exercise') showQuizFeedback();
    document.querySelector('.quiz-numbers .current').classList.toggle('answered',hasAnswer);
  }
  if (hadAnswer===hasAnswer) return;
  const count = quiz.ids.length;
  const answered = previous + (hasAnswer ? 1 : -1);
  const progress = document.querySelector('.quiz-progress');
  const track = progress.querySelector('.quiz-track');
  const fill = track.firstElementChild;
  track.setAttribute('aria-valuenow',answered);
  progress.querySelector('strong').textContent = translate(`${answered} of ${count} answered`);
  progress.querySelector('.quiz-progress-left').textContent = translate(`${count-answered} left`);
  progress.querySelector('b').innerHTML = progressPercent(answered, count);
  fill.style.width = `${100*answered/count}%`;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const timing = {duration:560,easing:'cubic-bezier(.22,1,.36,1)'};
  fill.getAnimations().forEach(animation=>animation.cancel());
  fill.animate([{width:`${100*previous/count}%`},{width:fill.style.width}],timing);
  if (hasAnswer) {
    progress.querySelector('strong').animate([{transform:'translateY(2px)',opacity:.55},{transform:'none',opacity:1}],timing);
    fill.animate([{filter:'brightness(1)'},{filter:'brightness(1.32)',offset:.32},{filter:'brightness(1)'}],{duration:640});
  }
}

export function revealQuizNumber() {
  const current = document.querySelector('.quiz-numbers .current');
  if (!current) return;
  const list = current.parentElement;
  list.scrollTop = Math.max(0, current.offsetTop + current.offsetHeight + 4 - list.clientHeight);
}

export function quizNavigation(quiz, items) {
  const size = 24;
  const start = Math.floor(quiz.current/size)*size;
  const ranges = items.length>size ? `<select id="quiz-range" aria-label="Question range">${Array.from({length:Math.ceil(items.length/size)},(_,i)=>{
    const first = i*size;
    return `<option value="${first}" ${first===start?'selected':''}>${first+1}–${Math.min(first+size,items.length)}</option>`;
  }).join('')}</select>` : '';
  return `<aside class="quiz-navigation">
    <div class="quiz-range-heading"><h2>Questions</h2>${ranges}</div>
    <div class="quiz-numbers">${items.slice(start,start+size).map((item,index)=>{
      const i = start+index;
      const answer = quiz.responses[item.id]?.trim();
      const reveal = quiz.finished || (quiz.mode==='exercise' && answer);
      const state = reveal && item.answer ? (answer===item.answer?'correct':'incorrect') : '';
      return `<button class="${i===quiz.current?'current':''} ${answer?'answered':''} ${state}" data-action="quiz-jump" data-index="${i}" aria-label="Question ${i+1}" ${i===quiz.current?'aria-current="step"':''}>${i+1}</button>`;
    }).join('')}</div>
    ${quiz.finished?'':'<button class="text-button danger-text" data-action="discard-quiz">Discard session</button>'}
  </aside>`;
}

export function quizNoteMarkup(quiz, questionId, questionNumber) {
  const note = quiz.notes?.[questionId] || '';
  return `<details class="quiz-note" ${note ? 'open' : ''}>
    <summary><i data-lucide="notebook-pen" aria-hidden="true"></i>Jot a note</summary>
    <label class="sr-only" for="quiz-note-${e(questionId)}">Note for question ${questionNumber}</label>
    <textarea id="quiz-note-${e(questionId)}" data-quiz-note="${e(questionId)}" rows="3" maxlength="2000" placeholder="Write a note about this question...">${e(note)}</textarea>
  </details>`;
}

export function saveQuizNote(quiz, questionId, value, saveQuiz) {
  if (!quiz?.ids.includes(questionId)) return;
  quiz.notes ||= {};
  const note = String(value ?? '').slice(0, 2000);
  if (note) quiz.notes[questionId] = note;
  else delete quiz.notes[questionId];
  saveQuiz();
}

function session(questions, count, mode='exercise', minutes=0) {
  return {
    sessionId:createQuizSessionId(), ids:sampleQuestions(questions, count).map(q=>q.id), responses:{}, marks:{}, notes:{}, ink:{}, current:0, focused:false,
    mode, started:new Date().toISOString(), deadline:minutes ? Date.now()+minutes*60000 : null, finished:false,
  };
}

export function configureQuiz({biology, bank, personal, selected, filters, view, collectionId, effective, modalHeader, openModal, start}) {
  const pools = [['all','Entire library'], ['saved','Saved questions']];
  if (selected.size) pools.push(['selected','Selected questions']);
  for (const collection of personal.collections) pools.push([collection.id, collection.name]);
  const defaultPool = view==='collection' ? collectionId : view==='saved' ? 'saved' : 'all';
  const types = Object.entries(TYPES).filter(([key])=>biology || key!=='Essay');
  const defaultType = filters.type || (defaultPool==='all' ? 'MC' : '');
  const topics = new Set(bank.topics);
  for (const q of bank.questions) {
    if (personal.overrides[q.id]?.topic || !topics.has(q.topic)) topics.add(effective(q).topic);
  }
  const options = (choices, value) => choices.map(([id, label])=>
    `<option value="${e(id)}" ${id===value?'selected':''}>${e(label)}</option>`).join('');
  openModal(`${modalHeader('Create a practice quiz')}
    <form class="dialog-body" data-form="quiz">
      <fieldset>
        <legend>Choose topics</legend>
        <label class="search-field topic-search"><i data-lucide="search" aria-hidden="true"></i>
          <input type="search" placeholder="Find a topic" aria-label="Find a topic" id="topic-query" autocomplete="off">
        </label>
        <div class="topic-tools">
          <label class="checkbox-label"><input type="checkbox" id="quiz-all-topics"><span>Select all</span></label>
          <span class="selection-count" role="status"></span>
        </div>
        <div class="quiz-topic-list">${[...topics].map(t=>`
          <label class="checkbox-label"><input type="checkbox" name="topics" value="${e(t)}" ${filters.topic===t?'checked':''}><span data-content>${e(topicLabel(t,language))}</span><small></small></label>`).join('')}
          <p class="quiet" hidden>No matching topics</p>
        </div>
      </fieldset>
      <details class="quiz-advanced">
        <summary><i data-lucide="sliders-horizontal" aria-hidden="true"></i>Advanced settings<i data-lucide="chevron-down" aria-hidden="true"></i></summary>
        <div class="form-grid">
        <label>Question pool<select name="pool">${options(pools, defaultPool)}</select></label>
        ${biology?`<label>Question bank<select id="quiz-publisher" name="publisher">${options([['','Oxford and Aristo'],['Oxford','Oxford'],['Aristo','Aristo']],filters.publisher)}</select></label>`:''}
        <label>Question type<select name="type">${options([['','Mixed questions'],...types],defaultType)}</select></label>
        <div class="quiz-count">
          <label for="quiz-count">Number of questions</label>
          <div><input id="quiz-count" name="count" type="number" inputmode="numeric" min="1" step="1">
            <button type="button" aria-label="Use all matching questions" title="Use all matching questions"><i data-lucide="infinity" aria-hidden="true"></i>All</button>
          </div>
        </div>
        <label>Quiz mode<select name="mode"><option value="exercise">Exercise</option><option value="exam">Exam</option></select></label>
        ${biology?'<label>Time limit (minutes)<input name="minutes" type="number" min="0" max="180" value="0" required></label>':''}
        </div>
        <p class="mode-status quiet" role="status"></p>
        ${biology?'<p class="quiet quiz-bank-note">Oxford quizzes use standalone text questions; questions needing missing figures are excluded.</p>':''}
      </details>
      <div class="quiz-submit">
        <div><strong id="quiz-summary"></strong><span class="quiet quiz-available" id="quiz-available" role="status"></span></div>
        <button class="button primary" type="submit"><i data-lucide="play" aria-hidden="true"></i>Start quiz</button>
      </div>
    </form>`, 'quiz-config-dialog');

  const form = document.querySelector('[data-form="quiz"]');
  const all = form.querySelector('#quiz-all-topics');
  const inputs = [...form.querySelectorAll('[name="topics"]')];
  const query = form.querySelector('#topic-query');
  const submit = form.querySelector('button[type="submit"]');
  const countInput = form.elements.count;
  const allQuestions = form.querySelector('.quiz-count button');
  const visible = () => inputs.filter(input=>!input.disabled && !input.parentElement.hidden);
  const advanced = form.querySelector('.quiz-advanced');
  let candidates;
  function updateSelectAll() {
    const shown = visible();
    const count = shown.filter(input=>input.checked).length;
    all.disabled = !shown.length;
    all.checked = !!shown.length && count===shown.length;
    all.indeterminate = !!count && !all.checked;
    all.nextElementSibling.textContent = translate(query.value.trim()?'Select results':'Select all');
  }
  function requestedCount() {
    return countInput.value === '' ? candidates.length : countInput.valueAsNumber;
  }
  function updateSummary() {
    const unlimited = countInput.value === '' && !countInput.validity.badInput;
    allQuestions.setAttribute('aria-pressed', String(unlimited));
    countInput.placeholder = String(candidates.length);
    const count = countInput.validity.valid ? Math.min(candidates.length, requestedCount()) : 0;
    const type = TYPES[form.elements.type.value] || 'Mixed questions';
    form.querySelector('#quiz-summary').textContent = count ? `${translate(`${count} ${count===1?'question':'questions'}`)} · ${translate(type)}` : '';
    form.querySelector('#quiz-available').textContent = translate(unlimited && count ? 'All matching questions' : `${candidates.length} matching questions`);
  }
  function update() {
    form.querySelector('.mode-status').textContent = translate(form.elements.mode.value==='exercise' ? 'Feedback after each answer' : 'Feedback after submission');
    const {pool, type, publisher} = form.elements;
    const ids = pool.value==='saved' ? personal.bookmarks : pool.value==='selected' ? [...selected] : personal.collections.find(c=>c.id===pool.value)?.ids;
    const questions = filterQuestions(bank.questions, {type:type.value, publisher:publisher?.value, overrides:personal.overrides, collectionIds:ids || null});
    const counts = new Map();
    const withTopics = questions.map(q=>[q, effective(q).topic]);
    for (const [,topic] of withTopics) counts.set(topic,(counts.get(topic)||0)+1);
    const chosen = new Set();
    for (const input of inputs) {
      const count = counts.get(input.value) || 0;
      input.disabled = !count;
      if (count && input.checked) chosen.add(input.value);
      input.parentElement.classList.toggle('unavailable', !count);
      input.parentElement.querySelector('small').textContent = count;
    }
    updateSelectAll();
    form.querySelector('.selection-count').textContent = translate(chosen.size ? `${chosen.size} ${chosen.size===1?'topic':'topics'} selected` : 'No topics selected');
    candidates = withTopics.filter(([,topic])=>chosen.has(topic)).map(([q])=>q);
    submit.disabled = !candidates.length;
    updateSummary();
  }
  query.addEventListener('input', () => {
    const term = query.value.trim().toLowerCase();
    for (const input of inputs) {
      const label = input.parentElement;
      label.hidden = !`${input.value} ${label.querySelector('span').textContent}`.toLowerCase().includes(term);
    }
    form.querySelector('.quiz-topic-list p').hidden = inputs.some(input => !input.parentElement.hidden);
    updateSelectAll();
  });
  query.addEventListener('keydown', event=>{if(event.key==='Enter')event.preventDefault();});
  countInput.addEventListener('input',updateSummary);
  allQuestions.addEventListener('click',()=>{countInput.value='';updateSummary();});
  form.addEventListener('invalid',()=>{advanced.open=true;},true);
  advanced.addEventListener('toggle',()=>{
    const dialog = form.closest('dialog');
    dialog.scrollTop = advanced.open ? dialog.scrollHeight : 0;
  });
  form.addEventListener('change', ({target}) => {
    if (target===all) visible().forEach(input=>{input.checked=all.checked;});
    update();
  });
  form.addEventListener('submit', event=>{
    event.preventDefault();
    if (!candidates.length) return;
    const {mode, minutes} = form.elements;
    const count = requestedCount();
    start(session(candidates, count, mode.value, minutes?.valueAsNumber), count);
  });
  update();
  form.querySelector('.quiz-topic-list input:checked')?.closest('label').scrollIntoView({block:'nearest'});
}
