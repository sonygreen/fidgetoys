// A round glass drum of sand. Every grain is a cell on a grid that falls toward whatever is currently down.
const N=221,C=110,RIM=109.4,R0=.9,gl=cv.getContext('webgl2',{premultipliedAlpha:true,antialias:false});if(!gl){$('hint').textContent='This toy needs WebGL, which is switched off here.';throw Error('webgl')}
const T=new Uint8Array(N*N),H=new Uint8Array(N*N),G=new Uint8Array(N*N),img=new Uint8Array(N*N*4); // type, color position, grain
const EMPTY=0,SAND=1,WATER=2,STONE=3,WALL=4,DX=[1,1,0,-1,-1,-1,0,1],DY=[0,1,1,1,0,-1,-1,-1];
for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x;G[i]=Math.random()*256;if(Math.hypot(x-C,y-C)>RIM-1)T[i]=WALL}
let phi=0,om=0,hue=0,still=99,shake=0,pen=null,fresh=true,steps=0;
const K=kit('sand',{pal:'Sunset',brush:0,size:35,flow:55,layers:45,turn:0,deep:50},{hint:'Hold to pour. Drag the rim to tip it.',
  sliders:[['size','Brush',5,100],['flow','Flow',5,100],['layers','Layers',0,100],['turn','Tip',-180,180,v=>v+'°',(v)=>{phi=v*Math.PI/180;om=0;still=0}],['deep','Depth',5,100,null,null,()=>S.d3]],
  buttons:[['Shake',()=>{shake=.45;still=0}],['Level',()=>{om=0;home=true;still=0}],['Empty',()=>{for(let i=0;i<T.length;i++)if(T[i]!==WALL)T[i]=EMPTY;fresh=true}]]}),S=K.S;let home=false;phi=S.turn*Math.PI/180;S.brush=lim(S.brush|0,0,3);
const row=el('div',{className:'bt'}),mats=['Sand','Water','Stone','Eraser'].map((n,i)=>{const b=el('button',{textContent:n});b.onclick=()=>{S.brush=i;marks();K.save()};row.append(b);return b}),marks=()=>mats.forEach((b,i)=>b.setAttribute('aria-pressed',i===S.brush));K.toy.prepend(row);marks();
// Fill with wavy layers and a few stones
function fill(){const lv=between(-.15,.3),n=between(5,12),w=[0,1,2].map(()=>[between(.02,.09),between(2,9),between(0,TAU)]);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x;if(T[i]===WALL)continue;const u=(x-C)/C,v=(y-C)/C,a=w.reduce((s,[k,f,p])=>s+k*Math.sin(u*f+p),0),c=Math.cos(phi),s=Math.sin(phi),d=u*s+v*c;T[i]=d<lv+a*.4?SAND:EMPTY;H[i]=((d+a*1.3+1)*n*51)&255}
  if(Math.random()<.75)for(let k=between(2,6)|0;k--;){const a=between(0,TAU),r=between(.1,.65)*C;blob(C+r*Math.cos(a),C+r*Math.sin(a),between(4,11),STONE)}fresh=true;still=0}
