import assert from 'node:assert/strict';
import {createRequire} from 'node:module';

const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=process.env.TEST_URL||'http://127.0.0.1:4174/';
const browser=await chromium.launch({headless:true,...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{})});
const errors=[];
try{
 for(const {subject,entry,mode,width} of [
  {subject:'biology',entry:'biology-index.html',mode:'exercise',width:1440},
  {subject:'economics',entry:'economics.html',mode:'exam',width:375},
 ]){
  const page=await browser.newPage({viewport:{width,height:width<600?844:960}});
  page.setDefaultTimeout(20000);
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400)errors.push(`${response.status()} ${response.url()}`);});
  const action=name=>page.locator(`[data-action="${name}"]`);
  await page.goto(new URL(entry+'#quiz',root).href);
  await action('quiz-config').first().click();
  const form=page.locator('[data-form="quiz"]');
  await form.locator('#quiz-all-topics').check();
  await form.locator('.quiz-advanced summary').click();
  await form.locator('[name="mode"]').selectOption(mode);
  await form.locator('[name="count"]').fill('75');
  assert.ok(await form.locator('[name="count"]').evaluate(input=>input.validity.valid));
  assert.match(await form.locator('#quiz-summary').textContent(),/^75 questions/);
  const total=Number((await form.locator('#quiz-available').textContent()).match(/\d+/)[0].replaceAll(',',''));
  assert.ok(total>75);
  await form.locator('.quiz-count button').click();
  assert.equal(await form.locator('[name="count"]').inputValue(),'');
  await form.locator('button[type="submit"]').click();
  const progress=page.getByRole('progressbar',{name:'Quiz progress'});
  assert.equal(await progress.getAttribute('aria-valuemax'),String(total));
  assert.equal(await progress.getAttribute('aria-valuenow'),'0');
  await page.selectOption('#quiz-range','48');
  await action('quiz-jump').filter({hasText:/^49$/}).click();
  await page.locator('[name="quiz-answer"][value="B"]').check();
  assert.equal(await progress.getAttribute('aria-valuenow'),'1');
  const animation=await page.locator('.quiz-fill').evaluate(element=>element.getAnimations().map(item=>item.effect.getTiming().duration));
  assert.ok(animation.includes(560),'Answering animates the progress fill');
  await page.locator('[name="quiz-answer"][value="C"]').check();
  assert.equal(await progress.getAttribute('aria-valuenow'),'1','Changing an answer does not double-count it');
  await page.locator('.quiz-note summary').click();
  await page.locator('[data-quiz-note]').fill('Review this idea later.');
  await page.reload();
  assert.equal(await page.locator('[data-quiz-note]').inputValue(),'Review this idea later.');
  await page.evaluate(()=>{
   const key=location.pathname.includes('economics')?'economics-quiz-v1':'biology-quiz-v1';
   const quiz=JSON.parse(localStorage.getItem(key));
   quiz.current=74;
   quiz.responses={};
   for(const id of quiz.ids.slice(0,32))quiz.responses[id]='A';
   localStorage.setItem(key,JSON.stringify(quiz));
  });
  await page.reload();
  assert.equal(await progress.getAttribute('aria-valuenow'),'32');
  assert.equal(await page.locator('.quiz-numbers .current').textContent(),'75');
  const screenshot=`test-results/quiz-progress-${subject}-${width}.png`;
  await page.screenshot({path:screenshot,animations:'disabled'});
  const layout=await page.evaluate(()=>({width:document.documentElement.scrollWidth,viewport:innerWidth}));
  assert.ok(layout.width<=layout.viewport,`${subject} progress fits ${width}px`);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.locator('[name="quiz-answer"][value="C"]').check();
  assert.equal(await progress.getAttribute('aria-valuenow'),'33');
  assert.equal(await page.locator('.quiz-fill').evaluate(element=>element.getAnimations().length),0,'Reduced motion stays still');
  await page.selectOption('#language-select','zh');
  await page.locator('.quiz-progress-left').getByText(`剩餘 ${total-33} 題`).waitFor();
  await page.selectOption('#theme-select','dark');
  assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
  await page.close();
 }
 assert.deepEqual(errors,[]);
 console.log('Quiz progress browser checks passed: unlimited quiz length, answer counts, animations, grouped navigation, resume, reduced motion, dark mode and Traditional Chinese.');
}finally{await browser.close();}
