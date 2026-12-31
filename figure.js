// A 3D figure that moves between poses. Used by the Guide (index.html) and by yoga.html.
//   const s=stage(canvas); s.play([[pose, seconds to move in, seconds to hold], ...], {wall, bar, turn})
// ---- How to write a pose ------------------------------------------------
// Metres. x = the way she faces, y = up, z = towards you. L and R are her left and right.
// hips: where the middle of the hips is.
// spine: [lower, upper, head] angles in degrees: 90 upright, 0 flat forward, 180 lying on the back.
// turn: [hips, shoulders, face] in degrees: 0 faces along x, 90 faces you.
// hand/foot: where the wrist/ankle goes, which way fingers/toes point, which way the elbow/knee bends.
const KEYS=['handL','handR','footL','footR'],AT={handL:9,handR:18,footL:27,footR:36};
const flat=p=>[p.hips,p.spine,p.turn,...KEYS.flatMap(k=>p[k])].flat();
const swap={handL:'handR',handR:'handL',footL:'footR',footR:'footL'};
// The other side: same direction, left and right exchanged.
export const mirror=p=>{const z=v=>[v[0],v[1],-v[2]],o={...p,hips:z(p.hips),turn:p.turn.map(t=>-t)};for(const k of KEYS)o[k]=p[swap[k]].map(z);return o};
// The other side with the head at the other end, still facing you. mid: the x to turn around.
export const flip=(p,mid)=>{const d=v=>[-v[0],v[1],v[2]],o={...p,hips:[2*mid-p.hips[0],p.hips[1],p.hips[2]],spine:p.spine.map(a=>180-a),turn:p.turn.map(t=>180-t)};
  for(const k of KEYS){const [a,b,c]=p[swap[k]];o[k]=[[2*mid-a[0],a[1],a[2]],d(b),d(c)]}return o};

// ---- Small vector helpers ----------------------------------------------
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>add(a,b,-1),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const len=a=>Math.hypot(...a),unit=a=>{const l=len(a)||1;return a.map(v=>v/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const rad=d=>d*Math.PI/180,slope=d=>[Math.cos(rad(d)),Math.sin(rad(d)),0];
const right=(up,turn)=>unit(add([-Math.sin(rad(turn)),0,Math.cos(rad(turn))],up,-dot([-Math.sin(rad(turn)),0,Math.cos(rad(turn))],up)));
// Two bones of fixed length from a to (as near as they reach) b, bending towards the hint.
function limb(a,b,l1,l2,hint){
  const v=sub(b,a),d=Math.min(len(v),(l1+l2)*.998),n=unit(v),x=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-x*x));
  const side=unit(add(hint,n,-dot(hint,n)));
  return [add(add(a,n,x),side,h),add(a,n,d),side];
}

// The same, but the joint in between stays above the floor: tip the hint upwards until it does.
function above(a,b,l1,l2,hint,floor){
  let r=limb(a,b,l1,l2,hint);const h=unit(hint);
  for(let i=1;i<=12&&r[0][1]<floor;i++)r=limb(a,b,l1,l2,add(h,[0,i*i*.06,0]));
  return r;
}

// From one pose to the next: everything eases across; feet and hands that travel far are lifted.
function between(a,b,t){
  const e=t=>{t=Math.max(0,Math.min(1,t));return t*t*t*(t*(t*6-15)+10)},m=a.map((v,i)=>v+(b[i]-v)*e(t));
  for(const [k,s] of [['footL',0],['footR',.3]]){
    const i=AT[k],far=Math.hypot(b[i]-a[i],b[i+2]-a[i+2]);if(far<.12)continue;
    const u=e((t-s)/.7);for(let j=0;j<9;j++)m[i+j]=a[i+j]+(b[i+j]-a[i+j])*u;
    m[i+1]+=Math.sin(u*Math.PI)*Math.min(.14,far*.2);
  }
  for(const k of ['handL','handR']){const i=AT[k],drop=Math.abs(b[i+1]-a[i+1]);if(drop>.6)m[i]+=Math.sin(e(t)*Math.PI)*.4}
  return m;
}


