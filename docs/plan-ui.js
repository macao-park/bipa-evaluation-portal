(() => {
  const $=id=>document.getElementById(id);
  const nav=document.createElement('button');nav.className='side-btn';nav.id='planNavBtn';nav.dataset.panel='panel-plan';nav.textContent='평가계획안';nav.style.display='none';$('preparationNavBtn').after(nav);
  const panel=document.createElement('div');panel.className='panel';panel.id='panel-plan';panel.innerHTML='<div class="cat"><h3>평가계획안 자동 생성</h3><p>다운로드 파일은 보내주신 원본 HWPX의 표·글꼴·여백을 유지하고 현재 평가준비의 입력정보로 텍스트를 변경합니다. 아래 화면은 내용 확인용 미리보기이며 실제 인쇄 배치는 HWPX에서 확인해주세요. 아래 보완항목은 문서 생성용이며 이 브라우저에 자동 저장됩니다.</p><p id="planState" role="status"></p><details><summary>평가방법·배점·추가일정·예산 보완</summary><p>첨부 결과평가 계획안의 기준을 초기값으로 사용합니다. 실제 평가 종류에 맞게 수정해주세요. 이 설정은 기존 평가표의 점수 항목을 변경하지 않습니다.</p><div id="planOptions" class="prep-grid"></div></details><div class="roster-actions"><button id="planRefresh" type="button" class="link-btn">입력정보 다시 반영</button><button id="planHwpx" type="button" class="btn">원본 양식 HWPX 생성하기</button></div><p id="planWarnings" role="status" style="white-space:pre-line"></p><iframe id="planPreview" title="평가계획안 미리보기" sandbox="" style="width:100%;height:850px;border:1px solid #ddd;background:white"></iframe></div>';$('panel-preparation').after(panel);
  const labels={materials:'검토자료 및 진행방식',method:'평가방법',committeeNote:'위원 구성 기준',rule:'평가 및 선정 기준',bonus:'가점 및 기타 안내',orientation:'오리엔테이션 (시간 | 내용, 삭제 가능)',breakTime:'휴식 (시간 | 내용, 삭제 가능)',fee:'위원 1인 평가수당(원)',travel:'1회 교통비(원)',trips:'교통 횟수(왕복 2)',meal:'1인 회의비(원)',staff:'회의비 포함 운영인원(위원 외)',budget1:'운영비 예산항목',budget2:'업무추진비 예산항목',resultTitle:'첫 번째 평가 구분',nextTitle:'두 번째 평가 구분 (제외 시 구분과 배점 모두 비우기)',resultRows:'첫 번째 배점 (한 줄마다 구분 | 평가항목 | 배점)',nextRows:'두 번째 배점 (한 줄마다 구분 | 평가항목 | 배점)'};
  for(const [key,value] of Object.entries(BipaPlan.defaults)){const label=document.createElement('label');label.textContent=labels[key];const input=document.createElement(typeof value==='number'?'input':'textarea');input.id='plan_'+key;if(typeof value==='number'){input.type='number';input.min='0';input.max='100000000';input.step='1';}else{input.rows=key.endsWith('Rows')?8:2;input.maxLength=10000;input.style.width='100%';label.className='prep-full';}input.value=value;label.append(input);$('planOptions').append(label);}
  const optionKey='bipa.plan.options.v1';
  $('planOptions').addEventListener('input',()=>{if(activeRole!=='admin')return;try{localStorage.setItem(optionKey,JSON.stringify(Object.fromEntries(Object.keys(BipaPlan.defaults).filter(k=>k!=='fee').map(k=>[k,$('plan_'+k).value]))));}catch(e){$('planWarnings').textContent='계획안 보완항목의 브라우저 저장이 차단되었습니다.';}});
  window.addEventListener('bipa:admin-login',()=>{if(activeRole!=='admin')return;try{const saved=JSON.parse(localStorage.getItem(optionKey)||'null');for(const k of Object.keys(BipaPlan.defaults))if(k!=='fee'&&typeof saved?.[k]==='string')$('plan_'+k).value=saved[k];}catch(e){}});
  let plan=null,timer;
  function render(){
    if(activeRole!=='admin')return null;
    window.BipaFeeUI?.refresh();
    const s=window.preparationPlanData();const options=Object.fromEntries(Object.keys(BipaPlan.defaults).map(k=>[k,$('plan_'+k).value]));plan=BipaPlan.build(s.settings,options);
    $('planState').textContent=s.dirty?'현재 입력 중인 정보로 생성했습니다. Drive 저장 전의 초안입니다.':s.revision?'불러온 기초정보 기준으로 생성했습니다.':'기초정보 서버 연결 전입니다. 현재 화면에 입력한 값으로 초안을 생성합니다.';
    $('planWarnings').textContent=plan.warnings.length?'확인할 항목\n'+plan.warnings.map(w=>'• '+w).join('\n'):'기업·발표자·평가위원 정보와 예산을 반영했습니다. 최종 내용을 검토해주세요.';
    $('planPreview').srcdoc=BipaPlan.html(plan);return plan;
  }
  function queue(){clearTimeout(timer);timer=setTimeout(()=>{if(panel.classList.contains('active'))render();},200);}
  nav.addEventListener('click',()=>{if(activeRole!=='admin')return;switchPanel('panel-plan');render();});
  $('planOptions').addEventListener('input',queue);$('preparationForm').addEventListener('input',queue);window.addEventListener('bipa:preparation',queue);window.addEventListener('bipa:fee',queue);$('planRefresh').addEventListener('click',render);
  function ready(){if(activeRole!=='admin')return null;return render();}
  $('planHwpx').addEventListener('click',()=>{try{const p=ready();if(!p)return;if(!window.BipaPlanHwpx)throw new Error('문서 라이브러리를 불러오지 못했습니다. 새로고침 후 다시 시도해주세요.');const bytes=BipaPlanHwpx.generate(p),url=URL.createObjectURL(new Blob([bytes],{type:'application/hwp+zip'}));const a=document.createElement('a');a.href=url;a.download=p.title.replace(/[\\/:*?"<>|]/g,'_')+'.hwpx';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);$('planState').textContent='HWPX 다운로드를 요청했습니다. 브라우저 다운로드 목록을 확인해주세요.'+(p.warnings.length?' 확인할 항목이 있는 초안입니다.':'');}catch(e){$('planWarnings').textContent='문서 생성 실패: '+e.message;}});
  window.planLogin=role=>{nav.style.display=role==='admin'?'block':'none';};
  window.addEventListener('bipa:logout',()=>{clearTimeout(timer);plan=null;nav.style.display='none';$('planPreview').srcdoc='';$('planState').textContent='';$('planWarnings').textContent='';for(const [k,v] of Object.entries(BipaPlan.defaults))$('plan_'+k).value=v;});
})();
