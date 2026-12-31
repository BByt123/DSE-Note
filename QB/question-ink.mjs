import {escapeHtml as e,QUIZ_INK_LIMITS} from './lib.mjs';
import {translate} from './preferences.mjs';
import {quizFocusButton} from './practice.mjs';

const icon=name=>`<i data-lucide="${name}" aria-hidden="true"></i>`;
let activeController=null;

export function quizInkToolbarMarkup(questionId, quiz={focused:false}, aiOpen=false) {
 return `<div class="quiz-ink-toolbar" data-ink-toolbar="${e(questionId)}" role="toolbar" aria-label="${e(translate('Question handwriting tools'))}">
  <button class="icon-button" type="button" data-ink-mode="pen" aria-pressed="false" title="${e(translate('Pen'))}" aria-label="${e(translate('Pen'))}">${icon('pencil')}</button>
  <button class="icon-button" type="button" data-ink-mode="highlighter" aria-pressed="false" title="${e(translate('Highlighter'))}" aria-label="${e(translate('Highlighter'))}">${icon('highlighter')}</button>
  <button class="icon-button" type="button" data-ink-mode="line" aria-pressed="false" title="${e(translate('Straight line'))}" aria-label="${e(translate('Straight line'))}">${icon('minus')}</button>
  <label class="ink-control"><span class="sr-only">${e(translate('Ink color'))}</span><input type="color" data-ink-color value="#2459a6" aria-label="${e(translate('Ink color'))}"></label>
  <label class="ink-control ink-size-control"><span class="sr-only">${e(translate('Pen size'))}</span><input type="range" data-ink-size min="1" max="6" value="2" aria-label="${e(translate('Pen size'))}" title="${e(translate('Pen size'))}"></label>
  <button class="icon-button" type="button" data-ink-action="undo" disabled title="${e(translate('Undo last stroke'))}" aria-label="${e(translate('Undo last stroke'))}">${icon('undo-2')}</button>
  <button class="icon-button" type="button" data-ink-action="clear" disabled title="${e(translate('Clear ink'))}" aria-label="${e(translate('Clear ink'))}">${icon('trash-2')}</button>
  <span class="ink-toolbar-divider" aria-hidden="true"></span>
  ${quizFocusButton(quiz)}
  <button class="icon-button quiz-ai-button" type="button" data-action="quiz-ai" aria-pressed="${aiOpen}" aria-controls="quiz-ai-panel" title="${e(translate('AI tutor'))}" aria-label="${e(translate('AI tutor'))}">${icon('sparkles')}</button>
 </div>`;
}

export function disposeQuestionInk() {
 activeController?.dispose();
 activeController=null;
}

