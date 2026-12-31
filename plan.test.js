// Run with: node plan.test.js
const assert=require('assert'),{EXERCISES,relevel,makeStack,roundTime,fits,exercises}=require('./plan.js');
const want={mins:10,focus:'all',gear:{wall:true,bar:false},level:4},many=(w,t,l,n=400)=>Array.from({length:n},()=>makeStack({...want,...w},t,l));
const count=(list,name)=>list.filter(s=>s.names.includes(name)).length;
// length is close to what was asked, whenever the pool is big enough
for(const mins of [5,10,15,20])for(const level of [1,4,10])for(const s of many({mins,level},{},[],150)){
  const t=s.rounds*roundTime(s.steps)/60;assert(t>mins*.65&&t<mins*1.4,`${mins} min at level ${level} gave ${t.toFixed(1)}`)}
// disliked never, liked more often, last ones less often
assert.equal(count(many({}, {Plank:-1}),'Plank'),0);
const plain=count(many({mins:5}),'Plank');
assert(count(many({mins:5},{Plank:1}),'Plank')>plain*1.3);
assert(count(many({mins:5},{},['Plank']),'Plank')<plain*.8);
// gear and focus are respected
for(const s of many({gear:{}}))for(const n of s.names)assert(!EXERCISES.find(x=>x.name===n).gear);
for(const s of many({focus:'core'}))for(const n of s.names)assert.equal(EXERCISES.find(x=>x.name===n).area,'core');
// two sides follow each other
for(const s of many({}))s.steps.forEach((x,i)=>{if(x.side===1)assert(s.steps[i+1].side===2&&s.steps[i+1].ex===x.ex)});
// nothing left to choose from
assert.equal(makeStack({...want,focus:'core'},Object.fromEntries(EXERCISES.map(x=>[x.name,-1]))),null);
// harder is never shorter, and easier undoes it exactly
let a=makeStack(want).steps,b=a;for(let l=4;l<10;l++){const c=relevel(b,l,l+1);c.forEach((x,i)=>assert(x.h>=b[i].h));b=c}
for(let l=10;l>4;l--)b=relevel(b,l,l-1);assert.deepEqual(b.map(x=>x.h),a.map(x=>x.h));
// a stack made by hand, without exercises, can be changed too
assert.deepEqual(relevel([{h:60,r:30}],4,5).map(x=>x.h),[65]);
// a chosen number of exercises is kept, whatever the length; both sides count as one
for(const count of [2,5,10])for(const mins of [5,20])for(const s of many({count,mins},{},[],100)){assert.equal(new Set(s.names).size,count);assert.equal(exercises(s.steps),count);assert(s.rounds>=1)}
// more rounds fill the time when few exercises are asked for
for(const s of many({count:3,mins:15},{},[],100)){const m=s.rounds*roundTime(s.steps)/60;assert(m>10&&m<20,m)}
// fewer fit than asked for: use them all, and say so beforehand
const few={...want,focus:'core',count:10};assert.equal(makeStack(few).names.length,4);assert.match(fits(few,{}),/Only 4/);
assert.match(fits({...want,mins:5,count:10},{}),/about 1\d min/);assert.equal(fits({...want,count:5},{}),'');assert.equal(fits(want,{}),'');
console.log('all fine');
