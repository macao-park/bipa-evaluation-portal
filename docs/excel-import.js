/* Workbook contents stay in the browser until the administrator saves preparation. */
(function(root){
  const fields={companies:[['name','기업명'],['content','콘텐츠명'],['genre','장르']],presenters:[['time','발표시간'],['company','기업명'],['name','이름'],['title','직함'],['phone','전화번호']]};
  function parse(rows,kind){
    const norm=v=>String(v??'').replace(/\s/g,'');
    const aliases={name:kind==='companies'?['기업명']:['이름','성명','발표자명'],content:['콘텐츠명'],genre:['장르'],time:['순번','발표시간','시간'],company:['기업명'],title:['직함','직위'],phone:['전화번호','휴대번호','연락처']};
    let columns,header=-1;
    for(let i=0;i<Math.min(rows.length,30);i++){
      const map=Object.fromEntries(fields[kind].map(([key])=>[key,rows[i].findIndex(v=>aliases[key].includes(norm(v)))]));
      if(Object.values(map).every(n=>n>=0)){columns=map;header=i;break;}
    }
    if(header<0)throw new Error('필요한 열을 찾지 못했습니다: '+fields[kind].map(f=>f[1]).join(', '));
    const records=rows.slice(header+1).map(row=>Object.fromEntries(fields[kind].map(([key])=>[key,String(row[columns[key]]??'').trim()]))).filter(r=>r.name && (kind==='companies'?r.content||r.genre:r.company));
    if(!records.length)throw new Error('입력할 명단이 없습니다.');
    if(records.length>(kind==='companies'?7:100))throw new Error(kind==='companies'?'현재 평가 대상은 7개사입니다. 선정된 7개사 시트를 선택해주세요.':'발표자는 최대 100명까지 입력할 수 있습니다.');
    return records;
  }
  root.BipaExcel={parse,fields};
  if(typeof module!=='undefined')module.exports=root.BipaExcel;
  if(typeof document==='undefined')return;
  const $=id=>document.getElementById(id);
  let presenters=[],generation=0;
  const companyHost=$('prepCompanies');
  for(let i=0;i<7;i++)for(const [key,label] of fields.companies.slice(1)){
    const l=document.createElement('label');l.textContent=`기업 ${i+1} ${label}`;const input=document.createElement('input');input.id=`prepCompany${i}_${key}`;input.maxLength=key==='content'?500:100;l.append(input);companyHost.append(l);
  }
  const nav=document.createElement('button');nav.id='presentersNavBtn';nav.className='side-btn';nav.dataset.panel='panel-presenters';nav.textContent='발표자 명단';nav.style.display='none';nav.addEventListener('click',()=>{if(activeRole==='admin')switchPanel('panel-presenters');});$('preparationNavBtn').after(nav);
  const panel=document.createElement('div');panel.className='panel';panel.id='panel-presenters';
  panel.innerHTML='<div class="cat"><h3>발표자 명단</h3><p>엑셀에서 발표시간·기업명·이름·직함·전화번호를 가져옵니다. 오리엔테이션·쉬는시간 등 이름이 없는 행은 제외합니다.</p><div id="presenterImport"></div><div style="overflow:auto"><table class="roster-table"><thead><tr><th>발표시간</th><th>기업명</th><th>이름</th><th>직함</th><th>전화번호</th></tr></thead><tbody id="presenterRows"></tbody></table></div><button type="submit" form="preparationForm" class="btn">저장 및 동기화</button><p id="presenterSaveStatus" role="status"></p></div>';
  $('panel-preparation').after(panel);
  function renderPresenters(){
    $('presenterRows').replaceChildren();presenters.forEach((r,i)=>{const tr=document.createElement('tr');for(const [key,label] of fields.presenters){const td=document.createElement('td'),input=document.createElement('input');input.value=r[key]||'';input.maxLength=100;input.setAttribute('aria-label',`${i+1}번 발표자 ${label}`);input.setAttribute('form','preparationForm');input.addEventListener('input',()=>{presenters[i][key]=input.value;$('preparationForm').dispatchEvent(new Event('input',{bubbles:true}));});td.append(input);tr.append(td);}$('presenterRows').append(tr);});
  }
  const statusObserver=new MutationObserver(()=>$('presenterSaveStatus').textContent=$('prepStatus').textContent);statusObserver.observe($('prepStatus'),{childList:true,subtree:true,characterData:true});
  function importer(host,kind){
    const box=document.createElement('div');const file=document.createElement('input');file.type='file';file.accept='.xlsx';file.id=kind+'ExcelFile';
    const label=document.createElement('label');label.textContent='엑셀 파일 선택 (.xlsx · 10MB 이하)';label.append(file);
    const sheet=document.createElement('select');sheet.setAttribute('aria-label','불러올 시트');sheet.hidden=true;
    const status=document.createElement('p');status.setAttribute('role','status');const preview=document.createElement('div');preview.style.overflow='auto';
    const apply=document.createElement('button');apply.type='button';apply.className='btn';apply.textContent='확인한 명단 적용';apply.hidden=true;
    for(const control of [file,sheet,apply])control.setAttribute('form','preparationForm');
    box.append(label,sheet,status,preview,apply);host.prepend(box);let workbook=null,records=[];
    function show(){records=[];preview.replaceChildren();apply.hidden=true;try{
      const ws=workbook.Sheets[sheet.value];const range=XLSX.utils.decode_range(ws['!ref']||'A1');if(range.e.r>5000||range.e.c>100)throw new Error('시트 크기가 너무 큽니다. 명단만 남긴 파일을 사용해주세요.');
      records=parse(XLSX.utils.sheet_to_json(ws,{header:1,defval:'',raw:false}),kind);
      const table=document.createElement('table');table.className='roster-table';const head=document.createElement('tr');for(const [,label] of fields[kind]){const th=document.createElement('th');th.textContent=label;head.append(th);}table.append(head);
      records.forEach(r=>{const tr=document.createElement('tr');for(const [key] of fields[kind]){const td=document.createElement('td');td.textContent=r[key];tr.append(td);}table.append(tr);});preview.append(table);apply.hidden=false;status.textContent=`‘${sheet.value}’ 시트 ${records.length}건. 적용하면 기존 ${kind==='companies'?'기업':'발표자'} 명단을 교체합니다. 저장 전 수정할 수 있습니다.`;
    }catch(e){status.textContent=e.message;}}
    sheet.addEventListener('change',show);
    file.addEventListener('change',async()=>{const token=++generation;workbook=null;records=[];preview.replaceChildren();apply.hidden=true;sheet.hidden=true;if(activeRole!=='admin')return;const f=file.files[0];if(!f)return;if(!/\.xlsx$/i.test(f.name)||f.size>10*1024*1024){status.textContent='10MB 이하의 .xlsx 파일을 선택해주세요.';return;}try{status.textContent='엑셀을 읽고 있습니다…';const data=await f.arrayBuffer();if(token!==generation||activeRole!=='admin')return;workbook=XLSX.read(data,{type:'array',cellFormula:false,bookVBA:false});sheet.replaceChildren();workbook.SheetNames.forEach(name=>sheet.add(new Option(name,name)));if(kind==='companies'&&workbook.SheetNames.includes('선정'))sheet.value='선정';sheet.hidden=false;show();}catch(e){status.textContent='엑셀을 읽지 못했습니다. 암호가 없는 .xlsx 파일인지 확인해주세요.';}});
    apply.addEventListener('click',()=>{if(activeRole!=='admin'||!records.length)return;if(kind==='companies'){
      for(let i=0;i<7;i++){ $('prepCompany'+i).value=records[i]?.name||'기업'+(i+1);for(const key of ['content','genre'])$(`prepCompany${i}_${key}`).value=records[i]?.[key]||'';}
    }else{presenters=records.map(r=>({...r}));renderPresenters();}
    $('preparationForm').dispatchEvent(new Event('input',{bubbles:true}));status.textContent=`${records.length}건을 입력했습니다. ‘저장 및 동기화’를 눌러주세요.`;});
    window.addEventListener('bipa:logout',()=>{workbook=null;records=[];file.value='';sheet.replaceChildren();sheet.hidden=true;preview.replaceChildren();apply.hidden=true;status.textContent='';});
  }
  importer(companyHost.parentElement,'companies');importer($('presenterImport'),'presenters');
  const detail=document.createElement('p');detail.id='companyContentInfo';$('s_company').closest('.doc-wrap').before(detail);
  function showCompany(){const r=window.preparationCompanyDetails?.[currentCompany];detail.textContent=r?[r.content&&'콘텐츠명: '+r.content,r.genre&&'장르: '+r.genre].filter(Boolean).join(' · '):'';}
  window.addEventListener('bipa:company',showCompany);
  window.preparationExtras={
    fill(settings){for(let i=0;i<7;i++)for(const key of ['content','genre'])$(`prepCompany${i}_${key}`).value=settings.companyDetails?.[i]?.[key]||'';presenters=(settings.presenters||[]).map(r=>({...r}));renderPresenters();},
    collect(){return {companyDetails:Array.from({length:7},(_,i)=>Object.fromEntries(['content','genre'].map(k=>[k,$(`prepCompany${i}_${k}`).value.trim()]))),presenters:presenters.map(r=>Object.fromEntries(fields.presenters.map(([k])=>[k,r[k].trim()]))) };},
    apply(settings){window.preparationCompanyDetails=settings.companyDetails||[];showCompany();},
    login(role){nav.style.display=role==='admin'?'block':'none';},
  };
  window.addEventListener('bipa:logout',()=>{generation++;presenters=[];renderPresenters();nav.style.display='none';$('presenterSaveStatus').textContent='';});
})(typeof globalThis!=='undefined'?globalThis:this);
