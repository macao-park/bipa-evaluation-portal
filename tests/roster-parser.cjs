const assert=require('node:assert/strict');const {parsePage,markYellow,isYellow}=require('../docs/roster-parser.js');
const item=(str,x,y,w=20)=>({str,width:w,transform:[6,0,0,6,x,y]});
const headers=[['연번',28,12],['지역',58,12],['이름',91,12],['구분',123,12],['전문분야',227,24],['직장명',362,18],['직위',423,12],['(',435,2],['직급',437,12],[')',449,2],['휴대번호',476,24],['이메일',538,18],['연락 우선순위',583,36],['참석여부',630,24],['발신일시',685,24]];
const items=headers.map(([s,x,w])=>item(s,x,534,w));
for(let i=0;i<3;i++){const y=524-i*10;items.push(item(String(i+1),44,y,4),item('역외',50,y,12),item('시험위원'+i,81,y,28),item('학계',115,y,12),item('분야',150,y),item('긴분야끝',302,y,26),item('시험기관'+i,333.5,y,42),item('교수',408,y,12),item('010-0000-0000',465,y,48),item('private@example.test',520,y,50),item(String(i+1),607,y,4),item(i===0?'참석':'미호출',625,y,18));}
let rows=parsePage(items,1);assert.equal(rows.length,3);assert.equal(rows[0].org,'시험기관0');assert.equal(rows[0].title,'교수');assert.equal(rows[0].email,'private@example.test');assert.equal(rows[0].phone,'010-0000-0000');
// Only row 2 is yellow, even though row 1 says "참석".
const viewport={convertToViewportRectangle:([x1,y1,x2,y2])=>[x1,595-y1,x2,595-y2]};
const ctx={canvas:{width:841,height:595},getImageData(x,y,w,h){const data=new Uint8ClampedArray(w*h*4);const yellow=y>73&&y<85;for(let i=0;i<data.length;i+=4){data[i]=255;data[i+1]=255;data[i+2]=yellow?0:255;data[i+3]=255;}return {data};}};
rows=markYellow(rows,ctx,viewport);assert.deepEqual(rows.map(r=>r.confirmed),[false,true,false]);assert(!('_cells' in rows[0]));assert(isYellow(255,255,0));assert(!isYellow(255,255,255));assert(!isYellow(0,255,0));assert.deepEqual(parsePage([item('증빙자료',20,500)],2),[]);
console.log('PASS: roster columns, long expertise isolation, contact extraction, yellow-only selection independent of attendance, unsupported pages');
