const {JSDOM,VirtualConsole}=require('jsdom');
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas');
const {jsPDF}=require('jspdf'); const fs=require('fs'),assert=require('node:assert/strict');
const source=fs.readFileSync(require('path').join(__dirname,'../docs/index.html'),'utf8');
const errors=[],pdfs=[],opens=[];
const script=source.match(/<script>([\s\S]*?)<\/script>/)[1];
const vc=new VirtualConsole(); vc.on('jsdomError',e=>errors.push(e.message));
const native=new WeakMap(), images=new WeakMap();
function backing(el){let c=native.get(el);if(!c||c.width!==el.width||c.height!==el.height){c=createCanvas(el.width,el.height);native.set(el,c);}return c;}
async function make(blocked=false){
 const dom=new JSDOM(source.replace(/<script[\s\S]*?<\/script>/g,''),{url:'https://bipa.test',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc});
 const w=dom.window;
 w.ResizeObserver=class{observe(){}};w.document.fonts={load:async()=>[],ready:Promise.resolve()};
 w.Image=function(){const el=w.document.createElement('img');let loaded;
 Object.defineProperty(el,'src',{set(v){el.setAttribute('src',v); loaded=loadImage(v).then(img=>{images.set(el,img);Object.defineProperty(el,'naturalWidth',{value:img.width,configurable:true});Object.defineProperty(el,'naturalHeight',{value:img.height,configurable:true});Object.defineProperty(el,'complete',{value:true,configurable:true});el.onload?.();});},get(){return el.getAttribute('src')}});
 el.decode=()=>loaded;return el;};
 w.HTMLCanvasElement.prototype.getContext=function(){const c=backing(this),ctx=c.getContext('2d'); if(!ctx.__wrapped){const draw=ctx.drawImage.bind(ctx);ctx.drawImage=(im,...args)=>draw(images.get(im)||native.get(im)||im,...args);ctx.__wrapped=true;}return ctx;};
 w.HTMLCanvasElement.prototype.toDataURL=function(...args){return backing(this).toDataURL(...args)};
 w.jspdf={jsPDF:function(...args){const p=new jsPDF(...args);p.save=name=>{pdfs.push({name,pages:p.getNumberOfPages()});};return p;}};
 w.open=()=>{const tab={opener:1,location:{replace:url=>opens.push(url)},close(){this.closed=true;}};return tab;};
 w.URL.createObjectURL=()=> 'blob:test';w.URL.revokeObjectURL=()=>{};w.HTMLAnchorElement.prototype.click=function(){};
 if(blocked)Object.defineProperty(w,'localStorage',{get(){throw new Error('storage blocked')}});
 const appScript=w.document.createElement('script');appScript.textContent=script;w.document.body.append(appScript);await Promise.all(w.eval('[evalSheetImg.decode(),commitImg1.decode(),commitImg2.decode()]'));
 return dom;
}
const tick=()=>new Promise(r=>setTimeout(r,50));
const vm=require('vm');let stored=null,fileId=null,locked=false;
const backend={Utilities:{getUuid:()=>require('crypto').randomUUID()},PropertiesService:{getScriptProperties:()=>({getProperty:()=>fileId,setProperty:(k,v)=>{fileId=v;}})},DriveApp:{getFileById:()=>({getBlob:()=>({getDataAsString:()=>stored}),setContent:v=>{stored=v;}}),createFile:(name,data)=>{stored=data;return {getId:()=> 'test-file'};}},LockService:{getScriptLock:()=>({waitLock:()=>{assert(!locked);locked=true;},releaseLock:()=>{locked=false;}})}};
vm.createContext(backend);vm.runInContext(fs.readFileSync(require('path').join(__dirname,'../apps-script/Code.gs'),'utf8'),backend);
(async()=>{
 const dom=await make(),w=dom.window,d=w.document,$=id=>d.getElementById(id);
 w.google = {script:{run:{withSuccessHandler(success) {
   return {withFailureHandler(failure) {
     return new Proxy({}, {get:(_,method) => (...args) => {
       try {success(backend[method](...args));} catch(e) {failure(e);}
     }});
   }};
 }}}};
 w.XLSX=require('../docs/vendor/xlsx.full.min.js');
 w.eval(fs.readFileSync(require('path').join(__dirname,'../docs/excel-import.js'),'utf8'));
 w.eval(fs.readFileSync(require('path').join(__dirname,'../docs/preparation.js'),'utf8'));
 w.eval(fs.readFileSync(require('path').join(__dirname,'../docs/plan-generator.js'),'utf8'));
 w.eval(fs.readFileSync(require('path').join(__dirname,'../docs/plan-ui.js'),'utf8'));
 w.eval(fs.readFileSync(require('path').join(__dirname,'../docs/timetable.js'),'utf8'));
 const login=id=>{w.eval(`openLogin('${id}')`);$('idInput').value=id;$('pwInput').value=id;$('loginForm').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));};
 login('8');await tick();assert.equal($('preparationNavBtn').style.display,'block');w.eval("switchPanel('panel-preparation')");assert($('panel-preparation').classList.contains('active'));
 assert($('timetablePreview').textContent.includes('기업1'));$('timetable_talk').value='20';$('timetable_talk').dispatchEvent(new w.Event('input',{bubbles:true}));assert.equal(w.preparationPlanData().dirty,false);assert($('timetableStatus').textContent.includes('총 260분'));$('timetable_breakAfter').value='7';$('timetable_breakAfter').dispatchEvent(new w.Event('input',{bubbles:true}));assert($('timetableDownload').disabled);$('timetable_breakAfter').value='3';$('timetable_talk').value='15';$('timetable_talk').dispatchEvent(new w.Event('input',{bubbles:true}));
 const input=(id,value)=>{$(id).value=value;$(id).dispatchEvent(new w.Event('input',{bubbles:true}));};
 input('prepName','새 평가명 <안전>');input('prepDate','2026-12-20');input('prepStart','09:00');input('prepEnd','12:00');input('prepVenue','부산 평가장');input('prepReviewer0_name','김평가');input('prepReviewer0_org','검증기관');input('prepReviewer0_title','연구원');input('prepCompany0','새 기업');input('prepCompany0_content','새 콘텐츠');input('prepCompany0_genre','애니메이션');input('prepReviewer0_phone','010-0000-0000');input('prepReviewer0_email','reviewer@example.test');
 $('preparationForm').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await tick();
 assert.equal(JSON.parse(stored).settings.companyDetails[0].content,'새 콘텐츠');assert.equal($('companyContentInfo').textContent,'콘텐츠명: 새 콘텐츠 · 장르: 애니메이션');assert.equal(JSON.parse(stored).settings.name,'새 평가명 <안전>');assert.equal($('s_business').value,'새 평가명 <안전>');assert($('b_datetime').value.includes('부산 평가장'));assert($('s_date').value.includes('2026. 12. 20.'));assert($('c_date').value.includes('12. 20.'));assert.equal(d.querySelector('.company-tab').textContent,'새 기업');
 login('2');await tick();assert.equal($('c_phone').value,'');await assert.rejects(w.preparationBeforePDF(),/본인 이름/);$('reviewerIdentity').value=JSON.parse(stored).settings.reviewers[0].id;$('reviewerIdentity').dispatchEvent(new w.Event('change'));await tick();assert.equal($('c_phone').value,'010-0000-0000');assert.equal($('c_email').value,'reviewer@example.test');assert.equal($('preparationNavBtn').style.display,'none');assert.equal($('c_name').value,'김평가');assert.equal($('s_sign').value,'김평가');assert.equal($('c_title').value,'연구원');assert.equal($('s_company').value,'새 기업');
 w.eval("switchPanel('panel-preparation')");assert(!$('panel-preparation').classList.contains('active'));
 assert.throws(()=>backend.savePreparationV3('1','1',JSON.parse(stored).settings,2),/로그인/);
 assert.throws(()=>backend.savePreparationV3('8','8',JSON.parse(stored).settings,1),/다른 관리자/);
 assert.equal(backend.getPreparationV3('2','2').settings.reviewers[0].phone,undefined);assert.equal(backend.getPreparationV3('2','2').selectedReviewer,null);
 const cfg=JSON.parse(stored).settings;cfg.date='2026-02-30';assert.throws(()=>backend.savePreparationV3('8','8',cfg,2),/날짜/);
 const cfg2=JSON.parse(stored).settings;cfg2.reviewers[0].name='변경위원';cfg2.venue='변경장소';backend.savePreparationV3('8','8',cfg2,2);
 input('s_1','12');await w.preparationBeforePDF();assert.equal($('s_sign').value,'변경위원');assert.equal($('s_1').value,'12');assert($('b_datetime').value.includes('변경장소'));
 login('8');await tick();
 w.eval(fs.readFileSync(require('path').join(__dirname,'../docs/roster-import.js'),'utf8'));
 $('prepReviewer6_name').value='유지위원';
 const sample=[{sourceRow:'1',page:1,name:'표시없는위원',org:'기관',title:'교수',attendance:'참석',confirmed:false},{sourceRow:'2',page:1,name:'노란위원',phone:'010-1111-1111',email:'yellow@example.test',org:'새기관',title:'연구원',attendance:'미호출',confirmed:true},{sourceRow:'3',page:1,name:'노란위원둘',org:'기관둘',title:'교수',attendance:'',confirmed:true}];
 const before=stored;w.BipaRosterImport.preview(sample);
 assert.equal(d.querySelectorAll('#rosterRows select').length,0);assert.equal(d.querySelectorAll('#rosterRows tr').length,2);
 $('rosterApply').click();assert.equal($('prepReviewer0_name').value,'노란위원');assert.equal($('prepReviewer6_name').value,'');assert.equal(stored,before);assert.equal($('prepReviewer0_phone').value,'010-1111-1111');assert.equal($('prepReviewer0_email').value,'yellow@example.test');
 $('rosterCancel').click();assert($('rosterPreview').hidden);assert.equal(d.querySelectorAll('#rosterRows tr').length,0);
 w.BipaRosterImport.preview(sample);login('1');await tick();assert($('rosterPreview').hidden);assert.equal(d.querySelectorAll('#rosterRows tr').length,0);
 login('8');await tick();
 const companyBook=w.XLSX.utils.book_new();w.XLSX.utils.book_append_sheet(companyBook,w.XLSX.utils.aoa_to_sheet([['기업명','콘텐츠명','장르'],['미선정','작품','영상']]),'서면평가');w.XLSX.utils.book_append_sheet(companyBook,w.XLSX.utils.aoa_to_sheet([['기업명','콘텐츠명','장르'],...Array.from({length:7},(_,i)=>['선정기업'+i,'작품'+i,'영상'])]),'선정');
 const cb=w.XLSX.write(companyBook,{type:'array',bookType:'xlsx'});Object.defineProperty($('companiesExcelFile'),'files',{configurable:true,value:[{name:'companies.xlsx',size:cb.byteLength,arrayBuffer:async()=>cb}]});$('companiesExcelFile').dispatchEvent(new w.Event('change'));await tick();
 const companyBox=$('companiesExcelFile').parentElement.parentElement;assert.equal(companyBox.querySelector('select').value,'선정');companyBox.querySelector('button').click();assert.equal($('prepCompany0').value,'선정기업0');assert.equal($('prepCompany0_content').value,'작품0');assert.equal($('prepCompany0_genre').value,'영상');
 const wb=w.XLSX.utils.book_new();w.XLSX.utils.book_append_sheet(wb,w.XLSX.utils.aoa_to_sheet([['순번','기업명','이름','직함','전화번호'],['13:00','오리엔테이션'],['14:00','새 기업','발표시험','팀장','010-0000-0000']]),'Sheet1');
 const bytes=w.XLSX.write(wb,{type:'array',bookType:'xlsx'});Object.defineProperty($('presentersExcelFile'),'files',{configurable:true,value:[{name:'test.xlsx',size:bytes.byteLength,arrayBuffer:async()=>bytes}]});$('presentersExcelFile').dispatchEvent(new w.Event('change'));await tick();
 const applyPresenter=[...$('presenterImport').querySelectorAll('button')].find(b=>b.textContent==='확인한 명단 적용');applyPresenter.click();assert.equal(d.querySelectorAll('#presenterRows tr').length,1);assert.equal(JSON.parse(stored).settings.presenters.length,0);
 $('preparationForm').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await tick();assert.equal(JSON.parse(stored).settings.presenters[0].name,'발표시험');assert.equal(backend.getPreparationV3('1','1').settings.presenters.length,0);assert.equal(JSON.parse(stored).settings.companyDetails[6].content,'작품6');w.eval('switchCompany(6)');assert($('companyContentInfo').textContent.includes('작품6'));assert.throws(()=>backend.savePreparationV2(),/새로고침/);
 login('1');await tick();assert.equal($('presentersNavBtn').style.display,'none');w.eval("switchPanel('panel-presenters')");assert(!$('panel-presenters').classList.contains('active'));
 login('8');await tick();assert.equal($('planNavBtn').style.display,'block');input('prepVenue','계획안 테스트 장소');$('planNavBtn').click();assert($('planPreview').srcdoc.includes('계획안 테스트 장소'));assert($('planState').textContent.includes('초안'));assert($('planPreview').srcdoc.includes('발표시험'));assert(!$('planPreview').srcdoc.includes('010-0000-0000'));
 login('1');await tick();assert.equal($('planNavBtn').style.display,'none');assert.equal($('planPreview').srcdoc,'');w.eval("switchPanel('panel-plan')");assert(!$('panel-plan').classList.contains('active'));
 const normalRun=w.google.script.run, beforeFailure=stored;
 w.google.script.run={withSuccessHandler:()=>({withFailureHandler:()=>({})})};login('8');await tick();
 assert($('prepStatus').textContent.includes('V3'));assert($('presenterSaveStatus').textContent.includes('새 버전'));
 input('prepVenue','오류 중 유지할 입력');$('preparationForm').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await tick();assert($('prepStatus').textContent.includes('코드 저장만'));assert.equal($('prepVenue').value,'오류 중 유지할 입력');assert.equal(stored,beforeFailure);
 w.google.script.run=normalRun;login('8');await tick();assert(!$('prepStatus').textContent.includes('V3'));
 assert.equal(errors.length,0,errors.join('\n'));dom.window.close();console.log('PASS: admin-only tab, Drive save/load, cross-client refresh, metadata/date/venue/reviewer/company synchronization, score preservation, revision conflict, validation and scoped data');
})().catch(e=>{console.error(e);process.exit(1)});
