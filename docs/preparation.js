(() => {
  const $ = id => document.getElementById(id);
  let credentials=null, revision=0, dirty=false, loading=false, saving=false, epoch=0, selectedName='', identityLocked=false, connectionError='';
  let settings={name:BUSINESS_NAME,date:'2026-09-17',start:'13:00',end:'17:45',venue:'',companies:Array.from({length:7},(_,i)=>'기업'+(i+1)),reviewers:Array(7).fill(null)};
  const connected=()=>Boolean(window.google?.script?.run);
  if(connected() && $('googlePortalLink')) $('googlePortalLink').hidden=true;
  for(let i=0;i<7;i++) {
    const row=document.createElement('div');row.className='prep-reviewer';
    const title=document.createElement('strong');title.textContent='명단 '+(i+1);row.append(title);
    for(const [key,label] of [['name','성명'],['org','소속'],['title','직위'],['phone','휴대번호'],['email','이메일']]) {
      const l=document.createElement('label');l.textContent=label;const input=document.createElement('input');input.id=`prepReviewer${i}_${key}`;input.maxLength=100;l.append(input);row.append(l);
    }
    $('prepReviewers').append(row);
    const label=document.createElement('label');label.textContent='기업 '+(i+1);const input=document.createElement('input');input.id='prepCompany'+i;input.maxLength=100;input.required=true;label.append(input);const group=document.createElement('div');group.className='prep-full prep-grid';group.append(label);for(const key of ['content','genre']){const field=$(`prepCompany${i}_${key}`);if(field)group.append(field.parentElement);}$('prepCompanies').append(group);
  }
  const identity=$('profileNameInput');identity.autocomplete='off';$('profileOrgInput').readOnly=true;$('profileOrgInput').hidden=true;$('profileOrgInput').before(identity);
  $('profileSaveBtn').textContent='본인 확인';
  const identityStatus=document.createElement('p');identityStatus.id='reviewerLookupStatus';identityStatus.setAttribute('role','status');$('profileBanner').append(identityStatus);
  function clearIdentity(){$('profileOrgInput').hidden=true;window.__evalProfile={org:'',name:''};applyEvalProfile();for(const id of ['c_title','c_phone','c_email','profileOrgInput'])$(id).value='';}
  let identityTimer;
  function lookup(){if(loading||identityLocked||credentials?.id==='8')return;selectedName=identity.value.trim();clearIdentity();if(selectedName)refresh().catch(()=>{});}
  identity.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();clearTimeout(identityTimer);lookup();}});
  $('profileSaveBtn').addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();clearTimeout(identityTimer);lookup();},true);
  function formFill() {
    window.preparationExtras?.fill(settings);window.BipaTimetableUI?.fill(settings.timetable);
    for(const k of ['name','date','start','end','venue']) $('prep'+k[0].toUpperCase()+k.slice(1)).value=settings[k];
    for(let i=0;i<7;i++) { $(`prepReviewer${i}_name`).dataset.reviewerId=settings.reviewers[i]?.id||''; $('prepCompany'+i).value=settings.companies[i];for(const k of ['name','org','title','phone','email']) $(`prepReviewer${i}_${k}`).value=settings.reviewers[i]?.[k]||''; }
  }
  const cacheKey='bipa.preparation.admin.v1';
  const localStatus=document.createElement('p');localStatus.id='prepLocalStatus';localStatus.className='prep-full';localStatus.setAttribute('role','status');$('prepStatus').before(localStatus);
  function collect(){
    const next={};for(const k of ['name','date','start','end','venue'])next[k]=$('prep'+k[0].toUpperCase()+k.slice(1)).value.trim();
    next.companies=Array.from({length:7},(_,i)=>$('prepCompany'+i).value.trim());
    next.reviewers=Array.from({length:7},(_,i)=>({id:$(`prepReviewer${i}_name`).dataset.reviewerId||'',...Object.fromEntries(['name','org','title','phone','email'].map(k=>[k,$(`prepReviewer${i}_${k}`).value.trim()]))}));
    Object.assign(next,window.preparationExtras?.collect()||{});if(window.BipaTimetableUI)next.timetable=window.BipaTimetableUI.collect();return next;
  }
  function cache(){if(credentials?.id!=='8')return;try{localStorage.setItem(cacheKey,JSON.stringify({version:1,settings:collect(),revision,dirty}));localStatus.textContent=dirty?'이 브라우저에 자동 저장됨 · 다른 PC 공유는 저장 및 동기화를 눌러주세요.':'Drive 정보와 브라우저 보관본이 저장되었습니다.';}catch(e){localStatus.textContent='브라우저 자동 저장이 차단되었습니다. 저장 및 동기화로 Drive에 보관해주세요.';}}
  function restore(){if(credentials?.id!=='8')return;try{const saved=JSON.parse(localStorage.getItem(cacheKey)||'null');if(saved?.version!==1||!saved.settings||!Array.isArray(saved.settings.companies)||saved.settings.companies.length!==7||!Array.isArray(saved.settings.reviewers)||saved.settings.reviewers.length!==7||!['name','date','start','end','venue'].every(k=>typeof saved.settings[k]==='string'))return;
    settings=saved.settings;dirty=Boolean(saved.dirty);revision=dirty&&Number.isInteger(saved.revision)?saved.revision:0;formFill();localStatus.textContent=dirty?'저장 전 작성 내용을 이 브라우저에서 복원했습니다.':'이전에 보관한 기본정보를 복원했습니다.';
  }catch(e){localStatus.textContent='브라우저 보관본을 읽지 못했습니다. Drive에서 최신 정보를 불러와주세요.';}}
  const deploymentHelp='현재 Apps Script 배포에 개요·타임테이블 저장 기능(V5)이 없습니다. 최신 Code.gs로 교체하고 저장 → 배포 → 배포 관리 → 수정(연필) → 새 버전 → 배포 후 이 페이지를 새로고침해주세요. 코드 저장만으로는 적용되지 않습니다.';
  function rpc(method,...args) {
    return new Promise((resolve,reject)=>{
      if(!connected())return reject(new Error('Google Apps Script 연결 후 사용할 수 있습니다.'));
      let timer;
      const runner=google.script.run.withSuccessHandler(v=>{clearTimeout(timer);resolve(v);}).withFailureHandler(e=>{clearTimeout(timer);reject(new Error(e.message||'연결 실패'));});
      if(typeof runner[method]!=='function')return reject(new Error(method.endsWith('V6')?'실시간 총계표를 사용하려면 Apps Script V6 새 버전을 배포해주세요.':method==='getPreparationV4'?'본인 이름 조회용 서버 업데이트(V4)가 필요합니다. 관리자에게 문의해주세요.':deploymentHelp));
      timer=setTimeout(()=>reject(new Error('응답이 지연됩니다. 최신 정보를 불러와 저장 여부를 확인해주세요.')),20000);
      try{runner[method](...args);}catch(e){clearTimeout(timer);reject(e);}
    });
  }
  window.preparationDocumentData=()=>({name:settings.name,date:settings.date,start:settings.start,end:settings.end,venue:settings.venue,companies:[...settings.companies],companyDetails:settings.companyDetails||[]});
  window.preparationOverviewData=()=>({revision,...window.preparationDocumentData(),timetable:settings.timetable||null});
  function dateText() { const [y,m,d]=settings.date.split('-').map(Number);return `${y}. ${m}. ${d}.`; }
  window.syncPreparationDocuments=()=>{
    const date=dateText(),[y,m,d]=settings.date.split('-');
    ['s_sign_date','c_date','b_date'].forEach(id=>$(id).value=date);
    $('c_privacy_date').value=`${y}년 ${Number(m)}월 ${Number(d)}일`;
    $('s_date').value=`${date} ${settings.start} ~ ${settings.end}`+(settings.venue?` / ${settings.venue}`:'');
    $('s_business').value=settings.name;
  };
  function apply(snapshot) {
    if(!snapshot || !snapshot.settings || !Number.isInteger(snapshot.revision))throw new Error('기초정보 응답을 확인해주세요.');
    settings=snapshot.settings;revision=snapshot.revision;
    BUSINESS_NAME=settings.name;
    SECURITY_DATETIME_FIXED=`${dateText()} ${settings.start} ~ ${settings.end}`+(settings.venue?` / ${settings.venue}`:'');
    window.preparationCompanies=settings.companies;
    window.preparationExtras?.apply(settings);
    document.title='평가 자료실 — '+settings.name;
    $('evaluationSummary').textContent=`${settings.name} · ${SECURITY_DATETIME_FIXED}`;
    fillAutoCommitFields();$('s_company').value=settings.companies[currentCompany];renderCompanyTabs();
    if(credentials?.id!=='8') {
      const profile=snapshot.selectedReviewer;
      if(!profile){clearIdentity();identityLocked=false;}
      else {identityLocked=true;$('profileOrgInput').hidden=false;window.__evalProfile={org:[profile.org,profile.title].filter(Boolean).join(' / '),name:profile.name};applyEvalProfile();$('c_org').value=profile.org||'';$('c_title').value=profile.title||'';$('profileOrgInput').value=window.__evalProfile.org;identity.value=profile.name;}
      identityStatus.textContent=profile?'본인 소속·직위가 서류에 반영되었습니다. 이름 변경은 로그아웃 후 진행해주세요.':selectedName?'등록된 정보를 확인할 수 없습니다. 성명을 확인하거나 관리자에게 문의해주세요.':'본인 성명을 입력하고 본인확인을 눌러주세요. 다른 위원 명단은 표시하지 않습니다.';

    }
    document.querySelectorAll('.doc-wrap').forEach(fitScreenFields);
    if(!dirty){formFill();cache();}
    window.dispatchEvent(new Event('bipa:preparation'));
  }
  async function refresh(force=false) {
    if(!credentials || loading || saving)return;
    const current=epoch;loading=true;identity.disabled=true;
    try {
      const snapshot=await rpc(credentials.id==='8'?'getPreparationV3':'getPreparationV4',credentials.id,credentials.password,selectedName);
      if(current!==epoch || snapshot.revision<revision)return;
      if(dirty && revision && snapshot.revision!==revision && !force) { $('prepStatus').textContent='다른 관리자가 기초정보를 변경했습니다. 최신 정보 불러오기를 누르면 작성 중인 내용이 교체됩니다.';return; }
      if(force)dirty=false;
      if(credentials.id!=='8'&&snapshot.apiVersion!==4)throw new Error('개인정보 보호용 서버 업데이트가 필요합니다. 관리자에게 문의해주세요.');if(credentials.id==='8'&&snapshot.apiVersion!==3)throw new Error(deploymentHelp);apply(snapshot);if(connectionError)$('prepStatus').textContent='연결되었습니다. 입력 내용을 확인한 후 저장해주세요.';connectionError='';$('prepConnection').textContent='Google Drive 연결됨 · 30초마다 최신 정보 확인';
      return snapshot;
    } catch(e) {
      if(current===epoch){connectionError=e.message;$('prepConnection').textContent='기초정보 연결 실패: '+connectionError;$('prepStatus').textContent=connectionError;identityStatus.textContent=connectionError;}
      throw e;
    }
    finally {loading=false;identity.disabled=identityLocked;$('profileSaveBtn').disabled=identityLocked;}
  }
  window.preparationLogin=(id,password)=>{
    epoch++;connectionError='';$('prepStatus').textContent='';selectedName='';identityLocked=false;identityStatus.textContent='';identity.value='';identity.disabled=false;$('profileSaveBtn').disabled=false;clearTimeout(identityTimer);clearIdentity();credentials={id,password};window.preparationExtras?.login(id==='8'?'admin':'reviewer');window.planLogin?.(id==='8'?'admin':'reviewer');window.appointmentLogin?.(id==='8'?'admin':'reviewer');window.signatureLogin?.(id==='8'?'admin':'reviewer');revision=0;dirty=false;formFill();restore();window.dispatchEvent(new Event('bipa:admin-login'));
    $('prepSave').disabled=!connected();$('prepReload').disabled=!connected();
    if(connected())refresh().catch(()=>{});
    else {connectionError='이 브라우저에는 자동 저장됩니다. 다른 PC와 Drive 동기화하려면 상단의 Google 연결 자료실 열기로 접속해주세요.';$('prepConnection').textContent=connectionError;$('prepStatus').textContent=connectionError;}
  };
  window.preparationLogout=()=>{window.dispatchEvent(new Event('bipa:logout'));epoch++;credentials=null;selectedName='';identity.value='';clearTimeout(identityTimer);revision=0;dirty=false;settings.reviewers=Array(7).fill(null);settings.presenters=[];formFill();localStatus.textContent='';};
  const results=$('panel-results'), notice=$('resultsNotice'), grid=$('resultsGrid');
  let pendingResults=false;
  async function refreshResults(){
    if(activeRole!=='admin'||!results.classList.contains('active')||pendingResults||!credentials)return;
    const session=epoch;
    pendingResults=true;
    try{
      if(!connected())throw new Error('상단의 Google 연결 자료실 열기로 접속해주세요.');
      const data=await rpc('getResultsV6',credentials.id,credentials.password);
      if(epoch!==session||activeRole!=='admin')return;
      const table=document.createElement('table');table.className='roster-table';
      function row(parent,values,tag){
        const tr=document.createElement('tr');
        for(const value of values){
          const cell=document.createElement(tag);
          cell.textContent=value??'—';tr.append(cell);
        }
        parent.append(tr);
      }
      row(table.createTHead(),['순위','기업명',...data.roster,'제외 최고','제외 최저','반영 합계','평균점수'],'th');
      const body=table.createTBody();
      const fmt=n=>n==null?null:Number(n.toFixed(8));
      const ranked=data.rows.map(r=>({...r,display:r.average?.toFixed(2)??null}));
      ranked.sort((a,b)=>Number(b.display??-1)-Number(a.display??-1));
      let rank=0;
      ranked.forEach((r,i)=>{
        if(i===0||r.display!==ranked[i-1].display)rank=i+1;
        const tied=rank!==i+1||r.display===ranked[i+1]?.display;
        const label=r.display===null?null:(tied?'공동 ':'')+rank+'위';
        row(body,[label,r.company,...r.values.map(fmt),fmt(r.max),fmt(r.min),fmt(r.sum),r.display],'td');
      });
      const title=document.createElement('h4');
      title.textContent='평가위원별 점수 제출 현황';
      const receipts=document.createElement('table');
      receipts.className='roster-table';
      row(receipts.createTHead(),['평가위원','상태','마지막 제출 완료 시각 (한국 시간)'],'th');
      const receiptBody=receipts.createTBody();
      const clock=new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
      data.roster.forEach((name,i)=>{
        const entry=data.submissions?.[i];
        const submitted=data.submissions?Boolean(entry):data.rows.some(r=>r.values[i]!=null);
        const time=entry?.submittedAt?clock.format(new Date(entry.submittedAt)):submitted?'시각 기록 없음':'—';
        row(receiptBody,[name,submitted?'제출 완료':'미제출',time],'td');
      });
      grid.replaceChildren(table,title,receipts);
      if(!data.submissions){
        const help=document.createElement('p');
        help.textContent='제출 시각을 기록하려면 Apps Script V7을 배포해주세요.';
        grid.append(help);
      }
      const phase=data.count<3?'3명 이상 제출 시 평균·순위 산출':data.count===data.roster.length?'전원 제출':'잠정 순위';
      notice.textContent=data.name+' · '+data.date+' ｜ '+data.count+' / '+data.roster.length+'명 제출 · '+phase+' · '+new Date().toLocaleTimeString('ko-KR')+' 갱신';
    }catch(e){if(epoch===session){grid.replaceChildren();notice.textContent=e.message;}}
    finally{if(epoch===session)pendingResults=false;}
  }
  $('resultsRefresh').onclick=refreshResults;
  new MutationObserver(refreshResults).observe(results,{attributes:true,attributeFilter:['class']});
  setInterval(()=>{if(!document.hidden)refreshResults();},5000);
  window.addEventListener('bipa:logout',()=>{pendingResults=false;grid.replaceChildren();notice.textContent='';});
  window.scoreSubmission=(name,data)=>{
    if(activeRole!=='evaluator')return null;
    if(!connected())return null;
    const session=epoch,version=revision;
    const rows=data.map(d=>EVAL_SCORE_IDS.map(k=>Number(d[k])));
    return ()=>{
      if(session!==epoch||!identityLocked||name!==window.__evalProfile.name||revision!==version)
        throw new Error('평가정보와 본인 성명을 확인한 후 다시 제출해주세요.');
      return rpc('submitScoresV6',credentials.id,credentials.password,name,version,rows);
    };
  };
  window.preparationBeforePDF=async()=>{
    if(connected()) { if(loading||saving)throw new Error('기초정보 동기화가 끝난 뒤 다시 시도해주세요.');await refresh();if(!revision)throw new Error('기초정보를 먼저 불러와주세요.');if(credentials?.id!=='8'&&!identityLocked)throw new Error('본인 이름을 입력해 확인해주세요.'); }
  };
  $('preparationForm').addEventListener('input',()=>{dirty=true;cache();});
  $('prepReload').addEventListener('click',()=>{if(dirty&&!confirm('작성 중인 내용을 최신 저장 정보로 바꾸시겠습니까?'))return;refresh(true).catch(()=>{});});
  $('preparationForm').addEventListener('submit',async e=>{
    e.preventDefault();if(activeRole!=='admin'||credentials?.id!=='8'||saving)return;
    if(loading){$('prepStatus').textContent='최신 정보를 불러오는 중입니다. 잠시 후 저장해주세요.';return;}
    if(!revision){$('prepStatus').textContent=connectionError||'서버 연결이 아직 완료되지 않았습니다. 평가준비의 최신 정보 불러오기를 누르고 연결 상태를 확인해주세요.';return;}
    const next=collect();
    if(next.start>=next.end){$('prepStatus').textContent='종료 시간을 시작 시간 이후로 입력해주세요.';return;}
    const current=epoch;saving=true;$('prepSave').disabled=true;
    // Freeze the submitted form so late responses cannot discard edits made during a save.
    const controls=[...$('preparationForm').elements,...(document.getElementById('timetableOptionsForm')?.elements||[])];controls.forEach(el=>el.disabled=true);
    try {const snapshot=await rpc('savePreparationV5',credentials.id,credentials.password,next,revision);if(current!==epoch)return;dirty=false;apply(snapshot);$('prepStatus').textContent='저장되었습니다. 다른 노트북에서도 30초 이내에 반영됩니다.';}
    catch(e){if(current===epoch)$('prepStatus').textContent=e.message;}
    finally{saving=false;controls.forEach(el=>el.disabled=false);}
  });
  window.preparationPlanData=()=>{
    if(activeRole!=='admin')throw new Error('관리자만 계획안을 생성할 수 있습니다.');
    const data={};for(const k of ['name','date','start','end','venue'])data[k]=$('prep'+k[0].toUpperCase()+k.slice(1)).value.trim();
    data.companies=Array.from({length:7},(_,i)=>$('prepCompany'+i).value.trim());
    data.reviewers=Array.from({length:7},(_,i)=>Object.fromEntries(['name','org','title'].map(k=>[k,$(`prepReviewer${i}_${k}`).value.trim()])));
    Object.assign(data,window.preparationExtras?.collect()||{});
    return {settings:data,dirty,revision};
  };
  formFill();window.syncPreparationDocuments();
  setInterval(()=>{if(!document.hidden)refresh().catch(()=>{});},30000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh().catch(()=>{});});
})();
