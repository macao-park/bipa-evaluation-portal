/* Local plan generation. No document or contact data is sent to an external service. */
(function(root){
  const resultCriteria=[['사업관리','목표달성을 위한 과제 사업추진 내용의 적정성',20],['최종 결과물','사업계획 대비 최종 결과물 완성도',20],['최종 결과물','AI 기술이 콘텐츠 제작 과정에 효과적으로 활용되었는가',10],['사업비 집행','예산 계획 대비 사업비 집행 및 관리지침 준수 여부',15],['기대성과','과제를 통한 사업화(계약, 투자유치 등) 가능성 여부',15],['기대성과','후속 사업화/마케팅 계획이 현실적인가',10],['확장성 및 ESG','지역내 사회적 파급효과 및 일자리 창출에 기여할 수 있는가',10]];
  const nextCriteria=[['과제기획','사업의 추진 필요성 및 주제가 차별화·창의적인가',15],['과제기획','전년도 프로젝트 대비 기획 및 기술적 측면에서 고도화·심화 되었는가',10],['과제기획','AI 기술이 콘텐츠 제작 과정에 효과적으로 활용될 예정인가',5],['실현가능성','프로젝트 일정 및 정량목표는 현실적인가',10],['전문성','참여인력의 구성 및 수행기업의 전문성은 충분한가',10],['사업비 활용','사업비의 집행계획이 합리적인가',10],['성장가능성','프로젝트 종료 후 홍보/마케팅 계획에 따라 추가적인 성장 가능성이 있는가',10]];
  const defaults={method:'대면 발표평가 (발표 15분, 질의 15분)',materials:'결과보고서(산출물 포함)·집행실적 및 차년도 계획안을 바탕으로 발표 및 질의응답 진행',committeeNote:'평가의 연속성 확보를 위해 선정평가 참여 위원을 우선 위촉하되, 참여가 어려운 경우 관련 분야 전문가를 대체 위원으로 위촉하여 5인 이상으로 평가위원회를 구성·운영',rule:'평가위원 점수 중 최고·최저점을 제외한 평균이 70점 이상인 과제는 결과평가 적격 통과. 80점 이상인 과제는 차년도 지원사업 신청자격 부여. 차년도 계획평가는 결과평가 점수 30%와 계획평가 70점을 합산하며, 80점 이상 고득점 순 2개사 내외를 레벨업 지원 대상으로 선정.',bonus:'글로벌 진출 콘텐츠 우선지원 가점 3점. 구체적인 글로벌 진출 계획 또는 협업 근거 제시 시 인정(해외 수출 계약서, 수출실적, MOU, 글로벌 배급·출시 계획서 등). 평가항목은 평가위원과의 협의를 통해 변동 가능.',orientation:'13:00 ~ 14:00 | 오리엔테이션 및 결과보고서 검토',breakTime:'15:30 ~ 15:45 | 쉬는시간',fee:400000,travel:59800,trips:2,meal:8000,staff:2,budget1:'사업비용/수탁사업비/지역특화콘텐츠개발지원사업/운영비/일반수용비',budget2:'사업비용/수탁사업비/지역특화콘텐츠개발지원사업/업무추진비/사업추진비',resultTitle:'결과평가',nextTitle:'차년도 계획평가',resultRows:resultCriteria.map(r=>r.join(' | ')).join('\n'),nextRows:nextCriteria.map(r=>r.join(' | ')).join('\n')};
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
  function build(s,options={}){
    const o={...defaults,...options},blocks=[],warnings=[];const h=(level,text)=>blocks.push({type:'h'+level,text}),p=text=>blocks.push({type:'p',text}),table=(heads,rows)=>blocks.push({type:'table',heads,rows});
    const missing=(v,label)=>{if(!String(v??'').trim()){warnings.push(label+' 미입력');return '[미입력]';}return String(v).trim();};
    const name=missing(s.name,'평가명'),date=missing(s.date,'평가일'),venue=missing(s.venue,'장소');const d=new Date(date+'T12:00:00');const dateText=Number.isFinite(+d)?`${d.getFullYear()}. ${d.getMonth()+1}. ${d.getDate()}.(${'일월화수목금토'[d.getDay()]})`:date;
    const when=`${dateText} ${missing(s.start,'시작시간')} ~ ${missing(s.end,'종료시간')} / ${venue}`;
    const companies=(s.companies||[]).map((name,i)=>({name,...s.companyDetails?.[i]})).filter(r=>r.name);
    const reviewers=(s.reviewers||[]).filter(r=>r?.name),presenters=s.presenters||[];
    if(!reviewers.length)warnings.push('평가위원 명단 미입력: 예산 인원은 0명으로 계산됨');if(!presenters.length)warnings.push('발표자 명단 미입력');
    if(/중간평가/.test(name)&&o.resultTitle==='결과평가')warnings.push('평가명은 중간평가입니다. 아래 평가 구분·방법·배점은 첨부 결과평가 계획안 기준이므로 확인 후 수정해주세요.');
    h(1,name+' 계획');h(2,'1. 평가개요');p('가. 건명 : '+name);p('나. 일정/장소 : '+when);p(`다. 평가대상 : 선정 ${companies.length}개 과제`);p('라. 평가방법 : '+o.method);
    h(2,'2. 평가계획');p('가. 일정/장소 : '+when);p(`나. 평가대상 : 총 ${companies.length}개 과제`);
    table(['순번','기업','분야','과제명'],companies.map((r,i)=>[i+1,r.name,missing(r.genre,`${r.name} 장르`),missing(r.content,`${r.name} 콘텐츠명`)]));
    p(`다. 평가위원 : 외부 평가위원 ${reviewers.length}인 ※ 윤리감사실 협조`);p(o.committeeNote);table(['순번','성명','소속','직위'],reviewers.map((r,i)=>[i+1,r.name,r.org,r.title]));
    p('라. 평가방법 : '+o.method);p(o.materials);p(o.rule);p('마. 평가항목 및 배점');
    for(const [title,raw] of [[o.resultTitle,o.resultRows],[o.nextTitle,o.nextRows]]){if(!title.trim()&&!raw.trim())continue;p(title);let sum=0;const rows=raw.split('\n').filter(l=>l.trim()).map(line=>{const parts=line.split('|').map(v=>v.trim());if(parts.length!==3||!/^\d+(\.\d+)?$/.test(parts[2])){warnings.push(title+' 배점 형식 확인: 구분 | 평가항목 | 숫자');return [parts[0]||'',parts[1]||'','[확인 필요]'];}sum+=Number(parts[2]);return parts;});table(['구분','평가항목','배점'],[...rows,['합계','',sum]]);}
    p(o.bonus);p('바. 평가일정(안)');
    const normalize=v=>String(v).replace(/주식회사|\(주\)|㈜|\s/g,'');
    const schedule=presenters.map(r=>{const matches=companies.filter(c=>normalize(c.name)===normalize(r.company));return [r.time,matches.length===1?matches[0].name:r.company,[r.name,r.title].filter(Boolean).join(' / ')];});
    for(const text of [o.orientation,o.breakTime])if(text.trim()){const parts=text.split('|').map(v=>v.trim());if(parts.length!==2)warnings.push('추가 일정은 시간 | 내용 형식으로 입력해주세요.');schedule.push([parts[0]||'',parts[1]||'','']);}
    schedule.sort((a,b)=>String(a[0]).localeCompare(String(b[0])));table(['발표시간','기업명 / 내용','발표자 / 직함'],schedule);
    const nums={};for(const k of ['fee','travel','trips','meal','staff']){nums[k]=Number(o[k]);if(String(o[k]).trim()===''||!Number.isSafeInteger(nums[k])||nums[k]<0){warnings.push('예산 입력값 확인: '+k);nums[k]=0;}}
    nums.fee=Math.min(nums.fee,400000);
    const count=reviewers.length,fee=nums.fee*count,travel=nums.travel*count*nums.trips,meal=nums.meal*(count+nums.staff),total=fee+travel+meal,won=n=>n.toLocaleString('ko-KR');
    h(2,`3. 추정 소요예산 : ${won(total)}원`);p('가. 예산항목');p('1) '+o.budget1);p('2) '+o.budget2);p('나. 세부내역');
    table(['구분','금액(원)','세부내역'],[['운영비 / 일반수용비',won(fee+travel),`평가수당: ${won(nums.fee)}원 × ${count}명 = ${won(fee)}원\n교통비: ${won(nums.travel)}원 × ${count}명 × ${nums.trips}회 = ${won(travel)}원`],['업무추진비 / 사업추진비',won(meal),`회의비: ${won(nums.meal)}원 × ${count+nums.staff}명(위원 ${count}명 + 운영 ${nums.staff}명) = ${won(meal)}원`],['합계',won(total),'']]);
    return {title:name+' 계획',blocks,warnings:[...new Set(warnings)],total};
  }
  const style='body{font-family:"Malgun Gothic","맑은 고딕",sans-serif;max-width:190mm;margin:20px auto;line-height:1.65;color:#111;background:white}h1{text-align:center;font-size:22px}h2{font-size:18px;margin-top:26px;break-after:avoid}p{white-space:pre-wrap}table{width:100%;border-collapse:collapse;font-size:12px;margin:12px 0;table-layout:fixed}th,td{border:1px solid #555;padding:7px;white-space:pre-wrap;overflow-wrap:anywhere}th{background:#eee}thead{display:table-header-group}tr{break-inside:avoid}@page{size:A4;margin:18mm}@media print{body{margin:0;max-width:none}.print-controls{display:none}}';
  function body(plan){return plan.blocks.map(b=>b.type==='table'?'<table><thead><tr>'+b.heads.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+b.rows.map(r=>'<tr>'+r.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table>':`<${b.type}>${esc(b.text)}</${b.type}>`).join('');}
  function html(plan){return '<!doctype html><html lang="ko"><meta charset="utf-8"><title>'+esc(plan.title)+'</title><style>'+style+'</style><body>'+body(plan)+'</body></html>';}
  function docx(plan,CFB){
    const text=s=>String(s??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').split('\n').map((t,i)=>(i?'<w:br/>':'')+'<w:t xml:space="preserve">'+esc(t)+'</w:t>').join('');
    const para=(s,bold=false,size=21)=>`<w:p><w:pPr><w:spacing w:after="100"/>${bold?'<w:keepNext/>':''}</w:pPr><w:r><w:rPr><w:rFonts w:ascii="Malgun Gothic" w:eastAsia="맑은 고딕"/>${bold?'<w:b/>':''}<w:sz w:val="${size}"/></w:rPr>${text(s)}</w:r></w:p>`;
    const document=plan.blocks.map(b=>b.type==='table'?'<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblBorders>'+['top','left','bottom','right','insideH','insideV'].map(side=>`<w:${side} w:val="single" w:sz="4" w:color="666666"/>`).join('')+'</w:tblBorders></w:tblPr><w:tblGrid>'+b.heads.map(()=>'<w:gridCol w:w="'+Math.floor(9800/b.heads.length)+'"/>').join('')+'</w:tblGrid>'+[b.heads,...b.rows].map((r,i)=>'<w:tr><w:trPr><w:cantSplit/>'+(i===0?'<w:tblHeader/>':'')+'</w:trPr>'+r.map(c=>'<w:tc><w:tcPr><w:tcW w:w="'+Math.floor(9800/b.heads.length)+'" w:type="dxa"/>'+(i===0?'<w:shd w:fill="EEEEEE"/>':'')+'</w:tcPr>'+para(c,i===0,19)+'</w:tc>').join('')+'</w:tr>').join('')+'</w:tbl>':para(b.text,b.type!=='p',b.type==='h1'?30:b.type==='h2'?25:21)).join('');
    const zip=CFB.utils.cfb_new();const add=(name,data)=>CFB.utils.cfb_add(zip,name,new TextEncoder().encode(data));
    add('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
    add('_rels/.rels','<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
    add('word/document.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+document+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1020" w:right="1020" w:bottom="1020" w:left="1020"/></w:sectPr></w:body></w:document>');
    return CFB.write(zip,{type:'array',fileType:'zip'});
  }
  root.BipaPlan={defaults,build,html,docx};if(typeof module!=='undefined')module.exports=root.BipaPlan;
})(typeof globalThis!=='undefined'?globalThis:this);
