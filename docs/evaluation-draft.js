(() => {
  const $=id=>document.getElementById(id),submit=$('scoreSubmitBtn');
  const save=document.createElement('button'),load=document.createElement('button'),status=document.createElement('p');
  save.id='scoreDraftSave';save.type='button';save.className='link-btn';save.textContent='임시저장';
  load.id='scoreDraftLoad';load.type='button';load.className='link-btn';load.textContent='임시저장 불러오기';
  status.id='scoreDraftStatus';status.setAttribute('role','status');status.style.whiteSpace='pre-line';
  submit.before(save,load);submit.parentElement.after(status);
  const hint='임시저장은 이 브라우저에만 보관됩니다. 제출은 별도로 진행해주세요.';status.textContent=hint;
  function key(){
    if(!activeRole)throw new Error('로그인 후 사용해주세요.');
    const settings=window.preparationDocumentData(),profile=window.__evalProfile;
    if(activeRole==='evaluator'&&!profile?.name)throw new Error('본인확인을 먼저 완료해주세요.');
    return 'bipa.evaluation-draft.v1:'+JSON.stringify([settings.name,settings.date,settings.companies,activeRole==='admin'?'admin':[profile.name,profile.org]]);
  }
  function saveDraft(){const id=key();saveCurrentCompany();const draft={version:1,company:currentCompany,scores:companyData.map(row=>Object.fromEntries([...EVAL_SCORE_IDS,'s_opinion'].map(k=>[k,String(row[k]??'')]))),savedAt:new Date().toISOString()};localStorage.setItem(id,JSON.stringify(draft));status.textContent='전체 기업의 점수·의견을 임시저장했습니다. '+new Date(draft.savedAt).toLocaleTimeString('ko-KR')+'\n'+hint;return draft;}
  save.addEventListener('click',()=>{try{saveDraft();}catch(e){status.textContent='임시저장 실패: '+e.message;}});
  const dialog=document.createElement('dialog');dialog.id='reviewerLogoutDialog';dialog.setAttribute('aria-labelledby','reviewerLogoutTitle');dialog.style.cssText='width:min(440px,calc(100% - 32px));box-sizing:border-box;border:1px solid #ddd;border-radius:14px;padding:24px';dialog.innerHTML='<h3 id="reviewerLogoutTitle">작성 내용을 임시저장하고 로그아웃할까요?</h3><p>평가표의 점수·의견을 이 브라우저에 보관합니다. 다시 로그인하고 본인확인 후 임시저장 불러오기로 이어서 작성할 수 있습니다.</p><p id="reviewerLogoutError" role="alert"></p><div style="display:flex;gap:10px"><button type="button" id="reviewerLogoutCancel" class="link-btn" autofocus>취소</button><button type="button" id="reviewerLogoutSave" class="btn">저장 후 로그아웃</button></div>';document.body.append(dialog);
  window.requestReviewerLogout=()=>{if(activeRole!=='evaluator')return;$('reviewerLogoutError').textContent='';if(!dialog.open)dialog.showModal();};
  $('reviewerLogoutCancel').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{if(activeRole==='evaluator')$('backFromContent').focus();});
  $('reviewerLogoutSave').addEventListener('click',()=>{if(activeRole!=='evaluator')return;const button=$('reviewerLogoutSave');button.disabled=true;try{saveCurrentCompany();const hasContent=companyData.some(row=>[...EVAL_SCORE_IDS,'s_opinion'].some(k=>String(row[k]??'').trim()!==''));if(hasContent)saveDraft();dialog.close();resetSession();showScreen('select');}catch(e){$('reviewerLogoutError').textContent='임시저장에 실패하여 로그아웃하지 않았습니다. '+e.message;}finally{button.disabled=false;}});
  load.addEventListener('click',()=>{try{const raw=localStorage.getItem(key());if(!raw){status.textContent='현재 평가와 본인 정보에 해당하는 임시저장본이 없습니다.';return;}const draft=JSON.parse(raw);if(draft.version!==1||!Array.isArray(draft.scores)||draft.scores.length!==COMPANY_COUNT)throw new Error('저장된 데이터 형식을 확인할 수 없습니다.');const rows=draft.scores.map(row=>{if(!row||typeof row!=='object')throw new Error('저장된 데이터가 올바르지 않습니다.');const result={s_opinion:typeof row.s_opinion==='string'?row.s_opinion:''};for(const field of EVAL_SCORE_FIELDS){const value=row[field.id];if(typeof value!=='string'||(value!==''&&(!Number.isFinite(Number(value))||Number(value)<0||Number(value)>field.max)))throw new Error('저장된 점수 범위를 확인해주세요.');result[field.id]=value;}return result;});rows.forEach((row,i)=>companyData[i]=row);currentCompany=Number.isInteger(draft.company)&&draft.company>=0&&draft.company<COMPANY_COUNT?draft.company:0;loadCompany(currentCompany);renderCompanyTabs();updateEvalLiveDisplay();status.textContent='임시저장한 전체 기업의 점수·의견을 불러왔습니다.\n'+hint;}catch(e){status.textContent='불러오기 실패: '+e.message;}});
  window.addEventListener('bipa:logout',()=>{status.textContent=hint;if(dialog.open)dialog.close();});
})();
