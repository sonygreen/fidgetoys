// Each bloom sends out rings of petals. New rings cover old ones; petals in a ring meet halfway, like cells.
const gl=cv.getContext('webgl2',{premultipliedAlpha:true,antialias:false});if(!gl){$('hint').textContent='This toy needs WebGL, which is switched off here.';throw Error('webgl')}
const CAP=64,MAXP=16;let rings=[],src=null,E=0;
const K=kit('blooms',{pal:'Lagoon',size:60,petals:8,cup:55,near:0},{hint:'Press and hold to bloom. Drag to trail petals.',hint3:'New blooms face you.',
  sharp:1.7,sliders:[['size','Size',25,100],['petals','Petals',3,14],['cup','Cup',0,100,null,null,()=>S.d3],['near','Depth',-90,90,v=>v?(v>0?'Near ':'Far ')+Math.abs(v):'Middle',null,()=>S.d3]],onLook:()=>rings.forEach(tint),buttons:[['Clear',()=>{rings.forEach(r=>r.die=r.die||1e-3);src=null}]]}),S=K.S;
// Each bloom drifts through the palette, ring by ring.
function tint(r){const P=K.rgb,x=r.b.k*5+r.i*.27,a=P[Math.floor(x)%5],b=P[(Math.floor(x)+1)%5],f=x%1;r.col=a.map((v,i)=>v+(b[i]-v)*f*f*(3-2*f))}
function ring(b){const n=lim(S.petals+Math.round(Math.random()*2-1),3,MAXP-1),t0=Math.random()*TAU,r={b,i:b.i++,x:b.x,y:b.y,z:b.z,n:b.n,T:b.T,R:S.size/100*(.9+.2*Math.random()),v:Math.random(),die:0,p:Array.from({length:n},(_,j)=>({a:t0+(j+(Math.random()-.5)*.55)*TAU/n,d:.52+Math.random()*.16,r:.4+Math.random()*.13+.55/n,c:Math.random()}))};tint(r);rings.push(r);
  for(let k=0,x=rings.filter(q=>!q.die).length-CAP+6;k<rings.length&&x>0;k++)if(!rings[k].die){rings[k].die=1e-3;x--}while(rings.length>CAP)rings.shift()}
const bloom=(x,y,z=0,n=[0,0,1])=>({x,y,z,n,vz:0,T:0,i:0,next:0,k:Math.random(),vx:0,vy:0});
function grow(b,d){const to=b.T+d;while(to>=b.next){b.T=b.next;ring(b);b.next+=.36}b.T=to}
const P1=glsl(gl,`layout(location=0)in vec4 a;layout(location=1)in vec4 c;uniform vec2 asp;uniform vec3 vw;out vec2 q;flat out vec4 C;flat out float O;
 void main(){vec2 p=vec2(gl_VertexID%2,gl_VertexID/2)*2.-1.;q=p;C=c;O=a.w;gl_Position=vec4(((a.xy+p*a.z)*vw.z+vw.xy)/asp,0,1);}`,
`in vec2 q;flat in vec4 C;flat in float O;layout(location=0)out vec4 o;layout(location=1)out vec4 m;uniform sampler2D pd,pid;uniform int peel;
 void main(){if(peel>0&&O>texelFetch(pid,ivec2(gl_FragCoord.xy),0).r*255.-.5)discard;float a=atan(q.y,q.x),d=length(q)*(1.+.025*sin(a*3.+C.a*40.)+.018*sin(a*5.+C.a*90.));if(d>1.)discard;gl_FragDepth=1.-(O+.95*(1.-d))/66.;
  vec3 c=C.rgb*mix(.80,1.06,d);c*=1.-.07*(1.-d)*(.5+.5*sin(a*23.+C.a*20.));
  c=mix(c,vec3(.97,1.,1.),smoothstep(.62,.985,d)*.42+smoothstep(.90,.985,d)*.5);o=vec4(c,1.);m=vec4(O/255.,C.a,d,1.);}`);
