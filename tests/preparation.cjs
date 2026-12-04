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
 w.eval(fs.readFileSync(require('path').join(__dirname,'../docs/preparation.js'),'utf8'));
 const login=id=>{w.eval(`openLogin('${id}')`);$('idInput').value=id;$('pwInput').value=id;$('loginForm').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));};
 login('8');await tick();assert.equal($('preparationNavBtn').style.display,'block');w.eval("switchPanel('panel-preparation')");assert($('panel-preparation').classList.contains('active'));
 const input=(id,value)=>{$(id).value=value;$(id).dispatchEvent(new w.Event('input',{bubbles:true}));};
 input('prepName','새 평가명 <안전>');input('prepDate','2026-12-20');input('prepStart','09:00');input('prepEnd','12:00');input('prepVenue','부산 평가장');input('prepReviewer0_name','김평가');input('prepReviewer0_org','검증기관');input('prepReviewer0_title','연구원');input('prepCompany0','새 기업');input('prepReviewer0_phone','010-0000-0000');input('prepReviewer0_email','reviewer@example.test');
 $('preparationForm').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await tick();
 assert.equal(JSON.parse(stored).settings.name,'새 평가명 <안전>');assert.equal($('s_business').value,'새 평가명 <안전>');assert($('b_datetime').value.includes('부산 평가장'));assert($('s_date').value.includes('2026. 12. 20.'));assert($('c_date').value.includes('12. 20.'));assert.equal(d.querySelector('.company-tab').textContent,'새 기업');
 login('2');await tick();assert.equal($('c_phone').value,'');await assert.rejects(w.preparationBeforePDF(),/본인 이름/);$('reviewerIdentity').value=JSON.parse(stored).settings.reviewers[0].id;$('reviewerIdentity').dispatchEvent(new w.Event('change'));await tick();assert.equal($('c_phone').value,'010-0000-0000');assert.equal($('c_email').value,'reviewer@example.test');assert.equal($('preparationNavBtn').style.display,'none');assert.equal($('c_name').value,'김평가');assert.equal($('s_sign').value,'김평가');assert.equal($('c_title').value,'연구원');assert.equal($('s_company').value,'새 기업');
 w.eval("switchPanel('panel-preparation')");assert(!$('panel-preparation').classList.contains('active'));
 assert.throws(()=>backend.savePreparationV2('1','1',JSON.parse(stored).settings,2),/로그인/);
 assert.throws(()=>backend.savePreparationV2('8','8',JSON.parse(stored).settings,1),/다른 관리자/);
 assert.equal(backend.getPreparationV2('2','2').settings.reviewers[0].phone,undefined);assert.equal(backend.getPreparationV2('2','2').selectedReviewer,null);
 const cfg=JSON.parse(stored).settings;cfg.date='2026-02-30';assert.throws(()=>backend.savePreparationV2('8','8',cfg,2),/날짜/);
 const cfg2=JSON.parse(stored).settings;cfg2.reviewers[0].name='변경위원';cfg2.venue='변경장소';backend.savePreparationV2('8','8',cfg2,2);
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
 assert.equal(errors.length,0,errors.join('\n'));dom.window.close();console.log('PASS: admin-only tab, Drive save/load, cross-client refresh, metadata/date/venue/reviewer/company synchronization, score preservation, revision conflict, validation and scoped data');
})().catch(e=>{console.error(e);process.exit(1)});
