const assert=require('node:assert/strict'),{calculate}=require('../docs/evaluation-fee.js');
for(const [end,amount] of [['13:20',0],['13:29',0],['13:30',100000],['14:00',100000],['14:20',100000],['14:29',100000],['14:30',200000],['16:29',300000],['16:30',400000],['17:00',400000],['17:29',400000],['17:30',400000],['17:45',400000],['23:59',400000]])assert.equal(calculate('13:00',end).amount,amount);
for(const [a,b] of [['','14:00'],['14:00','13:00'],['13:00','13:00'],['25:00','26:00']])assert.throws(()=>calculate(a,b));
console.log('PASS: hourly fee, 29/30 minute rounding boundaries and invalid time rejection');
