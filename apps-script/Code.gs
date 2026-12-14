// Publish as a Web App: execute as owner. Drive JSON remains private.
const PORTAL_URL_ = 'https://macao-park.github.io/bipa-evaluation-portal/';
function doGet() {
  const html=UrlFetchApp.fetch(PORTAL_URL_+'?gas=1',{muteHttpExceptions:false}).getContentText();
  return HtmlService.createHtmlOutput(html).setTitle('BIPA 평가 자료실').addMetaTag('viewport','width=device-width, initial-scale=1');
}
function authorize_(id,password,admin) {
  if(!/^[1-8]$/.test(String(id)) || String(password)!==String(id) || (admin && String(id)!=='8'))throw new Error('로그인 정보를 확인해주세요.');
}
function defaults_(){return {name:'2026 성장형 AI·신기술 글로벌 영상 콘텐츠 제작지원 중간평가',date:'2026-09-17',start:'13:00',end:'17:45',venue:'',companies:Array.from({length:7},(_,i)=>'기업'+(i+1)),reviewers:Array(7).fill(null)};}
function read_(){
 const id=PropertiesService.getScriptProperties().getProperty('BIPA_PREPARATION_FILE_ID');
 if(!id)return {revision:1,settings:defaults_()};
 return JSON.parse(DriveApp.getFileById(id).getBlob().getDataAsString('UTF-8'));
}
function scoped_(snapshot,id,selectedId){
 const result=JSON.parse(JSON.stringify(snapshot));result.apiVersion=3;
 result.settings.companyDetails=result.settings.companyDetails||Array.from({length:7},()=>({content:'',genre:''}));
 result.settings.presenters=result.settings.presenters||[];
 result.settings.reviewers=result.settings.reviewers.map((r,i)=>r?Object.assign({id:'legacy-'+i},r):null);
 if(String(id)!=='8'){
  result.settings.presenters=[];
  result.selectedReviewer=null;
  result.settings.reviewers=Array(7).fill(null);
 }
 return result;
}
function getPreparationV3(id,password,selectedId){authorize_(id,password,false);return scoped_(read_(),id,selectedId);}
function getPreparation(id,password){authorize_(id,password,false);const r=scoped_(read_(),id);if(String(id)!=='8')r.settings.reviewers=Array(7).fill(null);return r;}
function text_(value,max,required){if(typeof value!=='string'||value.length>max||(required&&!value.trim()))throw new Error('기초정보 입력값을 확인해주세요.');return value.trim();}
function validate_(data){
 if(!data || typeof data!=='object')throw new Error('잘못된 기초정보입니다.');
 const s={name:text_(data.name,200,true),date:text_(data.date,10,true),start:text_(data.start,5,true),end:text_(data.end,5,true),venue:text_(data.venue,200,false)};
 if(!/^\d{4}-\d{2}-\d{2}$/.test(s.date)||!Number.isFinite(Date.parse(s.date))||new Date(s.date).toISOString().slice(0,10)!==s.date||!/^([01]\d|2[0-3]):[0-5]\d$/.test(s.start)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(s.end)||s.start>=s.end)throw new Error('날짜와 시작·종료 시간을 확인해주세요.');
 if(!Array.isArray(data.companies)||data.companies.length!==7||!Array.isArray(data.reviewers)||data.reviewers.length!==7)throw new Error('기업과 평가위원은 각각 7개여야 합니다.');
 s.companies=data.companies.map(c=>text_(c,100,true));
 if(!Array.isArray(data.companyDetails)||data.companyDetails.length!==7||!Array.isArray(data.presenters)||data.presenters.length>100)throw new Error('기업 상세정보와 발표자 명단을 확인해주세요.');
 s.companyDetails=data.companyDetails.map(r=>({content:text_(r.content,500,false),genre:text_(r.genre,100,false)}));
 s.presenters=data.presenters.map(r=>({time:text_(r.time,100,false),company:text_(r.company,100,true),name:text_(r.name,100,true),title:text_(r.title,100,false),phone:text_(r.phone,100,false)}));
 s.reviewers=data.reviewers.map(r=>{if(!r||typeof r!=='object')throw new Error('평가위원 정보를 확인해주세요.');return {id:r.id?text_(r.id,100,true):Utilities.getUuid(),phone:text_(r.phone||'',100,false),email:text_(r.email||'',100,false),name:text_(r.name,100,false),org:text_(r.org,100,false),title:text_(r.title,100,false)};});if(data.timetable)s.timetable=validateTimetable_(data.timetable,s.start);return s;
}
function savePreparationV3(id,password,data,revision){
 authorize_(id,password,true);const settings=validate_(data);
 const lock=LockService.getScriptLock();lock.waitLock(15000);
 try {
  const previous=read_();if(previous.revision!==revision)throw new Error('다른 관리자가 먼저 저장했습니다. 최신 정보를 불러온 뒤 다시 저장해주세요.');
  if(!data.timetable&&previous.settings.timetable)settings.timetable=previous.settings.timetable;
  const next={revision:previous.revision+1,settings:settings,updatedAt:new Date().toISOString()};
  const props=PropertiesService.getScriptProperties(),fileId=props.getProperty('BIPA_PREPARATION_FILE_ID');
  if(fileId)DriveApp.getFileById(fileId).setContent(JSON.stringify(next));
  else {const file=DriveApp.createFile('BIPA_평가준비.json',JSON.stringify(next),'application/json');props.setProperty('BIPA_PREPARATION_FILE_ID',file.getId());}
  return scoped_(next,id);
 } finally {lock.releaseLock();}
}

