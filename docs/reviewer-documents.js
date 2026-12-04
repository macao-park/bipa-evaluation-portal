(() => {
  const $=id=>document.getElementById(id),base='https://macao-park.github.io/bipa-evaluation-portal/';
  // SVG outlines preserve sharp type and rules at any browser zoom level.
  for(const [imgId,image,source] of [['evalDocImg',evalSheetImg,'evaluation'],['commitImg1Tag',commitImg1,'consent'],['commitImg2Tag',commitImg2,'security']]){const tag=$(imgId);if(tag)tag.src=base+'forms/'+source+'.svg';image.src=base+'forms/'+source+'.svg';}
  const positions={s_business:[43,40,146,10],s_date:[43,50,146,10],s_company:[43,60,146,10],s_total:[177,164,12,8],s_opinion:[41,176,148,43],s_org:[41,225,62,12],s_name:[103,225,39,12],s_sign:[142,225,47,12],s_sign_date:[21,241,168,10],c_eval_name:[52,40,137,14],c_name:[52,54,56,18],c_org:[138,54,51,9],c_title:[138,63,51,9],c_rrn:[52,72,56,18],c_phone:[138,72,51,9],c_email:[138,81,51,9],c_addr:[52,90,137,9],c_bank:[52,99,56,9],c_account:[138,99,51,9],c_commit_sentence:[25,111,160,22],c_date:[21,133,168,12],c_sign1:[143,149,24,10],c_privacy_item1:[23,191,164,15],c_privacy_date:[127,254,60,5],c_sign2:[148,261,23,6],b_title:[46,56,143,13],b_datetime:[46,70,143,10],b_date:[21,266,168,9],c_sign3:[148,278,25,9]};
  for(let i=0;i<10;i++)positions['s_'+(i+1)]=[177,82+i*8.2,12,8.2];
  for(const [id,[x,y,w,h]] of Object.entries(positions)){const el=$(id);if(!el)continue;Object.assign(el.style,{left:x/210*100+'%',top:y/297*100+'%',width:w/210*100+'%',height:h/297*100+'%',fontFamily:'"Malgun Gothic",sans-serif',fontSize:'',fontWeight:'normal'});}
  let fonts;
  async function loadFonts(){if(!fonts)fonts=Promise.all([['regular','NanumGothic-Regular.ttf'],['bold','NanumGothic-ExtraBold.ttf'],['serif','NanumMyeongjo-Regular.ttf']].map(async([k,f])=>{const r=await fetch(base+'vendor/'+f);if(!r.ok)throw new Error('한글 글꼴 다운로드 실패');const bytes=new Uint8Array(await r.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));return [k,btoa(binary)];})).then(Object.fromEntries).catch(e=>{fonts=null;throw e;});return fonts;}
  const value=id=>$(id).value.trim();
  const settings=()=>({...window.preparationDocumentData(),venue:window.preparationDocumentData().venue||' '});
  window.BipaReviewerDocuments={
    async commitPDF(){const pages=BipaSignatureDocuments.pages(settings(),{name:value('c_name'),org:value('c_org'),title:value('c_title'),phone:value('c_phone'),email:value('c_email')},'consent').concat(BipaSignatureDocuments.pages(settings(),{name:value('c_name'),org:value('c_org'),title:value('c_title')},'security'));pages[0].fields={rrn:value('c_rrn'),address:value('c_addr'),bank:value('c_bank'),account:value('c_account')};return BipaSignatureDocuments.pdf(pages,window.jspdf.jsPDF,await loadFonts());},
    async evaluationPDF(data){const pages=BipaSignatureDocuments.pages(settings(),{name:value('s_name'),org:value('s_org')},'evaluation');pages.forEach((page,i)=>{const entry=data[i]||{},scores=Array.from({length:10},(_,n)=>entry['s_'+(n+1)]??'');page.fields={scores,total:scores.reduce((sum,v)=>sum+Number(v||0),0),opinion:entry.s_opinion||'',sign:value('s_sign')};});return BipaSignatureDocuments.pdf(pages,window.jspdf.jsPDF,await loadFonts());}
  };
  document.querySelectorAll('.doc-wrap').forEach(fitScreenFields);
})();
