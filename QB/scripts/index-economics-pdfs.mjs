import {readFile, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
const {createCanvas, DOMMatrix, ImageData, Path2D} = require(process.env.CANVAS_MODULE || '@napi-rs/canvas');
Object.assign(globalThis, {DOMMatrix, ImageData, Path2D});
const {getDocument} = await import('../vendor/pdf.mjs');
const root = new URL('../', import.meta.url);
const manifest = new URL(process.argv[2] || 'bank/economics/index.json', root);
const bank = JSON.parse(await readFile(manifest, 'utf8'));
const questionCode = text=>text.toUpperCase().match(/^B\d+C\d+Q\d+/)?.[0];

class CanvasFactory{
 create(width,height){
  const canvas=createCanvas(width,height);
  return {canvas,context:canvas.getContext('2d')};
 }
 reset(target,width,height){target.canvas.width=width;target.canvas.height=height;}
 destroy(target){this.reset(target,1,1);target.canvas=null;target.context=null;}
}

function markersOnPage(items, height, page){
 const rows = [];
 for(const item of items){
  if(!item.str?.trim())continue;
  const x = item.transform[4], baseline = height - item.transform[5];
  if(baseline > height-48 || baseline < 44 || x > 290)continue;
  let row = rows.find(row=>Math.abs(row.baseline-baseline)<2.5);
  if(!row){row={baseline,items:[]};rows.push(row);}
  row.items.push({x,baseline,height:item.height,text:item.str});
 }
 return rows.sort((a,b)=>a.baseline-b.baseline).flatMap(({items})=>{
  items.sort((a,b)=>a.x-b.x);
  if(items[0].x>120)return [];
  const text = items.map(item=>item.text).join('').replace(/\s+/g,'');
  const code = /^Questioncode[:：]?/i.test(text)?questionCode(text.replace(/^Questioncode[:：]?/i,'')):null;
  const answer = text.match(/^Answers?[:：](.*)/i);
  if(!code&&!answer)return [];
  const top = Math.min(...items.map(item=>item.baseline-item.height));
  const bottom = Math.max(...items.map(item=>item.baseline));
  return [{page,top,bottom,...(code?{code}:{answer:answer[1]})}];
 });
}

function cropBetween(start, end, sizes){
 const segments = [];
 for(let page=start.page;page<=end.page;page++){
  const {width,height} = sizes[page-1];
  const top = page===start.page?start.y:45;
  const bottom = page===end.page?end.y:height-51;
  if(bottom-top>5)segments.push({page,x:42,y:Number(top.toFixed(2)),width:Math.floor(width-84),height:Number((bottom-top).toFixed(2))});
 }
 return segments;
}

async function hasPrintedContent(pdf, segment){
 // Text extraction cannot tell a blank page break from a diagram without labels.
 const page = await pdf.getPage(segment.page);
 const canvas = createCanvas(Math.ceil(segment.width), Math.ceil(segment.height));
 const context = canvas.getContext('2d');
 await page.render({canvasContext:context, viewport:page.getViewport({scale:1}),
  transform:[1,0,0,1,-segment.x,-segment.y], background:'white'}).promise;
 const {data} = context.getImageData(0,0,canvas.width,canvas.height);
 for(let i=0;i<data.length;i+=4){
  if(Math.min(data[i],data[i+1],data[i+2])<245)return true;
 }
 return false;
}

async function removeBlankContinuations(pdf, segments, sizes){
 if(segments.length<2)return segments;
 const printed = [];
 for(const segment of segments){
  const {items}=sizes[segment.page-1];
  const hasText=items.some(item=>item.str?.trim()&&
   item.transform[4]>=segment.x&&item.transform[4]<segment.x+segment.width&&
   item.baseline>segment.y&&item.baseline<segment.y+segment.height);
  if(hasText||await hasPrintedContent(pdf,segment))printed.push(segment);
 }
 return printed;
}

const unmapped = [];
async function indexSource(source,pdf){
 const markers = [], sizes = [];
 for(let number=1;number<=pdf.numPages;number++){
  const page=await pdf.getPage(number), viewport=page.getViewport({scale:1});
  const {items}=await page.getTextContent();
  sizes.push({height:viewport.height,width:viewport.width,items:items.filter(item=>item.str?.trim()).map(item=>({...item,baseline:viewport.height-item.transform[5]}))});
  markers.push(...markersOnPage(items,viewport.height,number));
 }
 source.path=source.pdfPath;
 source.pages=sizes.length;
 const questionsByCode = new Map();
 for(const question of bank.questions.filter(question=>question.sourceId===source.id)){
  const code=questionCode(question.code),group=questionsByCode.get(code)||[];
  group.push(question);questionsByCode.set(code,group);
  question.segments=[];question.answerSegments=[];
 }
 const questionStarts = markers.map((marker,index)=>({marker,index})).filter(({marker})=>marker.code);
 for(const [position,{marker,index}] of questionStarts.entries()){
  const next=questionStarts[position+1];
  const question=questionsByCode.get(marker.code)?.shift();
  if(!question)continue;
  const answer=markers.slice(index+1,next?.index).find(item=>question.type!=='MC'||!question.answer||item.answer?.[0]===question.answer);
  if(!answer){unmapped.push(`${question.id} (answer boundary)`);continue;}
  const start={page:marker.page,y:marker.top-4};
  const end={page:answer.page,y:answer.top-2};
  question.segments=await removeBlankContinuations(pdf,cropBetween(start,end,sizes),sizes);
  if(!question.segments.length)unmapped.push(`${question.id} (empty crop)`);
  if(question.type!=='MC'&&answer.answer===''){
   const nextStart=next?{page:next.marker.page,y:next.marker.top-4}:{page:sizes.length,y:sizes.at(-1).height-51};
   question.answerSegments=await removeBlankContinuations(pdf,cropBetween({page:answer.page,y:answer.bottom+4},nextStart,sizes),sizes);
  }
 }
 for(const questions of questionsByCode.values())unmapped.push(...questions.map(question=>`${question.id} (question code)`));
 console.log(`${source.pdfName}: ${sizes.length} pages, ${questionStarts.length} question markers`);
}

for(const source of bank.sources){
 if(!source.pdfPath)continue;
 const pdf = await getDocument({
  data:new Uint8Array(await readFile(new URL(source.pdfPath,root))),
  useSystemFonts:true,
  CanvasFactory,
 }).promise;
 try{await indexSource(source,pdf);}finally{await pdf.destroy();}
}

if(unmapped.length)console.warn(`${unmapped.length} questions without a verified PDF crop\n${unmapped.join('\n')}`);
await writeFile(manifest, JSON.stringify(bank));
