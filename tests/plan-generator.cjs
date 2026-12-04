const assert=require('node:assert/strict'),fs=require('fs'),P=require('../docs/plan-generator.js'),X=require('../docs/vendor/xlsx.full.min.js');
const s={name:'테스트 결과평가',date:'2026-11-11',start:'13:00',end:'17:45',venue:'시험장',companies:['주식회사 테스트'],companyDetails:[{content:'작품 <검증>',genre:'영상'}],reviewers:Array.from({length:5},(_,i)=>({name:'위원'+i,org:'기관',title:'교수',phone:'PRIVATE PHONE',email:'PRIVATE EMAIL'})),presenters:[{company:'테스트',name:'발표자',title:'대표',time:'14:00 ~ 14:30',phone:'PRIVATE PHONE'}]};
const p=P.build(s);assert.equal(p.total,2654000);assert.equal(P.build(s,{fee:500000}).total,2654000);assert.equal(p.warnings.length,0);const html=P.html(p);assert(html.includes('2026. 11. 11.(수)'));assert(html.includes('작품 &lt;검증&gt;'));assert(html.includes('2,654,000'));assert(!html.includes('PRIVATE'));assert(html.includes('발표자 / 대표'));
assert.equal(P.build({...s,reviewers:s.reviewers.slice(0,3)}).total,1598800);
assert(P.build({...s,name:'중간평가'}).warnings.some(w=>w.includes('중간평가')));
assert(P.build({...s,venue:''}).warnings.some(w=>w.includes('장소')));
assert(P.build(s,{resultRows:'구분 | 문항 | 숫자아님'}).warnings.some(w=>w.includes('형식')));
const bytes=P.docx(p,X.CFB);fs.writeFileSync('/tmp/bipa-plan-synthetic.docx',Buffer.from(bytes));const zip=X.CFB.read(bytes,{type:'array'});const file=zip.FileIndex[zip.FullPaths.findIndex(p=>p.endsWith('/word/document.xml'))];const xml=Buffer.from(file.content).toString('utf8');assert(xml.includes('작품 &lt;검증&gt;'));assert(xml.includes('발표자 / 대표'));assert(!xml.includes('PRIVATE'));
console.log('PASS: plan sections, dates, company name matching, budget arithmetic, escaped content, contact exclusion, editable DOCX ZIP and missing-data warnings');
