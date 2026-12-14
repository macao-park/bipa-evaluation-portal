const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const props=new Map();
const gas={
 PropertiesService:{getScriptProperties:()=>({getProperty:k=>props.get(k),setProperty:(k,v)=>props.set(k,v)})},
 Utilities:{DigestAlgorithm:{},Charset:{},computeDigest:(_,s)=>s,base64EncodeWebSafe:s=>s},
 LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})}
};
vm.runInNewContext(fs.readFileSync(__dirname+'/../apps-script/Code.gs','utf8'),gas);
const settings=gas.defaults_();
settings.reviewers=Array.from({length:7},(_,i)=>({name:'위원'+i}));
gas.read_=()=>({settings,revision:2});
const view=()=>gas.getResultsV6('8','8');
const submit=(i,n,rev=2)=>gas.submitScoresV6('1','1','위원'+i,rev,
 Array.from({length:7},(_,j)=>[n,j,0,0,0,0,0,0,0,0]));
assert.throws(()=>gas.getResultsV6('1','1'));
assert.throws(()=>submit(0,16));
assert.throws(()=>submit(0,1,1));
assert.throws(()=>submit(9,1));
submit(0,0);submit(1,0);
assert.equal(view().rows[0].average,null);
assert(Number.isFinite(Date.parse(view().submissions[0].submittedAt)));
assert.equal(view().submissions[2],null);
submit(2,10);submit(3,10);submit(4,5);
assert.equal(view().rows[0].average,5);
assert.equal(view().rows[6].average,11);
submit(4,8);
assert.equal(view().count,5);
assert.equal(view().rows[0].average,6);
submit(5,10);submit(6,10);
assert.equal(view().rows[0].average,7.6);
settings.date='2027-01-01';
assert.equal(view().count,0);
console.log('PASS: score limits, permissions, revisions, ties, zero, replacement, isolation and trimmed means');
