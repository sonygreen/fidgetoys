// A round glass drum of sand. Every grain is a cell on a grid that falls toward whatever is currently down.
// 3D is a glass globe with its own block of grains, which fall, pile and slide in every direction.
const N=221,C=110,RIM=109.4,R0=.9,gl=cv.getContext('webgl2',{premultipliedAlpha:true,antialias:false});if(!gl){$('hint').textContent='This toy needs WebGL, which is switched off here.';throw Error('webgl')}
const T=new Uint8Array(N*N),H=new Uint8Array(N*N),G=new Uint8Array(N*N),img=new Uint8Array(N*N*4); // type, color position, grain
const EMPTY=0,SAND=1,WATER=2,STONE=3,WALL=4,DX=[1,1,0,-1,-1,-1,0,1],DY=[0,1,1,1,0,-1,-1,-1];
for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x;G[i]=Math.random()*256;if(Math.hypot(x-C,y-C)>RIM-1)T[i]=WALL}
let phi=0,om=0,hue=0,still=99,shake=0,pen=null,fresh=true,steps=0;
const K=kit('sand',{pal:'Sunset',brush:0,size:35,flow:55,layers:45,turn:0,deep:50},{hint:'Hold to pour. Drag the rim to tip it.',hint3:'Then pour at any angle.',
  sliders:[['size','Brush',5,100],['flow','Flow',5,100],['layers','Layers',0,100],['turn','Tip',-180,180,v=>v+'°',(v)=>{phi=v*Math.PI/180;om=0;still=0},()=>!S.d3],['deep','Pen depth',5,95,v=>v===50?'Middle':v>50?'Near '+(v-50)*2:'Far '+(50-v)*2,null,()=>S.d3]],
  buttons:[['Shake',()=>{shake=.45;still=0}],['Level',()=>{om=0;home=true;still=0}],['Empty',()=>{if(S.d3){enter();for(let i=0;i<V3.length;i++)if((V3[i]&7)!==WALL)V3[i]=0;fresh3=soiled=true;return}for(let i=0;i<T.length;i++)if(T[i]!==WALL)T[i]=EMPTY;fresh=true}]]}),S=K.S;let home=false;phi=S.turn*Math.PI/180;S.brush=lim(S.brush|0,0,3);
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
  pen.lx=pen.x;pen.ly=pen.y;hue+=dt*S.layers*1.1;fresh=flatNew=true;still=0}
