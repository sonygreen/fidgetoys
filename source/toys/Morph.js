// A grid whose edges change shape from place to place. Neighbors share each edge, so the tiles fit at every stage of the melt.
const g=cv.getContext('2d'),N=14,hump=(t,c,w)=>Math.exp(-(((t-c)/w)**2))*Math.sqrt(Math.sin(Math.PI*t)+1e-9);
// For each stage: how far the bottom edge and the left edge bend at each point. s is +1 or -1 on alternate tiles.
const STAGE=[{b:()=>[0,0],l:()=>[0,0]},
 {b:t=>[-.20*hump(t,.42,.17),.40*hump(t,.42,.17)-.07*hump(t,.85,.1)],l:t=>[.15*hump(t,.52,.2)+.17*hump(t,.55,.055),.02*hump(t,.5,.3)]},
 {b:t=>[-.06*hump(t,.5,.2),.17*hump(t,.45,.14)-.12*hump(t,.16,.09)],l:t=>[.30*hump(t,.5,.27)-.10*hump(t,.13,.08)-.10*hump(t,.87,.08),0]},
 {b:(t,s)=>[0,s*.33*Math.pow(Math.sin(Math.PI*t),.75)],l:(t,s)=>[s*.33*Math.pow(Math.sin(Math.PI*t),.75),0]}],NAME=['Squares','Birds','Fish','Stars'];
const PRE=STAGE.map(q=>[1,-1].map(s=>['b','l'].map(k=>Array.from({length:N+1},(_,i)=>i===0||i===N?[0,0]:q[k](i/N,s)))));
const K=kit('morph',{pal:'Lagoon',size:42,wide:22,slant:20},{hint:'Slide to melt the tiles. Tap for the next shape.',hint3:'Birds and fish lift off the page.',maxZoom:6,
  sliders:[['size','Tile size',20,100],['wide','Blend width',5,100],['slant','Slant',-90,90,v=>v+'°']]}),S=K.S;