// In 3D each petal is a curved sheet. Young petals stand up, older ones lie down, as on a real flower.
const P3=glsl(gl,`layout(location=0)in vec4 a;layout(location=1)in vec4 c;layout(location=2)in vec4 e;layout(location=3)in vec4 f;uniform vec2 asp;uniform float cup;${VIEW}out vec2 q;out vec3 W;flat out vec4 C;flat out float O;
 void main(){int k=gl_VertexID/6,v=gl_VertexID%6;ivec2 g=ivec2(k%10,k/10)+ivec2(v==1||v==2||v==4?1:0,v==2||v==4||v==5?1:0);vec2 u=vec2(float(g.x)/5.-1.,float(g.y)/10.);q=u;C=c;O=a.w;
  float L=a.z,s=u.y,w=L*e.z*pow(max(sin(3.1416*pow(s*.985+.01,1.45)),0.),.5)*(.55+.45*s),t=e.y*(1.-.45*s*(1.-e.y/1.6)),r=L*(.04+s*cos(t)),h=L*s*sin(t)+u.x*u.x*w*.30-L*.05*s*s*s*(1.-u.x*u.x);
  vec3 N=normalize(f.yzw),A=normalize(abs(N.y)<.9?cross(vec3(0,1,0),N):cross(N,vec3(1,0,0))),p=vec3(vec2(cos(e.x),sin(e.x))*r+vec2(-sin(e.x),cos(e.x))*u.x*w,h+e.w);p=vec3(a.xy,f.x)+A*p.x+cross(N,A)*p.y+N*p.z;W=p;p=Rv*p;float z=max(.25,4.-p.z);gl_Position=vec4((p.xy*4.*vw.z+vw.xy*z)/asp,-p.z*.1*z,z);}`,
`in vec2 q;in vec3 W;flat in vec4 C;flat in float O;layout(location=0)out vec4 o;layout(location=1)out vec4 m;${VIEW}uniform sampler2D pd,pid;uniform int peel;
 void main(){if(peel>0&&gl_FragCoord.z<=texelFetch(pd,ivec2(gl_FragCoord.xy),0).r+4e-4)discard;vec3 n=normalize(cross(dFdx(W),dFdy(W)));n=Rv*n;if(n.z<0.)n=-n;float l=max(dot(n,normalize(vec3(-.45,.6,.75))),0.),ed=max(abs(q.x),smoothstep(.55,1.,q.y));
  vec3 c=C.rgb*(.60+.55*l)*mix(.60,1.12,q.y);c*=1.-.05*(.5+.5*sin(q.x*14.));c=mix(c,mix(C.rgb,vec3(1),.72),smoothstep(.80,1.,ed)*.55);o=vec4(c,1.);m=vec4(O/255.,C.a,1.,1.);}`);
const P2=glsl(gl,FULL,`uniform sampler2D c0,c1,c2,i0,i1,i2;uniform float s,op,soft;uniform int bm,layers;${BLEND}out vec4 o;
 vec4 lay(sampler2D im,sampler2D id){ivec2 p=ivec2(gl_FragCoord.xy),z=textureSize(id,0)-1;vec4 c=texelFetch(im,p,0),m=texelFetch(id,p,0);float e=0.,sh=0.;vec4 av=c;
  for(int i=0;i<4;i++){ivec2 d=ivec2(i==0?1:i==1?-1:0,i==2?1:i==3?-1:0);vec4 n=texelFetch(id,clamp(p+d,ivec2(0),z),0);av+=texelFetch(im,clamp(p+d,ivec2(0),z),0);e+=(abs(n.r-m.r)+abs(n.g-m.g)>.002)?1.:0.;}
  for(int i=0;i<16;i++){float a=float(i)*2.4,r=(1.+float(i)*.55)*s;vec4 n=texelFetch(id,clamp(p+ivec2(vec2(cos(a),sin(a))*r),ivec2(0),z),0);if(n.a>.5&&n.r>m.r+.002)sh+=1.;}
  if(e>0.){c=av/5.;c.rgb*=mix(.62,.9,soft);}c.rgb*=1.-mix(.62,.4,soft)*smoothstep(0.,9.,sh);if(m.a<.5)c=max(c,vec4(0,0,0,.5*smoothstep(0.,9.,sh)));return c;}
 vec4 over(vec4 d,vec4 t){float k=t.a*op;vec3 a=d.a>.001?d.rgb/d.a:vec3(0),b=t.a>.001?t.rgb/t.a:vec3(0),x=mix(b,clamp(blend(bm,a,b),0.,1.),d.a);return vec4(a*d.a*(1.-k)+x*k,k+d.a*(1.-k));}
 void main(){if(layers<2){o=lay(c0,i0);return;}o=over(over(over(vec4(0),lay(c2,i2)),lay(c1,i1)),lay(c0,i0));}`);
const buf=new Float32Array(CAP*MAXP*16),vb=gl.createBuffer(),va=gl.createVertexArray(),nil=gl.createVertexArray();gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,buf.byteLength,gl.DYNAMIC_DRAW);for(const i of[0,1,2,3]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,64,i*16);gl.vertexAttribDivisor(i,1)}
let L=[];
K.size=()=>{L.forEach(l=>{l.t.forEach(t=>gl.deleteTexture(t));gl.deleteFramebuffer(l.f)});L=[0,1,2].map(()=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);
  const t=[gl.RGBA8,gl.RGBA8,gl.DEPTH_COMPONENT24].map((q,i)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,q,cv.width,cv.height);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.framebufferTexture2D(gl.FRAMEBUFFER,i<2?gl.COLOR_ATTACHMENT0+i:gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t,0);return t});
  gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);return{f,t}})};
