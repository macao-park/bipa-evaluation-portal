(function(root){
  const criteria=[['추진실적 관리의 적정성','사업계획 대비 과제추진 목표가 달성되고 있는가',15],['추진실적 관리의 적정성','사업 추진 일정이 계획에 따라 적정하게 관리되고 있는가',10],['중간 성과물의 완성도','제출된 중간 산출물이 기획 대비 충실하게 제작되었는가',10],['중간 성과물의 완성도','AI 기술이 콘텐츠 제작 과정에 효과적으로 활용되었는가',10],['중간 성과물의 완성도','기술적·창의적 요소가 성과물에 반영되어 있는가',10],['사업비 집행 및 관리 적정성','예산계획에 따라 사업비가 관리지침을 준수하여 적정하게 집행되었는가',10],['시장성·사업화 가능성','콘텐츠의 시장 수요가 충분히 분석되었는가',10],['시장성·사업화 가능성','사업화 전략(수익모델·투자유치 등)이 구체적으로 제시되어 있는가',10],['확장성 및 ESG','프로젝트 종료 후 추가적인 성장 가능성이 있는가',10],['확장성 및 ESG','지역 내 사회적 파급효과 및 일자리 창출에 기여할 수 있는가',5]];
  function pages(s,r,kind='all'){
    if(!r?.name)throw new Error('평가위원을 선택해주세요.');
    if(!s.name||!s.date||!s.start||!s.end||!s.venue)throw new Error('평가준비의 평가명·일자·시작/종료 시간·장소를 입력해주세요.');
    const d=new Date(s.date+'T12:00:00Z');if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==s.date)throw new Error('평가일을 확인해주세요.');
    const date=`${d.getUTCFullYear()}. ${d.getUTCMonth()+1}. ${d.getUTCDate()}.`,when=`${date}(${'일월화수목금토'[d.getUTCDay()]}) ${s.start} ~ ${s.end}`;
    const p=text=>({type:'p',text}),h=text=>({type:'h',text}),table=(widths,rows,header=false)=>({type:'table',widths,rows,header}),sig=label=>({type:'signature',label,name:r.name,date});
    const result=[];
    if(kind==='all'||kind==='consent')result.push({title:'평가위원 위촉 승낙서',blocks:[table([30,150],[['평가명',s.name],['평가일시',when],['장소',s.venue],['성명 / 소속 / 직위',[r.name,r.org,r.title].filter(Boolean).join(' / ')],['연락처 / 이메일',[r.phone,r.email].filter(Boolean).join(' / ')],['주민등록번호',''],['주소',''],['은행명 / 계좌번호','']]),p(`상기 본인은 “${s.name}” 심사위원으로 위촉됨을 승낙합니다.`),sig('승낙인'),p('(재)부산정보산업진흥원장 귀하'),h('개인정보 수집·이용에 관한 동의'),p(`1. 부산정보산업진흥원에서는 “${s.name}”의 심사료 지급을 위해 평가자의 개인정보를 아래와 같이 수집·이용합니다.`),p('• 수집·이용 목적: 전문가 인적사항 확인 및 전문가 Pool 등록 자료로 활용\n• 수집 항목: 성명, 소속, 직위, 주민등록번호, 연락처, 주소, 금융정보\n• 보유 및 이용기간: 평가위원 등록 후 1년간\n※ 동의하지 않는 경우 평가위원 위촉이 불가합니다.'),p('2. 제공받는 개인정보는 「개인정보보호법」에 따라 안전하게 보호됩니다.\n3. 개인정보는 처리 목적에 필요한 범위에서 적합하게 처리하고 목적 외의 용도로 사용하지 않으며, 제공자는 언제나 개인정보의 열람·수정을 신청할 수 있습니다.\n4. 아래 동의자 부분에 성명을 기입하여 제출한 것을 통해 개인정보 제공에 동의합니다.'),sig('동의인')]});
    if(kind==='all'||kind==='security')result.push({title:'보 안 각 서',blocks:[table([30,150],[['건명',s.name],['일시',when],['장소',s.venue],['평가위원',[r.org,r.name,r.title].filter(Boolean).join(' / ')]]),p('본인은 상기 서류 및 발표평가와 관련하여 평가위원으로 위촉받아 제안서 평가업무를 수행함에 있어 아래 사항을 준수하고 절차에 따라 위원의 양심과 도리로 공정하게 수행할 것으로 서약하며 이에 각서를 제출합니다.'),h('- 아 래 -'),p('1. 해당 평가업무 수행과정에서 습득한 평가위원 정보 등 제반내용을 외부에 누설하지 않겠습니다.'),p('2. 이유 여하를 막론하고 이해관계자에게 어떤 부당한 요구를 하거나 금품·향응 등을 제공받지 않겠습니다.'),p('3. 평가위원으로 수락한 시점부터 서류평가 및 발표평가가 완료될 때까지 참여 업체의 관계자와는 어떠한 경우에도 직·간접적으로 개별 접촉하지 않겠습니다.'),p('4. 위 내용을 위반할 시에는 관계법령에 따라 어떠한 처벌이라도 감수하겠습니다.'),sig('서약자'),p('(재)부산정보산업진흥원장 귀하')]});
    if(kind==='all'||kind==='evaluation')for(const [i,company] of (s.companies||[]).entries()){if(!company)continue;result.push({title:'평 가 표',blocks:[table([30,150],[['평가명',s.name],['평가일시',when],['장소',s.venue],['기업명',company],['콘텐츠명 / 장르',[s.companyDetails?.[i]?.content,s.companyDetails?.[i]?.genre].filter(Boolean).join(' / ')]]),table([32,124,12,12],[['평가항목','내용','배점','점수'],...criteria.map(([group,text,max])=>[group,text,String(max),'']),['합계','','100','']],true),{...table([25,155],[['평가의견','']]),minHeight:28},table([30,150],[['평가자 소속 / 직위',[r.org,r.title].filter(Boolean).join(' / ')],['성명',r.name]]),sig('평가자'),p('(재)부산정보산업진흥원')]});}
    return result.map(page=>({...page,settings:s,reviewer:r}));
  }
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function html(documents){return '<!doctype html><html lang="ko"><meta charset="utf-8"><style>body{margin:0;background:#eee;color:#111;font:14px/1.55 sans-serif}.page{box-sizing:border-box;width:210mm;min-height:297mm;padding:15mm;margin:12px auto;background:white;break-after:page}h1{text-align:center;font-size:24px}h2{font-size:16px;margin:18px 0 8px}p{white-space:pre-wrap;margin:9px 0}table{width:100%;border-collapse:collapse;font-size:12px;table-layout:fixed;margin:10px 0}td{border:1px solid #555;padding:6px;white-space:pre-wrap;overflow-wrap:anywhere}.signature{display:flex;gap:12px;justify-content:flex-end;align-items:center;margin:15px 0}.signbox{width:48mm;height:14mm;border:1px solid #555;display:inline-block} @media print{body{background:white}.page{margin:0;min-height:0} @page{size:A4;margin:0}}</style><body>'+documents.map(doc=>'<section class="page"><h1>'+esc(doc.title)+'</h1>'+doc.blocks.map(b=>b.type==='table'?'<table><colgroup>'+b.widths.map(w=>`<col style="width:${w/1.8}%">`).join('')+'</colgroup>'+b.rows.map(row=>'<tr>'+row.map(c=>'<td'+(b.minHeight?' style="height:'+b.minHeight+'mm"':'')+'>'+esc(c)+'</td>').join('')+'</tr>').join('')+'</table>':b.type==='signature'?'<div class="signature"><span>'+esc(b.date)+' '+esc(b.label)+' : '+esc(b.name)+'</span><span class="signbox"></span><span>(서명)</span></div>':`<${b.type==='h'?'h2':'p'}>${esc(b.text)}</${b.type==='h'?'h2':'p'}>`).join('')+'</section>').join('')+'</body></html>';}
  function pdf(documents,jsPDF,font){
    const fonts=typeof font==='string'?{regular:font,bold:font,serif:font}:font;
    const doc=new jsPDF({unit:'mm',format:'a4',compress:true});
    for(const [key,family] of [['regular','Gothic'],['bold','Heading'],['serif','Myeongjo']]){doc.addFileToVFS(key+'.ttf',fonts[key]||fonts.regular);doc.addFont(key+'.ttf',family,'normal');}
    doc.setDrawColor(20);doc.setTextColor(0);doc.setLineWidth(.2);
    function text(value,x,y,w,h,size=10,align='left',family='Gothic'){
      doc.setFont(family);doc.setFontSize(size);let lines=doc.splitTextToSize(String(value??''),w-3);
      while(size>6&&(lines.length*size*.3528*1.35>h-2)){size-=.25;doc.setFontSize(size);lines=doc.splitTextToSize(String(value??''),w-3);}
      const lh=size*.3528*1.35,top=y+(h-lines.length*lh)/2+size*.3528;
      doc.text(lines,align==='center'?x+w/2:x+1.5,top,{align,lineHeightFactor:1.35});
    }
    function cell(value,x,y,w,h,size=10,align='center',shade=false,family='Gothic'){if(shade){doc.setFillColor(240);doc.rect(x,y,w,h,'F');}doc.rect(x,y,w,h);text(value,x,y,w,h,size,align,family);}
    function line(x1,y1,x2,y2){doc.line(x1,y1,x2,y2);}
    documents.forEach((source,i)=>{
      if(i)doc.addPage('a4');const f=source.fields||{};const s=source.settings,r=source.reviewer,date=source.blocks.find(b=>b.type==='signature').date;
      if(source.title==='평가위원 위촉 승낙서'){
        text(source.title,21,22,168,15,22,'center','Heading');const x=21,y=40,w=168;
        cell('평가명',x,y,31,14,11,'center',false,'Heading');cell(s.name,52,y,137,14,10);
        cell('성  명',21,54,31,18,11,'center',false,'Heading');cell(r.name,52,54,56,18,11);cell('소  속',108,54,30,9,11,'center',false,'Heading');cell(r.org,138,54,51,9,10);cell('직  위',108,63,30,9,11,'center',false,'Heading');cell(r.title,138,63,51,9,10);
        cell('주민등록번호',21,72,31,18,10,'center',false,'Heading');cell(f.rrn||'',52,72,56,18);cell('연락처',108,72,30,9,10,'center',false,'Heading');cell(r.phone,138,72,51,9,9);cell('이메일',108,81,30,9,10,'center',false,'Heading');cell(r.email,138,81,51,9,8.5);
        cell('주  소',21,90,31,9,11,'center',false,'Heading');cell(f.address||'',52,90,137,9);cell('은행명',21,99,31,9,10,'center',false,'Heading');cell(f.bank||'',52,99,56,9);cell('계좌번호',108,99,30,9,10,'center',false,'Heading');cell(f.account||'',138,99,51,9);
        doc.rect(21,108,168,72);text(source.blocks[1].text,25,111,160,22,11,'center');text(date,21,133,168,12,11,'center','Myeongjo');text('성명 : '+r.name,113,149,46,10,11,'center','Heading');text('(서명)',168,149,20,10,11,'center','Heading');text('(재)부산정보산업진흥원장  귀하',21,165,168,12,16,'center','Heading');
        cell('개인정보 수집·이용에 관한 동의',21,180,168,8,11,'center',false,'Heading');doc.rect(21,188,168,80);
        const paragraphs=source.blocks.filter(b=>b.type==='p').slice(2);let cy=191;for(const [j,p] of paragraphs.entries()){const height=[15,22,21][j]||16;text(p.text,23,cy,164,height,8.6,'left');cy+=height;}
        text(date,127,254,60,5,8,'center');text('동의인 : '+r.name,124,261,42,6,8,'center');text('(서명)',175,261,13,6,8,'center');
      }else if(source.title==='보 안 각 서'){
        text('보 안 각 서',21,28,168,18,23,'center','Heading');text('□ 건  명 : '+s.name,21,56,168,13,12,'left','Myeongjo');text('□ 일  시 : '+source.blocks[0].rows[1][1],21,70,168,10,12,'left','Myeongjo');
        text(source.blocks[1].text,24,88,165,32,12,'left','Myeongjo');text('-  아    래  -',21,120,168,12,12,'center','Myeongjo');
        const paras=source.blocks.filter(b=>b.type==='p').slice(1,5);[134,166,198,234].forEach((y,j)=>text(paras[j].text,27,y,161,j===2?32:27,12,'left','Myeongjo'));
        text(date,21,266,168,9,12,'center','Myeongjo');text('서약자 : '+r.name,125,278,40,9,11,'center','Myeongjo');text('(서명)',176,278,13,9,11,'center','Myeongjo');
      }else{
        text('평 가 표',21,23,168,14,21,'center','Heading');const meta=source.blocks[0].rows;
        [['평가명',s.name],['평가일자',meta[1][1]],['기업명',meta[3][1]]].forEach((row,i)=>{cell(row[0],21,40+i*10,22,10,10,'center',false,'Heading');cell(row[1],43,40+i*10,146,10,10);});
        const top=74,header=8,rh=8.2;[ ['평가항목',21,35],['내용',56,109],['배점',165,12],['점수',177,12]].forEach(([v,x,w])=>cell(v,x,top,w,header,9,'center',true,'Heading'));
        const groups=[[0,2,'추진실적 관리의\n적정성 (25)'],[2,3,'중간 성과물의\n완성도 (30)'],[5,1,'사업비 집행 및\n관리 적정성 (10)'],[6,2,'시장성·사업화\n가능성 (20)'],[8,2,'확장성 및 ESG\n(15)']];
        for(const [start,count,label] of groups)cell(label,21,top+header+start*rh,35,count*rh,9,'center',false,'Heading');
        criteria.forEach((row,i)=>{const y=top+header+i*rh;cell('• '+row[1],56,y,109,rh,8.4,'left');cell(row[2],165,y,12,rh,9);cell(f.scores?.[i]??'',177,y,12,rh);});
        const end=top+header+10*rh;cell('합 계(100점)',21,end,144,8,10,'center',true,'Heading');cell('100',165,end,12,8,10,'center',true);cell(f.total??'',177,end,12,8,10,'center',true);
        const opinion=end+12;cell('평가\n의견',21,opinion,20,43,11,'center',true,'Heading');cell(f.opinion||'',41,opinion,148,43,10,'left');
        const footer=opinion+43;cell('평가자',21,footer,20,18,10,'center',true,'Heading');cell('소속(직위)',41,footer,62,6,9,'center',false,'Heading');cell('성명',103,footer,39,6,9,'center',false,'Heading');cell('서명',142,footer,47,6,9,'center',false,'Heading');cell([r.org,r.title].filter(Boolean).join(' / '),41,footer+6,62,12,10);cell(r.name,103,footer+6,39,12,10);cell(f.sign||'',142,footer+6,47,12);
        text(date,21,footer+22,168,10,11,'center','Myeongjo');text('(재)부산정보산업진흥원',21,footer+33,168,9,11,'center','Heading');
      }
    });return doc;
  }
  root.BipaSignatureDocuments={pages,html,pdf,criteria};if(typeof module!=='undefined')module.exports=root.BipaSignatureDocuments;
})(typeof globalThis!=='undefined'?globalThis:this);