function blob(cx,cy,r,t){for(let y=Math.max(0,cy-r|0);y<=Math.min(N-1,cy+r+1);y++)for(let x=Math.max(0,cx-r|0);x<=Math.min(N-1,cx+r+1);x++){const i=y*N+x;if(T[i]!==WALL&&Math.hypot(x-cx,y-cy)<=r)T[i]=t}}
const swap=(i,j)=>{let a=T[i];T[i]=T[j];T[j]=a;a=H[i];H[i]=H[j];H[j]=a;a=G[i];G[i]=G[j];G[j]=a};
let seed=12345;const rnd=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296};
// One tick. Grains only ever move downhill, so the pile always comes to rest.
function step(gx,gy){const f=((Math.atan2(gy,gx)/(Math.PI/4))%8+8)%8,lo=Math.floor(f),fr=f-lo,ok=DX.map((x,k)=>(x*gx+DY[k]*gy)/Math.hypot(x,DY[k])>.2),yMain=Math.abs(gy)>=Math.abs(gx);let moved=0;
  for(let a=0;a<N;a++){const p=yMain?(gy<0?a:N-1-a):(gx<0?a:N-1-a),rev=rnd()<.5;
    for(let b=0;b<N;b++){const q=rev?N-1-b:b,i=yMain?p*N+q:q*N+p,t=T[i];if(t!==SAND&&t!==WATER)continue;
      const o=(rnd()<fr?lo+1:lo)&7,s=rnd()<.5?1:7;let done=false;
      for(const k of[o,(o+s)&7,(o+8-s)&7]){if(!ok[k])continue;const j=i+DX[k]+DY[k]*N,u=T[j];if(u===EMPTY||(t===SAND&&u===WATER&&rnd()<.4)){swap(i,j);moved++;done=true;break}}
      if(done||t!==WATER)continue;
      // water looks sideways for a lower spot
      const d=(Math.round(f))&7,w=(d+(rnd()<.5?2:6))&7,wx=DX[w]+DY[w]*N,dn=DX[d]+DY[d]*N;if(ok[w])continue;for(let n=1,j=i;n<14;n++){j+=wx;if(T[j]!==EMPTY)break;if(T[j+dn]===EMPTY){swap(i,j);moved++;break}}}}
  return moved}
const BOX=p=>{const c=Math.cos(phi),s=Math.sin(phi);return[p.x*c+p.y*s,-p.x*s+p.y*c]};
function pour(dt){const d=K.V.z?pen:pen,r=1.2+S.size/100*20,n=S.brush;const dist=Math.hypot(pen.x-pen.lx,pen.y-pen.ly),k=Math.max(1,Math.ceil(dist*C/R0/Math.max(1,r*.5)));
  for(let q=1;q<=k;q++){const[bx,by]=BOX({x:pen.lx+(pen.x-pen.lx)*q/k,y:pen.ly+(pen.y-pen.ly)*q/k}),cx=C+bx/R0*C,cy=C+by/R0*C;if(n>=2){blob(cx,cy,r*(n===2?.55:1),n===2?STONE:EMPTY);continue}
    const m=Math.PI*r*r*(.02+S.flow/100*.32)/Math.sqrt(k);for(let z=0;z<m;z++){const a=rnd()*TAU,l=Math.sqrt(rnd())*r,x=Math.round(cx+l*Math.cos(a)),y=Math.round(cy+l*Math.sin(a)),i=y*N+x;if(x>0&&y>0&&x<N-1&&y<N-1&&T[i]===EMPTY){T[i]=n===0?SAND:WATER;H[i]=hue&255;G[i]=rnd()*256}}}
  pen.lx=pen.x;pen.ly=pen.y;hue+=dt*S.layers*1.1;fresh=true;still=0}
