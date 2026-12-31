const PEN=[.009,.02,.045],poly=(n,f)=>Array.from({length:n},(_,i)=>f(i/(n-1))).flat();
const START=[ // a drawing to open with: sweeping arms, scribbled knots and a rosette
 {c:0,w:1,p:poly(60,t=>{const r=.2+.74*t,a=t*2.5;return[r*Math.cos(a),r*Math.sin(a)]})},{c:1,w:0,p:poly(70,t=>{const a=t*TAU;return[.1+.1*Math.cos(a),.1*Math.sin(a)]})},
 ...[[.42,1.02,.05,2],[.72,1.98,.065,3],[.6,1.25,.034,1]].map(([r,a,s,c])=>({c,w:0,p:poly(80,t=>{const b=t*TAU*4.3,q=s*(.55+.45*Math.sin(b*.37));return[r*Math.cos(a)+q*Math.cos(b),r*Math.sin(a)+q*Math.sin(b*1.03)]})}))];
// A stroke with z:1 was drawn in space and holds x,y,z for each point. The rest are flat, and bend onto the dome in 3D.
let wiped=null,live=null,dirty=true;
const K=kit('mandala',{pal:'Popsicle',n:8,mirror:false,c:0,w:1,curl:70,air:true,near:0,s:START},{hint:'Draw. It repeats around the middle.',hint3:'Then draw at any angle.',onLook:()=>{dirty=true;inks()},
  sliders:[['n','Repeats',2,24,null,()=>dirty=true],['curl','Curl',5,100,v=>v>96?'Globe':v,null,()=>S.d3],['near','Pen depth',-90,90,v=>v?(v>0?'Near ':'Far ')+Math.abs(v):'Middle',null,()=>S.d3&&S.air]],
  buttons:[[()=>S.air?'Draw in space':'Draw on dome',()=>S.air=!S.air,()=>S.d3],[()=>S.mirror?'Mirrored':'Turning',()=>{S.mirror=!S.mirror;dirty=true}],['Undo',()=>{if(wiped){S.s=wiped;wiped=null}else S.s.pop();dirty=true}],['Clear',()=>{if(S.s.length)wiped=S.s;S.s=[];dirty=true}]]}),S=K.S;
S.s=S.s.filter(s=>s&&Number.isInteger(s.c)&&PEN[s.w]&&Array.isArray(s.p)&&s.p.every(Number.isFinite));
const row=el('div',{className:'bt'});K.toy.prepend(row);const colors=()=>[...K.pal,'#ffffff'];
function inks(){const C=colors();S.c=Math.min(S.c,C.length-1);row.replaceChildren();C.forEach((c,i)=>{const b=el('button',{title:'Color '+(i+1)});b.style.cssText=`background:${c};border-radius:50%;min-height:0;height:30px;width:30px;justify-self:center;padding:0;outline:${i===S.c?'2px solid #fff':'1px solid #fff4'};outline-offset:2px`;b.onclick=()=>{S.c=i;inks();K.save()};row.append(b)});
  PEN.forEach((w,i)=>{const b=el('button',{title:['Fine','Medium','Thick'][i]+' pen'});b.style.cssText='min-height:0;height:32px;padding:0;display:grid;place-items:center';const d=el('i');d.style.cssText=`width:${4+i*5}px;height:${4+i*5}px;border-radius:50%;background:currentColor`;b.append(d);b.setAttribute('aria-pressed',i===S.w);b.onclick=()=>{S.w=i;inks();K.save()};row.append(b)})}