// ---- The body: rounded sticks, melted together in the shader ------------
// [from, to, thickness at each end, colour, how softly it melts into the rest]
const SKIN=0,LEGS=1,TOP=2,HAIR=3,PROP=4;
function body(m,breath,bar){
  const at=i=>m.slice(i,i+3),hips=at(0),up=[3,4,5].map(i=>slope(m[i]));
  const rh=right(up[0],m[6]),rs=right(up[1],m[7]),rf=right(up[2],m[8]);
  const waist=add(hips,up[0],.23),neck=add(waist,up[1],.25),front=cross(up[1],rs),belly=cross(up[0],rh),face=cross(up[2],rf);
  const s=[],stick=(a,b,ra,rb,c,k=.03)=>s.push([a,b,ra,rb,c,k]),on=(o,x,X,y,Y,z,Z)=>add(add(add(o,X,x),Y,y),Z,z);
  stick(add(hips,rh,.05),add(hips,rh,-.05),.09,.09,LEGS);
  for(const w of [-1,1])stick(on(hips,.048*w,rh,-.03,up[0],-.034,belly),on(hips,.05*w,rh,-.0,up[0],-.03,belly),.077,.077,LEGS,.05);
  stick(add(hips,up[0],.03),add(hips,up[0],.125),.088,.074,LEGS,.05);
  stick(add(hips,up[0],.135),add(waist,up[1],0),.071,.067,SKIN,.012);
  for(const w of [-1,1])stick(on(waist,.018*w,rs,.03,up[1],0,front),on(waist,.036*w,rs,.165,up[1],0,front),.069,.074+breath*.003,TOP,w<0?.012:.04);
  for(const w of [-1,1])stick(on(waist,.044*w,rs,.115,up[1],.04,front),on(waist,.046*w,rs,.12,up[1],.044,front),.05+breath*.002,.05+breath*.002,TOP,.05);
  const sh=add(neck,up[1],-.045);
  stick(on(sh,.118,rs,.004,up[1],0,front),on(sh,-.118,rs,.004,up[1],0,front),.045,.045,SKIN,.03);
  stick(sh,add(neck,up[2],.075),.047,.035,SKIN,.045);
  const head=add(neck,up[2],.165),h=(x,y,z)=>on(head,x,rf,y,up[2],z,face);
  stick(h(0,.022,-.006),h(0,.02,.006),.081,.079,SKIN,.012);
  stick(h(0,-.02,.018),h(0,-.066,.042),.062,.03,SKIN,.035);
  stick(h(0,.004,.083),h(0,-.022,.093),.006,.0095,SKIN,.016);
  stick(h(0,.036,-.02),h(0,.03,-.024),.087,.087,HAIR,.004);
  stick(h(0,-.0,-.045),h(0,-.04,-.05),.062,.034,HAIR,.02);
  stick(h(0,.092,-.082),h(0,.086,-.092),.042,.04,HAIR,.012);
  for(const [k,w] of [['handL',-1],['handR',1]]){
    const i=AT[k],a=add(sh,rs,.155*w),[e,p]=above(a,at(i),.27,.25,at(i+6),.03),f=unit(at(i+3)),t=unit(cross(f,sub(p,e)));
    const side=len(cross(f,unit(sub(p,e))))>.25?t:unit(cross(f,rs));
    stick(a,e,.044,.032,SKIN,.03);stick(e,p,.034,.0215,SKIN,.006);
    stick(p,add(p,f,.075),.0205,.024,SKIN,.012);stick(add(p,f,.07),add(p,f,.15),.021,.0105,SKIN,.01);
    stick(add(add(p,f,.02),side,.012),add(add(p,f,.07),side,.04),.011,.0085,SKIN,.012);
  }
  for(const [k,w] of [['footL',-1],['footR',1]]){
    const i=AT[k],a=add(add(hips,rh,.085*w),up[0],-.02),[e,p,knee]=above(a,at(i),.43,.43,at(i+6),.055),f=unit(at(i+3)),shin=unit(sub(p,e));
    const back=unit(add(knee,shin,-dot(knee,shin)));
    stick(a,e,.08,.05,LEGS,.03);stick(e,p,.049,.03,LEGS,.008);
    stick(add(add(e,shin,.09),back,-.017),add(add(e,shin,.2),back,-.012),.04,.034,LEGS,.05);
    const lean=add(shin,back,.3),sole=unit(add(lean,f,-dot(lean,f)));
    stick(p,add(add(p,sole,.05),f,-.03),.03,.029,SKIN,.012);stick(add(add(p,sole,.022),f,.0),add(p,f,.165),.034,.02,SKIN,.02);
  }
  const off=[0,-9,0]; // a bar on two posts, or nothing
  if(bar){stick([bar[0],bar[1],-.62],[bar[0],bar[1],.62],.017,.017,PROP,.002);for(const z of [-.62,.62])stick([bar[0],0,z],[bar[0],bar[1],z],.024,.024,PROP,.002)}
  else for(let i=0;i<3;i++)stick(off,off,.01,.01,PROP,.002);
  s.head=[head,rf,up[2],face];
  return s;
}