const bind=(n,t)=>{gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,t)};
K.frame=dt=>{let busy=false;
  if(src){if(src.held)E+=(1-E)*(1-Math.exp(-dt*9));else{E*=Math.exp(-dt*(calm?5:1.5));src.x=lim(src.x+src.vx*dt,-3,3);src.y=lim(src.y+src.vy*dt,-3,3);src.z=lim(src.z+src.vz*dt,-2,2);const f=Math.exp(-dt*2);src.vz*=f;src.vx*=f;src.vy*=f;if(E<.03){src=null;E=0}}
    if(src){grow(src,E*dt*2.1);busy=true}}
  for(const r of rings)if(r.die){r.die+=dt*2.2;busy=true}rings=rings.filter(r=>r.die<1);
  const D=S.d3;let n=0;rings.forEach((r,o)=>{const age=r.b.T-r.T,R=r.R*(1-Math.exp(-.3*(age+.12)))*(1-r.die),young=Math.exp(-age*.5);
    const put=(x,y,s,c,a=0,psi=0,w=0)=>{const k=.86+(c-.5)*.34+(r.v-.5)*.2,t=.22*young+.05,col=r.col.map(v=>lim(v*k*(1-t)+t,0,1));buf.set([x,y,s,o+1,...col,c*.98+.01,a,psi,w,r.b.k*.12,r.z,...r.n],n++*16)};
    if(D){const psi=.08+S.cup/100*1.5*Math.exp(-age*.26);r.p.forEach((p,j)=>put(r.x,r.y,R*(.9+p.d*.3),p.c,p.a,psi+(j%2)*.09,.86*Math.min(1,5.4/r.p.length)*(.85+p.r*.3)))}
    else{put(r.x,r.y,R*.6,r.v);for(const p of r.p)put(r.x+Math.cos(p.a)*p.d*R,r.y+Math.sin(p.a)*p.d*R,p.r*R,p.c)}});
  const P=D?P3:P1,op=S.op/100,layers=S.mode==='Normal'&&op===1?1:3;
  gl.useProgram(P.p);gl.uniform2f(P.u.asp,K.W/2/K.U,K.H/2/K.U);setView(gl,P.u,K);gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferSubData(gl.ARRAY_BUFFER,0,buf,0,n*16);gl.enable(gl.DEPTH_TEST);gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);if(P.u.pd)gl.uniform1i(P.u.pd,0);if(P.u.pid)gl.uniform1i(P.u.pid,1);
  for(let k=0;k<layers;k++){bind(0,k?L[k-1].t[2]:null);bind(1,k?L[k-1].t[1]:null);gl.bindFramebuffer(gl.FRAMEBUFFER,L[k].f);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1i(P.u.peel,k);if(n){if(D)gl.drawArraysInstanced(gl.TRIANGLES,0,600,n);else gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n)}}
  gl.disable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.useProgram(P2.p);gl.bindVertexArray(nil);const u=P2.u;for(let k=0;k<3;k++){bind(k,k<layers?L[k].t[0]:null);bind(k+3,k<layers?L[k].t[1]:null);gl.uniform1i(u['c'+k],k);gl.uniform1i(u['i'+k],k+3)}
  gl.uniform1f(u.s,K.dpr*.5);gl.uniform1f(u.op,op);gl.uniform1f(u.soft,D?1:0);gl.uniform1i(u.bm,modeIndex(S.mode));gl.uniform1i(u.layers,layers);gl.drawArrays(gl.TRIANGLES,0,3);for(let k=0;k<6;k++)bind(k,null);return busy};
const on=p=>{if(S.d3){const w=K.facing(p,S.near/100);return{x:lim(w.x,-3,3),y:lim(w.y,-3,3),z:lim(w.z,-2,2)}}const w=K.plane(p)||{x:0,y:0};return{x:lim(w.x,-4,4),y:lim(w.y,-4,4),z:0}};
touch(K,{down(p){p=on(p);src=bloom(p.x,p.y,p.z,S.d3?K.V.R.slice(6):[0,0,1]);src.held=true;E=.45;ring(src);src.next=.3},move(p){p=on(p);if(src){src.x=p.x;src.y=p.y;src.z=p.z}},up(x,y){if(src){src.held=false;E=Math.max(E,.75);[src.vx,src.vy,src.vz]=(S.d3?K.across(x,y):[x,y,0]).map(v=>lim(v/K.V.z,-4,4))}},cancel(){if(src){const b=src;src=null;E=0;rings=rings.filter(r=>r.b!==b)}}});
K.random=()=>{S.size=Math.round(between(35,95));S.petals=Math.round(between(3,14));S.cup=Math.round(between(10,95));src=null;rings=[];if(S.d3){for(let q=Math.round(between(3,8));q--;){const a=between(0,TAU),h=between(-1,1),c=Math.sqrt(1-h*h),n=[c*Math.cos(a),h,c*Math.sin(a)];grow(bloom(n[0]*.42,n[1]*.42,n[2]*.42,n),between(3,6))}return}for(let q=Math.round(between(1,5));q--;)grow(bloom(between(-.75,.75),between(-.7,.7)),between(3,6.5))};
for(const[x,y,t]of[[-.5,.42,5],[.55,-.5,4],[.05,-.02,6]])grow(bloom(x,y),t);
K.start();