let off=-1.35,v=0,held=false,goal=null,beat=0;const mod=(a,b)=>((a%b)+b)%b,ease=x=>{x=lim((x-.22)/.56,0,1);return x*x*(3-2*x)};
const mixAt=m=>{const a=Math.floor(m),k=ease(m-a);return[mod(a,4),mod(a+1,4),k]};
K.frame=dt=>{let busy=false;if(goal!==null){const d=goal-off;off+=d*(1-Math.exp(-dt*5));beat+=Math.abs(d)*dt*9;if(Math.abs(d)<.002){off=goal;goal=null}else busy=true}else if(!held&&Math.abs(v)>.01){off+=v*dt;beat+=Math.abs(v)*dt*3;v*=Math.exp(-dt*1.3);busy=true}else if(!held)v=0;
  const V=K.V,D=V.m,u=K.U*K.dpr,X=x=>cv.width/2+x*u,Y=y=>cv.height/2-y*u,sc=.11+S.size/100*.30,a=S.slant*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a),span=.35+S.wide/100*2.6,C=K.rgb,lum=C.map(lumOf),dark=mixc(C[lum.indexOf(Math.min(...lum))],[0,0,0],.4),op=S.op/100;
  const par=(x,y)=>(x*ca+y*sa)/span-off,n=Math.ceil(1/sc)+1,T=[];
  g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,cv.width,cv.height);
  const edge=(k,i,j,t)=>{const x0=i*sc,y0=j*sc,mid=k?[x0,y0+sc/2]:[x0+sc/2,y0],[p,q,w]=mixAt(par(...mid)),s=mod(i+j,2)?1:0,A=PRE[p][s][k][t],B=PRE[q][s][k][t];return[x0+(k?0:t/N*sc)+(A[0]+(B[0]-A[0])*w)*sc,y0+(k?t/N*sc:0)+(A[1]+(B[1]-A[1])*w)*sc]};
  for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){const cx=(i+.5)*sc,cy=(j+.5)*sc;if(Math.hypot(cx,cy)>1-sc*.42)continue;const m=par(cx,cy),[p,q,w]=mixAt(m),is=k=>(p===k?1-w:0)+(q===k?w:0),fly=is(1),swim=is(2),star=is(3),P=[];
    for(let t=0;t<N;t++)P.push(edge(0,i,j,t));for(let t=0;t<N;t++)P.push(edge(1,i+1,j,t));for(let t=N;t>0;t--)P.push(edge(0,i,j+1,t));for(let t=N;t>0;t--)P.push(edge(1,i,j,t));
    const ph=beat*2.2+i*.9+j*.6,lift=D*(fly*(.34+.10*Math.sin(ph*.5))+swim*.10+star*.05*(mod(i+j,2)?1:3)),z=(x,y)=>{const Yy=(y-cy)/sc,Xx=(x-cx)/sc;return lift+D*sc*(fly*(.25+.62*Math.sin(ph))*Math.abs(Yy)*1.1+swim*.16*Math.sin(Xx*5+ph)+star*(mod(i+j,2)?-.1:.45)*(1-Math.min(1,Math.hypot(Xx,Yy)*1.5)))},shrink=1-D*.07;
    T.push({P,cx,cy,z,shrink,fly,swim,star,p,q,w,odd:mod(i+j,2),d:K.proj(cx,cy,lift).d})}
  T.sort((a,b)=>a.d-b.d);g.lineJoin=g.lineCap='round';
  for(const t of T){const at=(x,y)=>{x=t.cx+(x-t.cx)*t.shrink;y=t.cy+(y-t.cy)*t.shrink;const s=K.proj(x,y,t.z(x,y));return[X(s.x),Y(s.y)]},Q=t.P.map(p=>at(...p)),pick=k=>C[(k*2+t.odd*3+(t.odd?k%2:0))%5];let c=mixc(pick(t.p),pick(t.q),t.w);
    const path=()=>{g.beginPath();const L=Q.length;for(let i=0;i<=L;i++){const a=Q[i%L],b=Q[(i+1)%L],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(!i)g.moveTo(...m);else if(i%N===0){g.lineTo(...a);g.lineTo(...m)}else g.quadraticCurveTo(...a,...m)}g.closePath()};
    if(S.mode!=='Normal'){path();g.globalAlpha=op;g.fillStyle=css(C[(t.p+t.odd+1)%5]);g.fill()}path();g.globalAlpha=op;g.globalCompositeOperation=K.comp;if(D>.02){const a=at(t.cx,t.cy+sc*.5),b=at(t.cx,t.cy-sc*.5);if(Math.hypot(a[0]-b[0],a[1]-b[1])>2){const G=g.createLinearGradient(...a,...b);G.addColorStop(0,css(mixc(c,[1,1,1],.22*D)));G.addColorStop(.5,css(mixc(c,[0,0,0],.10*D*(t.fly+t.swim))));G.addColorStop(1,css(mixc(c,[0,0,0],.34*D)));g.fillStyle=G}else g.fillStyle=css(c)}else g.fillStyle=css(c);g.fill();g.globalCompositeOperation='source-over';
    g.strokeStyle=css(dark);g.lineWidth=Math.max(1,sc*u*V.z*.022);g.stroke();
    const line=(A,...L)=>{if(A<.05)return;g.globalAlpha=op*A;g.beginPath();L.forEach(([x,y],i)=>{const p=at(t.cx+(x-.5)*sc,t.cy+(y-.5)*sc);i?g.lineTo(...p):g.moveTo(...p)});g.stroke()},dot=(A,x,y,r,f)=>{if(A<.05)return;const p=at(t.cx+(x-.5)*sc,t.cy+(y-.5)*sc);g.globalAlpha=op*A;g.fillStyle=f;g.beginPath();g.arc(p[0],p[1],r*sc*u*V.z,0,TAU);g.fill()};
    const ey=t.fly+t.swim;dot(ey,.98+.06*t.swim,.56+.05*t.swim,.045,'#fff');dot(ey,.99+.06*t.swim,.56+.05*t.swim,.023,css(dark));
    line(t.fly,[.25,.62],[.5,.56],[.78,.55]);line(t.fly,[.30,.98],[.48,.78],[.62,.72]);line(t.fly,[.42,1.1],[.56,.88],[.70,.78]);
    line(t.swim,...Array.from({length:7},(_,i)=>[.86-.10*Math.sin(i/6*Math.PI),.28+i*.075]));line(t.swim,[.50,.5],[.62,.42]);line(t.swim,[.50,.5],[.62,.58]);line(t.swim,[.34,.5],[.46,.40]);line(t.swim,[.34,.5],[.46,.60]);
    if(t.odd)dot(t.star,.5,.5,.13,css(C[(t.p+4)%5]));else for(const[x,y]of[[.1,.1],[.9,.1],[.1,.9],[.9,.9]])line(t.star*.8,[.5,.5],[x,y])}
  g.globalAlpha=1;return busy||held};
const along=(p,q)=>{const a=S.slant*Math.PI/180,f=K.V.z*(.35+S.wide/100*2.6);return((p.x-q.x)*Math.cos(a)+(p.y-q.y)*Math.sin(a))/f};let moved=0;
touch(K,{down(){held=true;v=0;moved=0;goal=null},move(p,q){const d=along(p,q);off+=d;beat+=Math.abs(d)*3;moved+=Math.hypot(p.x-q.x,p.y-q.y)},up(x,y){held=false;if(x||y)v=lim(along({x,y},{x:0,y:0}),-3,3);else if(moved<.03)goal=Math.round(off)-1},cancel(){held=false}});
K.random=()=>{S.size=Math.round(between(28,80));S.wide=Math.round(between(15,90));S.slant=Math.round(between(-90,90));off=between(0,4);goal=null};
K.start();
