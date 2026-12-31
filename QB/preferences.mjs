import {readStored,writeStored} from './lib.mjs';

const dictionary={
 'All':'全部','Use all matching questions':'使用所有符合條件的題目','All matching questions':'所有符合條件的題目','Quiz progress':'測驗進度','Question range':'題目範圍',
 'Exercise':'練習','Exam':'考試','Feedback after each answer':'每題作答後顯示答案','Feedback after submission':'交卷後顯示答案','Save & exit':'儲存並離開','End early':'提前結束','Timer keeps running':'計時繼續進行',
 'HKDSE question bank':'香港中學文憑試題庫','Keyword, topic or ID':'關鍵字、主題或編號','Search':'搜尋','Filters':'篩選','Search files':'搜尋文件','Search results':'搜尋結果','Searching questions…':'正在搜尋題目…',
 'Choose topics':'選擇主題','Advanced settings':'進階設定','Select results':'選取搜尋結果','No topics selected':'尚未選擇主題','Select all':'全選',
 'Quiz mode':'測驗模式','Exercise · instant feedback':'練習 · 作答後顯示答案','Exam · feedback at end':'考試 · 交卷後顯示答案','Find a topic':'搜尋主題','No matching topics':'沒有符合的主題','Jot a note':'做筆記','Write a note about this question...':'記下這題的想法…','Question handwriting tools':'題目手寫工具','Pen':'筆','Ink color':'筆跡顏色','Pen size':'筆跡粗幼','Undo last stroke':'復原上一筆','Clear ink':'清除筆跡',
 'No recent sessions':'尚未有測驗紀錄','Progress':'進度','Delete session':'刪除紀錄','Delete all':'全部刪除','Left early':'中途離開','Leave & save':'儲存並離開','Submit quiz':'提交測驗','Close':'關閉',
 'Select questions from the library.':'從題目庫選取題目。','Remove saved question':'取消儲存','No matching files':'沒有符合的文件','Mistake notebook':'錯題簿',
 'HKDSE question banks':'香港中學文憑試題庫','Choose your study subject':'選擇學習科目','Subjects':'科目','Biology':'生物','Economics':'經濟','Oxford & Aristo':'牛津及雅集','Pearson':'培生','Library':'題目庫','Quizzes':'測驗','Progress saved in this browser':'學習進度儲存於此瀏覽器',
 'Economics Bank':'經濟題庫','HKDSE Economics':'香港中學文憑試經濟科','Economics Bank | DSE Study Library':'經濟題庫 | DSE 學習題庫','Your economics workspace':'經濟科學習工作區','Topic files':'課題文件','Pearson by topic':'培生分類題庫','Browse files':'瀏覽文件','PDF & Word exports':'PDF 與 Word','New category':'新增分類','Chapter':'章節','Preview':'預覽','Search chapter names or file numbers':'搜尋章節名稱或檔案編號','Search questions or IDs':'搜尋題目或編號','Economics practice':'經濟科練習',
 'Read complete book':'閱讀完整題庫','Download full DOCX with images':'下載含圖片的完整 DOCX','View complete illustrated book':'查看含圖片的完整題庫','Illustrated full book':'含圖片的完整題庫',
 'Home':'首頁','Workspace':'工作區','Biology Bank':'生物題庫','DSE Study Library':'DSE 學習題庫','HKDSE Biology':'香港中學文憑試生物科',
 'Question library':'題目庫','Your biology question bank':'題目庫','Saved questions':'已儲存題目','Practice quizzes':'練習測驗','Source documents':'原始文件','Settings':'設定','Settings & backup':'設定與備份','Collections':'收藏集','Collection':'收藏集','New collection':'新增收藏集','No collections yet':'尚未有收藏集','Library ready':'題庫已就緒','Saved on this device':'已儲存於此裝置','Switch subject':'切換科目','Open navigation':'開啟導覽','Close dialog':'關閉視窗','Main navigation':'主要導覽','Skip to content':'跳至主要內容',
 'Language':'語言','Appearance':'外觀','Light':'淺色','Dark':'深色','System':'跟隨系統','Display preferences':'顯示偏好','English':'English','Traditional Chinese':'繁體中文','Question text stays in its original language.':'題目內容保留原有語言。',
 'Your study workspace':'學習工作區','Home hub':'首頁導覽','Study tools':'學習工具','Browse questions':'瀏覽題目','Create a quiz':'建立測驗','Open saved questions':'開啟已儲存題目','Open documents':'開啟文件','Questions':'題目','Files':'文件','Oxford chapters':'牛津章節','Core':'必修部分','Electives':'選修部分','All topics':'所有主題','All chapters':'所有章節','Choose chapters':'選擇章節','Apply chapters':'套用章節','Clear selection':'清除選擇','Selected chapters':'已選章節','Topic':'主題','Publisher':'出版社','All publishers':'所有出版社','Oxford chapter order':'牛津章節次序','Your question paper':'自訂試卷','Recent documents':'文件','View all':'檢視全部','Continue quiz':'繼續測驗','Open library':'開啟題目庫','Browse Oxford':'瀏覽牛津題庫','Oxford question banks':'牛津題庫','Question Library':'題目庫','Saved Questions':'已儲存題目','Quiz':'測驗','Documents':'文件','Question papers':'自訂試卷','PDF & Word':'PDF 與 Word',
 'THE STUDY LIBRARY':'題目庫','WORKSPACE':'工作區','COLLECTIONS':'收藏集','YOUR WORKSPACE':'個人工作區','FROM YOUR BOOKSHELF':'原始文件','MAKE TIME FOR PRACTICE':'練習測驗','One library. A more focused way to practise.':'','Questions worth coming back to.':'','Your questions, brought together.':'','A little progress, every day.':'','Your study, your order':'',
 'Questions in the bank':'可測驗題目','Biology topics':'生物主題','Source documents':'原始文件','Saved for later':'已儲存題目','Explore questions':'瀏覽題目','Search questions, keywords or IDs':'搜尋題目、關鍵字或編號','Search questions':'搜尋題目','Question type':'題型','All questions':'所有題型','Multiple choice':'選擇題','Short question':'短答題','Long question':'長答題','Essay':'論述題','Clear filters':'清除篩選','Sort by':'排序','Select this page':'選取此頁','Previous':'上一頁','Next':'下一頁','Page':'頁','of':'/','questions':'題','topics':'主題','documents':'份文件','Topic':'主題',
 'Save question':'儲存題目','Remove bookmark':'取消儲存','Open question':'開啟題目','Question':'題目','Answer key':'答案','Organize':'分類','Tags':'標籤','Save category':'儲存分類','Original source':'原始文件','Saved':'已儲存','Added to paper':'已加入試卷','Add to paper':'加入試卷','Paper name':'試卷名稱','Include answer key':'包含答案','Download PDF':'下載 PDF','Download Word':'下載 Word','Choose save folder and file name':'選擇儲存資料夾及檔案名稱','This browser uses its configured Downloads location.':'此瀏覽器使用其設定的下載位置。','Your selections stay on this device.':'選取紀錄儲存於此裝置。','Add to collection':'加入收藏集','Clear':'清除','A fresh page for your next session.':'','A focused set, ready for practice.':'',
 'No saved questions yet':'尚未儲存題目','Your bookmarked questions will appear here.':'尚未儲存任何題目。','This collection is empty':'此收藏集暫無題目','Add selected questions from the library.':'收藏集暫無題目。','No matching questions':'沒有符合的題目','Try another keyword, topic or question type.':'請調整關鍵字、章節或題型。','Reset filters':'重設篩選','Browse question library':'瀏覽題目庫','No matching documents.':'沒有符合的文件。','Full paper':'完整文件','Text preview':'文字預覽','Read document':'閱讀文件','Download original Word (ZIP)':'下載原始 Word (ZIP)','Download source PDF':'下載原始 PDF','Diagrams and original formatting are available in the original Word file.':'圖表及原有排版請參閱原始 Word 檔。','Original Word document':'原始 Word 文件','PDF document':'PDF 文件','Document preview':'文件預覽','Loading document...':'載入文件中…','Loading question...':'載入題目中…','Retry':'重試','Document could not be loaded.':'無法載入文件。','Zoom in':'放大','Zoom out':'縮小','Previous page':'上一頁','Next page':'下一頁','Fit width':'符合寬度','Document page':'文件頁碼','Back to question':'返回題目',
 'Create a practice quiz':'建立練習測驗','A new set for your next study session.':'','Topics':'主題','Mixed questions':'混合題型','Number of questions':'題目數量','Time limit (minutes)':'時限（分鐘）','Question pool':'題目來源','Entire library':'整個題目庫','Selected questions':'已選取題目','Start quiz':'開始測驗','Set up a quiz':'設定測驗','Your next study session starts here.':'練習測驗','A few questions. A clearer understanding.':'','Choose your topics and question types.':'','Recent sessions':'最近測驗','Date':'日期','MC score':'選擇題得分','Result':'結果','Written practice':'文字作答練習','Completed':'已完成','Your completed quizzes will appear here.':'尚未有完成的測驗。','SESSION COMPLETE':'測驗完成','IN PRACTICE':'測驗進行中','Your quiz results':'測驗結果','Biology practice':'生物科練習','New quiz':'新增測驗','Finish quiz':'完成測驗','Complete':'已完成','Multiple-choice score':'選擇題得分','Correct MC answers':'答對的選擇題','Questions answered':'已作答題目','Add quiz to paper':'將測驗加入試卷','Your answer':'你的答案','Write your response...':'輸入答案…','Marking scheme':'評分參考','Written answers are self-assessed against the marking scheme.':'文字答案須按照評分參考自行評估。','Discard session':'捨棄測驗','Discard this session':'捨棄此測驗','Your answers in this session will be removed.':'此測驗的答案將被移除。','Keep practising':'繼續練習','Continue your quiz':'繼續測驗','You have a quiz in progress.':'你有一個進行中的測驗。','Start a new quiz':'開始新測驗','Resume quiz':'繼續測驗','Choose at least one topic.':'請選擇至少一個主題。','No questions match this topic, type and question pool.':'此主題、題型及題目來源沒有可用題目。',
 'Search source documents':'搜尋原始文件','Search document names, topics or publishers':'搜尋文件名稱、主題或出版社','Document':'文件','Pages':'頁數','Open':'開啟','Personal library':'個人題庫','Bookmarks, collections, categories and quiz history.':'已儲存題目、收藏集、分類及測驗紀錄。','Export backup':'匯出備份','Import backup':'匯入備份','Library details':'題庫資料','Device data':'裝置資料','Reset personal data':'重設個人資料','Reset data':'重設資料','Cancel':'取消','This removes bookmarks, collections, categories and quiz history saved on this device.':'這會移除此裝置上的已儲存題目、收藏集、分類及測驗紀錄。','Collection name':'收藏集名稱','Rename collection':'重新命名收藏集','Delete collection':'刪除收藏集','Save name':'儲存名稱','Create collection':'建立收藏集','Add to a collection':'加入收藏集','Keep your study library close.':'','The original context, always within reach.':'',
 'Library updated.':'題庫已更新。','Question category updated.':'題目分類已更新。','Backup imported.':'備份已匯入。','Collection created.':'收藏集已建立。','Collection renamed.':'收藏集已重新命名。','Collection deleted.':'收藏集已刪除。','Questions added to collection.':'題目已加入收藏集。','Question removed from collection.':'已從收藏集移除題目。','Personal data reset.':'個人資料已重設。','Quiz questions added to your paper.':'測驗題目已加入試卷。','Time is up. Your quiz has been submitted.':'時間已到，測驗已提交。','Select questions to add to a collection.':'請先選取題目。','PDF paper saved.':'PDF 試卷已儲存。','Word paper saved.':'Word 試卷已儲存。','No questions selected':'尚未選取題目','Oxford documents include text previews and original Word downloads.':'牛津文件提供文字預覽及原始 Word 檔下載。','Quiz questions':'可測驗題目','Full documents':'完整文件','Oxford updates':'牛津更新題目','Integrated topics':'綜合主題',
 'Text preview. Diagrams and original formatting are available in the original Word file.':'文字預覽。圖表及原有排版請參閱原始 Word 檔。','Library view':'題庫檢視','Library overview':'題庫概覽','Your question paper':'自訂試卷','Search source documents':'搜尋原始文件','Biology practice paper':'生物科練習試卷','Biology Bank | DSE Study Library':'生物題庫 | DSE 學習題庫','Version 1.0':'版本 1.0','No quiz-ready questions match this filter.':'此篩選沒有可用的測驗題目。','Oxford files are in the Files view.':'牛津題庫收錄於文件分頁。'
};
Object.assign(dictionary,{
 'Enter focused view':'進入專注模式','Exit focused view':'退出專注模式','Enter full screen':'進入全螢幕','Exit full screen':'退出全螢幕','AI tutor':'AI 導師','Finish the exam to use the AI tutor.':'完成測驗後即可使用 AI 導師。','Choose an answer before asking the AI tutor.':'請先選擇答案，再向 AI 導師提問。','The AI tutor is unavailable for this question.':'此題暫時無法使用 AI 導師。','Highlighter':'螢光筆','Straight line':'直線',
 'Oxford files preview and download as DOCX. Legacy files are labelled text editions; their diagrams, equations and original layout may be missing.':'牛津文件以 DOCX 格式預覽及下載。舊版文件會標示為文字版，可能缺少圖表、方程式及原有排版。',
 'Word preview':'Word 預覽','Word preview (text edition)':'Word 預覽（文字版）','Document table':'文件表格','Document image':'文件圖片',
 'Word preview includes supported formatting, tables and images. Pagination and complex Word elements may differ from the downloaded file.':'Word 預覽顯示支援的格式、表格及圖片。分頁及複雜的 Word 元素可能與下載檔案不同。',
 'Word text edition preview. Original diagrams, equations and formatting are not included.':'Word 文字版預覽。不包含原始圖表、方程式及排版。',
 'This image is available in the downloaded Word file.':'此圖片請參閱下載的 Word 檔案。',
 'Question bank':'題庫來源','Oxford and Aristo':'牛津及雅集','Download PDF (text edition)':'下載 PDF（文字版）',
 'Preparing PDF...':'正在準備 PDF…','PDF document saved.':'PDF 文件已儲存。',
 'Oxford quizzes use standalone text questions; questions needing missing figures are excluded.':'牛津測驗採用獨立文字題目；需要缺失圖表的題目不包括在內。',
 'Download text file':'下載文字檔','Download original Word file':'下載原始 Word 檔案',
 'Download Word (.docx)':'下載 Word (.docx)','Download Word (text edition)':'下載 Word（文字版）',
 'Text preview only. Diagrams are not included. Word downloads are labelled as original files or text editions.':'僅限文字預覽，不包含圖表。Word 下載已標示為原始檔案或文字版。',
 'Text preview only. Diagrams are not included; the original files are preserved locally.':'僅限文字預覽，不包含圖表；原始檔案保留於本機。',
 'Oxford documents include text previews and original Word downloads.':'牛津文件提供文字預覽及 Word 下載：DOCX 更新檔為原始檔案，其餘為文字版。',
 'New collection name':'新收藏集名稱','Create a new collection':'建立新收藏集','Add questions':'加入題目',
 'Browser storage is full or unavailable. Export a backup to keep your changes.':'瀏覽器儲存空間已滿或無法使用，請匯出備份保存變更。',
 'Quiz progress could not be saved in this browser.':'無法在此瀏覽器儲存測驗進度。','Enter a collection name.':'請輸入收藏集名稱。',
 'The source could not be loaded. Check your connection and try again.':'無法載入原始文件，請檢查連線後重試。',
 'The library could not be loaded':'無法載入題庫','Check your connection and reload the page.':'請檢查連線並重新載入。','Reload library':'重新載入題庫',
 'e.g. revision, difficult':'例如：溫習、困難','e.g. Cell biology revision':'例如：細胞生物學溫習','e.g. Next week revision':'例如：下週溫習'
});
export let language='en';
export let theme='system';
try{language=readStored('biology-language')==='zh'?'zh':'en';const saved=readStored('biology-theme');if(['light','dark','system'].includes(saved))theme=saved;}catch{}
export function translate(text){
 if(language!=='zh')return text;
 const trimmed=text.trim();
 let result=dictionary[trimmed];
 if(result===undefined){
  const patterns=[
   [/^(\d+) left$/,m=>`剩餘 ${m[1]} 題`],
   [/^(\d+) topics? selected$/,m=>`已選 ${m[1]} 個主題`],
   [/^(\d+) topics$/,m=>`${m[1]} 個主題`],[/^1 question$/,()=> '1 題'],
   [/^(\d+) questions · (\d+) topics · (Exercise|Exam) mode$/,m=>`${m[1]} 題 · ${m[2]} 個主題 · ${m[3]==='Exercise'?'練習':'考試'}模式`],
   [/^(\d+) matching questions$/,m=>m[1]+' 題符合條件'],
   [/^(\d[\d,]*) questions$/,m=>`${m[1]} 題`],[/^(\d[\d,]*) documents$/,m=>`${m[1]} 份文件`],[/^(\d+) source documents$/,m=>`${m[1]} 份原始文件`],
   [/^Question (\d+) of (\d+)$/,m=>`第 ${m[1]} 題，共 ${m[2]} 題`],[/^Question (\d+)$/,m=>`第 ${m[1]} 題`],[/^(\d+) of (\d+) answered$/,m=>`已答 ${m[1]} / ${m[2]} 題`],
   [/^Note for question (\d+)$/,m=>`第 ${m[1]} 題的筆記`],
   [/^Correct answer: ([A-D])$/,m=>`正確答案：${m[1]}`],[/^Preparing (\d+) of (\d+) questions\.\.\.$/,m=>`正在準備 ${m[1]} / ${m[2]} 題…`],
   [/^(\d+) known marks$/,m=>`已知總分：${m[1]}`],[/^\+ (\d+) more questions$/,m=>`另有 ${m[1]} 題`],[/^(\d+) chapters selected$/,m=>`已選 ${m[1]} 個章節`],
   [/^Open (.+)$/,m=>`開啟 ${m[1]}`],[/^Select question (.+)$/,m=>`選取題目 ${m[1]}`],[/^Remove (.+)$/,m=>`移除 ${m[1]}`],
   [/^(\d+) selected questions$/,m=>`已選 ${m[1]} 題`],[/^Started with (\d+) available questions\.$/,m=>`已使用 ${m[1]} 題可用題目開始測驗。`],
   [/^(\d+) questions · (\d+) topics$/,m=>`${m[1]} 題 · ${m[2]} 個主題`],
   [/^(\d+) saved questions · (\d+) collections · (\d+) completed sessions$/,m=>`${m[1]} 題已儲存題目 · ${m[2]} 個收藏集 · ${m[3]} 次已完成測驗`],
   [/^Last indexed (.+)$/,m=>`最後索引日期：${m[1]}`],[/^Export failed: (.+)$/,m=>`匯出失敗：${m[1]}`],[/^Backup failed: (.+)$/,m=>`備份失敗：${m[1]}`]
  ];
  for(const [pattern,format] of patterns){const match=trimmed.match(pattern);if(match){result=format(match);break;}}
 }
 return result===undefined?text:text.replace(trimmed,result);
}
const originals=new WeakMap(),attributes=new WeakMap();
export function localize(root=document.body){
 document.documentElement.lang=language==='zh'?'zh-Hant':'en';
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 while(walker.nextNode()){
  const node=walker.currentNode;
  if(node.parentElement?.closest('script,style,textarea,.question-preview,.answer-text,.document-text,.question-topic,.question-code,.source-title,[data-content]'))continue;
  let record=originals.get(node);if(!record || node.data!==record.last)record={original:node.data};
  const next=translate(record.original);if(node.data!==next)node.data=next;record.last=next;originals.set(node,record);
 }
 for(const element of root.querySelectorAll('[placeholder],[aria-label],[title]')){
  let record=attributes.get(element) || {};
  for(const name of ['placeholder','aria-label','title']){
   if(!element.hasAttribute(name))continue;
   const current=element.getAttribute(name);if(!record[name] || current!==record[name].last)record[name]={original:current};
   const next=translate(record[name].original);element.setAttribute(name,next);record[name].last=next;
  }attributes.set(element,record);
 }
}
export function setLanguage(value){language=value==='zh'?'zh':'en';writeStored('biology-language',language);}
export function applyTheme(value=theme){
 theme=['light','dark','system'].includes(value)?value:'system';
 document.documentElement.dataset.theme=theme==='system'?(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'):theme;
 document.documentElement.style.colorScheme=document.documentElement.dataset.theme;
 document.querySelector('meta[name="theme-color"]')?.setAttribute('content',document.documentElement.dataset.theme==='dark'?'#191d22':'#ffffff');
 writeStored('biology-theme',theme);
}
applyTheme();
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',()=>{if(theme==='system')applyTheme();});
new MutationObserver(()=>localize()).observe(document.body,{childList:true,subtree:true});
