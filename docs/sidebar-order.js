(() => {
  const nav=document.getElementById('sideNav');if(!nav)return;
  const footer=document.createElement('div');footer.className='sidebar-footer';footer.hidden=true;nav.append(footer);window.addEventListener('bipa:admin-login',()=>{footer.hidden=activeRole!=='admin';if(activeRole==='evaluator'){const overview=document.getElementById('overviewNavBtn');if(overview)nav.prepend(overview);const materials=document.getElementById('materialsNavBtn');if(materials)nav.insertBefore(materials,footer);}});window.addEventListener('bipa:logout',()=>{footer.hidden=true;});
  const key='bipa.sidebar-order.v1';
  const buttons=()=>[...nav.querySelectorAll('.side-btn[data-panel]')];
  const original=buttons().map(b=>b.dataset.panel);
  function arrange(order){
    const nodes=buttons(),known=new Map(nodes.map(b=>[b.dataset.panel,b]));
    for(const id of [...new Set([...order,...original])])if(known.has(id))nav.insertBefore(known.get(id),footer);
  }
  try{const order=JSON.parse(localStorage.getItem(key)||'null');if(Array.isArray(order)){const restored=order.filter(id=>typeof id==='string');if(!restored.includes('panel-appointment')&&restored.includes('panel-plan'))restored.splice(restored.indexOf('panel-plan')+1,0,'panel-appointment');if(!restored.includes('panel-signature')&&restored.includes('panel-appointment'))restored.splice(restored.indexOf('panel-appointment')+1,0,'panel-signature');arrange(restored);}}catch(_){}
  const tools=document.createElement('div');tools.className='sidebar-order-tools';
  const toggle=document.createElement('button');toggle.type='button';toggle.className='sidebar-order-toggle';toggle.textContent='↕ 카테고리 순서';toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls','sidebarOrderEditor');
  const editor=document.createElement('div');editor.id='sidebarOrderEditor';editor.hidden=true;
  const help=document.createElement('p');help.textContent='▲ ▼ 버튼으로 이동하세요. 이 브라우저에 자동 저장됩니다.';
  const list=document.createElement('div');const reset=document.createElement('button');reset.type='button';reset.textContent='기본 순서로 복원';reset.className='sidebar-order-toggle';
  const status=document.createElement('p');status.setAttribute('role','status');status.className='sidebar-order-status';editor.append(help,list,reset,status);tools.append(toggle,editor);footer.append(tools);const calibration=document.getElementById('calibToggleBtn');if(calibration)footer.append(calibration);
  const visible=()=>buttons().filter(b=>!b.hidden&&getComputedStyle(b).display!=='none');
  function save(){try{localStorage.setItem(key,JSON.stringify(buttons().map(b=>b.dataset.panel)));return true;}catch(_){return false;}}
  function render(focusId,direction){
    list.replaceChildren();const nodes=visible();
    nodes.forEach((node,index)=>{
      const row=document.createElement('div');row.className='sidebar-order-row';const name=document.createElement('span');name.textContent=node.textContent.trim();row.append(name);
      for(const [step,label] of [[-1,'위로'],[1,'아래로']]){
        const button=document.createElement('button');button.type='button';button.textContent=step<0?'▲':'▼';button.setAttribute('aria-label',name.textContent+' '+label);button.title=label;button.disabled=index+step<0||index+step>=nodes.length;button.dataset.panel=node.dataset.panel;button.dataset.direction=String(step);
        button.addEventListener('click',()=>{
          const current=visible(),i=current.indexOf(node),target=current[i+step];if(!target)return;
          if(step<0)nav.insertBefore(node,target);else nav.insertBefore(node,target.nextSibling);
          const saved=save();render(node.dataset.panel,step);status.textContent=name.textContent+' '+label+' 이동'+(saved?' · 저장됨':' · 브라우저 저장이 차단되어 이번 화면에서만 유지됩니다.');
        });row.append(button);
      }list.append(row);
    });
    if(focusId){const choices=[...list.querySelectorAll('button')].filter(b=>b.dataset.panel===focusId&&!b.disabled);(choices.find(b=>b.dataset.direction===String(direction))||choices[0])?.focus();}
  }
  toggle.addEventListener('click',()=>{editor.hidden=!editor.hidden;toggle.setAttribute('aria-expanded',String(!editor.hidden));toggle.textContent=editor.hidden?'↕ 카테고리 순서':'순서 조정 완료';if(!editor.hidden)render();});
  reset.addEventListener('click',()=>{arrange(original);const saved=save();render();status.textContent=saved?'기본 순서로 복원했습니다.':'기본 순서로 복원했습니다. 브라우저 저장은 차단되어 있습니다.';});
  new MutationObserver(()=>{if(!editor.hidden)render();}).observe(nav,{subtree:true,attributes:true,attributeFilter:['style','hidden']});
  window.addEventListener('bipa:logout',()=>{editor.hidden=true;toggle.setAttribute('aria-expanded','false');toggle.textContent='↕ 카테고리 순서';status.textContent='';});
})();
