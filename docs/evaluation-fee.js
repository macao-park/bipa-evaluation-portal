(function(root){
  function calculate(start,end){
    const valid=t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t||'');
    if(!valid(start)||!valid(end)||start>=end)throw new Error('평가준비의 시작·종료 시간을 올바르게 입력해주세요.');
    const minutes=t=>Number(t.slice(0,2))*60+Number(t.slice(3));const duration=minutes(end)-minutes(start),hours=Math.floor((duration+30)/60);
    return {duration,hours,amount:Math.min(hours*100000,400000)};
  }
  root.BipaFee={calculate};if(typeof module!=='undefined')module.exports=root.BipaFee;if(typeof document==='undefined')return;
  const $=id=>document.getElementById(id);let manual=false,override='';
  const entries=['plan_fee','appointmentFee'].map(id=>$(id)).filter(Boolean),statuses=[];
  for(const input of entries){input.max='400000';const wrap=document.createElement('div');const status=document.createElement('p');status.id=input.id+'Calculation';status.setAttribute('role','status');const reset=document.createElement('button');reset.type='button';reset.className='link-btn';reset.textContent='자동 계산으로 되돌리기';reset.addEventListener('click',()=>{manual=false;override='';update();});wrap.append(status,reset);input.closest('label').after(wrap);statuses.push({status,reset});
    input.addEventListener('input',e=>{e.stopPropagation();manual=true;override=input.value;update();});
  }
  function refresh(){
    let result,error='';try{result=calculate($('prepStart').value,$('prepEnd').value);}catch(e){error=e.message;}
    if(manual&&Number(override)>400000)override='400000';
    const value=manual?override:result?String(result.amount):'';for(const input of entries)input.value=value;
    const detail=result?`전체 ${Math.floor(result.duration/60)}시간 ${result.duration%60}분 → ${result.hours}시간 산정 · 1일 상한 400,000원 · 자동 산정 ${result.amount.toLocaleString('ko-KR')}원`:error;
    const valid=value.trim()!==''&&Number.isSafeInteger(Number(value))&&Number(value)>=0;
    for(const {status,reset} of statuses){status.textContent=(manual?'수동 수정 중 · ':'자동 계산 · ')+detail+(manual?(valid?` · 적용 ${Number(value).toLocaleString('ko-KR')}원`:' · 올바른 금액을 입력해주세요.'):'');reset.disabled=!manual;}
    return {manual,value,result};
  }
  function update(){refresh();if(activeRole==='admin')try{localStorage.setItem('bipa.fee.override.v1',JSON.stringify({manual,override}));}catch(e){}window.dispatchEvent(new Event('bipa:fee'));}
  for(const id of ['prepStart','prepEnd'])$(id).addEventListener('input',update);
  window.addEventListener('bipa:preparation',update);
  window.addEventListener('bipa:logout',()=>{manual=false;override='';refresh();});
  window.addEventListener('bipa:admin-login',()=>{if(activeRole!=='admin')return;try{const saved=JSON.parse(localStorage.getItem('bipa.fee.override.v1')||'null');manual=saved?.manual===true;override=typeof saved?.override==='string'?saved.override:'';}catch(e){}refresh();});
  root.BipaFeeUI={refresh};refresh();
})(typeof globalThis!=='undefined'?globalThis:this);
