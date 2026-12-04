(function(root){
  function generate(settings,fee=400000){
    const missing=[];const field=(v,label)=>{if(!String(v??'').trim()){missing.push(label);return '['+label+' 미입력]';}return String(v).trim();};
    const name=field(settings.name,'평가명'),venue=field(settings.venue,'장소');let date='[평가일 미입력]';
    if(/^\d{4}-\d{2}-\d{2}$/.test(settings.date||'')){const d=new Date(settings.date+'T12:00:00Z');if(Number.isFinite(+d)&&d.toISOString().slice(0,10)===settings.date)date=`${d.getUTCFullYear()}. ${d.getUTCMonth()+1}. ${d.getUTCDate()}.(${'일월화수목금토'[d.getUTCDay()]})`;else missing.push('유효한 평가일');}else missing.push('평가일');
    const start=field(settings.start,'시작 시간'),end=field(settings.end,'종료 시간');if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(start)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(end)||start>=end)missing.push('유효한 시작·종료 시간');
    const amount=Number(fee);if(String(fee).trim()===''||!Number.isSafeInteger(amount)||amount<0)missing.push('평가수당');
    return (settings.reviewers||[]).filter(r=>r?.name?.trim()).map(r=>{
      const absent=[...missing];const info=(v,label)=>{if(!String(v??'').trim()){absent.push(label);return '['+label+' 미입력]';}return String(v).trim();};
      const target=[info(r.org,'소속'),r.name.trim(),info(r.title,'직위')].join(' ');
      const title=`평가위원 위촉 및 참석 요청 (${name})`;
      const body=`1. 귀 사의 무궁한 발전을 기원합니다.\n2. 우리원의 ${name}에 귀 기관 소속 임직원을 평가위원으로 위촉하고자 하오니, 허가하여 주시기를 요청합니다.\n\n  가. 건    명 : ${name}\n  나. 일    시 : ${date} ${start}~${end}\n  다. 장    소 : ${venue}\n  라. 대 상 자 : ${target}\n  마. 평가수당 : ${missing.includes('평가수당')?'[평가수당 미입력]':amount.toLocaleString('ko-KR')+'원'} (세전)\n    ※ 평가수당은 진흥원 내부 규정에 따르며, 평가위원 등록 및 심사서류는 평가 전 작성 예정.  끝.`;
      return {name:r.name.trim(),title,body,full:`제목\n${title}\n\n내용\n${body}`,missing:[...new Set(absent)]};
    });
  }
  root.BipaAppointment={generate};if(typeof module!=='undefined')module.exports=root.BipaAppointment;if(typeof document==='undefined')return;
  const $=id=>document.getElementById(id);let session=0;
  const nav=document.createElement('button');nav.id='appointmentNavBtn';nav.className='side-btn';nav.dataset.panel='panel-appointment';nav.textContent='위촉공문';nav.style.display='none';$('planNavBtn').after(nav);
  const panel=document.createElement('div');panel.id='panel-appointment';panel.className='panel';panel.innerHTML='<div class="cat"><h3>평가위원별 위촉공문</h3><p>평가준비의 평가명·일시·장소와 평가위원 소속·성명·직위로 개별 공문을 생성합니다. 장소는 평가준비에 주소와 층·호실까지 입력해주세요.</p><label>평가수당(원, 세전) <input id="appointmentFee" type="number" min="0" step="1000" value="400000"></label><p class="desc">평가수당은 평가계획안의 위원 1인 평가수당과 연동됩니다. 새로고침하면 기본값 400,000원으로 초기화됩니다.</p><p id="appointmentState" role="status"></p><div id="appointmentLetters"></div></div>';$('panel-plan').after(panel);
  function render(){
    if(activeRole!=='admin')return;
    const data=window.preparationPlanData();const fee=$('plan_fee')?.value??$('appointmentFee').value;$('appointmentFee').value=fee;
    const letters=generate(data.settings,fee);$('appointmentState').textContent=!letters.length?'평가준비에서 평가위원 명단을 입력하거나 PDF 명단을 적용해주세요.':`${letters.length}명의 공문을 생성했습니다. `+(data.dirty||!data.revision?'현재 입력 중인 기초정보 기준입니다.':'불러온 기초정보 기준입니다.');
    $('appointmentLetters').replaceChildren();
    for(const letter of letters){
      const section=document.createElement('section');section.className='appointment-card';const heading=document.createElement('h4');heading.textContent=letter.name+' 위원';const status=document.createElement('p');status.setAttribute('role','status');status.textContent=letter.missing.length?'평가준비에서 다음 항목을 입력하면 복사할 수 있습니다: '+letter.missing.join(', '):'';
      const fields={};for(const [key,label,rows] of [['title','제목',2],['body','내용',12]]){const l=document.createElement('label');l.textContent=label;const area=document.createElement('textarea');area.readOnly=true;area.rows=rows;area.value=letter[key];area.setAttribute('aria-label',letter.name+' 위원 '+label);l.append(area);fields[key]=area;section.append(l);}
      const controls=document.createElement('div');controls.className='roster-actions';
      for(const [key,label] of [['title','제목 복사'],['body','내용 복사'],['full','전체 복사']]){const button=document.createElement('button');button.type='button';button.className='link-btn';button.textContent=label;button.setAttribute('aria-label',letter.name+' 위원 '+label);button.disabled=Boolean(letter.missing.length);button.addEventListener('click',async()=>{
        if(activeRole!=='admin')return;const token=session;const text=letter[key];
        try{if(!navigator.clipboard?.writeText)throw new Error('clipboard unavailable');await navigator.clipboard.writeText(text);if(token===session)status.textContent=label+' 완료. 붙여넣기(Ctrl+V) 하세요.';}
        catch(_){if(token!==session||activeRole!=='admin')return;const area=document.createElement('textarea');area.value=text;area.setAttribute('aria-label','복사할 공문');section.append(area);area.focus();area.select();let copied=false;try{copied=document.execCommand('copy');}catch(_){}if(copied){area.remove();button.focus();status.textContent=label+' 완료. 붙여넣기(Ctrl+V) 하세요.';}else{status.textContent='자동 복사가 차단되었습니다. 선택된 텍스트를 Ctrl+C(맥: ⌘C)로 복사해주세요.';}}
      });controls.append(button);}
      section.prepend(heading);section.append(controls,status);$('appointmentLetters').append(section);
    }
  }
  nav.addEventListener('click',()=>{if(activeRole!=='admin')return;switchPanel('panel-appointment');render();});
  $('appointmentFee').addEventListener('input',()=>{if($('plan_fee')){$('plan_fee').value=$('appointmentFee').value;$('plan_fee').dispatchEvent(new Event('input',{bubbles:true}));}render();});
  const update=()=>{if(panel.classList.contains('active'))render();};$('preparationForm').addEventListener('input',update);$('planOptions')?.addEventListener('input',update);window.addEventListener('bipa:preparation',update);
  window.appointmentLogin=role=>{nav.style.display=role==='admin'?'block':'none';};
  window.addEventListener('bipa:logout',()=>{session++;nav.style.display='none';$('appointmentLetters').replaceChildren();$('appointmentState').textContent='';$('appointmentFee').value='400000';});
})(typeof globalThis!=='undefined'?globalThis:this);
