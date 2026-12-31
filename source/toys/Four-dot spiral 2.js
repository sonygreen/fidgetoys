const g=cv.getContext('2d'),dots=[...Array(8)].map((_,i)=>{const d=el('button',{className:'dot'});d.setAttribute('aria-label',`Dot ${i+1}, move with arrow keys`);$('hint').before(d);return d});
let undo=[],base=null,morph=null,tex=null,grab=null,vel=dots.map(()=>({x:0,y:0,z:0}));
// Dots that left the flat sheet are saved with a leading 999 and three numbers each.
const flat=p=>p.some(a=>Math.abs(a.z||0)>.001)?[999,...p.flatMap(a=>[a.x,a.y,a.z||0])]:p.flatMap(a=>[a.x,a.y]),lift=a=>{const o=[];if(a[0]===999){for(let i=1;i+2<a.length;i+=3)o.push({x:a[i],y:a[i+1],z:a[i+2]});return o}for(let i=0;i<a.length;i+=2)o.push({x:a[i],y:a[i+1],z:0});return o},mark=()=>{undo.push({p:flat(pts),c:S.cur});if(undo.length>60)undo.shift()};
const settle=()=>{if(morph){pts=morph.b;morph=null}vel.forEach(v=>v.x=v.y=v.z=0)},go=b=>{mark();settle();pts=corners(pts,b.length);morph={a:pts.map(p=>({...p})),b,t:0}};
const K=kit('four-dot-2',{pal:'Museum',n:4,cur:0,depth:45,pts:flat(toPts(SHAPES[0]))},{hint:'Drag or flick the white dots',hint3:'Then pull dots out of the page.',onLook:()=>thumbs(),
  sliders:[['n','Corners',3,8,null,v=>{if(!base){settle();mark();base=pts}pts=corners(base,v);queueMicrotask(thumbs)}],['cur','Edges',-100,100,v=>v?(v>0?'Out ':'In ')+Math.abs(v):'Straight',()=>{if(!base){settle();mark();base=pts}}],['depth','Stack',0,100,null,null,()=>S.d3]],
  buttons:[['Undo',()=>{const u=undo.pop();if(!u)return;const b=lift(u.p);S.cur=u.c;S.n=b.length;go(b);undo.pop();thumbs()}],[()=>tex?'No photo':'Photo…',()=>{if(tex)tex=null;else pickPhoto(c=>{tex=c;K.sync();K.wake()})}]]}),S=K.S;
K.settle=()=>{base=null;keep()};let pts=S.pts.length>=6&&S.pts.length<=(S.pts[0]===999?25:16)&&S.pts.every(Number.isFinite)?lift(S.pts):toPts(SHAPES[0]);S.n=pts.length;
const keep=()=>{S.pts=flat(morph?morph.b:pts);K.save()};
function shuffled(){const r=(a,b)=>a+Math.random()*(b-a),sg=()=>Math.random()<.5?-1:1;let p;for(let n=0;n<200;n++){const grow=Math.random()<.4,big=grow?r(.18,.45):r(.6,.95),small=big*r(.12,.75),flip=Math.random()<.5;
  p=toPts([grow?r(1.03,1.13):r(.92,.992),sg()*r(18,150),flip?small:big,flip?big:small,sg()*r(8,70),r(0,360),0,0]);let near=9;p.forEach((a,i)=>p.forEach((b,j)=>{if(i<j)near=Math.min(near,Math.hypot(a.x-b.x,a.y-b.y))}));if(near>.22)break}return p}
const row=el('div',{id:'shapes'});K.toy.prepend(row);SHAPES.forEach((s,i)=>{const b=el('button',{title:'Shape '+(i+1)}),c=el('canvas',{width:120,height:120});b.append(c);b.onclick=()=>{K.used();go(corners(toPts(s),S.n));keep();K.wake()};row.append(b)});
function thumbs(){[...row.children].forEach((b,i)=>chain(b.firstChild.getContext('2d'),corners(toPts(SHAPES[i]),S.n).map(p=>({x:60+p.x*54,y:60-p.y*54})),120,120,1,K.pal,null,160,1,S.cur/100))}
// How well a shape's copies fill the space around the middle, for picking good random ones.
function fills(q){const v=p=>[p.x,p.y,p.z||0],N=q.length,sub=(a,b)=>a.map((x,i)=>x-b[i]),A=v(q[N>>1]),B=v(q[(N>>1)+1]),p0=v(q[0]),e1=sub(v(q[1]),p0),e2=sub(A,B),l1=Math.hypot(...e1),l2=Math.hypot(...e2),k=l2/l1;if(l1<.05||l2<.05||k>1.14||k<.88)return-1;const M=turnTo(e1.map(x=>x/l1),e2.map(x=>x/l2)),m=by(M,p0),off=B.map((x,i)=>x-m[i]*k);let c=[0,1,2].map(i=>q.reduce((n,p)=>n+v(p)[i],0)/N),s=1,n=0,seen=new Set();
  for(let i=0;i<120;i++){const d=Math.hypot(...c);if(s<.07||s>3)break;if(d<1.1)seen.add(c.map(x=>Math.round(x*3.2)).join());else n-=.6;c=by(M,c).map((x,j)=>x*k+off[j]);s*=k}return n+seen.size}