const g=cv.getContext('2d'),base=el('canvas'),bg=base.getContext('2d');
const path=p=>{const a=new Path2D();a.moveTo(p[0],p[1]);if(p.length<4){a.lineTo(p[0]+.0001,p[1]);return a}for(let i=2;i<p.length-2;i+=2)a.quadraticCurveTo(p[i],p[i+1],(p[i]+p[i+2])/2,(p[i+1]+p[i+3])/2);a.lineTo(p.at(-2),p.at(-1));return a};
const curl=()=>{const k=Math.max(.02,K.V.m*S.curl/100),rho=(1+k*1.7)/(Math.PI*k);return{k,rho,c:rho*(1+Math.cos(Math.PI*k))/2}};
const X=v=>(K.W/2+v*K.U)*K.dpr,Y=v=>(K.H/2-v*K.U)*K.dpr;
function ink(x,s){if(K.V.m>=.01){solid(x,[s]);return}const C=colors(),V=K.V,u=K.U*K.dpr,op=S.op/100,plain=S.mode==='Normal';x.lineCap=x.lineJoin='round';x.strokeStyle=C[s.c%C.length];x.globalCompositeOperation=K.comp;const lay=plain?[[PEN[s.w]*2.6,.16*op],[PEN[s.w],op]]:[[PEN[s.w]*1.2,op]];
  const a=path(s.z?s.p.filter((_,i)=>i%3<2):s.p);for(const[w,o]of lay){x.globalAlpha=o;x.lineWidth=w;for(let k=0;k<S.n;k++)for(let m=0;m<(S.mirror?2:1);m++){x.setTransform(u*V.z,0,0,-u*V.z,X(V.x),Y(V.y));x.rotate(k*TAU/S.n);if(m)x.scale(1,-1);x.stroke(a)}}
  x.globalAlpha=1;x.globalCompositeOperation='source-over';x.setTransform(1,0,0,1,0,0)}
const dims=new Map(),dim=(h,k)=>{const q=Math.round(k*16),n=h+q;if(!dims.has(n)){if(dims.size>600)dims.clear();dims.set(n,`rgb(${hexRgb(h).map(v=>Math.round(v*255*q/16))})`)}return dims.get(n)};
// In 3D every stroke is cut into short pieces, drawn from the farthest to the nearest.
function solid(x,L){const C=colors(),V=K.V,u=K.U*K.dpr,op=S.op/100,{k:q,rho,c}=curl(),o=K.ray({x:V.x,y:V.y}).o,B=[],pts=L.reduce((n,s)=>n+s.p.length/(s.z?3:2),0)*S.n*(S.mirror?2:1),cut=lim(Math.ceil(pts/5000),4,40);
  for(const s of L){const P=[];if(s.z)for(let i=0;i<s.p.length;i+=3)P.push([s.p[i],s.p[i+1],s.p[i+2]*V.m,0,0,0]);else for(let i=0;i<s.p.length;i+=2){const r=Math.hypot(s.p[i],s.p[i+1])||1e-6,f=Math.min(r*Math.PI*q,Math.PI),t=Math.sin(f)/r,a=s.p[i]*t,b=s.p[i+1]*t,n=Math.cos(f);P.push([a*rho,b*rho,n*rho-c,a,b,n])}
    if(P.length===1)P.push([P[0][0]+.004,...P[0].slice(1)]);
    for(let k=0;k<S.n;k++){const ca=Math.cos(k*TAU/S.n),sa=Math.sin(k*TAU/S.n);for(let m=0;m<(S.mirror?2:1);m++){const g=m?-1:1,T=P.map(([a,b,z,n1,n2,n3])=>{const X=a*ca-b*g*sa,Y=a*sa+b*g*ca,p=K.proj(X,Y,z);p.back=!s.z&&(n1*ca-n2*g*sa)*(o[0]-X)+(n1*sa+n2*g*ca)*(o[1]-Y)+n3*(o[2]-z)<=0;return p});
      for(let i=0;i<T.length-1;i+=cut){const e=Math.min(T.length-1,i+cut),h=T[(i+e)>>1];B.push({T,i,e,d:h.d,w:h.w,back:h.back,s})}}}}
  B.sort((a,b)=>a.d-b.d);x.globalCompositeOperation=K.comp;x.lineJoin='round';x.lineCap=op<1||S.mode!=='Normal'?'butt':'round';
  for(const b of B){x.beginPath();x.moveTo(X(b.T[b.i].x),Y(b.T[b.i].y));for(let i=b.i+1;i<=b.e;i++)x.lineTo(X(b.T[i].x),Y(b.T[i].y));if(op===1&&S.mode==='Normal')x.lineCap=b.back?'butt':'round';x.strokeStyle=b.back?C[b.s.c%C.length]:dim(C[b.s.c%C.length],lim(.74+b.d*.32,.36,1));x.globalAlpha=op*(b.back?.3:1);x.lineWidth=PEN[b.s.w]*u*b.w;x.stroke()}
  x.globalAlpha=1;x.globalCompositeOperation='source-over'}