// ---- The globe: M cells across. A cell holds its kind and grain in the low byte and its place in the palette in the high byte.
const M=88,MM=M*M,HALF=M/2,RV=HALF-1.5,R3=.93,V3=new Uint16Array(M*M*M),AW=new Uint8Array(M*M*M),NB=[];for(let z=-1;z<2;z++)for(let y=-1;y<2;y++)for(let x=-1;x<2;x++)if(x||y||z){const l=Math.hypot(x,y,z);NB.push({x:x/l,y:y/l,z:z/l,j:x+y*M+z*MM})}
let Q=[1,0,0,0,1,0,0,0,1],in3=false,soiled=false,fresh3=true,rest3=true,lastG=[9,9,9],made=false;const NBJ=NB.map(n=>n.j);
for(let z=0,i=0;z<M;z++)for(let y=0;y<M;y++)for(let x=0;x<M;x++,i++)if(Math.hypot(x+.5-HALF,y+.5-HALF,z+.5-HALF)>RV)V3[i]=WALL;
const into=p=>[Q[0]*p[0]+Q[3]*p[1]+Q[6]*p[2],Q[1]*p[0]+Q[4]*p[1]+Q[7]*p[2],Q[2]*p[0]+Q[5]*p[1]+Q[8]*p[2]],cellOf=v=>v/R3*RV+HALF; // world to globe, globe to cell
const roll=(n,d)=>{const c=Math.cos(d),s=Math.sin(d),t=1-c,[x,y,z]=n,A=[t*x*x+c,t*x*y-s*z,t*x*z+s*y,t*x*y+s*z,t*y*y+c,t*y*z-s*x,t*x*z-s*y,t*y*z+s*x,t*z*z+c];Q=[0,1,2].flatMap(i=>[0,1,2].map(j=>A[i*3]*Q[j]+A[i*3+1]*Q[3+j]+A[i*3+2]*Q[6+j]));tidy()};
function tidy(){let a=Q.slice(0,3),b=Q.slice(3,6);const N=v=>{const l=Math.hypot(...v)||1;return v.map(q=>q/l)};a=N(a);const d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2];b=N(b.map((q,i)=>q-d*a[i]));Q=[...a,...b,a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
function ball(cx,cy,cz,r,v){for(let z=Math.max(1,cz-r|0);z<=Math.min(M-2,cz+r+1);z++)for(let y=Math.max(1,cy-r|0);y<=Math.min(M-2,cy+r+1);y++)for(let x=Math.max(1,cx-r|0);x<=Math.min(M-2,cx+r+1);x++){const i=z*MM+y*M+x;if((V3[i]&7)!==WALL&&Math.hypot(x+.5-cx,y+.5-cy,z+.5-cz)<=r){V3[i]=v===EMPTY?0:v|(Math.random()*32<<3);stir(i)}}}
const stir=i=>{AW[i]=7;for(let k=0;k<26;k++)AW[i+NBJ[k]]=7};
// Only grains beside a gap can move, so after a tip only those are woken. Buried ones wake when a neighbor leaves.
function wakeAll(){for(let z=1;z<M-1;z++)for(let y=1;y<M-1;y++){let i=z*MM+y*M+1;for(let x=1;x<M-1;x++,i++){const t=V3[i]&7;if(t!==EMPTY&&t!==WATER)continue;for(const j of FACE){const u=V3[i+j]&7;if(u!==t&&(u===SAND||u===WATER)){stir(i);break}}}}}
const FACE=[1,-1,M,-M,MM,-MM];
// Switching to 3D turns the drum's picture into a globe of wavy layers. Switching back cuts a slice through the globe.
function enter(){if(in3)return;in3=true;Q=[1,0,0,0,1,0,0,0,1];if(made&&!flatNew){fresh3=true;return}made=true;flatNew=false;let rocks=0;const c=Math.cos(phi),s=Math.sin(phi);
  for(let z=0,i=0;z<M;z++)for(let y=0;y<M;y++)for(let x=0;x<M;x++,i++){if((V3[i]&7)===WALL)continue;const w=(z+.5-HALF)/RV,u=(x+.5-HALF)/RV+.12*Math.sin(w*3.2),v=(y+.5-HALF)/RV+.10*Math.sin(w*4.1+1),l=Math.max(1,Math.hypot(u,v)/.97),j=Math.round(C+(-u*s+v*c)/l*C)*N+Math.round(C+(u*c+v*s)/l*C);let t=T[j],h=H[j];if(t===STONE){t=SAND;rocks=1}if(t===WALL)t=EMPTY;V3[i]=t?t|(Math.random()*32<<3)|((h+w*22&255)<<8):0}
  if(rocks)for(let k=3;k--;){const a=between(0,TAU),r=between(.1,.6)*RV;ball(HALF+r*Math.cos(a),HALF+between(-.5,.1)*RV,HALF+r*Math.sin(a),between(3,6.5),STONE)}wakeAll();rest3=false;fresh3=true;soiled=false}
function leave(){if(!in3)return;in3=false;if(!soiled)return;soiled=false;flatNew=false;phi=0;om=0;S.turn=0;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x;if(T[i]===WALL)continue;const g=into([(x-C)/C*R3*.985,(y-C)/C*R3*.985,0]).map(v=>lim(cellOf(v)|0,0,M-1)),c=V3[g[2]*MM+g[1]*M+g[0]],t=c&7;T[i]=t===WALL?EMPTY:t;H[i]=c>>8}fresh=true;still=0;K.sync()}
let flatNew=false;const DA=NB.map(()=>0),SL=[];
function step3(g,all){ // g is down, in the globe's own directions. Only cells near a recent change are looked at.
  const ab=g.map(Math.abs),mx=Math.max(...ab),px=ab[0]/mx,py=ab[1]/mx,pz=ab[2]/mx,sx=Math.sign(g[0]),sy=Math.sign(g[1])*M,sz=Math.sign(g[2])*MM;SL.length=0;const side=[];NB.forEach(n=>{const d=n.x*g[0]+n.y*g[1]+n.z*g[2];if(d>.4)SL.push(n.j);else if(Math.abs(d)<.3)side.push(n.j)});
  const ax=ab[1]===mx?1:ab[2]===mx?2:0,st=[1,M,MM],a1=st[ax],a2=st[(ax+1)%3],a3=st[(ax+2)%3],up=g[ax]<0;let moved=0,awake=0;
  for(let a=1;a<M-1;a++){const A=(up?a:M-1-a)*a1,r2=rnd()<.5,r3=rnd()<.5;
    for(let b=1;b<M-1;b++){const B=A+(r2?b:M-1-b)*a2;
      for(let c=1;c<M-1;c++){const i=B+(r3?c:M-1-c)*a3;if(!AW[i])continue;const v=V3[i],t=v&7;if(t!==SAND&&t!==WATER){AW[i]=0;continue}
        let j=i+(rnd()<px?sx:0)+(rnd()<py?sy:0)+(rnd()<pz?sz:0),u=V3[j]&7,ok=u===EMPTY||(t===SAND&&u===WATER&&rnd()<.4);
        if(!ok){let k=rnd()*SL.length|0;for(let q=0;q<4&&!ok;q++){j=i+SL[(k+q*3)%SL.length];u=V3[j]&7;ok=u===EMPTY||(t===SAND&&u===WATER&&rnd()<.4)}}
        const dn=(px>.5?sx:0)+(py>.5?sy:0)+(pz>.5?sz:0);if(!ok&&t===SAND&&side.length){const d=side[rnd()*side.length|0];if(!(V3[i+d]&7)&&!(V3[i+d+dn]&7)){j=i+d;ok=true}else if(!(V3[i+d]&7)&&(V3[i+d+dn]&7)!==WALL&&!(V3[i+2*d]&7)&&!(V3[i+2*d+dn]&7)){j=i+2*d+dn;u=EMPTY;ok=true}} // keeps slopes gentle
        if(!ok&&t===WATER&&side.length){const d=side[rnd()*side.length|0];let w=i;for(let n=0;n<9;n++){w+=d;if((V3[w]&7)!==EMPTY)break;if((V3[w+dn]&7)===EMPTY){j=w;u=EMPTY;ok=true;break}}}
        if(ok){V3[i]=V3[j];V3[j]=v;moved++;awake++;stir(i);AW[j]=7}else{AW[i]--;awake++}}}}
  if(moved)fresh3=true;return awake}
