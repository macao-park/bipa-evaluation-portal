(() => {
  const $=id=>document.getElementById(id),content=$('overviewContent'),status=$('overviewStatus');
  function node(tag,text){const n=document.createElement(tag);n.textContent=text;return n;}
  function table(headers,rows){const wrap=document.createElement('div');wrap.style.overflowX='auto';const t=document.createElement('table');t.className='roster-table';const head=document.createElement('thead'),tr=document.createElement('tr');headers.forEach(h=>tr.append(node('th',h)));head.append(tr);t.append(head);const body=document.createElement('tbody');rows.forEach(row=>{const tr=document.createElement('tr');row.forEach(value=>tr.append(node('td',value??'')));body.append(tr);});t.append(body);wrap.append(t);return wrap;}
  function render(){if(activeRole!=='evaluator')return;const s=window.preparationOverviewData();content.replaceChildren();if(!s.revision){status.textContent='저장된 평가정보를 아직 불러오지 못했습니다. Google 연결 자료실에서 접속했는지 확인해주세요.';return;}status.textContent='관리자가 저장한 평가정보입니다. 변경 사항은 자동으로 갱신됩니다.';
    content.append(node('h4',s.name));const info=document.createElement('dl');info.className='overview-details';for(const [label,value] of [['평가일시',`${s.date} ${s.start} ~ ${s.end}`],['장소',s.venue||'장소 미등록'],['발표기업',`${s.companies.filter(Boolean).length}개사`]]){info.append(node('dt',label),node('dd',value));}content.append(info,node('h4','발표기업'));
    content.append(table(['순번','기업명','콘텐츠명','장르'],s.companies.map((company,i)=>[i+1,company,s.companyDetails[i]?.content||'미등록',s.companyDetails[i]?.genre||'미등록'])));
    content.append(node('h4','타임테이블'));if(!s.timetable){content.append(node('p','관리자가 타임테이블을 저장 및 동기화하면 표시됩니다.'));return;}
    try{const p=BipaTimetable.build(s,s.timetable);content.append(node('p',`${BipaTimetable.clock(p.start)} ~ ${BipaTimetable.clock(p.end)} · 총 ${p.total}분`),table(['순번','시간','내용 / 기업명','소요(분)'],p.rows.map(r=>[r.order||'',`${BipaTimetable.clock(r.start)} ~ ${BipaTimetable.clock(r.end)}`,r.company,r.minutes])));if(p.warnings.length)content.append(node('p',p.warnings.join(' ')));}catch(e){content.append(node('p','타임테이블 설정 확인이 필요합니다. '+e.message));}
  }
  $('overviewNavBtn').addEventListener('click',render);window.addEventListener('bipa:preparation',render);window.addEventListener('bipa:admin-login',render);window.addEventListener('bipa:logout',()=>{content.replaceChildren();status.textContent='관리자가 저장한 정보를 불러오는 중입니다.';});
})();
