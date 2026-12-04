/* Native HWPX (OWPML) XML in a ZIP package; all generation stays in the browser. */
(function(root){
  const HP='http://www.hancom.co.kr/hwpml/2011/paragraph';
  function zip(files){
    const enc=new TextEncoder(),local=[],central=[];let offset=0;
    const crc=bytes=>{let n=0xffffffff;for(const b of bytes){n^=b;for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0);}return (n^0xffffffff)>>>0;};
    const join=chunks=>{const out=new Uint8Array(chunks.reduce((n,a)=>n+a.length,0));let i=0;for(const a of chunks){out.set(a,i);i+=a.length;}return out;};
    for(const [path,text] of files){const name=enc.encode(path),data=enc.encode(text),sum=crc(data),head=new Uint8Array(30),v=new DataView(head.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(12,33,true);v.setUint32(14,sum,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,name.length,true);local.push(head,name,data);
      const c=new Uint8Array(46),w=new DataView(c.buffer);w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint16(8,0x800,true);w.setUint16(14,33,true);w.setUint32(16,sum,true);w.setUint32(20,data.length,true);w.setUint32(24,data.length,true);w.setUint16(28,name.length,true);w.setUint32(42,offset,true);central.push(c,name);offset+=head.length+name.length+data.length;
    }
    const cd=join(central),end=new Uint8Array(22),e=new DataView(end.buffer);e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cd.length,true);e.setUint32(16,offset,true);return join([...local,cd,end]);
  }
  function generate(plan){
    const template=root.BipaHwpxTemplate;if(!template||!plan.source)throw new Error('원본 HWPX 서식을 불러오지 못했습니다. 새로고침해주세요.');
    const parser=new DOMParser(),serializer=new XMLSerializer(),parts={...template.parts},doc=parser.parseFromString(parts['Contents/section0.xml'],'application/xml'),sec=doc.documentElement,ps=[...sec.children];
    const {settings:s,options:o}=plan.source,all=(n,tag)=>[...n.getElementsByTagNameNS(HP,tag)],first=(n,tag)=>all(n,tag)[0];
    const clean=v=>String(v??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'');
    // Replace text in the existing runs; formatting, cell merges and geometry stay intact.
    function set(node,value){const ts=all(node,'t');let remaining=clean(value);ts.forEach((t,i)=>{const size=t.textContent.length;t.textContent=i===ts.length-1?remaining:remaining.slice(0,size);remaining=i===ts.length-1?'':remaining.slice(size);});for(const l of all(node,'linesegarray'))l.remove();}
    const table=i=>first(ps[i],'tbl'),cell=(t,row,col)=>all(t,'tc').find(c=>{const a=first(c,'cellAddr');return +a.getAttribute('rowAddr')===row&&+a.getAttribute('colAddr')===col;});
    const put=(t,r,c,v)=>{const target=cell(t,r,c);if(target)set(target,v);};
    const date=new Date(s.date+'T12:00:00Z'),year=date.getUTCFullYear(),dateText=`${year}. ${date.getUTCMonth()+1}. ${date.getUTCDate()}.(${'일월화수목금토'[date.getUTCDay()]})`,when=`${dateText} ${s.start} ~ ${s.end} / ${s.venue||'[장소 미입력]'}`;
    const companies=(s.companies||[]).map((name,i)=>({name,...s.companyDetails?.[i]})).filter(c=>c.name),reviewers=(s.reviewers||[]).filter(r=>r?.name),won=n=>Number(n).toLocaleString('ko-KR');
    const title=cell(table(0),1,0),titleParas=all(title,'p'),match=s.name.match(/^(.*?)(중간평가|결과평가|선정평가)$/);if(titleParas.length>=2){set(titleParas[0],match?match[1].trim():s.name);set(titleParas[1],(match?match[2]+' ':'')+'계획');}else set(title,plan.title);
    for(const [i,value] of [[3,'  가. 건    명 : '+s.name],[4,'  나. 일정/장소 : '+when],[5,`  다. 평가대상 : 선정 ${companies.length}개 과제`],[6,'  라. 평가방법 : '+o.method],[9,'  가. 일정/장소 : '+when],[10,`  나. 평가대상 : 총 ${companies.length}개 과제`],[12,`  다. 평가위원 : 외부 평가위원 ${reviewers.length}인 ※윤리감사실 협조`],[13,'    - '+o.committeeNote],[14,'  라. 평가방법 : '+o.method],[15,'    - '+o.materials],[16,'    - '+o.rule],[19,'    1) '+o.resultTitle],[21,'    2) '+o.nextTitle],[23,'      ※ '+o.bonus],[24,''],[25,''],[29,'3. 추정 소요예산 : '+won(plan.total)+'원'],[31,'      1) '+o.budget1],[32,'      2) '+o.budget2]])set(ps[i],value);
    const companyTable=table(11);for(let i=0;i<7;i++){const c=companies[i];[c?i+1:'',c?.name||'',c?.genre||'',c?.content||''].forEach((v,j)=>put(companyTable,i+1,j,v));}if(companies.length>7)throw new Error('원본 계획안은 기업 7개사 서식입니다. 기업 수를 확인해주세요.');
    // Keep the two original merged criteria tables instead of rebuilding their layout.
    for(const [idx,raw] of [[20,o.resultRows],[22,o.nextRows]]){const rows=String(raw).split('\n').filter(x=>x.trim()).map(x=>x.split('|').map(v=>v.trim()));if(rows.length!==7)throw new Error('원본 배점표 서식을 유지하려면 각 평가 구분의 항목을 7개로 입력해주세요.');const t=table(idx);rows.forEach((r,i)=>{put(t,i+1,0,r[0]);put(t,i+1,1,'• '+r[1]);put(t,i+1,2,r[2]);});put(t,8,2,rows.reduce((sum,r)=>sum+(Number(r[2])||0),0));}
    for(const t of all(table(17),'t'))t.textContent=t.textContent.replace(/26년/g,String(year).slice(-2)+'년').replace(/27년/g,String(year+1).slice(-2)+'년');
    const scheduleBlock=plan.blocks.find(b=>b.type==='table'&&b.heads[0]==='발표시간'),schedule=scheduleBlock?.rows||[],st=table(27),originalRows=[...st.children].filter(n=>n.localName==='tr'),companyRow=originalRows[2],breakRow=originalRows[1];
    // Existing rows retain their style; extra schedule entries clone the matching source row.
    const rows=[originalRows[0]];let nextId=3000000000;
    for(let i=0;i<Math.max(9,schedule.length);i++){const data=schedule[i]||['','',''],special=Boolean(data[1]&&!data[2]),existing=originalRows[i+1],row=(existing&&(!data[1]||existing.children.length===(special?2:3))?existing:special?breakRow:companyRow).cloneNode(true);for(const a of all(row,'cellAddr'))a.setAttribute('rowAddr',i+1);for(const p of all(row,'p'))p.setAttribute('id',nextId++);const cells=[...row.children];set(cells[0],data[0]);set(cells[1],data[1]);if(cells[2])set(cells[2],data[2]);rows.push(row);}
    for(const row of originalRows)row.remove();rows.forEach(r=>st.append(r));st.setAttribute('rowCnt',rows.length);if(rows.length!==originalRows.length){const size=first(st,'sz');size.setAttribute('height',rows.reduce((sum,row)=>sum+Math.max(...all(row,'cellSz').map(n=>Number(n.getAttribute('height')))),0));}
    const budget=table(34),budgetBlock=plan.blocks.filter(b=>b.type==='table').at(-1);put(budget,1,0,'운영비');put(budget,1,1,'일반수용비');put(budget,1,2,budgetBlock.rows[0][1]);put(budget,1,3,budgetBlock.rows[0][2]);put(budget,2,0,'업무추진비');put(budget,2,1,'사업추진비');put(budget,2,2,budgetBlock.rows[1][1]);put(budget,2,3,budgetBlock.rows[1][2]);put(budget,3,0,'합   계');put(budget,3,2,won(plan.total));put(budget,3,3,'');
    parts['Contents/section0.xml']=serializer.serializeToString(doc);
    const pkg=parser.parseFromString(parts['Contents/content.hpf'],'application/xml');pkg.getElementsByTagNameNS('http://www.idpf.org/2007/opf/','title')[0].textContent=plan.title;parts['Contents/content.hpf']=serializer.serializeToString(pkg);
    parts['Preview/PrvText.txt']=all(sec,'t').map(t=>t.textContent).join('\n');
    for(const name of Object.keys(parts))if(/\.(xml|hpf|rdf)$/.test(name)&&!parts[name].startsWith('<?xml'))parts[name]='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+parts[name];
    return zip([['mimetype','application/hwp+zip'],...Object.entries(parts).filter(([name])=>name!=='mimetype')]);
  }
  root.BipaPlanHwpx={generate};if(typeof module!=='undefined')module.exports=root.BipaPlanHwpx;
})(typeof globalThis!=='undefined'?globalThis:this);
