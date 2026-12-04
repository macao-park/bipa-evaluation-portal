(() => {
  const $ = id => document.getElementById(id);
  let credentials=null, revision=0, dirty=false, loading=false, saving=false, epoch=0;
  let settings={name:BUSINESS_NAME,date:'2026-09-17',start:'13:00',end:'17:45',venue:'',companies:Array.from({length:7},(_,i)=>'기업'+(i+1)),reviewers:Array(7).fill(null)};
  const connected=()=>Boolean(window.google?.script?.run);
  if(connected() && $('googlePortalLink')) $('googlePortalLink').hidden=true;
  for(let i=0;i<7;i++) {
    const row=document.createElement('div');row.className='prep-reviewer';
    const title=document.createElement('strong');title.textContent=(i+1)+'번';row.append(title);
    for(const [key,label] of [['name','성명'],['org','소속'],['title','직위']]) {
      const l=document.createElement('label');l.textContent=label;const input=document.createElement('input');input.id=`prepReviewer${i}_${key}`;input.maxLength=100;l.append(input);row.append(l);
    }
    $('prepReviewers').append(row);
    const label=document.createElement('label');label.textContent='기업 '+(i+1);const input=document.createElement('input');input.id='prepCompany'+i;input.maxLength=100;input.required=true;label.append(input);$('prepCompanies').append(label);
  }
  function formFill() {
    for(const k of ['name','date','start','end','venue']) $('prep'+k[0].toUpperCase()+k.slice(1)).value=settings[k];
    for(let i=0;i<7;i++) { $('prepCompany'+i).value=settings.companies[i];for(const k of ['name','org','title']) $(`prepReviewer${i}_${k}`).value=settings.reviewers[i]?.[k]||''; }
  }
  function rpc(method,...args) {
    return new Promise((resolve,reject)=>{
      if(!connected())return reject(new Error('Google Apps Script 연결 후 사용할 수 있습니다.'));
      const timer=setTimeout(()=>reject(new Error('응답이 지연됩니다. 최신 정보를 불러와 저장 여부를 확인해주세요.')),20000);
      google.script.run.withSuccessHandler(v=>{clearTimeout(timer);resolve(v);}).withFailureHandler(e=>{clearTimeout(timer);reject(new Error(e.message||'연결 실패'));})[method](...args);
    });
  }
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
    const changed=revision!==snapshot.revision;
    settings=snapshot.settings;revision=snapshot.revision;
    BUSINESS_NAME=settings.name;
    SECURITY_DATETIME_FIXED=`${dateText()} ${settings.start} ~ ${settings.end}`+(settings.venue?` / ${settings.venue}`:'');
    window.preparationCompanies=settings.companies;
    document.querySelector('header .kicker').textContent=settings.name;document.title='평가 자료실 — '+settings.name;
    $('evaluationSummary').textContent=`${settings.name} · ${SECURITY_DATETIME_FIXED}`;
    fillAutoCommitFields();$('s_company').value=settings.companies[currentCompany];renderCompanyTabs();
    if(credentials?.id!=='8' && changed) {
      const profile=settings.reviewers[Number(credentials?.id)-1];
      if(profile) {window.__evalProfile={org:profile.org,name:profile.name};applyEvalProfile();$('c_title').value=profile.title;$('profileOrgInput').value=profile.org;$('profileNameInput').value=profile.name;}
    }
    document.querySelectorAll('.doc-wrap').forEach(fitScreenFields);
    if(!dirty)formFill();
  }
  async function refresh(force=false) {
    if(!credentials || loading || saving)return;
    const current=epoch;loading=true;
    try {
      const snapshot=await rpc('getPreparation',credentials.id,credentials.password);
      if(current!==epoch || snapshot.revision<revision)return;
      if(dirty && revision && snapshot.revision!==revision && !force) { $('prepStatus').textContent='다른 관리자가 기초정보를 변경했습니다. 최신 정보 불러오기를 누르면 작성 중인 내용이 교체됩니다.';return; }
      if(force)dirty=false;
      apply(snapshot);$('prepConnection').textContent='Google Drive 연결됨 · 30초마다 최신 정보 확인';
      return snapshot;
    } catch(e) {if(current===epoch)$('prepConnection').textContent=e.message;throw e;}
    finally {loading=false;}
  }
  window.preparationLogin=(id,password)=>{
    epoch++;credentials={id,password};revision=0;dirty=false;formFill();
    $('prepSave').disabled=!connected();$('prepReload').disabled=!connected();
    if(connected())refresh().catch(()=>{});
    else $('prepConnection').textContent='상단의 Google 연결 자료실 열기를 눌러 접속해주세요. 그곳에서 평가준비 저장과 다른 노트북 동기화를 사용할 수 있습니다.';
  };
  window.preparationLogout=()=>{window.dispatchEvent(new Event('bipa:logout'));epoch++;credentials=null;revision=0;dirty=false;settings.reviewers=Array(7).fill(null);formFill();};
  window.preparationBeforePDF=async()=>{
    if(connected()) { if(loading||saving)throw new Error('기초정보 동기화가 끝난 뒤 다시 시도해주세요.');await refresh();if(!revision)throw new Error('기초정보를 먼저 불러와주세요.'); }
  };
  $('preparationForm').addEventListener('input',()=>{dirty=true;});
  $('prepReload').addEventListener('click',()=>{if(dirty&&!confirm('작성 중인 내용을 최신 저장 정보로 바꾸시겠습니까?'))return;refresh(true).catch(()=>{});});
  $('preparationForm').addEventListener('submit',async e=>{
    e.preventDefault();if(activeRole!=='admin'||credentials?.id!=='8'||saving)return;
    if(loading){$('prepStatus').textContent='최신 정보를 불러오는 중입니다. 잠시 후 저장해주세요.';return;}
    if(!revision){$('prepStatus').textContent='최신 정보를 먼저 불러와주세요.';return;}
    const next={};for(const k of ['name','date','start','end','venue'])next[k]=$('prep'+k[0].toUpperCase()+k.slice(1)).value.trim();
    if(next.start>=next.end){$('prepStatus').textContent='종료 시간을 시작 시간 이후로 입력해주세요.';return;}
    next.companies=Array.from({length:7},(_,i)=>$('prepCompany'+i).value.trim());
    next.reviewers=Array.from({length:7},(_,i)=>Object.fromEntries(['name','org','title'].map(k=>[k,$(`prepReviewer${i}_${k}`).value.trim()])));
    const current=epoch;saving=true;$('prepSave').disabled=true;
    // Freeze the submitted form so late responses cannot discard edits made during a save.
    const controls=[...$('preparationForm').querySelectorAll('input,button')];controls.forEach(el=>el.disabled=true);
    try {const snapshot=await rpc('savePreparation',credentials.id,credentials.password,next,revision);if(current!==epoch)return;dirty=false;apply(snapshot);$('prepStatus').textContent='저장되었습니다. 다른 노트북에서도 30초 이내에 반영됩니다.';}
    catch(e){if(current===epoch)$('prepStatus').textContent=e.message;}
    finally{saving=false;controls.forEach(el=>el.disabled=false);}
  });
  formFill();window.syncPreparationDocuments();
  setInterval(()=>{if(!document.hidden)refresh().catch(()=>{});},30000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh().catch(()=>{});});
})();