export function mountQuestionInk(container,quiz,questionId,saveQuiz) {
 const toolbar=container?.parentElement?.querySelector('[data-ink-toolbar]');
 if(!container?.isConnected || !toolbar || container.querySelector('.question-ink-surface'))return;
 if(container.querySelector('.error-inline'))return;
 disposeQuestionInk();

 const surface=document.createElement('div');
 surface.className='question-ink-surface';
 while(container.firstChild)surface.append(container.firstChild);
 const canvas=document.createElement('canvas');
 canvas.className='question-ink-canvas';
 canvas.setAttribute('aria-hidden','true');
 surface.append(canvas);
 container.replaceChildren(surface);

 const tools=[...toolbar.querySelectorAll('[data-ink-mode]')];
 const color=toolbar.querySelector('[data-ink-color]');
 const size=toolbar.querySelector('[data-ink-size]');
 const undo=toolbar.querySelector('[data-ink-action="undo"]');
 const clear=toolbar.querySelector('[data-ink-action="clear"]');
 const abort=new AbortController();
 let activeTool=null,drawing=false,activeStroke=null,resizeFrame=0;
 const toolColors={pen:color.value,highlighter:'#f6d44a',line:color.value};
 const strokes=()=>quiz.ink?.[questionId] || [];

 function syncToolbar() {
  const hasStrokes=strokes().length>0;
  undo.disabled=!hasStrokes;
  clear.disabled=!hasStrokes;
 }

 function draw() {
  const width=canvas.clientWidth,height=canvas.clientHeight;
  if(!width || !height)return;
  const context=canvas.getContext('2d');
  context.clearRect(0,0,canvas.width,canvas.height);
  context.save();
  context.scale(canvas.width/width,canvas.height/height);
  for(const stroke of [...strokes(),...(activeStroke?[activeStroke]:[])]) {
   if(!stroke.points.length)continue;
   context.beginPath();
   context.strokeStyle=stroke.color;
   context.fillStyle=stroke.color;
   context.lineWidth=stroke.width*(stroke.tool==='highlighter'?4:1);
   context.globalAlpha=stroke.tool==='highlighter' ? 0.52 : 1;
   context.globalCompositeOperation=stroke.tool==='highlighter'?'multiply':'source-over';
   context.lineCap='round';
   context.lineJoin='round';
   const first=stroke.points[0];
   context.moveTo(first[0]/10000*width,first[1]/10000*height);
   if(stroke.points.length===1) {
    context.arc(first[0]/10000*width,first[1]/10000*height,context.lineWidth/2,0,Math.PI*2);
    context.fill();
   } else {
    const points=stroke.tool==='line'?stroke.points.slice(-1):stroke.points.slice(1);
    for(const point of points)context.lineTo(point[0]/10000*width,point[1]/10000*height);
    context.stroke();
   }
  }
  context.restore();
 }

 function resize() {
  const content=[...surface.children].filter(child=>child!==canvas);
  const width=Math.max(surface.clientWidth,...content.map(child=>child.offsetLeft+child.offsetWidth));
  const height=Math.max(surface.clientHeight,...content.map(child=>child.offsetTop+child.offsetHeight));
  if(!width || !height)return;
  const ratio=Math.min(window.devicePixelRatio||1,2,Math.sqrt(8000000/(width*height)));
  canvas.style.width=`${width}px`;
  canvas.style.height=`${height}px`;
  const pixelWidth=Math.ceil(width*ratio),pixelHeight=Math.ceil(height*ratio);
  if(canvas.width!==pixelWidth)canvas.width=pixelWidth;
  if(canvas.height!==pixelHeight)canvas.height=pixelHeight;
  draw();
 }

 function scheduleResize() {
  cancelAnimationFrame(resizeFrame);
  resizeFrame=requestAnimationFrame(resize);
 }

 function addPoint(event) {
  const rect=canvas.getBoundingClientRect();
  const x=Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width));
  const y=Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height));
  const previous=activeStroke.points.at(-1);
  if(previous) {
   const dx=(x-previous[0]/10000)*rect.width,dy=(y-previous[1]/10000)*rect.height;
   if(dx*dx+dy*dy<2.25)return;
  }
  if(activeStroke.points.length>=QUIZ_INK_LIMITS.maxPointsPerStroke)return;
  activeStroke.points.push([Math.round(x*10000),Math.round(y*10000)]);
 }

 function finishStroke(event) {
  if(!activeStroke)return;
  if(event) addPoint(event);
  const completed=activeStroke;
  activeStroke=null;
  drawing=false;
  try{canvas.releasePointerCapture(event.pointerId);}catch{}
  const next=[...strokes(),completed].slice(-QUIZ_INK_LIMITS.maxStrokesPerQuestion);
  quiz.ink||={};
  quiz.ink[questionId]=next;
  trimSessionInk(quiz.ink);
  saveQuiz();
  syncToolbar();
  draw();
 }

 function setMode(button) {
  const selected=button.getAttribute('aria-pressed')!=='true';
  const mode=button.dataset.inkMode;
  activeTool=selected?mode:null;
  for(const tool of tools)tool.setAttribute('aria-pressed',String(tool===button&&selected));
  if(selected)color.value=toolColors[mode];
  surface.classList.toggle('is-drawing',selected);
  surface.classList.toggle('is-highlighting',selected&&mode==='highlighter');
  surface.classList.toggle('is-straight-line',selected&&mode==='line');
 }

 toolbar.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(button?.matches('[data-ink-mode]'))setMode(button);
  else if(button===undo) {
   const next=strokes().slice(0,-1);
   quiz.ink||={};
   if(next.length)quiz.ink[questionId]=next;
   else delete quiz.ink[questionId];
   saveQuiz();syncToolbar();draw();
  } else if(button===clear) {
   delete quiz.ink?.[questionId];
   saveQuiz();syncToolbar();draw();
  }
 },{signal:abort.signal});
 canvas.addEventListener('pointerdown',event=>{
  if(!surface.classList.contains('is-drawing') || !event.isPrimary || (event.pointerType==='mouse'&&event.button!==0))return;
  event.preventDefault();
  activeStroke={tool:activeTool,color:color.value,width:Number(size.value),createdAt:Date.now(),points:[]};
  drawing=true;
  canvas.setPointerCapture(event.pointerId);
  addPoint(event);draw();
 },{signal:abort.signal});
 canvas.addEventListener('pointermove',event=>{
  if(!drawing || !activeStroke)return;
  event.preventDefault();
  const coalesced=event.getCoalescedEvents?.();
  const events=coalesced?.length?coalesced:[event];
  for(const sample of events)addPoint(sample);
  draw();
 },{signal:abort.signal});
 canvas.addEventListener('pointerup',finishStroke,{signal:abort.signal});
 canvas.addEventListener('pointercancel',finishStroke,{signal:abort.signal});
 color.addEventListener('input',()=>{
  if(activeTool)toolColors[activeTool]=color.value;
 },{signal:abort.signal});
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(scheduleResize):null;
 observer?.observe(surface);
 observer?.observe(container);
 window.addEventListener('resize',scheduleResize,{passive:true,signal:abort.signal});
 syncToolbar();resize();
 activeController={dispose(){abort.abort();observer?.disconnect();cancelAnimationFrame(resizeFrame);}};
}

function trimSessionInk(ink) {
 for(const [questionId,strokes] of Object.entries(ink)) {
  const limited=strokes.slice(-QUIZ_INK_LIMITS.maxStrokesPerQuestion);
  if(limited.length)ink[questionId]=limited;
  else delete ink[questionId];
 }
 const oldest=[];
 let total=0;
 for(const [questionId,strokes] of Object.entries(ink))for(const stroke of strokes) {
  total+=stroke.points.length;
  oldest.push({questionId,stroke});
 }
 oldest.sort((a,b)=>a.stroke.createdAt-b.stroke.createdAt);
 while(total>QUIZ_INK_LIMITS.maxPointsPerSession && oldest.length) {
  const {questionId,stroke}=oldest.shift();
  const strokes=ink[questionId];
  const index=strokes?.indexOf(stroke) ?? -1;
  if(index>=0) {
   total-=stroke.points.length;
   strokes.splice(index,1);
   if(!strokes.length)delete ink[questionId];
  }
 }
}