function pour3(dt){const n=S.brush,r=1+S.size/100*M*.11,d=Math.hypot(pen.x-pen.lx,pen.y-pen.ly,pen.z-pen.lz)/R3*RV,k=Math.max(1,Math.ceil(d/Math.max(1,r*.6)));
  for(let q=1;q<=k;q++){const f=q/k,g=into([pen.lx+(pen.x-pen.lx)*f,pen.ly+(pen.y-pen.ly)*f,pen.lz+(pen.z-pen.lz)*f]).map(cellOf);if(n>=2){ball(...g,n===2?r*.75:r*1.15,n===2?STONE:EMPTY);continue}
    const m=4.2*r*r*r*(.01+S.flow/100*.16)/Math.sqrt(k);for(let z=0;z<m;z++){const h=rnd()*2-1,a=rnd()*TAU,l=Math.cbrt(rnd())*r,w=Math.sqrt(1-h*h)*l,x=g[0]+w*Math.cos(a)|0,y=g[1]+w*Math.sin(a)|0,e=g[2]+h*l|0;if(x<1||y<1||e<1||x>M-2||y>M-2||e>M-2)continue;const i=e*MM+y*M+x;if((V3[i]&7)===EMPTY){V3[i]=(n===0?SAND:WATER)|(rnd()*32<<3)|((hue&255)<<8);AW[i]=7}}}
  pen.lx=pen.x;pen.ly=pen.y;pen.lz=pen.z;hue+=dt*S.layers*1.1;fresh3=soiled=true;rest3=false}
