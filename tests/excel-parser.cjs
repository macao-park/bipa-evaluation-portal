const assert=require('node:assert/strict'),{parse}=require('../docs/excel-import.js');
const companies=[['표제'],['기업명','콘텐츠명','장르','담당자'],['테스트 기업','테스트 작품','영상','가져오지 않음']];
assert.deepEqual(parse(companies,'companies'),[{name:'테스트 기업',content:'테스트 작품',genre:'영상'}]);
assert.deepEqual(parse([['순번','기업명','이름','직함','전화번호'],['13:00','오리엔테이션'],['14:00','회사','발표자','대표','010-0000-0000'],['15:00','쉬는시간']],'presenters'),[{time:'14:00',company:'회사',name:'발표자',title:'대표',phone:'010-0000-0000'}]);
assert.throws(()=>parse([['다른 양식']],'companies'),/필요한 열/);
assert.throws(()=>parse([companies[1],...Array(8).fill(companies[2])],'companies'),/7개사/);
console.log('PASS: Excel header mapping, requested fields only, schedule exclusions, unsupported format and capacity validation');
