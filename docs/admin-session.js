(() => {
  const key='bipa.admin-session.v1';
  function remember(){if(activeRole!=='admin')return;try{sessionStorage.setItem(key,JSON.stringify({id:'8',panel:document.querySelector('.panel.active')?.id||'panel-admin',scroll:window.scrollY}));}catch(_){} }
  window.addEventListener('pagehide',remember);
  window.addEventListener('beforeunload',remember);
  document.getElementById('loginForm').addEventListener('submit',remember);
  window.addEventListener('bipa:logout',()=>{try{sessionStorage.removeItem(key);}catch(_){} });
  try{
    const saved=JSON.parse(sessionStorage.getItem(key)||'null');if(saved?.id!=='8')return;
    openLogin('8');document.getElementById('idInput').value='8';document.getElementById('pwInput').value=USERS['8'].pw;
    document.getElementById('loginForm').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
    if(activeRole!=='admin')return;
    const button=[...document.querySelectorAll('#sideNav .side-btn[data-panel]')].find(b=>b.dataset.panel===saved.panel);
    if(button)button.click();
    if(Number.isFinite(saved.scroll)&&saved.scroll>0)setTimeout(()=>window.scrollTo(0,saved.scroll),250);
  }catch(_){}
})();