// Where the pen is: on a sheet facing you, kept inside the glass. The eraser works on the first grain under it instead.
function place(p){const w=K.facing(p,(S.deep-50)/50*.85),l=Math.hypot(w.x,w.y,w.z),e=.86;if(l>e){w.x*=e/l;w.y*=e/l;w.z*=e/l}
  if(S.brush===3){const{o,d}=K.ray(p),n=Math.hypot(...d);for(let t=2.6;t<5.4;t+=.011){const q=[o[0]+d[0]/n*t,o[1]+d[1]/n*t,o[2]+d[2]/n*t];if(Math.hypot(...q)>R3*.985)continue;const g=into(q).map(v=>cellOf(v)|0),k=V3[g[2]*MM+g[1]*M+g[0]]&7;if(k&&k!==WALL)return{x:q[0],y:q[1],z:q[2]}}}return w}
let P3=null,t3;function draw3(){const R=K.V.R;if(!P3){P3=glsl(gl,FULL,`uniform vec2 res;uniform mat3 G;uniform vec3 L;uniform float op;uniform int bm,aa;uniform vec3 pal[5];uniform highp sampler3D g;${VIEW}${BLEND}out vec4 o;const float S=${(R3/RV).toFixed(7)},R=${R3.toFixed(3)};
 vec3 hue(float t){t=fract(t)*5.;int i=int(t);return mix(pal[i],pal[(i+1)%5],smoothstep(.15,.85,fract(t)));}
 int kind(ivec3 c,out vec2 d){d=texelFetch(g,c,0).rg*255.+.5;int k=int(d.x);d=vec2(float(k>>3)/31.,floor(d.y)/255.);k&=7;return k==4?0:k;}
 bool full(ivec3 c){vec2 d;int k=kind(c,d);return k==1||k==3;}
 float lit(vec3 p){vec3 iv=1./max(abs(L),1e-5);ivec3 i=ivec3(floor(p)),st=ivec3(sign(L));vec3 f=p-floor(p),nx=mix(f,1.-f,step(0.,L))*iv;for(int q=0;q<70;q++){if(nx.x<nx.y&&nx.x<nx.z){i.x+=st.x;nx.x+=iv.x;}else if(nx.y<nx.z){i.y+=st.y;nx.y+=iv.y;}else{i.z+=st.z;nx.z+=iv.z;}if(any(lessThan(i,ivec3(0)))||any(greaterThan(i,ivec3(${M-1}))))break;if(full(i))return mix(.35,1.,float(q)/70.);}return 1.;}
 vec4 see(vec2 z,float px){vec3 ro=G*vec3(0,0,4),rd=G*normalize(vec3(z*.25,-1));float b=dot(ro,rd),h=b*b-dot(ro,ro)+R*R;if(h<=0.)return vec4(0);h=sqrt(h);vec3 gn=(ro+rd*(-b-h))/R;float edge=smoothstep(0.,.05,h);
  vec3 p=(ro+rd*(-b-h+.0005))/S+${HALF.toFixed(1)},iv=1./max(abs(rd),1e-6),f=p-floor(p),nx=mix(f,1.-f,step(0.,rd))*iv,n=-rd;ivec3 i=ivec3(floor(p)),st=ivec3(sign(rd));float tt=0.,far=2.*h/S;vec4 acc=vec4(0);bool wet=false;
  for(int q=0;q<${3*M};q++){vec2 d;int k=kind(i,d);if(k==2&&!wet){wet=true;float A=.5*op;vec3 c=mix(vec3(.25,.62,.95),pal[2],.35)*(.75+.3*max(dot(n,L),0.));acc=vec4(c*A,A);}
   if(k==1||k==3){vec3 w=vec3(0);for(int e=0;e<27;e++){ivec3 v=ivec3(e%3,(e/3)%3,e/9)-1;if(full(i+v))w-=vec3(v);}float gw=length(w),ao=1.;vec3 N=normalize(mix(n,gw>.01?w/gw:n,.72));ao=clamp(gw/7.5,.45,1.);
    vec3 c;if(k==1){c=hue(d.y)*(.80+.34*d.x);if(bm>0){vec3 y=(vec3(i)-${HALF.toFixed(1)})*S;c=clamp(blend(bm,hue(length(y)*.45+atan(y.y,y.x)*.159),c),0.,1.);}}else c=vec3(.44,.45,.50)*(.82+.25*d.x);
    float l=max(dot(N,L),0.)*lit(vec3(i)+.5+N*1.1);c*=(.40+.72*l)*mix(.8,1.,ao);float A=(k==1?op:1.)*(1.-acc.a);acc+=vec4(min(c,1.)*A,A);if(acc.a>.97)break;}
   if(nx.x<nx.y&&nx.x<nx.z){tt=nx.x;nx.x+=iv.x;i.x+=st.x;n=vec3(-float(st.x),0,0);}else if(nx.y<nx.z){tt=nx.y;nx.y+=iv.y;i.y+=st.y;n=vec3(0,-float(st.y),0);}else{tt=nx.z;nx.z+=iv.z;i.z+=st.z;n=vec3(0,0,-float(st.z));}if(tt>far)break;}
  float fr=pow(1.-max(-dot(gn,rd),0.),3.5),sp=pow(max(dot(reflect(rd,gn),L),0.),60.);float a=.03+.75*fr;acc=vec4(acc.rgb*(1.-a)+mix(pal[0],vec3(1),.45)*a*(.55+.45*gn.y*.5+.2),max(acc.a,0.)*(1.-a)+a);acc+=vec4(vec3(sp*.55),sp*.55)*(1.-.5*acc.a);return min(acc,1.)*edge;}
 void main(){float m=min(res.x,res.y);o=vec4(0);for(int k=0;k<aa;k++){vec2 j=aa==1?vec2(.5):vec2(k%2,k/2)*.5+.25;o+=see((((floor(gl_FragCoord.xy)+j)*2.-res)/m-vw.xy)/vw.z,2./m);}o/=float(aa);}`);
   t3=gl.createTexture();gl.bindTexture(gl.TEXTURE_3D,t3);gl.texStorage3D(gl.TEXTURE_3D,1,gl.RG8,M,M,M);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_3D,k,gl.NEAREST);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(gl.TEXTURE_3D,k,gl.CLAMP_TO_EDGE);fresh3=true}
  gl.bindTexture(gl.TEXTURE_3D,t3);if(fresh3){fresh3=false;gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texSubImage3D(gl.TEXTURE_3D,0,0,0,0,M,M,M,gl.RG,gl.UNSIGNED_BYTE,new Uint8Array(V3.buffer))}
  const u=P3.u,G=[];for(let i=0;i<3;i++)for(let j=0;j<3;j++)G.push(Q[i]*R[j*3]+Q[3+i]*R[j*3+1]+Q[6+i]*R[j*3+2]);const l=Math.hypot(.42,.8,.5);
  gl.viewport(0,0,cv.width,cv.height);gl.useProgram(P3.p);gl.uniform2f(u.res,cv.width,cv.height);gl.uniformMatrix3fv(u.G,true,G);gl.uniform3f(u.L,...into([-.42/l,.8/l,.5/l]));gl.uniform1f(u.op,S.op/100);gl.uniform1i(u.bm,modeIndex(S.mode));gl.uniform1i(u.aa,K.dpr<1.5&&!ease?4:1);gl.uniform3fv(u.pal,K.rgb.flat());setView(gl,u,K);gl.drawArrays(gl.TRIANGLES,0,3)}