const FRAG=n=>`precision highp float;
#define N ${n}
varying vec2 u;uniform vec4 A[N],B[N];uniform vec2 C[N];uniform vec3 eye,aim,head,hx,hy,hz;uniform vec2 view;uniform vec4 ball;uniform float px,wall;
float stick(vec3 p,vec4 a,vec4 b){vec3 pa=p-a.xyz,ba=b.xyz-a.xyz;float h=clamp(dot(pa,ba)/(dot(ba,ba)+1e-6),0.,1.);return length(pa-ba*h)-mix(a.w,b.w,h);}
float map(vec3 p){float d=9.;for(int i=0;i<N;i++){float e=stick(p,A[i],B[i]),k=C[i].y,h=max(k-abs(d-e),0.)/k;d=min(d,e)-h*h*k*.25;}return d;}
vec3 paint(vec3 p,out float shine){
  float d=9.,c=0.;for(int i=0;i<N;i++){float e=stick(p,A[i],B[i]);if(e<d){d=e;c=C[i].x;}}
  shine=.12;
  vec3 skin=vec3(.86,.56,.42);
  if(c<.5){
    vec3 q=p-head;q=vec3(dot(q,hx),dot(q,hy),dot(q,hz));
    if(q.z>.03&&length(q)<.13){
      float x=abs(q.x);
      skin=mix(skin,vec3(.90,.44,.36),.35*smoothstep(.028,.0,length(vec2(x-.043,q.y+.024))));       // cheeks
      skin=mix(skin,vec3(.20,.10,.10),smoothstep(.0032,.0014,abs(q.y+.004-11.*(x-.031)*(x-.031)))*smoothstep(.0175,.0145,abs(x-.031)));
      skin=mix(skin,vec3(.30,.16,.13),.85*smoothstep(.0042,.002,abs(q.y-.026+7.*(x-.030)*(x-.030)))*smoothstep(.019,.015,abs(x-.032)));
      float lip=length(vec2(q.x/.0195,(q.y+.0475+.0015*cos(q.x*160.))/.0075));
      skin=mix(skin,vec3(.74,.27,.27),smoothstep(1.1,.8,lip));
      skin=mix(skin,vec3(.45,.14,.16),smoothstep(.0014,.0006,abs(q.y+.0475))*smoothstep(.017,.013,x));
    }
    return skin;
  }
  if(c<1.5){shine=.3;return vec3(.33,.16,.37);}
  if(c<2.5){shine=.15;return vec3(.97,.74,.58);}
  if(c<3.5){shine=.5;return vec3(.15,.075,.075);}
  shine=.8;return vec3(.42,.36,.42);
}
vec3 sun=normalize(vec3(.5,.66,.62));
float soft(vec3 p,vec3 n){float s=.03,v=1.;for(int i=0;i<12;i++){float g=map(p+n*.012+sun*s);v=min(v,8.*g/s);s+=clamp(g,.02,.1);}v=clamp(v,0.,1.);return v*v*(3.-2.*v);}
vec3 shade(vec3 p,vec3 dir){
  vec2 e=vec2(.0012,-.0012);
  vec3 n=normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));
  float shine;vec3 base=paint(p,shine);
  float wrap=max(0.,(dot(n,sun)+.25)/1.25),lit=soft(p,n),occ=.5*clamp(map(p+n*.05)/.05,0.,1.)+.5*clamp(map(p+n*.13)/.13,0.,1.);
  float rim=pow(1.-max(0.,dot(n,-dir)),3.),sp=pow(max(0.,dot(n,normalize(sun-dir))),36.);
  vec3 amb=mix(vec3(.36,.20,.30),vec3(.66,.50,.56),n.y*.5+.5)*mix(.35,1.,occ);
  vec3 c=base*(amb+vec3(1.02,.84,.70)*wrap*lit);
  c+=base*vec3(.35,.08,.04)*smoothstep(0.,.5,wrap)*(1.-lit)*.18;                   // warm glow where light fades out
  return c+vec3(1.,.66,.48)*rim*.38*occ+vec3(1.,.9,.8)*sp*shine*lit;
}
float near(vec3 p,float r){return length(p-ball.xyz)<ball.w+r?map(p):r;}
void main(){
  vec3 f=normalize(aim-eye),r=normalize(cross(f,vec3(0,1,0))),v=cross(r,f),dir=normalize(f+(u.x*view.x)*r+(u.y*view.y)*v);
  float y=dir.y;vec3 sky=mix(vec3(.96,.62,.50),vec3(.80,.38,.45),smoothstep(-.05,.10,y));sky=mix(sky,vec3(.36,.18,.35),smoothstep(.04,.34,y));
  vec3 ahead=normalize(vec3(f.x,-.075,f.z));float disc=acos(clamp(dot(dir,ahead),-1.,1.));
  sky=mix(sky,vec3(1.,.90,.76),smoothstep(.118,.1165,disc))+vec3(.22,.11,.06)*exp(-disc*6.);
  float far=99.;vec3 col=sky;
  if(dir.y<0.){
    float t=-eye.y/dir.y;far=t;vec3 p=eye+dir*t;
    vec3 g=mix(vec3(.38,.19,.35),vec3(.86,.48,.50),smoothstep(3.,14.,t));
    vec2 m=abs(p.xz-vec2(-.36,0.))-vec2(1.06,.36);float edge=length(max(m+.04,0.))-.04;
    vec3 mat=vec3(.20,.40,.44)*(1.+.05*sin(p.x*260.)*smoothstep(5.,2.,t));mat=mat*mix(1.25,1.,smoothstep(.0,.012,abs(edge+.03)));
    g=mix(mat,g,smoothstep(-t*px,t*px,edge));
    g*=mix(.38,1.,smoothstep(-.02,.2,near(p,.2)))*mix(.62,1.,smoothstep(0.,.3,near(p+sun*.3,.3)));
    if(wall>-8.)g*=mix(.6,1.,smoothstep(0.,.35,abs(p.x-wall)+max(0.,abs(p.z)-.75)));
    col=mix(g,sky,smoothstep(8.,22.,t));
  }
  if(wall>-8.){ // a free-standing piece of wall
    vec3 c=vec3(wall,1.,0.),b=vec3(.03,1.,.75),k=1./dir,a=k*(eye-c),w=abs(k)*b,t1=-a-w,t2=-a+w;float tn=max(max(t1.x,t1.y),t1.z),tf=min(min(t2.x,t2.y),t2.z);
    if(tn<tf&&tn>0.){vec3 p=eye+dir*tn;far=tn;vec3 n=-sign(dir)*step(t1.yzx,t1.xyz)*step(t1.zxy,t1.xyz);
      col=vec3(.80,.58,.56)*(.55+.45*max(0.,dot(n,sun))+.12*p.y)*mix(.45,1.,smoothstep(0.,.22,near(p,.22)))*mix(.7,1.,smoothstep(0.,.3,near(p+sun*.25,.3)))*mix(.7,1.,smoothstep(0.,.3,p.y));}
  }
  vec3 oc=eye-ball.xyz;float b=dot(oc,dir),h=b*b-dot(oc,oc)+ball.w*ball.w;
  if(h>0.){
    h=sqrt(h);float t=max(0.,-b-h),end=min(far,-b+h),d=1.,best=9.,bt=t;bool hit=false;
    for(int i=0;i<90;i++){d=map(eye+dir*t);float q=d/t;if(q<best){best=q;bt=t;}if(d<.0006){hit=true;break;}if(t>end)break;t+=d*.92;}
    // outline: rays that just miss are blended in, so edges are smooth
    float cover=hit?1.:clamp(1.-best/(px*1.3),0.,1.);
    if(cover>.01&&bt<=end)col=mix(col,shade(eye+dir*bt,dir),cover);
  }
  col=pow(col,vec3(.95));col+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)-.5)/255.;
  gl_FragColor=vec4(col,1.);
}`;