K.random=()=>{settle();mark();S.n=Math.round(between(3,8.4));S.cur=Math.random()<.45?0:Math.round(between(-90,90));S.depth=Math.round(between(15,95));next=corners(shuffled(),S.n);if(S.d3){let best=-1,keep3=next;for(let i=0;i<90;i++){const c=corners(shuffled(),S.n);c.forEach(p=>p.z=between(-.3,.3));const f=fills(c);if(f>best){best=f;keep3=c}}next=keep3}};let next=null;
K.reload=only=>{if(only)return;const b=next||lift(S.pts);next=null;S.n=b.length;S.pts=flat(b);settle();pts=corners(pts,b.length);morph={a:pts.map(p=>({...p})),b,t:0};K.sync();thumbs();K.wake()};
const shade=(h,k)=>{const c=hexRgb(h).map(v=>Math.round(v*k*255));return`rgb(${c})`};
function outline(q,cur){ // the shape's edge as points; matching edges bend the same way so copies still fit
  const N=q.length;let area=0,size=0;q.forEach((a,i)=>{const b=q[(i+1)%N];area+=a.x*b.y-b.x*a.y});for(const a of q)for(const b of q)size=Math.max(size,Math.hypot(a.x-b.x,a.y-b.y));
  const bend=cur*.4*lim(area/(.02*size*size+1e-6),-1,1),o=[];
  q.forEach((a,i)=>{const b=q[(i+1)%N],x=b.x-a.x,y=b.y-a.y,h=(i?bend:-bend)*4/3;o.push(a);if(Math.abs(bend)>.004){const p1=[a.x+x*.2+y*h,a.y+y*.2-x*h],p2=[b.x-x*.2+y*h,b.y-y*.2-x*h];for(let k=1;k<9;k++){const t=k/9,u=1-t,A=u*u*u,B=3*u*u*t,C=3*u*t*t,D=t*t*t;o.push({x:A*a.x+B*p1[0]+C*p2[0]+D*b.x,y:A*a.y+B*p1[1]+C*p2[1]+D*b.y,z:(a.z||0)+((b.z||0)-(a.z||0))*t})}}});
  return{o,size,ccw:area>0?1:-1}}
