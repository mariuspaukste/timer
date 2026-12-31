// Exercises, and making a stack from what you like. No page code here, so it can be tested alone.
//
// To add an exercise, add a line: name, how to do it, area, seconds at level 4, difficulty 1-3, and
// both: done on each side in turn; gear: 'wall' or 'bar' if it needs one.
// To show it in 3D as well, add poses under the same name to HOLDS3D in figure.js.
const EXERCISES=[
  {name:'Wall sit',how:'Back flat on the wall, knees over ankles, thighs level with the floor.',area:'legs',base:45,hard:2,gear:'wall'},
  {name:'Squat hold',how:'Sit back as if into a chair, chest up, heels down.',area:'legs',base:35,hard:2},
  {name:'Glute bridge',how:'Feet flat, hips up, squeeze at the top.',area:'legs',base:45,hard:1},
  {name:'Split squat hold',how:'Back knee just off the floor. Do both sides.',area:'legs',base:25,hard:3,both:true},
  {name:'Warrior two',how:'Front knee over ankle, back leg straight, arms long. Do both sides.',area:'legs',base:30,hard:2,both:true},
  {name:'Calf raise hold',how:'Stand tall on your toes, near a wall for balance.',area:'legs',base:35,hard:1,gear:'wall'},
  {name:'Tree',how:'Foot on the inner thigh or calf, not on the knee. Do both sides.',area:'legs',base:30,hard:1,both:true},
  {name:'Plank',how:'Elbows under shoulders, body in one straight line.',area:'core',base:40,hard:2},
  {name:'Side plank',how:'Elbow under shoulder, hips high. Do both sides.',area:'core',base:25,hard:3,both:true},
  {name:'Hollow hold',how:'On your back, lower back pressed down, arms and legs raised.',area:'core',base:25,hard:3},
  {name:'Boat',how:'Balance on your seat, chest lifted, legs raised. Bend the knees to make it easier.',area:'core',base:25,hard:2},
  {name:'High plank',how:'Hands under shoulders, arms straight, body in one line.',area:'upper',base:35,hard:2},
  {name:'Push-up hold',how:'Halfway down a push-up: elbows bent close to your ribs, body in one line. Put your knees down to make it easier.',area:'upper',base:20,hard:3},
  {name:'Downward dog',how:'Hips up and back, press the floor away, knees soft if you need.',area:'upper',base:40,hard:1},
  {name:'Superman',how:'Face down, lift arms, chest and legs a little. Look at the floor.',area:'upper',base:25,hard:1},
  {name:'Dead hang',how:'Firm grip on a bar, shoulders active, legs relaxed.',area:'upper',base:30,hard:2,gear:'bar'},
];
const byName=n=>EXERCISES.find(x=>x.name===n);

// Level 1 to 10. Level 4 is the seconds in the list above; each level is about a tenth of that more or less.
const LEVELS=10,power=l=>.6+.1*l,tidy=s=>Math.max(10,Math.min(300,Math.round(s/5)*5));
const restAt=l=>[45,45,40,30,30,30,25,20,20,15][l-1];
// Make every hold of a stack longer or shorter. base remembers the exact length, so easier undoes harder.
function relevel(steps,from,to){
  return steps.map(x=>{const base=x.base??x.h/power(from);return{...x,base,h:tidy(base*power(to))}});
}
const roundTime=steps=>steps.reduce((t,x)=>t+x.h+x.r,0);

// want: {mins, focus: 'all'|'core'|'legs'|'upper', gear: {wall,bar}, level, count}
// count: how many exercises to use, or 0 to let the length decide. Rounds then fill the time.
// taste: {name: 1 liked, -1 disliked}. Liked ones come up three times as often, disliked ones never.
// last: names in the stack before, which come up less so that the next one differs.
const poolFor=({focus,gear},taste)=>EXERCISES.filter(x=>(focus==='all'||x.area===focus)&&(!x.gear||gear[x.gear])&&taste[x.name]!==-1);
// how many exercises a stack has; the two sides of one count once
const exercises=steps=>steps.filter(x=>x.side!==2).length;
// a word of warning when the number of exercises cannot go with the other choices
function fits(want,taste){
  const n=want.count||0,pool=poolFor(want,taste);if(!n||!pool.length)return '';
  if(pool.length<n)return `Only ${pool.length} fit your choices, so it will use ${pool.length===1?'that one':'those'}.`;
  const one=x=>x.both?2*tidy(x.base*power(want.level))+10+restAt(want.level):tidy(x.base*power(want.level))+restAt(want.level);
  const mins=Math.round(n*pool.reduce((t,x)=>t+one(x),0)/pool.length/60);
  return mins>want.mins*1.25?`${n} exercises take about ${mins} min.`:'';
}
function makeStack(want,taste={},last=[],random=Math.random){
  const {mins,level,count=0}=want;
  const pool=poolFor(want,taste);
  if(!pool.length)return null;
  const weight=x=>(taste[x.name]===1?3:1)*(last.includes(x.name)?.35:1)*(level<=3&&x.hard===3?.15:level>=7&&x.hard===1?.4:1);
  const target=mins*60,rounds=mins<=5?1:mins<=10?2:3,steps=[],used=[];
  let left=[...pool],area='';
  while(left.length&&(count?used.length<count:steps.length<12&&roundTime(steps)<target/rounds-20)){
    // change area from one exercise to the next where that is possible
    const other=left.filter(x=>x.area!==area),from=other.length?other:left;
    let r=random()*from.reduce((t,x)=>t+weight(x),0),x=from.at(-1);
    for(const y of from){r-=weight(y);if(r<0){x=y;break}}
    left=left.filter(y=>y!==x);area=x.area;used.push(x.name);
    const base=x.base,h=tidy(base*power(level)),one={ex:x.name,base,h,r:restAt(level)};
    if(x.both)steps.push({...one,side:1,r:10},{...one,side:2});else steps.push(one);
  }
  return{rounds:Math.max(1,Math.min(5,Math.round(target/roundTime(steps)))),steps,names:used};
}
const stepName=x=>x.ex?x.ex+(x.side===1?', one side':x.side===2?', other side':''):'';
if(typeof module!=='undefined')module.exports={EXERCISES,byName,power,tidy,relevel,makeStack,roundTime,restAt,fits,exercises};
