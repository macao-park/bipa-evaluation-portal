(() => {
  const $=id=>document.getElementById(id);
  let generation=0, entries=[];
  const status=message=>{$('rosterStatus').textContent=message;};
  function clear(){generation++;entries=[];$('rosterFile').value='';$('rosterRows').replaceChildren();$('rosterPreview').hidden=true;status('');}
  window.addEventListener('bipa:logout',clear);
  function preview(rows){
    if(activeRole!=='admin')return;
    entries=[];$('rosterRows').replaceChildren();let seat=0;
    const completed=rows.filter(r=>r.confirmed===true);
    if(!completed.length){$('rosterPreview').hidden=true;status('노란색 셀로 표시된 평가위원을 찾지 못했습니다. 참석 문구만으로는 자동 입력하지 않습니다.');return;}
    for(const record of completed){
      const tr=document.createElement('tr');
      const origin=document.createElement('td');origin.textContent=`${record.page}쪽 / 연번 ${record.sourceRow}`;tr.append(origin);
      const fields={};
      for(const key of ['name','org','title']){const td=document.createElement('td'),input=document.createElement('input');input.value=record[key];input.maxLength=100;input.setAttribute('aria-label',`${record.sourceRow}번 ${ {name:'성명',org:'소속',title:'직위'}[key] }`);td.append(input);tr.append(td);fields[key]=input;}
      const attendance=document.createElement('td');attendance.textContent=(record.confirmed?'섭외 완료 (노란 셀)':'노란 표시 없음')+(record.attendance?' · '+record.attendance:'');tr.append(attendance);
      const target=document.createElement('td'),select=document.createElement('select');select.setAttribute('aria-label',`${record.sourceRow}번 배정 자리`);
      for(let i=0;i<=7;i++){const option=document.createElement('option');option.value=String(i);option.textContent=i?`${i}번 자리`:'적용 안 함';select.append(option);}
      if(record.confirmed===true && seat<7)select.value=String(++seat);
      target.append(select);tr.append(target);$('rosterRows').append(tr);entries.push({fields,select});
    }
    $('rosterPreview').hidden=false;
    status(`${rows.length}명 추출 · 노란 셀 표시 ${rows.filter(r=>r.confirmed===true).length}명. 성명·소속·직위와 자리 배정을 확인한 후 적용해주세요. 노란 셀 인원만 표시했습니다. 참석 문구만 있는 인원은 제외합니다.`);
  }
  // Exposed for the page's integration tests; this is not an authentication boundary.
  window.BipaRosterImport={preview};
  $('rosterFile').addEventListener('change',async()=>{
    if(activeRole!=='admin')return;
    const file=$('rosterFile').files[0],job=++generation;
    entries=[];$('rosterPreview').hidden=true;$('rosterRows').replaceChildren();
    if(!file)return;
    if(!/\.pdf$/i.test(file.name) || file.size>20*1024*1024){status('20MB 이하의 PDF 파일을 선택해주세요.');return;}
    status('PDF에서 명단을 읽고 있습니다…');let doc,task;
    try{
      const pdfjs=await import('https://macao-park.github.io/bipa-evaluation-portal/vendor/pdf.mjs');
      if(job!==generation)return;
      pdfjs.GlobalWorkerOptions.workerSrc='https://macao-park.github.io/bipa-evaluation-portal/vendor/pdf.worker.mjs';
      const bytes=new Uint8Array(await file.arrayBuffer());
      if(job!==generation)return;
      task=pdfjs.getDocument({data:bytes,isEvalSupported:false,stopAtErrors:true});
      // Passwords are not requested or retained by this importer.
      task.onPassword=()=>{task.destroy();if(job===generation)status('암호가 걸린 PDF는 암호를 해제한 사본을 선택해주세요.');};
      doc=await task.promise;
      if(doc.numPages>40)throw new Error('40쪽 이하의 명단 PDF를 선택해주세요. 증빙자료를 분리하면 빠르게 읽을 수 있습니다.');
      const rows=[],seen=new Set();
      for(let n=1;n<=doc.numPages;n++){
        if(job!==generation || activeRole!=='admin')return;
        status(`PDF 명단 확인 중 (${n}/${doc.numPages}쪽)`);
        const page=await doc.getPage(n),content=await page.getTextContent();
        const parsed=BipaRosterParser.parsePage(content.items,n);
        if(parsed.length){
          const viewport=page.getViewport({scale:Math.min(2,2000/page.getViewport({scale:1}).width)});
          const canvas=document.createElement('canvas');canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
          const ctx=canvas.getContext('2d',{willReadFrequently:true});
          await page.render({canvasContext:ctx,viewport}).promise;
          BipaRosterParser.markYellow(parsed,ctx,viewport);canvas.width=0;canvas.height=0;
        }
        for(const row of parsed){
          const key=JSON.stringify([row.sourceRow,row.name,row.org,row.title,row.attendance,row.priority,row.confirmed]);
          if(!seen.has(key)){seen.add(key);rows.push(row);}
        }
        page.cleanup();
      }
      if(job!==generation || activeRole!=='admin')return;
      if(!rows.length)throw new Error('명단 표를 찾지 못했습니다. 이미지 스캔본은 문자 인식(OCR)이 필요합니다. 현재는 윤리감사실 명단 표 형식의 텍스트 PDF를 지원합니다.');
      preview(rows);
    }catch(error){if(job===generation)status(error.name==='PasswordException'?'암호가 걸린 PDF는 암호를 해제한 사본을 선택해주세요.':error.message||'PDF를 읽지 못했습니다. 파일을 확인해주세요.');}
    finally{if(doc)await doc.destroy();else if(task)await task.destroy();}
  });
  $('rosterApply').addEventListener('click',()=>{
    if(activeRole!=='admin')return;
    const chosen=entries.filter(e=>e.select.value!=='0'),targets=chosen.map(e=>e.select.value);
    if(!chosen.length){status('적용할 평가위원의 자리를 선택해주세요.');return;}
    if(new Set(targets).size!==targets.length){status('같은 자리에 두 명을 배정할 수 없습니다. 자리 선택을 확인해주세요.');return;}
    if(chosen.some(e=>!e.fields.name.value.trim()||!e.fields.org.value.trim()||!e.fields.title.value.trim())){status('적용할 평가위원의 성명·소속·직위를 확인해주세요. 빈 값은 직접 입력할 수 있습니다.');return;}
    for(const e of chosen)for(const key of ['name','org','title']){const input=$(`prepReviewer${Number(e.select.value)-1}_${key}`);input.value=e.fields[key].value.trim();input.dispatchEvent(new Event('input',{bubbles:true}));}
    status(`${chosen.length}명 정보를 평가준비에 입력했습니다. 미배정 자리는 기존 값을 유지합니다. 아래 ‘저장 및 동기화’를 누르면 Drive에 저장되어 다른 노트북과 서류에 반영됩니다.`);
  });
  $('rosterCancel').addEventListener('click',clear);
})();