const X=v=>(K.W/2+v*K.U)*K.dpr,Y=v=>(K.H/2-v*K.U)*K.dpr;
// The turn that turns direction a onto direction b the short way. On a flat shape this is a plain rotation of the page.
function turnTo(a,b){let w=1+a[0]*b[0]+a[1]*b[1]+a[2]*b[2],x=a[1]*b[2]-a[2]*b[1],y=a[2]*b[0]-a[0]*b[2],z=a[0]*b[1]-a[1]*b[0],l=Math.hypot(w,x,y,z);if(l<1e-3){w=0;x=y=0;z=l=1}w/=l;x/=l;y/=l;z/=l;return[1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y),2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x),2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)]}
const by=(M,p)=>[M[0]*p[0]+M[1]*p[1]+M[2]*p[2],M[3]*p[0]+M[4]*p[1]+M[5]*p[2],M[6]*p[0]+M[7]*p[1]+M[8]*p[2]],join=(A,B)=>[0,1,2].flatMap(i=>[0,1,2].map(j=>A[i*3]*B[j]+A[i*3+1]*B[3+j]+A[i*3+2]*B[6+j]));
function draw(){g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,cv.width,cv.height);
  const q=pts,N=q.length,V=K.V,pal=K.pal,op=S.op/100,D=V.m*S.depth/100*1.5,{o,size,ccw}=outline(q,S.cur/100),A=q[N>>1],B=q[(N>>1)+1];
  const Zs=V.m,wild=Zs>.01&&q.some(p=>Math.abs(p.z||0)>.001),v3=p=>[p.x,p.y,(p.z||0)*Zs],p0=v3(q[0]),p1=v3(q[1]),a3=v3(A),b3=v3(B),sub=(a,b)=>a.map((v,i)=>v-b[i]),len=v=>Math.hypot(...v);
  let e1=sub(p1,p0),l1=len(e1);if(l1<1e-3){e1=[.001,0,0];l1=.001}const e2=sub(a3,b3),l2=len(e2),k=l2/l1,M=l2>1e-6?turnTo(e1.map(v=>v/l1),e2.map(v=>v/l2)):[1,0,0,0,1,0,0,0,1],m0=by(M,p0),off=b3.map((v,i)=>v-m0[i]*k);
  let R=[1,0,0,0,1,0,0,0,1],s=1,t=[0,0,0];const list=[],W=K.W/2/K.U,H=K.H/2/K.U,grows=k>1,mid=[0,1,2].map(i=>o.reduce((n,p)=>n+v3(p)[i],0)/o.length);
  for(let i=0;i<(D>.01||wild?170:260);i++){if(s*size*V.z*K.U<.6||s*size>(wild?9/(1+14*Math.max(...q.map(p=>Math.abs(p.z||0)))):D>.01?9:300))break;
    const z=D*(s<=1?1-s+i*.004:1/s-1-i*.004),h=D*.09*Math.min(1.4,s),r=R,sc=s,T=t,put=(p,e)=>{const w=by(r,v3(p));return[w[0]*sc+T[0]+r[2]*e,w[1]*sc+T[1]+r[5]*e,w[2]*sc+T[2]+r[8]*e+z]},at=(p,e)=>K.proj(...put(p,e)),top=o.map(p=>at(p,h));
    if(i&&V.m<.05&&[[-W,-H],[W,-H],[-W,H],[W,H]].every(c=>inside(c,top.map(p=>[p.x,p.y]))))break;
    list.push({i,s,top,low:D>.01||wild?o.map(p=>at(p,D>.01?0:-.012*Math.min(1.4,s))):null,d:K.proj(...put({x:mid[0],y:mid[1],z:mid[2]/(Zs||1)},0)).d,at,z,face:K.V.R[6]*r[2]+K.V.R[7]*r[5]+K.V.R[8]*r[8]});
    const n=by(M,t);t=n.map((v,j)=>v*k+off[j]);R=join(M,R);s*=k;if(!Number.isFinite(s))break}
  if(wild)list.sort((a,b)=>a.d-b.d);else if(D>.01)list.sort((a,b)=>(V.R[8]>0?1:-1)*(a.z-b.z));else if(N===3&&grows)list.reverse();
  g.lineJoin='round';const px=K.U*K.dpr;let pat=null;const qx=q.map(p=>p.x),qy=q.map(p=>p.y),x0=Math.min(...qx),y1=Math.max(...qy),bw=Math.max(...qx)-x0,bh=y1-Math.min(...qy);
  if(tex)pat=g.createPattern(tex,'repeat');
  const trace=a=>{g.beginPath();a.forEach((p,j)=>j?g.lineTo(X(p.x),Y(p.y)):g.moveTo(X(p.x),Y(p.y)));g.closePath()};
  for(const c of list){const col=pal[c.i%pal.length],w=c.s*size*V.z*px,lw=Math.min(1.1*K.dpr,w*.02);g.globalCompositeOperation=K.comp;
    let face=c.top;if(c.low){if(c.face<0)face=c.low;const n=c.top.length;g.globalAlpha=op;if(op)for(let j=0;j<n;j++){const k=(j+1)%n,a=c.low[j],b=c.low[k],e=c.top[k],f=c.top[j];if((((b.x-a.x)*(f.y-a.y)-(b.y-a.y)*(f.x-a.x))*ccw)<=0)continue;
        trace([a,b,e,f]);const u=o[k].x-o[j].x,v=o[k].y-o[j].y,l=Math.hypot(u,v)||1;g.fillStyle=shade(col,.52+.18*(v/l*ccw));g.fill();if(op===1){g.strokeStyle=g.fillStyle;g.lineWidth=.6;g.stroke()}}}
    trace(face);
    if(op){g.globalAlpha=op;if(pat){const k=Math.max(bw/tex.width,bh/tex.height),m={x:x0+bw/2,y:y1-bh/2},O=c.at(m,0),U=c.at({x:m.x+.01,y:m.y},0),T=c.at({x:m.x,y:m.y+.01},0),a1=(U.x-O.x)*100*px,a2=-(U.y-O.y)*100*px,b1=(T.x-O.x)*100*px,b2=-(T.y-O.y)*100*px;
        pat.setTransform(new DOMMatrix([a1*k,a2*k,-b1*k,-b2*k,X(O.x)-a1*k*tex.width/2+b1*k*tex.height/2,Y(O.y)-a2*k*tex.width/2+b2*k*tex.height/2]));g.fillStyle=pat}else g.fillStyle=col;g.fill();g.globalCompositeOperation='source-over';g.strokeStyle='#17142f';g.lineWidth=lw;g.stroke()}
    if(op<1){g.globalCompositeOperation='source-over';g.globalAlpha=1-op;g.strokeStyle=col;g.lineWidth=Math.min(1.6*K.dpr,w*.03);g.stroke()}}
  g.globalAlpha=1;const zh=D*.09;dots.forEach((e,i)=>{e.hidden=i>=N;if(i<N){const p=K.proj(q[i].x,q[i].y,zh+(q[i].z||0)*V.m);e.style.transform=`translate(${X(p.x)/K.dpr}px,${Y(p.y)/K.dpr}px)`}});K.zh=zh}