const P=glsl(gl,FULL,`uniform vec2 res;uniform float phi,m,deep,op;uniform int bm;uniform vec3 pal[5];uniform sampler2D g;${VIEW}${BLEND}out vec4 o;
 const float S=${(R0/C).toFixed(6)},R=${R0.toFixed(2)},W=.972;
 vec3 hue(float t){t=fract(t)*5.;int i=int(t);return mix(pal[i],pal[(i+1)%5],smoothstep(.15,.85,fract(t)));}
 int kind(ivec2 c,out vec4 d){vec2 q=vec2(c-${C});float l=length(q)*S;d=vec4(0);if(l>W)return 0;if(l>=R-.008)return 4;d=texelFetch(g,c,0);return int(d.r*255.+.5);}
 vec4 mat_(int k,vec4 d,vec2 q){ // color of a cell; q is the place in the drum, -1..1
  if(k==4){float a=atan(q.y,q.x),r=length(q),n=smoothstep(.10,.07,abs(fract(a/.5235988+.5)-.5)*.5235988*r*3.);vec3 c=mix(pal[0],vec3(1),.25)*(.42+.55*sin((r-R)/(W-R)*3.1416));return vec4(mix(c,c*.45,n),1.);}
  float n=d.b;if(k==1){vec3 c=hue(d.g)*(.80+.34*n);if(bm>0){vec3 b=hue(length(q)*.45+atan(q.y,q.x)*.159);c=clamp(blend(bm,b,c),0.,1.);}return vec4(c,op);}
  if(k==2)return vec4(mix(vec3(.25,.62,.95),pal[2],.35)*(.92+.12*n),.62*op);return vec4(vec3(.44,.45,.50)*(.82+.25*n),1.);}
 vec4 flat_(vec2 p){float c=cos(phi),s=sin(phi);p=vec2(p.x*c+p.y*s,-p.x*s+p.y*c);float r=length(p);if(r>W)return vec4(0);if(r>R)return vec4(mat_(4,vec4(0),p).rgb,1.)*smoothstep(W,W-.008,r);vec4 d;int k=kind(ivec2(floor(p/S+.5))+${C},d);if(k==4)k=0;vec4 a=k==0?vec4(1,1,1,.05):mat_(k,d,p);return vec4(a.rgb*a.a,a.a);}
 vec4 solid(vec2 z){vec3 ro=vec3(0,0,4)*Rv,rd=normalize(vec3(z*.25,-1)*Rv);float c=cos(phi),s=sin(phi);mat2 M=mat2(c,-s,s,c);ro.xy=M*ro.xy;rd.xy=M*rd.xy;if(abs(rd.z)<1e-4)rd.z=1e-4;vec3 L=vec3(-.45,.65,.7)*Rv;L.xy=M*L.xy;L=normalize(L);
  float z1=(-deep-ro.z)/rd.z,z2=(deep-ro.z)/rd.z,tn=min(z1,z2),tf=max(z1,z2);float a=dot(rd.xy,rd.xy),b=dot(ro.xy,rd.xy),h=b*b-a*(dot(ro.xy,ro.xy)-W*W);if(h<0.)return vec4(0);float e=sqrt(h),c1=(-b-e)/max(a,1e-7),c2=(-b+e)/max(a,1e-7);vec3 n=vec3(0,0,-sign(rd.z));if(c1>tn){tn=c1;n=vec3(normalize(ro.xy+rd.xy*c1),0);}tf=min(tf,c2);if(tn>=tf)return vec4(0);
  float t=tn+1e-4;vec2 p=(ro.xy+rd.xy*t)/S+.5;ivec2 i=ivec2(floor(p)),st=ivec2(sign(rd.xy));vec2 iv=S/max(abs(rd.xy),1e-6),nx=(mix(p-floor(p),1.-(p-floor(p)),step(0.,rd.xy)))*iv;vec4 acc=vec4(0);bool glass=n.z!=0.&&length(ro.xy+rd.xy*tn)<R;float tt=0.;bool wet=false;
  for(int q=0;q<300;q++){vec4 d;int k=kind(i+${C},d);if(k==1||k==3||k==4||(k==2&&!wet)){vec2 w=vec2(i)*S;vec3 x=ro+rd*(t+tt);if(k==4&&abs(n.z)<.5){vec2 e=normalize(x.xy);n=vec3(length(x.xy)>(R+W)*.5?e:-e,0);}vec4 m=mat_(k,d,k==4&&abs(n.z)<.5?normalize(x.xy)*(R+W)*.5:k==4?x.xy:w);float l=max(dot(n,L),0.);vec3 v=m.rgb*(.58+.52*l);if(k==4)v+=pow(max(dot(reflect(rd,n),L),0.),20.)*.35;float A=m.a*(1.-acc.a);acc+=vec4(min(v,1.)*A,A);if(k==2)wet=true;if(acc.a>.97)break;}else if(k==0)wet=false;
   if(nx.x<nx.y){tt=nx.x;nx.x+=iv.x;i.x+=st.x;n=vec3(-float(st.x),0,0);}else{tt=nx.y;nx.y+=iv.y;i.y+=st.y;n=vec3(0,-float(st.y),0);}if(t+tt>tf)break;}
  if(glass){float f=.05+.25*pow(max(dot(reflect(rd,vec3(0,0,-sign(rd.z))),L),0.),12.);acc.rgb=acc.rgb*(1.-f*.4)+f*.55;acc.a=max(acc.a,f);}return acc;}
 void main(){vec4 s=vec4(0);for(int k=0;k<4;k++){vec2 z=(((floor(gl_FragCoord.xy)+vec2(k%2,k/2)*.5+.25)*2.-res)/min(res.x,res.y)-vw.xy)/vw.z;s+=m<.004?flat_(z):solid(z);}o=s/4.;}`);
const tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tx);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,N,N);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
const setTurn=()=>{phi=Math.atan2(Math.sin(phi),Math.cos(phi));S.turn=Math.round(phi*180/Math.PI);K.sync()};
K.frame=dt=>{if(pen&&pen.rim===undefined)pour(dt);
  if(home){phi*=Math.exp(-dt*7);still=0;if(Math.abs(phi)<.004){phi=0;home=false;K.save()}setTurn()}else if(om&&!pen){phi+=om*dt;om*=Math.exp(-dt*1.3);still=0;if(Math.abs(om)<.03){om=0;K.save()}setTurn()}
  if(still<14){let a=phi;if(shake>0){shake-=dt;a+=Math.PI+(rnd()-.5)*2.4}const n=dt>.03?6:4;let moved=0;for(let q=0;q<n;q++)moved+=step(-Math.sin(a),-Math.cos(a));if(moved)fresh=true;still=moved>3||shake>0?0:still+1}
  if(fresh){fresh=false;for(let i=0,j=0;i<T.length;i++,j+=4){img[j]=T[i];img[j+1]=H[i];img[j+2]=G[i];img[j+3]=255}gl.bindTexture(gl.TEXTURE_2D,tx);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,N,N,gl.RGBA,gl.UNSIGNED_BYTE,img)}
  const u=P.u;gl.viewport(0,0,cv.width,cv.height);gl.useProgram(P.p);gl.bindTexture(gl.TEXTURE_2D,tx);gl.uniform2f(u.res,cv.width,cv.height);gl.uniform1f(u.phi,phi);gl.uniform1f(u.m,K.V.m);gl.uniform1f(u.deep,Math.max(.01,K.V.m*S.deep/100*.42));gl.uniform1f(u.op,S.op/100);gl.uniform1i(u.bm,modeIndex(S.mode));gl.uniform3fv(u.pal,K.rgb.flat());setView(gl,u,K);gl.drawArrays(gl.TRIANGLES,0,3);
  return!!(pen||home||om||still<14)};
const on=p=>K.plane(p,K.V.m*S.deep/100*.42*Math.sign(K.V.R[8]||1)),spin=(a,b)=>{const d=Math.atan2(b.y,b.x)-Math.atan2(a.y,a.x);return Math.atan2(Math.sin(d),Math.cos(d))};
touch(K,{down(p){const w=on(p);om=0;home=false;if(!w)return;const r=Math.hypot(w.x,w.y);if(r>.86)pen={rim:w,log:[[0,p.t]],sum:0};else pen={x:w.x,y:w.y,lx:w.x,ly:w.y}},
  move(p){const w=on(p);if(!w||!pen)return;if(pen.rim===undefined){pen.x=w.x;pen.y=w.y;return}const d=spin(pen.rim,w);phi+=d;pen.sum+=d;pen.rim=w;pen.log.push([pen.sum,p.t]);while(pen.log.length>2&&p.t-pen.log[0][1]>90)pen.log.shift();still=0;setTurn()},
  up(u,v){if(pen?.rim!==undefined&&(u||v)){const a=pen.log[0],b=pen.log.at(-1),t=(b[1]-a[1])/1000;if(t>.01)om=lim((b[0]-a[0])/t,-9,9)}pen=null;K.save()},cancel(){pen=null}});
K.slide=dx=>{phi-=dx*1.6;om=0;home=false;still=0;setTurn();K.save()}; // right-drag tips the drum in 2D
K.random=()=>{phi=between(-.7,.7);om=0;setTurn();fill();if(Math.random()<.4)blob(C+between(-50,50),C+60,between(12,26),WATER)};K.reload=()=>{phi=S.turn*Math.PI/180;still=0;marks();K.sync();K.wake()};
fill();K.start();