let seen='';K.size=()=>{base.width=cv.width;base.height=cv.height;dirty=true};
K.frame=()=>{const V=K.V,now=[V.m,V.z,V.x,V.y,V.az,V.el,S.curl].join();if(now!==seen){seen=now;dirty=true}
  if(dirty){dirty=false;bg.clearRect(0,0,base.width,base.height);const q=curl();if(V.m>.5&&q.k>.6&&S.s.some(s=>!s.z)){const p=K.proj(0,0,0);bg.fillStyle='rgba(23,20,47,.38)';bg.beginPath();bg.arc(X(p.x),Y(p.y),q.rho*V.z*1.03*K.U*K.dpr,0,TAU);if(q.k>.9)bg.fill()}if(V.m<.01)S.s.forEach(s=>ink(bg,s));else solid(bg,S.s)}
  g.clearRect(0,0,cv.width,cv.height);g.drawImage(base,0,0);if(live)ink(g,live);return false};
const r4=v=>Math.round(v*1e4)/1e4;
function at(p){if(K.V.m<.01)return K.plane(p);const{o,d}=K.ray(p),{k,rho,c}=curl(),z=o[2]+c,A=d[0]**2+d[1]**2+d[2]**2,B=o[0]*d[0]+o[1]*d[1]+z*d[2],h=B*B-A*(o[0]**2+o[1]**2+z*z-rho*rho);if(h<0)return null;
  let hit=null;for(const s of[-1,1]){const t=(-B+s*Math.sqrt(h))/A,x=o[0]+d[0]*t,y=o[1]+d[1]*t,f=Math.acos(lim((z+d[2]*t)/rho,-1,1)),r=f/(Math.PI*k);if(t>0&&r<=1.25&&!hit){const l=Math.hypot(x,y)||1e-6;hit={x:x/l*r,y:y/l*r}}}return hit}
const air=p=>{const w=K.facing(p,S.near/100);return[r4(w.x),r4(w.y),r4(w.z)]};
touch(K,{down(p){if(S.d3&&S.air){live={c:S.c,w:S.w,z:1,p:air(p)};return}const q=at(p);live=q?{c:S.c,w:S.w,p:[r4(q.x),r4(q.y)]}:null},move(p){if(live?.z){const w=air(p),q=live.p;if(Math.hypot(w[0]-q.at(-3),w[1]-q.at(-2),w[2]-q.at(-1))>.008/Math.max(1,K.V.z))q.push(...w);return}const w=at(p);if(!w){if(live)finish();return}if(!live){live={c:S.c,w:S.w,p:[r4(w.x),r4(w.y)]};return}const q=live.p;if(Math.hypot(w.x-q.at(-2),w.y-q.at(-1))>.007/Math.max(1,K.V.z))q.push(r4(w.x),r4(w.y))},
  up(){finish()},cancel(){live=null}});
function finish(){if(!live)return;S.s.push(live);wiped=null;if(K.V.m<.01)ink(bg,live);else dirty=true;live=null;if(S.s.length>400){S.s.shift();dirty=true}K.save()}
// A fresh random drawing. Undo brings yours back.
K.random=()=>{wiped=S.s;S.n=Math.round(between(3,18));S.mirror=Math.random()<.5;S.curl=Math.round(between(30,100));const C=K.pal.length+1,L=[];
  for(let q=Math.round(between(3,6));q--;){const c=Math.random()*C|0,w=anyOf([0,0,1,1,2]),k=Math.random(),r=between(.12,.85),a0=between(0,TAU),u=between(1,3),v=between(.3,2.2)*(Math.random()<.5?-1:1),z=between(.03,.16),h=Math.round(between(1,4));
    L.push({c,w,p:poly(90,t=>{let R,A;if(k<.4){R=.06+.9*t;A=a0+v*t}else if(k<.75){const b=t*TAU*u;return[r4(r*Math.cos(a0)+z*(.4+.6*t)*Math.cos(b)),r4(r*Math.sin(a0)+z*(.4+.6*t)*Math.sin(b))]}else{A=a0+t*TAU/S.n*2;R=r+z*Math.sin(t*TAU*h)}return[r4(R*Math.cos(A)),r4(R*Math.sin(A))]})})}
  if(S.d3&&S.air)for(const s of L){const h=between(.2,.75)*(Math.random()<.5?-1:1),f=between(.5,2.5),o=between(0,TAU),n=s.p.length/2;s.z=1;s.p=Array.from({length:n},(_,i)=>[s.p[i*2],s.p[i*2+1],r4(h*Math.sin(o+f*i/n*TAU))]).flat()}S.s=L};
K.reload=()=>{dirty=true;inks();K.wake()};main.style.cursor='crosshair';inks();K.start();
