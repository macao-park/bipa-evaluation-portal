(function(root){
  const clock=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
  function build(settings,options){
    const number=(key,min,max)=>{const raw=String(options[key]??'').trim(),n=Number(raw);if(!raw||!Number.isInteger(n)||n<min||n>max)throw new Error(({talk:'발표 시간',questions:'질의 시간',count:'기업 수',breakAfter:'휴식 위치',breakMinutes:'휴식 시간',orientation:'오리엔테이션 시간'})[key]+`은 ${min}~${max} 사이 정수로 입력해주세요.`);return n;};
    const talk=number('talk',0,240),questions=number('questions',0,240),count=number('count',1,100),orientation=number('orientation',0,240);
    if(talk+questions===0)throw new Error('발표와 질의 시간의 합은 1분 이상이어야 합니다.');
    const rawBreaks=Array.isArray(options.breaks)?options.breaks:[{after:options.breakAfter,minutes:options.breakMinutes}];
    const breaks=rawBreaks.map(r=>{const minutes=Number(r.minutes),after=Number(r.after);if(String(r.minutes??'').trim()===''||!Number.isInteger(minutes)||minutes<0||minutes>240)throw new Error('쉬는 시간은 0~240분 사이 정수로 입력해주세요.');if(!minutes)return null;if(!Number.isInteger(after)||after<1||after>=count)throw new Error('휴식 위치는 첫 번째부터 마지막 기업 전까지 입력해주세요.');return {after,minutes};}).filter(Boolean).sort((a,b)=>a.after-b.after);
    if(new Set(breaks.map(r=>r.after)).size!==breaks.length)throw new Error('같은 기업 뒤의 휴식은 하나로 합쳐 입력해주세요.');
    const rest=breaks.reduce((sum,r)=>sum+r.minutes,0),after=breaks[0]?.after||0;
    if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(settings.start))throw new Error('평가준비의 시작 시간을 입력해주세요.');
    let time=settings.start.split(':').reduce((h,m)=>Number(h)*60+Number(m));const start=time,rows=[],warnings=[];
    const add=(kind,minutes,more={})=>{rows.push({kind,start:time,end:time+minutes,minutes,...more});time+=minutes;};
    if(orientation)add('오리엔테이션',orientation,{company:'오리엔테이션 및 자료 검토'});
    const normalize=s=>String(s||'').replace(/주식회사|\(주\)|㈜|\s/g,'');
    for(let i=0;i<count;i++){
      const company=settings.companies?.[i]||`기업 ${i+1} (미입력)`;
      const presenters=(settings.presenters||[]).filter(p=>normalize(p.company)===normalize(company));
      add('기업평가',talk+questions,{order:i+1,company,content:settings.companyDetails?.[i]?.content||'',presenter:presenters.map(p=>[p.name,p.title].filter(Boolean).join(' / ')).join(', '),talkStart:time,talkEnd:time+talk,questionsStart:time+talk,questionsEnd:time+talk+questions});
      const pause=breaks.find(r=>r.after===i+1);if(pause)add('휴식',pause.minutes,{company:'쉬는시간'});
    }
    if(time>1440)throw new Error('일정이 자정을 넘습니다. 시작 시간·기업 수·소요시간을 조정해주세요.');
    if(count>(settings.companies||[]).length)warnings.push('등록 명단보다 기업 수가 많아 미입력 기업을 번호로 표시했습니다.');
    if(/^\d{2}:\d{2}$/.test(settings.end)){const [h,m]=settings.end.split(':').map(Number);if(time>h*60+m)warnings.push(`계산된 종료 ${clock(time)}가 평가준비 종료 ${settings.end}보다 늦습니다.`);}
    return {rows,start,end:time,total:time-start,count,talk,questions,rest,after,breaks,orientation,warnings};
  }
  function workbook(settings,plan,XLSX){
    const headers=['순번','구분','시작','종료','소요(분)','기업명 / 내용','콘텐츠명','발표자 / 직함'];
    const rows=[[settings.name||'평가 타임테이블'],['평가일',settings.date||'','장소',settings.venue||''],['발표(분)',plan.talk,'질의(분)',plan.questions,'기업 수',plan.count],['휴식 위치',plan.breaks.length?plan.breaks.map(r=>`${r.after}번째 기업 후 ${r.minutes}분`).join(' / '):'없음','휴식(분)',plan.rest,'오리엔테이션(분)',plan.orientation],['전체 시작',plan.start/1440,'전체 종료',plan.end/1440,'총 소요(분)',plan.total],[],headers,...plan.rows.map(r=>[r.order||'',r.kind,r.start/1440,r.end/1440,r.minutes,r.company,r.content||'',r.presenter||''])];
    if(plan.warnings.length)rows.push([],['확인사항',plan.warnings.join(' / ')]);
    const sheet=XLSX.utils.aoa_to_sheet(rows);for(const cell of ['B5','D5'])sheet[cell].z='[h]:mm';
    for(let i=0;i<plan.rows.length;i++)for(const col of ['C','D']){const cell=sheet[col+(i+8)];if(cell?.t==='n')cell.z='[h]:mm';}
    sheet['!cols']=[{wch:7},{wch:16},{wch:10},{wch:10},{wch:10},{wch:32},{wch:55},{wch:25}];sheet['!autofilter']={ref:`A7:H${7+plan.rows.length}`};sheet['!merges']=[{s:{r:0,c:0},e:{r:0,c:7}}];
    const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,sheet,'평가 타임테이블');return wb;
  }
  root.BipaTimetable={build,workbook,clock};if(typeof module!=='undefined')module.exports=root.BipaTimetable;
  if(typeof document==='undefined')return;
  const $=id=>document.getElementById(id),defaults={talk:15,questions:15,count:7,breakAfter:3,breakMinutes:15,orientation:0},storageKey='bipa.timetable.options.v1';
  let initial={...defaults},additional=[];try{const saved=JSON.parse(localStorage.getItem(storageKey)||'null');for(const k of Object.keys(defaults))if(Number.isInteger(saved?.[k]))initial[k]=saved[k];if(Array.isArray(saved?.breaks))additional=saved.breaks.slice(1);}catch(_){}
  const separate=document.createElement('form');separate.id='timetableOptionsForm';separate.addEventListener('submit',e=>e.preventDefault());$('panel-preparation').append(separate);
  const box=document.createElement('fieldset');box.className='prep-full';box.id='timetableBuilder';box.innerHTML='<legend>타임테이블 자동 생성</legend><p>평가 시작 시각부터 기업 명단 순서대로 계산합니다. 휴식은 지정한 번째 기업의 발표·질의가 모두 끝난 뒤 넣습니다. 쉬는시간 추가로 여러 번 등록할 수 있으며 0분은 휴식 없음입니다.</p><div id="timetableInputs" class="prep-grid"></div><div id="timetableExtraBreaks"></div><button type="button" id="timetableAddBreak" class="link-btn">+ 쉬는시간 추가</button><p>설정은 이 브라우저에 자동 보관됩니다. 저장 및 동기화를 누르면 평가위원의 평가개요에도 반영됩니다. 기업·발표자 명단과 평가 시작 시각은 현재 평가준비 입력값을 사용합니다. 기업 수 변경은 평가 대상 명단을 변경하지 않습니다.</p><p id="timetableStatus" role="status" style="white-space:pre-line"></p><div style="overflow:auto" id="timetablePreview"></div><div class="timetable-actions"><button type="button" id="timetableSave" class="btn">타임테이블 저장 및 동기화</button><button type="button" id="timetableDownload" class="link-btn">타임테이블 엑셀 다운로드</button></div><p>저장 시 평가준비 기본정보도 함께 저장되며, 평가위원의 평가개요에 반영됩니다.</p><p id="timetableSaveStatus" role="status" aria-live="polite"></p>';$('prepVenue').closest('label').after(box);
  const labels={talk:'기업별 발표 시간(분)',questions:'기업별 질의 시간(분)',count:'타임테이블 기업 수(개사)',breakAfter:'몇 번째 기업 후 휴식',breakMinutes:'쉬는 시간(분)',orientation:'시작 전 오리엔테이션(분, 없으면 0)'};
  for(const k of Object.keys(defaults)){const label=document.createElement('label');label.textContent=labels[k];const input=document.createElement('input');input.id='timetable_'+k;input.type='number';input.step='1';input.min=k==='count'||k==='breakAfter'?'1':'0';input.max=k==='count'||k==='breakAfter'?'100':'240';input.value=initial[k];input.setAttribute('form','timetableOptionsForm');label.append(input);$('timetableInputs').append(label);}
  function addBreak(pause={after:1,minutes:10}){const row=document.createElement('div');row.className='prep-grid';for(const [k,labelText] of [['after','몇 번째 기업 후 휴식'],['minutes','쉬는 시간(분)']]){const label=document.createElement('label');label.textContent=labelText;const input=document.createElement('input');input.type='number';input.min=k==='after'?'1':'0';input.max=k==='after'?'100':'240';input.step='1';input.dataset.breakField=k;input.value=pause[k];input.setAttribute('form','timetableOptionsForm');label.append(input);row.append(label);}const remove=document.createElement('button');remove.type='button';remove.className='link-btn';remove.textContent='이 휴식 삭제';remove.onclick=()=>{row.remove();box.dispatchEvent(new Event('input',{bubbles:true}));};row.append(remove);$('timetableExtraBreaks').append(row);}
  additional.forEach(addBreak);
  $('timetableAddBreak').addEventListener('click',()=>{addBreak();box.dispatchEvent(new Event('input',{bubbles:true}));});
  const options=()=>({...Object.fromEntries(Object.keys(defaults).map(k=>[k,$('timetable_'+k).value])),breaks:[{after:$('timetable_breakAfter').value,minutes:$('timetable_breakMinutes').value},...[...$('timetableExtraBreaks').children].map(row=>({after:row.querySelector('[data-break-field="after"]').value,minutes:row.querySelector('[data-break-field="minutes"]').value}))]});
  window.BipaTimetableUI={collect:()=>options(),fill:value=>{if(!value||activeRole!=='admin')return;for(const k of ['talk','questions','count','orientation'])if(value[k]!==undefined)$('timetable_'+k).value=value[k];const breaks=value.breaks||[];$('timetable_breakAfter').value=breaks[0]?.after||1;$('timetable_breakMinutes').value=breaks[0]?.minutes||0;$('timetableExtraBreaks').replaceChildren();breaks.slice(1).forEach(addBreak);}};
  function render(){if(activeRole!=='admin')return null;try{
    const settings=window.preparationPlanData().settings,plan=build(settings,options());
    $('timetableStatus').textContent=`${plan.count}개사 · ${clock(plan.start)} ~ ${clock(plan.end)} · 총 ${plan.total}분`+(plan.warnings.length?'\n'+plan.warnings.join('\n'):'');
    const table=document.createElement('table');table.className='roster-table';const head=document.createElement('thead'),h=document.createElement('tr');for(const text of ['순번','시간','내용 / 기업명','발표자']){const th=document.createElement('th');th.textContent=text;h.append(th);}head.append(h);table.append(head);const body=document.createElement('tbody');for(const r of plan.rows){const tr=document.createElement('tr');for(const value of [r.order||'',`${clock(r.start)} ~ ${clock(r.end)}`,r.company,r.presenter||'']){const td=document.createElement('td');td.textContent=value;tr.append(td);}body.append(tr);}table.append(body);$('timetablePreview').replaceChildren(table);$('timetableDownload').disabled=false;return {settings,plan};
  }catch(e){$('timetablePreview').replaceChildren();$('timetableStatus').textContent=e.message;$('timetableDownload').disabled=true;return null;}}
  box.addEventListener('input',e=>{e.stopPropagation();$('preparationForm').dispatchEvent(new Event('input',{bubbles:true}));render();try{const data=options();localStorage.setItem(storageKey,JSON.stringify({...Object.fromEntries(Object.keys(defaults).map(k=>[k,data[k].trim()!==''?Number(data[k]):''])),breaks:data.breaks}));}catch(_){$('timetableStatus').textContent+='\n브라우저 저장이 차단되어 이번 화면에서만 유지됩니다.';}});
  $('preparationForm').addEventListener('input',render);window.addEventListener('bipa:preparation',render);
  $('preparationNavBtn').addEventListener('click',render);
  const syncSave=()=>{$('timetableSave').disabled=$('prepSave').disabled||$('timetableDownload').disabled;$('timetableSaveStatus').textContent=$('prepStatus').textContent;};
  const saveObserver=new MutationObserver(syncSave);
  saveObserver.observe($('prepSave'),{attributes:true,attributeFilter:['disabled']});
  saveObserver.observe($('timetableDownload'),{attributes:true,attributeFilter:['disabled']});
  saveObserver.observe($('prepStatus'),{childList:true,subtree:true,characterData:true});
  $('timetableSave').addEventListener('click',()=>{
    if(!render())return;
    if(!$('preparationForm').reportValidity()){$('timetableSaveStatus').textContent='평가준비의 필수 입력 항목을 확인해주세요.';return;}
    $('prepSave').click();
  });
  syncSave();
  $('timetableDownload').addEventListener('click',()=>{const result=render();if(!result)return;try{const wb=workbook(result.settings,result.plan,XLSX),bytes=XLSX.write(wb,{type:'array',bookType:'xlsx'}),url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));const a=document.createElement('a');a.href=url;a.download=(result.settings.name||'평가').replace(/[\\/:*?"<>|]/g,'_')+'_타임테이블.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);}catch(e){$('timetableStatus').textContent='엑셀 생성 실패: '+e.message;}});
  window.addEventListener('bipa:logout',()=>{$('timetablePreview').replaceChildren();$('timetableStatus').textContent='';$('timetableDownload').disabled=true;});
})(typeof globalThis!=='undefined'?globalThis:this);
