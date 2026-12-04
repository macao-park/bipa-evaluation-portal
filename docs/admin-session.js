(() => {
  const key='bipa.portal-session.v1',oldKey='bipa.admin-session.v1';
  function remember(){if(!activeRole||!USERS[pendingUserId])return;try{const saved={id:pendingUserId,panel:document.querySelector('.panel.active')?.id||'panel-eval',scroll:window.scrollY};if(activeRole==='evaluator'){saveCurrentCompany();saved.company=currentCompany;saved.scores=companyData;saved.verified=Boolean(window.__evalProfile?.name);saved.name=window.__evalProfile?.name||document.getElementById('profileNameInput').value;}sessionStorage.setItem(key,JSON.stringify(saved));}catch(_){} }
  window.addEventListener('pagehide',remember);window.addEventListener('beforeunload',remember);
  document.getElementById('loginForm').addEventListener('submit',remember);
  window.addEventListener('bipa:logout',()=>{try{sessionStorage.removeItem(key);sessionStorage.removeItem(oldKey);}catch(_){} });
  try{
    const saved=JSON.parse(sessionStorage.getItem(key)||sessionStorage.getItem(oldKey)||'null');if(!saved||!USERS[saved.id])return;
    openLogin(saved.id);document.getElementById('idInput').value=saved.id;document.getElementById('pwInput').value=USERS[saved.id].pw;
    document.getElementById('loginForm').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));if(!activeRole)return;
    if(activeRole==='evaluator'){
      if(Array.isArray(saved.scores)&&saved.scores.length===COMPANY_COUNT)for(let i=0;i<COMPANY_COUNT;i++){const row=saved.scores[i]||{};companyData[i]=Object.fromEntries([...EVAL_SCORE_IDS,'s_company','s_opinion'].map(k=>[k,typeof row[k]==='string'?row[k]:'']));}
      currentCompany=Number.isInteger(saved.company)&&saved.company>=0&&saved.company<COMPANY_COUNT?saved.company:0;loadCompany(currentCompany);renderCompanyTabs();updateEvalLiveDisplay();
      if(typeof saved.name==='string'){document.getElementById('profileNameInput').value=saved.name;if(saved.verified)window.addEventListener('bipa:preparation',()=>queueMicrotask(()=>document.getElementById('profileSaveBtn').click()),{once:true});}
    }
    const button=[...document.querySelectorAll('#sideNav .side-btn[data-panel]')].find(b=>b.dataset.panel===saved.panel);if(button)button.click();
    if(Number.isFinite(saved.scroll)&&saved.scroll>0)setTimeout(()=>window.scrollTo(0,saved.scroll),250);
  }catch(_){}
})();