export function stage(c,{onstep=()=>{},top=.06,bottom=.06,max=2,fix=false}={}){
  const gl=c.getContext('webgl',{antialias:false,preserveDrawingBuffer:true});if(!gl)return null;
  const pr=gl.createProgram(),add2=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));gl.attachShader(pr,x)};
  const zero=[0,0,0],one=[1,0,0],count=body(new Array(45).fill(0).map((_,i)=>i%3===0?.1*i:.3),0).length;
  add2(gl.VERTEX_SHADER,'attribute vec2 a;varying vec2 u;void main(){u=a;gl_Position=vec4(a,0.,1.);}');add2(gl.FRAGMENT_SHADER,FRAG(count));
  gl.linkProgram(pr);gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const la=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(la);gl.vertexAttribPointer(la,2,gl.FLOAT,false,0,0);
  const U=Object.fromEntries(['A','B','C','eye','aim','view','ball','px','wall','head','hx','hy','hz'].map(n=>[n,gl.getUniformLocation(pr,n)]));

  let script=[],P=[],set={},at=0,from=null,now=null,u=1,held=0,run=true,clock=0,last=0,spin=.45,lift=.17,quality=1,slow=16,drag=null,id=0,aimed=null,box=null,cam=null;
  const calm=matchMedia('(prefers-reduced-motion:reduce)');
  function frame(ms){
    id=requestAnimationFrame(frame);
    const real=last?ms-last:16,dt=Math.min(.05,real/1000);last=ms;clock+=dt;
    slow=slow*.95+real*.05;if(!fix&&slow>26&&quality>.45&&clock>1){quality-=.1;slow=16} // slower phone: fewer pixels
    if(!P.length)return;
    u=Math.min(1,u+dt/(calm.matches?.01:script[at][1]));
    if(run&&u===1&&(held+=dt)>script[at][2])step(1);
    now=between(from,P[at],u);
    draw();
  }
  function draw(){
    const s=body(now,Math.sin(clock*1.5),set.bar),pts=s.slice(0,-3).flatMap(k=>[k[0],k[1]]).concat(set.bar?[[set.bar[0],set.bar[1],.62],[set.bar[0],set.bar[1],-.62],[set.bar[0],0,.62]]:[]);
    const lo=[0,1,2].map(i=>Math.min(...pts.map(p=>p[i]))),hi=[0,1,2].map(i=>Math.max(...pts.map(p=>p[i]))),mid=lo.map((v,i)=>(v+hi[i])/2),r=Math.max(...pts.map(p=>len(sub(p,mid))))+.12;
    const d=Math.min(devicePixelRatio||1,max)*quality,W=c.clientWidth,H=c.clientHeight,w=Math.max(1,Math.round(W*d)),h=Math.max(1,Math.round(H*d));
    if(c.width!==w||c.height!==h){c.width=w;c.height=h;gl.viewport(0,0,w,h)}
    aimed=aimed==null||!cam?spin:drag?spin:aimed+(spin-aimed)*.08;
    const turn=aimed+(run&&!drag&&!calm.matches?Math.sin(clock*.3)*.22:0),fov=.33,room=1-top-bottom;
    // stand far enough back that every pose of the script fits
    const wide=(box.hi[0]-box.lo[0])/2*Math.max(.5,Math.abs(Math.cos(turn)))+(box.hi[2]-box.lo[2])/2*Math.abs(Math.sin(turn))+.1,high=(box.hi[1]-box.lo[1])/2+.1;
    const want=Math.max(wide/(fov*w/h),high/(fov*room))+(box.hi[0]-box.lo[0])/2*Math.abs(Math.sin(turn))+.25;
    const ax=(box.lo[0]+box.hi[0])/2,ay=(box.lo[1]+box.hi[1])/2+(top-bottom)*fov*want;
    cam=cam?cam.map((v,i)=>v+([ax,ay,want][i]-v)*.06):[ax,ay,want];
    const [X,Y,D]=cam;
    gl.uniform3f(U.eye,X+Math.sin(turn)*Math.cos(lift)*D,Math.max(.12,Y+Math.sin(lift)*D),Math.cos(turn)*Math.cos(lift)*D);
    gl.uniform3f(U.aim,X,Y,0);gl.uniform2f(U.view,fov*w/h,fov);gl.uniform4f(U.ball,...mid,r);gl.uniform1f(U.px,2*fov/h);gl.uniform1f(U.wall,set.wall??-9);
    s.head.forEach((v,i)=>gl.uniform3f(U[['head','hx','hy','hz'][i]],...v));
    gl.uniform4fv(U.A,s.flatMap(k=>[...k[0],k[2]]));gl.uniform4fv(U.B,s.flatMap(k=>[...k[1],k[3]]));gl.uniform2fv(U.C,s.flatMap(k=>[k[4],k[5]]));
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  function step(n){from=now;at=(at+n+P.length)%P.length;u=0;held=0;onstep(at)}
  c.style.touchAction='pan-y';
  c.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY,spin,lift];c.setPointerCapture(e.pointerId)});
  c.addEventListener('pointermove',e=>{if(!drag)return;spin=drag[2]-(e.clientX-drag[0])/c.clientWidth*4;lift=Math.max(0,Math.min(1.2,drag[3]+(e.clientY-drag[1])/c.clientHeight*1.5))});
  for(const e of ['pointerup','pointercancel'])c.addEventListener(e,()=>drag=null);
  return {
    play(list,o={}){
      const keep=o.keep&&now&&id; // carry on from where she is instead of jumping there
      script=list;set=o;P=list.map(k=>flat(k[0]));at=o.at||0;from=keep?now:P[at];now=from;u=keep?0:1;held=0;spin=o.turn??.45;lift=o.lift??.17;if(!keep)cam=null;
      const pts=P.flatMap(p=>body(p,0).slice(0,-3).flatMap(k=>[k[0],k[1]]));if(o.bar)pts.push([o.bar[0],o.bar[1],.5],[o.bar[0],0,-.5]);
      box={lo:[0,1,2].map(i=>Math.min(...pts.map(p=>p[i]))),hi:[0,1,2].map(i=>Math.max(...pts.map(p=>p[i])))};box.lo[1]=0;
      onstep(at);if(!id){last=0;id=requestAnimationFrame(frame)}
    },
    step,run(v){run=v},
    still(k,t=1){run=false;at=k;from=P[(k+P.length-1)%P.length];u=t;now=between(from,P[at],t)},
    stop(){cancelAnimationFrame(id);id=0},
  };
}