const box=()=>S.d3?[1.7,1.7]:[Math.max(1,K.W/2/K.U/K.V.z),Math.max(1,K.H/2/K.U/K.V.z)];
K.frame=dt=>{let busy=false;if(morph){morph.t=Math.min(1,morph.t+(calm?1:dt/.6));const t=morph.t,e=t<.5?4*t*t*t:1-Math.pow(2-2*t,3)/2;pts=morph.a.map((p,i)=>({x:p.x+(morph.b[i].x-p.x)*e,y:p.y+(morph.b[i].y-p.y)*e,z:(p.z||0)+((morph.b[i].z||0)-(p.z||0))*e}));if(t<1)busy=true;else{pts=morph.b;morph=null;keep()}}
  else{const[mx,my]=box();let went=false;pts.forEach((p,i)=>{const v=vel[i];if(!(v.x||v.y||v.z))return;went=true;p.x+=v.x*dt;p.y+=v.y*dt;p.z=(p.z||0)+v.z*dt;if(Math.abs(p.z)>1.4){p.z=lim(p.z,-1.4,1.4);v.z*=-.75}if(Math.abs(p.x)>mx){p.x=lim(p.x,-mx,mx);v.x*=-.75}if(Math.abs(p.y)>my){p.y=lim(p.y,-my,my);v.y*=-.75}const f=Math.exp(-2.2*dt);v.x*=f;v.y*=f;v.z*=f;if(Math.hypot(v.x,v.y,v.z)<.015)v.x=v.y=v.z=0;else busy=true});if(went&&!busy)keep()}
  draw();return busy};
// In 3D a dot moves on a sheet that faces you and passes through it, so from the side you can pull it out of the page.
const deep=a=>{const R=K.V.R;return R[6]*a.x+R[7]*a.y+R[8]*((a.z||0)+K.zh)},grip=(p,d)=>{if(!S.d3)return{...K.plane(p),z:0};const w=K.facing(p,d);w.z-=K.zh;return w};
touch(K,{down(p){settle();mark();let best=-1,bd=Math.max(.16,34/K.U);pts.forEach((a,i)=>{const s=K.proj(a.x,a.y,K.zh+(a.z||0)*K.V.m),d=Math.hypot(s.x-p.x,s.y-p.y);if(d<bd){bd=d;best=i}});const dp=best<0?deep({x:0,y:0,z:0}):deep(pts[best]),w=grip(p,dp);grab={i:best,dp,w,o:pts.map(a=>({x:a.x-w.x,y:a.y-w.y,z:(a.z||0)-w.z})),log:[w]}},
  move(p){if(!grab)return;const w=grip(p,grab.dp);const[mx,my]=box();pts.forEach((a,i)=>{if(grab.i<0||grab.i===i){a.x=lim(w.x+grab.o[i].x,-mx,mx);a.y=lim(w.y+grab.o[i].y,-my,my);a.z=lim(w.z+grab.o[i].z,-1.4,1.4)}});grab.log.push(w);while(grab.log.length>2&&w.t-grab.log[0].t>80)grab.log.shift()},
  up(u,v){if(grab&&grab.i>=0&&(u||v)){const a=grab.log[0],b=grab.log.at(-1),t=(b.t-a.t)/1000;if(t>.01){const x=(b.x-a.x)/t,y=(b.y-a.y)/t,z=(b.z-a.z)/t,s=Math.hypot(x,y,z),k=Math.min(1,5/s);if(s>.5)vel[grab.i]={x:x*k,y:y*k,z:z*k}}}grab=null;keep()},
  cancel(){grab=null;const u=undo.pop();if(u)pts=lift(u.p)}});
dots.forEach((d,i)=>d.addEventListener('keydown',e=>{const m={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];if(!m)return;e.preventDefault();if(!e.repeat)mark();settle();pts[i].x+=m[0]*.02;pts[i].y+=m[1]*.02;keep();K.wake()}));
thumbs();K.start();