let axis=[0,0,1],home3=0,late=0,ease=0; // a slower computer first loses the extra smoothing, then some sharpness
K.size=()=>{if(ease>1&&S.d3){K.dpr*=.6;cv.width=Math.round(K.W*K.dpr);cv.height=Math.round(K.H*K.dpr)}};
function frame3(dt){enter();late=dt>.038?late+1:Math.max(0,late-.5);if(late>12&&ease<2){late=0;if(++ease>1)K.size()}if(pen&&pen.rim===undefined)pour3(dt);
  if(home){home3+=dt;const k=1-Math.exp(-dt*7);Q=Q.map((v,i)=>v+((i%4?0:1)-v)*k);tidy();if(home3>1){Q=[1,0,0,0,1,0,0,0,1];home=false;home3=0}}else if(om&&!pen){roll(axis,om*dt);om*=Math.exp(-dt*1.3);if(Math.abs(om)<.03)om=0}
  let g=into([0,-1,0]);if(shake>0){shake-=dt;soiled=true;const a=rnd()*TAU,h=rnd()*2-1;g=into([Math.cos(a),h+.35,Math.sin(a)]);const l=Math.hypot(...g)||1;g=g.map(v=>v/l);wakeAll();rest3=false;lastG=[9,9,9]}
  else if(Math.hypot(g[0]-lastG[0],g[1]-lastG[1],g[2]-lastG[2])>.012){lastG=g;wakeAll();rest3=false}
  if(!rest3){const t0=performance.now();let a=0;for(let q=0;q<4;q++){a=step3(g);if(performance.now()-t0>7)break}if(!a)rest3=true}
  draw3();return!!(pen||home||om||shake>0||!rest3)}