// ---- The flow in yoga.html ------------------------------------------------
export const YOGA=[
 {name:'Mountain',cue:'Stand tall, breathe',hips:[-.01,.957,0],spine:[90,90,90],turn:[0,0,0],
  handL:[[.03,.885,-.25],[.1,-1,0],[-1,0,-.4]],handR:[[.03,.885,.25],[.1,-1,0],[-1,0,.4]],
  footL:[[-.02,.08,-.09],[1,-.3,-.1],[1,0,0]],footR:[[-.02,.08,.09],[1,-.3,.1],[1,0,0]]},
 {name:'Arms up',cue:'Breathe in and reach',hips:[0,.957,0],spine:[92,97,98],turn:[0,0,0],
  handL:[[-.02,1.9,-.09],[-.1,1,.15],[.3,0,-1]],handR:[[-.02,1.9,.09],[-.1,1,-.15],[.3,0,1]],
  footL:[[-.02,.08,-.09],[1,-.3,-.1],[1,0,0]],footR:[[-.02,.08,.09],[1,-.3,.1],[1,0,0]]},
 {name:'Forward fold',cue:'Breathe out and fold',hips:[-.1,.92,0],spine:[-30,-78,-100],turn:[0,0,0],
  handL:[[.23,.13,-.15],[.45,-1,0],[-1,.2,-.5]],handR:[[.23,.13,.15],[.45,-1,0],[-1,.2,.5]],
  footL:[[-.02,.08,-.09],[1,-.3,-.1],[1,0,0]],footR:[[-.02,.08,.09],[1,-.3,.1],[1,0,0]]},
 {name:'Plank',cue:'One long line, keep breathing',hips:[-.215,.425,0],spine:[19,19,8],turn:[0,0,0],
  handL:[[.24,.045,-.17],[1,-.12,0],[-1,0,-.4]],handR:[[.24,.045,.17],[1,-.12,0],[-1,0,.4]],
  footL:[[-1.037,.17,-.09],[.35,-1,0],[0,-1,0]],footR:[[-1.037,.17,.09],[.35,-1,0],[0,-1,0]]},
 {name:'Cobra',cue:'Breathe in, lift the chest',hips:[-.24,.11,0],spine:[24,66,84],turn:[0,0,0],
  handL:[[.24,.045,-.2],[1,-.12,0],[-1,.2,-.4]],handR:[[.24,.045,.2],[1,-.12,0],[-1,.2,.4]],
  footL:[[-1.108,.06,-.09],[-1,-.15,0],[0,-1,0]],footR:[[-1.108,.06,.09],[-1,-.15,0],[0,-1,0]]},
 {name:'Downward dog',cue:'Breathe out, hips up and back',hips:[-.45,.77,0],spine:[-46,-46,-58],turn:[0,0,0],
  handL:[[.24,.045,-.19],[1,-.12,0],[0,-.4,-1]],handR:[[.24,.045,.19],[1,-.12,0],[0,-.4,1]],
  footL:[[-.963,.09,-.1],[1,-.35,0],[1,0,0]],footR:[[-.963,.09,.1],[1,-.35,0],[1,0,0]]},
 {name:'Warrior two',cue:'Strong legs, long arms',hips:[-.25,.6,0],spine:[90,90,90],turn:[65,88,0],
  handL:[[.43,1.05,0],[1,0,0],[0,-1,-.3]],handR:[[-.93,1.05,0],[-1,0,0],[0,-1,-.3]],
  footL:[[.2,.08,0],[1,-.3,0],[1,.2,0]],footR:[[-1.018,.08,0],[.25,-.3,1],[0,.3,1]]},
 {name:'Tree',cue:'Pick one spot to look at',hips:[.2,.957,0],spine:[90,90,90],turn:[85,85,80],
  handL:[[.225,1.84,.02],[-.05,1,0],[1,0,-.1]],handR:[[.17,1.84,.02],[.05,1,0],[-1,0,-.1]],
  footL:[[.22,.08,0],[.15,-.3,1],[0,0,1]],footR:[[.12,.62,.03],[.35,-1,.1],[-1,-.1,.35]]},
];