function savePreparation(){throw new Error('페이지를 새로고침한 후 다시 저장해주세요.');}

function getPreparationV2(id,password,selectedId){return getPreparationV3(id,password,selectedId);}
function savePreparationV2(){throw new Error('페이지를 새로고침한 후 다시 저장해주세요.');}

// V4: reviewers never receive a roster; only a unique exact-name match is returned.
function getPreparationV4(id,password,name){
 authorize_(id,password,false);const snapshot=read_(),result=scoped_(snapshot,id,'');result.apiVersion=4;
 if(String(id)!=='8'&&name){
  const query=text_(name,100,true).replace(/\s/g,'');
  const matches=snapshot.settings.reviewers.filter(r=>r&&r.name.replace(/\s/g,'')===query);
  if(matches.length>1)throw new Error('동명이인이 있어 자동 확인할 수 없습니다. 관리자에게 문의해주세요.');
  if(matches.length===1){const r=matches[0];result.selectedReviewer={name:r.name,org:r.org,title:r.title};}
 }
 return result;
}

function validateTimetable_(data,start){
 const integer=(value,min,max)=>{if(String(value==null?'':value).trim()==='')throw new Error('타임테이블 시간을 입력해주세요.');const n=Number(value);if(!Number.isInteger(n)||n<min||n>max)throw new Error('타임테이블의 시간·기업 수·휴식 위치를 확인해주세요.');return n;};
 const t={talk:integer(data.talk,0,240),questions:integer(data.questions,0,240),count:integer(data.count,1,100),orientation:integer(data.orientation,0,240)};
 if(t.talk+t.questions===0||!Array.isArray(data.breaks)||data.breaks.length>100)throw new Error('타임테이블 설정을 확인해주세요.');
 t.breaks=data.breaks.map(r=>({minutes:integer(r.minutes,0,240),after:Number(r.after)})).filter(r=>r.minutes>0).map(r=>({minutes:r.minutes,after:integer(r.after,1,t.count-1)})).sort((a,b)=>a.after-b.after);
 if(new Set(t.breaks.map(r=>r.after)).size!==t.breaks.length)throw new Error('같은 기업 뒤의 휴식을 합쳐주세요.');
 const minutes=Number(start.slice(0,2))*60+Number(start.slice(3));if(minutes+t.orientation+t.count*(t.talk+t.questions)+t.breaks.reduce((n,r)=>n+r.minutes,0)>1440)throw new Error('타임테이블이 자정을 넘습니다.');return t;
}
function savePreparationV5(id,password,data,revision){return savePreparationV3(id,password,data,revision);}

// V6. Keep scores separate from preparation snapshots sent to reviewers.
function scoreKey_(s){
 const key=JSON.stringify([s.name,s.date,s.companies]);
 return 'BIPA_SCORES_'+Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,key,Utilities.Charset.UTF_8));
}
function scoreRoster_(s){
 return s.reviewers.filter(r=>r&&r.name).map(r=>r.name.replace(/\s/g,''));
}
function submitScoresV6(id,password,name,revision,rows){
 authorize_(id,password,false);
 if(String(id)==='8')throw new Error('평가위원만 제출할 수 있습니다.');
 const limits=[15,10,10,10,10,10,10,10,10,5];
 if(!Array.isArray(rows)||rows.length!==7)throw new Error('7개 기업의 평가표가 필요합니다.');
 const totals=rows.map(row=>{
  if(!Array.isArray(row)||row.length!==10)throw new Error('평가 항목을 확인해주세요.');
  return limits.reduce((sum,max,i)=>{
   const n=row[i];
   if(!Number.isFinite(n)||n<0||n>max)throw new Error('항목별 배점을 확인해주세요.');
   return sum+n;
  },0);
 });
 const lock=LockService.getScriptLock();lock.waitLock(15000);
 try{
  const snapshot=read_(),s=snapshot.settings;
  if(snapshot.revision!==revision)throw new Error('평가정보가 변경되었습니다. 기업과 점수를 다시 확인해주세요.');
  const who=text_(name,100,true).replace(/\s/g,'');
  if(scoreRoster_(s).filter(n=>n===who).length!==1)throw new Error('평가위원 본인 확인이 필요합니다.');
  const props=PropertiesService.getScriptProperties(),key=scoreKey_(s);
  const entries=JSON.parse(props.getProperty(key)||'[]').filter(e=>e.name!==who);
  entries.push({name:who,totals,submittedAt:new Date().toISOString()});
  props.setProperty(key,JSON.stringify(entries));
  return true;
 }finally{lock.releaseLock();}
}
function getResultsV6(id,password){
 authorize_(id,password,true);
 const s=read_().settings, roster=scoreRoster_(s);
 const entries=JSON.parse(PropertiesService.getScriptProperties().getProperty(scoreKey_(s))||'[]');
 const scores=roster.map(n=>roster.indexOf(n)===roster.lastIndexOf(n)?entries.find(e=>e.name===n):null);
 const rows=s.companies.map((company,i)=>{
  const values=scores.map(e=>e?e.totals[i]:null);
  const sorted=values.filter(v=>v!==null).sort((a,b)=>a-b);
  const kept=sorted.slice(1,-1);
  const sum=kept.reduce((a,b)=>a+b,0);
  return {company,values,min:kept.length?sorted[0]:null,max:kept.length?sorted[sorted.length-1]:null,
   sum:kept.length?sum:null,average:kept.length?sum/kept.length:null};
 });
 return {name:s.name,date:s.date,roster,submissions:scores.map(e=>e?{submittedAt:e.submittedAt||null}:null),count:scores.filter(Boolean).length,rows};
}