const P=glsl(gl,FULL,`uniform vec2 res;uniform float phi,op;uniform int bm;uniform vec3 pal[5];uniform sampler2D g;${VIEW}${BLEND}out vec4 o;
 const float S=${(R0/C).toFixed(6)},R=${R0.toFixed(2)},W=.972;
 vec3 hue(float t){t=fract(t)*5.;int i=int(t);return mix(pal[i],pal[(i+1)%5],smoothstep(.15,.85,fract(t)));}
 int kind(ivec2 c,out vec4 d){vec2 q=vec2(c-${C});float l=length(q)*S;d=vec4(0);if(l>W)return 0;if(l>=R-.008)return 4;d=texelFetch(g,c,0);return int(d.r*255.+.5);}
 vec4 mat_(int k,vec4 d,vec2 q){ // color of a cell; q is the place in the drum, -1..1
  if(k==4){float a=atan(q.y,q.x),r=length(q),n=smoothstep(.10,.07,abs(fract(a/.5235988+.5)-.5)*.5235988*r*3.);vec3 c=mix(pal[0],vec3(1),.25)*(.42+.55*sin((r-R)/(W-R)*3.1416));return vec4(mix(c,c*.45,n),1.);}
  float n=d.b;if(k==1){vec3 c=hue(d.g)*(.80+.34*n);if(bm>0){vec3 b=hue(length(q)*.45+atan(q.y,q.x)*.159);c=clamp(blend(bm,b,c),0.,1.);}return vec4(c,op);}
  if(k==2)return vec4(mix(vec3(.25,.62,.95),pal[2],.35)*(.92+.12*n),.62*op);return vec4(vec3(.44,.45,.50)*(.82+.25*n),1.);}
 vec4 flat_(vec2 p){float c=cos(phi),s=sin(phi);p=vec2(p.x*c+p.y*s,-p.x*s+p.y*c);float r=length(p);if(r>W)return vec4(0);if(r>R)return vec4(mat_(4,vec4(0),p).rgb,1.)*smoothstep(W,W-.008,r);vec4 d;int k=kind(ivec2(floor(p/S+.5))+${C},d);if(k==4)k=0;vec4 a=k==0?vec4(1,1,1,.05):mat_(k,d,p);return vec4(a.rgb*a.a,a.a);}
 void main(){vec4 s=vec4(0);for(int k=0;k<4;k++){vec2 z=(((floor(gl_FragCoord.xy)+vec2(k%2,k/2)*.5+.25)*2.-res)/min(res.x,res.y)-vw.xy)/vw.z;s+=flat_(z);}o=s/4.;}`);
const tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tx);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,N,N);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
const setTurn=()=>{phi=Math.atan2(Math.sin(phi),Math.cos(phi));S.turn=Math.round(phi*180/Math.PI);K.sync()};
K.frame=dt=>{if(S.d3)return frame3(dt);leave();if(pen&&pen.rim===undefined)pour(dt);
  if(home){phi*=Math.exp(-dt*7);still=0;if(Math.abs(phi)<.004){phi=0;home=false;K.save()}setTurn()}else if(om&&!pen){phi+=om*dt;om*=Math.exp(-dt*1.3);still=0;if(Math.abs(om)<.03){om=0;K.save()}setTurn()}
  if(still<14){let a=phi;if(shake>0){shake-=dt;a+=Math.PI+(rnd()-.5)*2.4}const n=dt>.03?6:4;let moved=0;for(let q=0;q<n;q++)moved+=step(-Math.sin(a),-Math.cos(a));if(moved)fresh=true;still=moved>3||shake>0?0:still+1}
  if(fresh){fresh=false;for(let i=0,j=0;i<T.length;i++,j+=4){img[j]=T[i];img[j+1]=H[i];img[j+2]=G[i];img[j+3]=255}gl.bindTexture(gl.TEXTURE_2D,tx);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,N,N,gl.RGBA,gl.UNSIGNED_BYTE,img)}
  const u=P.u;gl.viewport(0,0,cv.width,cv.height);gl.useProgram(P.p);gl.bindTexture(gl.TEXTURE_2D,tx);gl.uniform2f(u.res,cv.width,cv.height);gl.uniform1f(u.phi,phi);gl.uniform1f(u.op,S.op/100);gl.uniform1i(u.bm,modeIndex(S.mode));gl.uniform3fv(u.pal,K.rgb.flat());setView(gl,u,K);gl.drawArrays(gl.TRIANGLES,0,3);
  return!!(pen||home||om||still<14)};
const on=p=>S.d3?K.facing(p):K.plane(p),scr=p=>({x:(p.x-K.V.x)/K.V.z,y:(p.y-K.V.y)/K.V.z}),spin=(a,b)=>{const d=Math.atan2(b.y,b.x)-Math.atan2(a.y,a.x);return Math.atan2(Math.sin(d),Math.cos(d))};
touch(K,{down(p){om=0;home=false;if(S.d3){const c=scr(p);if(Math.hypot(c.x,c.y)>.9){axis=K.V.R.slice(6);pen={rim:c,log:[[0,p.t]],sum:0};return}const w=place(p);pen={...w,lx:w.x,ly:w.y,lz:w.z};return}const w=on(p);if(!w)return;const r=Math.hypot(w.x,w.y);if(r>.86)pen={rim:w,log:[[0,p.t]],sum:0};else pen={x:w.x,y:w.y,lx:w.x,ly:w.y}},
  move(p){if(!pen)return;if(S.d3){if(pen.rim===undefined){Object.assign(pen,place(p));return}const c=scr(p),d=spin(pen.rim,c);roll(axis,d);soiled=true;pen.sum+=d;pen.rim=c;pen.log.push([pen.sum,p.t]);while(pen.log.length>2&&p.t-pen.log[0][1]>90)pen.log.shift();return}const w=on(p);if(!w)return;if(pen.rim===undefined){pen.x=w.x;pen.y=w.y;return}const d=spin(pen.rim,w);phi+=d;pen.sum+=d;pen.rim=w;pen.log.push([pen.sum,p.t]);while(pen.log.length>2&&p.t-pen.log[0][1]>90)pen.log.shift();still=0;setTurn()},
  up(u,v){if(pen?.rim!==undefined&&(u||v)){const a=pen.log[0],b=pen.log.at(-1),t=(b[1]-a[1])/1000;if(t>.01)om=lim((b[0]-a[0])/t,-9,9)}pen=null;K.save()},cancel(){pen=null}});
K.slide=dx=>{phi-=dx*1.6;om=0;home=false;still=0;setTurn();K.save()}; // right-drag tips the drum in 2D
K.onDim=()=>{pen=null;om=0;home=false};
K.random=()=>{leave();soiled=false;in3=false;flatNew=true;phi=between(-.7,.7);om=0;setTurn();fill();if(Math.random()<.4)blob(C+between(-50,50),C+60,between(12,26),WATER)};K.reload=()=>{phi=S.turn*Math.PI/180;still=0;marks();K.sync();K.wake()};
fill();K.start();