// ---- The Guide's exercises ------------------------------------------------
// Each: [start, hold], and what stands around her. both: shows the other side as well.
const legs=(x,y,dir=[1,-.3,0],bend=[1,0,0],gap=.09)=>({footL:[[x,y,-gap],dir,bend],footR:[[x,y,gap],dir,bend]});
const arms=(x,y,z,dir,bend)=>({handL:[[x,y,-z],[dir[0],dir[1],-dir[2]],[bend[0],bend[1],-bend[2]]],handR:[[x,y,z],dir,bend]});
const flatOut=[0,0,0],yoga=n=>YOGA.find(p=>p.name===n);
export const HOLDS3D={
  'Wall sit':{wall:-.375,turn:.75,poses:[
    {hips:[-.23,.84,0],spine:[90,90,90],turn:flatOut,...arms(-.2,.79,.235,[.1,-1,0],[-1,0,.4]),...legs(.2,.08)},
    {hips:[-.23,.53,0],spine:[90,90,90],turn:flatOut,...arms(-.2,.475,.235,[.1,-1,0],[-1,0,.4]),...legs(.2,.08)}]},
  'Plank':{turn:.4,poses:[
    {hips:[-.109,.458,0],spine:[-20,-20,-8],turn:flatOut,...arms(.55,.04,.15,[1,-.05,-.1],[-1,-1,0]),...legs(-.69,.15,[.35,-1,0],[0,-1,0])},
    {hips:[-.132,.265,0],spine:[6,6,2],turn:flatOut,...arms(.55,.04,.15,[1,-.05,-.1],[-1,-1,0]),...legs(-1.002,.172,[.35,-1,0],[0,-1,0])}]},
  'Side plank':{turn:.12,both:p=>flip(p,-.35),poses:[
    {hips:[-.088,.205,0],spine:[30,45,40],turn:[90,90,90],handL:[[.3,.04,.24],[0,-.05,1],[0,-1,-1]],handR:[[-.06,.37,.07],[-1,-.3,.2],[.2,1,0]],footL:[[-.91,.05,0],[-.15,-.05,1],[0,0,1]],footR:[[-.93,.13,0],[-.15,-.05,1],[0,0,1]]},
    {hips:[-.162,.345,0],spine:[16,16,16],turn:[90,90,90],handL:[[.3,.04,.24],[0,-.05,1],[0,-1,-1]],handR:[[.17,1.13,0],[0,1,0],[-1,0,0]],footL:[[-.987,.05,0],[-.15,-.05,1],[0,0,1]],footR:[[-1.008,.13,0],[-.15,-.05,1],[0,0,1]]}]},
  'Hollow hold':{turn:.3,poses:[
    {hips:[-.05,.105,0],spine:[180,180,178],turn:flatOut,...arms(-.99,.05,.14,[-1,0,0],[0,0,1]),...legs(.82,.07,[1,.7,0],[0,1,0],.07)},
    {hips:[-.05,.1,0],spine:[177,158,148],turn:flatOut,...arms(-.92,.44,.13,[-1,.45,0],[0,0,1]),...legs(.77,.385,[1,.45,0],[0,1,0],.06)}]},
  'Glute bridge':{turn:.35,poses:[
    {hips:[-.11,.105,0],spine:[180,180,178],turn:flatOut,...arms(-.05,.035,.25,[1,-.05,0],[0,0,1]),...legs(.25,.08,[1,-.3,0],[0,1,0],.1)},
    {hips:[-.162,.3,0],spine:[207,207,174],turn:flatOut,...arms(-.05,.035,.25,[1,-.05,0],[0,0,1]),...legs(.25,.08,[1,-.3,0],[0,1,0],.1)}]},
  'Dead hang':{bar:[0,2.12],turn:.75,poses:[
    {hips:[0,.957,0],spine:[90,90,100],turn:flatOut,...arms(.02,1.885,.2,[0,1,0],[.3,0,1]),...legs(-.02,.08)},
    {hips:[0,1.133,0],spine:[90,90,90],turn:flatOut,...arms(-.035,2.082,.21,[.75,.5,0],[.3,0,1]),...legs(-.03,.262,[.45,-1,0],[1,0,0],.06)}]},
  'Split squat hold':{turn:.4,both:mirror,poses:[
    {hips:[-.13,.8,0],spine:[90,90,90],turn:flatOut,...arms(-.08,.89,.14,[.75,-.5,-.25],[-.6,0,1]),footR:[[.3,.08,.09],[1,-.3,0],[1,0,0]],footL:[[-.56,.17,-.09],[.45,-1,0],[1,-1,0]]},
    {hips:[-.13,.54,0],spine:[88,88,90],turn:flatOut,...arms(-.08,.63,.14,[.75,-.5,-.25],[-.6,0,1]),footR:[[.3,.08,.09],[1,-.3,0],[1,0,0]],footL:[[-.56,.17,-.09],[.45,-1,0],[1,-1,0]]}]},
  'Calf raise hold':{wall:.62,turn:-.55,poses:[
    {hips:[-.01,.957,0],spine:[90,90,90],turn:flatOut,...arms(.557,1.24,.15,[.15,1,0],[-.2,-1,.5]),...legs(-.02,.08)},
    {hips:[.05,1.044,0],spine:[90,90,90],turn:flatOut,...arms(.557,1.3,.15,[.15,1,0],[-.2,-1,.5]),...legs(.041,.16,[.6,-.8,0])}]},
  'Squat hold':{turn:.55,poses:[
    {hips:[-.01,.95,0],spine:[90,90,90],turn:flatOut,...arms(.03,.885,.25,[.1,-1,0],[-1,0,.4]),...legs(0,.08,[1,-.3,.25],[1,0,.35],.15)},
    {hips:[-.27,.54,0],spine:[62,68,78],turn:flatOut,...arms(.4,1.0,.13,[1,.1,0],[0,-1,.4]),...legs(0,.08,[1,-.3,.25],[1,0,.35],.15)}]},
  'Boat':{turn:.35,poses:[
    {hips:[-.15,.115,0],spine:[104,100,96],turn:flatOut,...arms(.13,.42,.17,[1,-.4,0],[0,-1,.5]),...legs(.35,.08)},
    {hips:[-.15,.115,0],spine:[120,114,100],turn:flatOut,...arms(.12,.56,.17,[1,.15,0],[0,-1,.5]),...legs(.46,.73,[.85,.8,0],[-.7,.7,0],.07)}]},
  'Superman':{turn:.35,poses:[
    {hips:[-.05,.1,0],spine:[0,2,2],turn:flatOut,...arms(.9,.045,.17,[1,0,0],[0,0,1]),...legs(-.925,.07,[-1,-.1,0],[0,-1,0])},
    {hips:[-.05,.1,0],spine:[8,22,16],turn:flatOut,...arms(.86,.37,.18,[1,.3,0],[0,0,1]),...legs(-.9,.24,[-1,.15,0],[0,-1,0])}]},
  'High plank':{turn:.4,poses:[yoga('Downward dog'),yoga('Plank')]},
  'Push-up hold':{turn:.4,poses:[
    {...yoga('Plank'),...arms(.08,.045,.19,[1,-.12,0],[-1,0,.4])},
    {hips:[-.163,.223,0],spine:[3.5,3.5,0],turn:flatOut,...arms(.08,.045,.19,[1,-.12,0],[-1,.7,.35]),...legs(-1.037,.17,[.35,-1,0],[0,-1,0])}]},
  'Downward dog':{turn:.4,poses:[yoga('Plank'),yoga('Downward dog')]},
  'Warrior two':{turn:.2,both:p=>flip(p,-.41),poses:[
    {hips:[-.41,.775,0],spine:[90,90,90],turn:[85,88,40],handL:[[-.19,.72,0],[.1,-1,0],[1,0,-.4]],handR:[[-.63,.72,0],[-.1,-1,0],[-1,0,-.4]],footL:[[.2,.08,0],[1,-.3,0],[1,.2,0]],footR:[[-1.018,.08,0],[.25,-.3,1],[0,.3,1]]},
    yoga('Warrior two')]},
  'Tree':{turn:.15,both:p=>flip(p,.2),poses:[
    {hips:[.2,.957,0],spine:[90,90,90],turn:[85,85,80],handL:[[.45,.885,.03],[.1,-1,0],[1,0,-.4]],handR:[[-.05,.885,.03],[-.1,-1,0],[-1,0,-.4]],footL:[[.27,.08,0],[.15,-.3,1],[0,0,1]],footR:[[.12,.08,0],[-.15,-.3,1],[0,0,1]]},
    yoga('Tree')]},
};
// What to play for an exercise. side: 1 or 2 for one side only, otherwise both in turn.
// demo: get in, hold, get out, again and again. hold: get in and stay.
const pair=(e,side)=>side===2&&e.both?e.poses.map(e.both):e.poses;
export function demo(name,side){
  const e=HOLDS3D[name];if(!e)return null;
  const [a,b]=pair(e,side),list=[[a,1.8,1.1],[b,1.7,4.5]];
  if(e.both&&!side)list.push([a,1.7,.4],[e.both(a),2.4,1.1],[e.both(b),1.7,4.5],[e.both(a),1.7,.4]);
  return [list,{...e,at:1}];
}
export function hold(name,side){
  const e=HOLDS3D[name];if(!e)return [[[YOGA[0],2,1e9]],{turn:.45}];
  const [a,b]=pair(e,side);return [[[a,1.8,1],[b,1.6,1e9]],{...e,at:1}];
}
