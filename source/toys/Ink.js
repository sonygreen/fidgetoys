// Thick liquid you can stir. The flow is solved on a coarse grid; the ink rides on a finer one.
// 2D is a flat sheet of liquid. 3D is a ball of it: a second solver with real depth, stirred on whatever sheet faces you.
// Ink is stored as an amount of each palette color, so changing the palette recolors everything already there.
const gl=cv.getContext('webgl2',{premultipliedAlpha:true,antialias:false});if(!gl||!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'))){$('hint').textContent='This toy needs graphics features that are switched off here.';throw Error('no float targets')}
let E=0,idle=9,next=0,T=null,B=null,inB=false,soiled=false,stale=true,seenB='',slow=0,ax=1,ay=1,jobs=[],pen=null;
const K=kit('ink',{pal:'Aurora',thick:40,swirl:45,drop:40,fade:0,relief:55,near:0,water:false},{hint:'Drag to pour and stir. Tap for a drop.',hint3:'Then pour at any angle.',maxZoom:8,
  sliders:[['drop','Drop size',5,100],['thick','Thickness',0,100],['swirl','Swirl',0,100],['fade','Fade',0,100,v=>v||'Never',()=>idle=0],['relief','Density',0,100,null,null,()=>S.d3],['near','Pen depth',-90,90,v=>v?(v>0?'Near ':'Far ')+Math.abs(v):'Middle',null,()=>S.d3]],
  buttons:[[()=>S.water?'Stir only':'Ink',()=>S.water=!S.water],['Splash',()=>splash(6)],['Clear',()=>{jobs=[];wipe()}]]}),S=K.S;
const F=f=>glsl(gl,FULL,'uniform vec2 res,ax;uniform float dt;'+f),
 vecs=F(`uniform sampler2D v;uniform float drag;out vec4 o;void main(){vec2 u=gl_FragCoord.xy/res;vec2 w=texture(v,u-dt*texture(v,u).xy/(2.*ax)).xy*drag;vec2 e=smoothstep(vec2(0),4./res,u)*smoothstep(vec2(0),4./res,1.-u);o=vec4(w*e.x*e.y,0,1);}`),
 push=F(`uniform sampler2D v;uniform vec2 p,p2,f;uniform float r,burst;out vec4 o;void main(){vec2 u=gl_FragCoord.xy/res,d=(u*2.-1.)*ax-p,l=p2-p;d-=l*clamp(dot(d,l)/max(dot(l,l),1e-6),0.,1.);float k=exp(-dot(d,d)/(r*r));o=vec4(texture(v,u).xy+f*k+d/max(r,.01)*burst*k,0,1);}`),
 curl=F(`uniform sampler2D v;out vec4 o;void main(){ivec2 i=ivec2(gl_FragCoord.xy),m=ivec2(res)-1;\n#define V(X_,Y_) texelFetch(v,clamp(i+ivec2(X_,Y_),ivec2(0),m),0).xy\no=vec4((V(1,0).y-V(-1,0).y)-(V(0,1).x-V(0,-1).x),0,0,1)*.5;}`),
 spin=F(`uniform sampler2D v,c;uniform float k;out vec4 o;void main(){ivec2 i=ivec2(gl_FragCoord.xy),m=ivec2(res)-1;\n#define C(X_,Y_) texelFetch(c,clamp(i+ivec2(X_,Y_),ivec2(0),m),0).x\nvec2 g=vec2(abs(C(0,1))-abs(C(0,-1)),abs(C(-1,0))-abs(C(1,0)));g/=length(g)+1e-4;o=vec4(clamp(texelFetch(v,i,0).xy+g*C(0,0)*k*dt,vec2(-6),vec2(6)),0,1);}`),
 dive=F(`uniform sampler2D v;out vec4 o;void main(){ivec2 i=ivec2(gl_FragCoord.xy),m=ivec2(res)-1;\n#define V(X_,Y_) texelFetch(v,clamp(i+ivec2(X_,Y_),ivec2(0),m),0).xy\no=vec4(.5*(V(1,0).x-V(-1,0).x+V(0,1).y-V(0,-1).y),0,0,1);}`),
 press=F(`uniform sampler2D q,d;out vec4 o;void main(){ivec2 i=ivec2(gl_FragCoord.xy),m=ivec2(res)-1;\n#define Q(X_,Y_) texelFetch(q,clamp(i+ivec2(X_,Y_),ivec2(0),m),0).x\no=vec4((Q(1,0)+Q(-1,0)+Q(0,1)+Q(0,-1)-texelFetch(d,i,0).x)*.25,0,0,1);}`),
 calmv=F(`uniform sampler2D v,q;out vec4 o;void main(){ivec2 i=ivec2(gl_FragCoord.xy),m=ivec2(res)-1;\n#define Q(X_,Y_) texelFetch(q,clamp(i+ivec2(X_,Y_),ivec2(0),m),0).x\no=vec4(texelFetch(v,i,0).xy-.5*vec2(Q(1,0)-Q(-1,0),Q(0,1)-Q(0,-1)),0,1);}`),
 ride=F(`uniform sampler2D v,a,b;uniform float keep;layout(location=0)out vec4 o;layout(location=1)out vec4 q;void main(){vec2 u=gl_FragCoord.xy/res;u-=dt*texture(v,u).xy/(2.*ax);o=texture(a,u)*keep;q=texture(b,u)*keep;}`),
 dye=F(`uniform sampler2D a,b;uniform vec2 p,p2;uniform float r,amt;uniform int c;layout(location=0)out vec4 o;layout(location=1)out vec4 q;void main(){vec2 u=gl_FragCoord.xy/res,x=(u*2.-1.)*ax-p,l=p2-p;x-=l*clamp(dot(x,l)/max(dot(l,l),1e-6),0.,1.);float k=amt*(1.-smoothstep(.55,1.,length(x)/r));o=texture(a,u)*(1.-k);q=texture(b,u)*(1.-k);o+=vec4(c==0,c==1,c==2,c==3)*k*1.25;if(c==4)q.x+=k*1.25;}`);
const LOOK=`uniform sampler2D a,b;uniform vec3 pal[5];uniform float op;uniform int bm;${BLEND}
 float thick(vec2 u){return dot(texture(a,u),vec4(1))+texture(b,u).x;}
 vec4 mixed(vec4 w,float z){float d=dot(w,vec4(1))+z;if(d<.004)return vec4(0);float m[5]=float[5](w.x,w.y,w.z,w.w,z);vec3 c=vec3(0);for(int i=0;i<5;i++)c+=pal[i]*m[i]/d;if(bm>0)for(int i=0;i<5;i++)c=mix(c,clamp(blend(bm,c,pal[i]),0.,1.),min(1.,1.6*m[i]/d));return vec4(c,1.-exp(-d*3.2));}vec4 ink(vec2 u){return mixed(texture(a,u),texture(b,u).x);}`;
const show=glsl(gl,FULL,`uniform vec2 res,ax,cell;uniform vec3 vw;${LOOK}out vec4 o;void main(){vec2 p=((gl_FragCoord.xy*2.-res)/min(res.x,res.y)-vw.xy)/vw.z,u=p/ax*.5+.5;vec2 e=smoothstep(vec2(0),cell*2.,u)*smoothstep(vec2(0),cell*2.,1.-u);vec4 c=ink(u);
  vec2 g=vec2(thick(u+vec2(cell.x,0))-thick(u-vec2(cell.x,0)),thick(u+vec2(0,cell.y))-thick(u-vec2(0,cell.y)));vec3 n=normalize(vec3(-g*2.2,1.));float l=dot(n,normalize(vec3(-.5,.65,.8)));c.rgb*=.62+.55*l;c.rgb+=pow(max(l,0.),40.)*.22*smoothstep(.02,.2,length(g));c.a*=e.x*e.y;o=vec4(min(c.rgb,1.),1.)*c.a*op;}`);
const tex=(w,h,n=1)=>{const f=gl.createFramebuffer(),t=[];gl.bindFramebuffer(gl.FRAMEBUFFER,f);for(let i=0;i<n;i++){const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA16F,w,h);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,x,0);t.push(x)}
  gl.drawBuffers(t.map((_,i)=>gl.COLOR_ATTACHMENT0+i));gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);return{f,t,w,h}},two=(w,h,n)=>({r:tex(w,h,n),w:tex(w,h,n),swap(){[this.r,this.w]=[this.w,this.r]}});
const blank=o=>[o.r,o.w].forEach(x=>{gl.bindFramebuffer(gl.FRAMEBUFFER,x.f);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)});
const wipe=()=>{if(T)[T.v,T.d,T.q].forEach(blank);if(B)[B.v,B.d,B.q].forEach(blank);E=0;soiled=true};
function run(P,to,tx,u={}){gl.bindFramebuffer(gl.FRAMEBUFFER,to?to.f:null);gl.viewport(0,0,to?to.w:cv.width,to?to.h:cv.height);gl.useProgram(P.p);tx.forEach(([n,t],i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(P.u[n],i)});if(P.u.res)gl.uniform2f(P.u.res,to?to.w:cv.width,to?to.h:cv.height);if(P.u.nd&&B)gl.uniform2i(P.u.nd,B.n,B.tx);gl.uniform2f(P.u.ax,ax,ay);for(const k in u){const l=P.u[k];if(!l)continue;const v=u[k];if(k==='c'||k==='bm')gl.uniform1i(l,v);else if(k==='from')gl.uniform2i(l,v.n,v.tx);else if(Array.isArray(v))v.length===3?gl.uniform3f(l,...v):gl.uniform2f(l,...v);else gl.uniform1f(l,v)}gl.drawArrays(gl.TRIANGLES,0,3)}
// A resize keeps the picture: the old ink is stretched onto the new grid
K.size=()=>{ax=K.W/2/K.U;ay=K.H/2/K.U;const g=(m)=>[Math.round(m*Math.min(ax,3)),Math.round(m*Math.min(ay,3))],old=T,d=lim(Math.min(cv.width,cv.height),256,600);T={v:two(...g(120)),q:two(...g(120)),x:tex(...g(120)),c:tex(...g(120)),d:two(...g(d),2)};
  if(old){run(ride,T.d.w,[['v',T.v.r.t[0]],['a',old.d.r.t[0]],['b',old.d.r.t[1]]],{dt:0,keep:1});T.d.swap();for(const o of[old.v.r,old.v.w,old.q.r,old.q.w,old.x,old.c,old.d.r,old.d.w]){o.t.forEach(t=>gl.deleteTexture(t));gl.deleteFramebuffer(o.f)}}
  else{jobs=opening();for(let i=0;i<70;i++)flow(1/60)}};
const rad=()=>.03+S.drop/100*.24;
const opening=()=>[...Array(9)].map((_,i)=>{const a=i*2.4,r=.16+.075*i,k=i%2?1:-1;return{x:r*Math.cos(a),y:r*Math.sin(a),fx:-Math.sin(a)*2.6*k,fy:Math.cos(a)*2.6*k,c:i%5,r:.2,b:1.2}});
function splash(n){if(S.d3){for(let i=0;i<n;i++){const dir=()=>{const a=between(0,TAU),h=between(-1,1),q=Math.sqrt(1-h*h);return[q*Math.cos(a),q*Math.sin(a),h]},p=dir(),f=dir(),r=.72*Math.cbrt(Math.random()),s=between(1.5,4);jobs.push({p:p.map(v=>v*r),f:f.map(v=>v*s),c:S.water?-1:next++%5,r:rad()*between(.8,1.8),b:between(.5,2.5)})}K.wake();return}
  for(let i=0;i<n;i++){const a=between(0,TAU),s=between(1,3.5);jobs.push({x:between(-ax,ax)*.8,y:between(-ay,ay)*.8,fx:Math.cos(a)*s,fy:Math.sin(a)*s,c:S.water?-1:next++%5,r:rad()*between(.7,1.8),b:between(.5,2.5)})}K.wake()}
function add(j){const x2=j.x2??j.x,y2=j.y2??j.y;run(push,T.v.w,[['v',T.v.r.t[0]]],{p:[j.x,j.y],p2:[x2,y2],f:[j.fx||0,j.fy||0],r:j.r*1.25,burst:j.b||0});T.v.swap();if(j.c>=0){run(dye,T.d.w,[['a',T.d.r.t[0]],['b',T.d.r.t[1]]],{p:[j.x,j.y],p2:[x2,y2],r:j.r,amt:j.amt??.95,c:j.c});T.d.swap()}E=Math.max(E,1);idle=0}
function flow(dt){jobs.splice(0).forEach(add);const v=T.v,q=T.q,d=T.d,t=S.thick/100,loss=.35+t*t*7;E*=Math.exp(-loss*dt);const quiet=E<.25?Math.exp(-dt*3):1;
  run(curl,T.c,[['v',v.r.t[0]]]);run(spin,v.w,[['v',v.r.t[0]],['c',T.c.t[0]]],{k:S.swirl*.26*Math.min(1,E*1.5),dt});v.swap();
  run(dive,T.x,[['v',v.r.t[0]]]);for(let i=0;i<30;i++){run(press,q.w,[['q',q.r.t[0]],['d',T.x.t[0]]]);q.swap()}run(calmv,v.w,[['v',v.r.t[0]],['q',q.r.t[0]]]);v.swap();
  run(vecs,v.w,[['v',v.r.t[0]]],{dt,drag:Math.exp(-loss*dt)*quiet});v.swap();run(ride,d.w,[['v',v.r.t[0]],['a',d.r.t[0]],['b',d.r.t[1]]],{dt,keep:Math.exp(-dt*Math.pow(S.fade/100,2)*2.5)});d.swap()}
// ---- The ball. Its grids are cut into slices, laid side by side in one flat picture.
const NV=48,TV=8,VOL=`uniform ivec2 nd;const ivec2 nv=ivec2(${NV},${TV});
 vec4 at(sampler2D s,vec3 q,ivec2 n){float N=float(n.x);vec3 g=clamp(q*N,.5,N-.5);float z=g.z-.5,k=floor(z);int a=int(k),b=min(a+1,n.x-1);vec2 sz=vec2(textureSize(s,0));return mix(textureLod(s,(vec2(a%n.y,a/n.y)*N+g.xy)/sz,0.),textureLod(s,(vec2(b%n.y,b/n.y)*N+g.xy)/sz,0.),z-k);}
 ivec3 cell(ivec2 n){ivec2 p=ivec2(gl_FragCoord.xy),t=p/n.x;return ivec3(p-t*n.x,t.y*n.y+t.x);}
 vec4 one(sampler2D s,ivec3 c){c=clamp(c,ivec3(0),ivec3(nv.x-1));return texelFetch(s,ivec2(c.z%nv.y,c.z/nv.y)*nv.x+c.xy,0);}
 vec3 mid(ivec2 n){return(vec3(cell(n))+.5)/float(n.x);}
 float cap(vec3 x,vec3 l){x-=l*clamp(dot(x,l)/max(dot(l,l),1e-6),0.,1.);return length(x);}
 const ivec3 X=ivec3(1,0,0),Y=ivec3(0,1,0),Z=ivec3(0,0,1);`,G=f=>F(VOL+f);
let b3=null;const ball=()=>b3||(b3={
 push:G(`uniform sampler2D v;uniform vec3 p,p2,f;uniform float r,burst;out vec4 o;void main(){vec3 d=mid(nv)*2.-1.-p,l=p2-p;d-=l*clamp(dot(d,l)/max(dot(l,l),1e-6),0.,1.);float k=exp(-dot(d,d)/(r*r));o=vec4(one(v,cell(nv)).xyz+f*k+d/max(r,.01)*burst*k,1);}`),
 curl:G(`uniform sampler2D v;out vec4 o;void main(){ivec3 c=cell(nv);vec3 a=one(v,c+X).xyz-one(v,c-X).xyz,b=one(v,c+Y).xyz-one(v,c-Y).xyz,d=one(v,c+Z).xyz-one(v,c-Z).xyz;vec3 w=.5*vec3(b.z-d.y,d.x-a.z,a.y-b.x);o=vec4(w,length(w));}`),
 spin:G(`uniform sampler2D v,c;uniform float k;out vec4 o;void main(){ivec3 i=cell(nv);vec3 g=vec3(one(c,i+X).w-one(c,i-X).w,one(c,i+Y).w-one(c,i-Y).w,one(c,i+Z).w-one(c,i-Z).w);g/=length(g)+1e-4;o=vec4(clamp(one(v,i).xyz+cross(g,one(c,i).xyz)*k*dt,vec3(-6),vec3(6)),1);}`),
 dive:G(`uniform sampler2D v;out vec4 o;void main(){ivec3 c=cell(nv);o=vec4(.5*(one(v,c+X).x-one(v,c-X).x+one(v,c+Y).y-one(v,c-Y).y+one(v,c+Z).z-one(v,c-Z).z),0,0,1);}`),
 press:G(`uniform sampler2D q,d;out vec4 o;void main(){ivec3 c=cell(nv);o=vec4((one(q,c+X).x+one(q,c-X).x+one(q,c+Y).x+one(q,c-Y).x+one(q,c+Z).x+one(q,c-Z).x-one(d,c).x)/6.,0,0,1);}`),
 calmv:G(`uniform sampler2D v,q;out vec4 o;void main(){ivec3 c=cell(nv);o=vec4(one(v,c).xyz-.5*vec3(one(q,c+X).x-one(q,c-X).x,one(q,c+Y).x-one(q,c-Y).x,one(q,c+Z).x-one(q,c-Z).x),1);}`),
 vecs:G(`uniform sampler2D v;uniform float drag;out vec4 o;void main(){vec3 u=mid(nv);o=vec4(at(v,u-dt*.5*one(v,cell(nv)).xyz,nv).xyz*drag*smoothstep(.98,.80,length(u*2.-1.)),1);}`),
 ride:G(`uniform sampler2D v,a,b;uniform ivec2 from;uniform float keep;layout(location=0)out vec4 o;layout(location=1)out vec4 q;void main(){vec3 u=mid(nd);float e=keep*smoothstep(1.,.95,length(u*2.-1.));u-=dt*.5*at(v,u,nv).xyz;o=at(a,u,from)*e;q=at(b,u,from)*e;}`),
 dye:G(`uniform sampler2D a,b;uniform vec3 p,p2;uniform float r,amt;uniform int c;layout(location=0)out vec4 o;layout(location=1)out vec4 q;void main(){ivec2 i=ivec2(gl_FragCoord.xy);float k=amt*(1.-smoothstep(.5,1.,cap(mid(nd)*2.-1.-p,p2-p)/r));o=texelFetch(a,i,0)*(1.-k);q=texelFetch(b,i,0)*(1.-k);o+=vec4(c==0,c==1,c==2,c==3)*k*1.25;if(c==4)q.x+=k*1.25;}`),
 lift:G(`uniform sampler2D a,b;layout(location=0)out vec4 o;layout(location=1)out vec4 q;void main(){vec3 w=mid(nd)*2.-1.;float bow=.16*sin(w.x*3.)*cos(w.y*2.6),e=exp(-pow((w.z-bow)/.15,2.))*smoothstep(1.,.9,length(w));vec2 u=w.xy/ax*.5+.5;o=texture(a,u)*e;q=texture(b,u)*e;}`),
 drop:G(`uniform sampler2D a,b;layout(location=0)out vec4 o;layout(location=1)out vec4 q;void main(){vec2 w=(gl_FragCoord.xy/res*2.-1.)*ax;o=q=vec4(0);if(length(w)<1.)for(int i=0;i<48;i++){vec3 u=vec3(w*.5+.5,(float(i)+.5)/48.);o+=at(a,u,nd);q+=at(b,u,nd);}float d=dot(o,vec4(1))+q.x,k=d>.001?min(d*.16,1.3)/d:0.;o*=k;q*=k;}`),
 // color, then the way each spot faces and how much light reaches it
 bake:G(`uniform vec3 L;${LOOK}layout(location=0)out vec4 o;layout(location=1)out vec4 q;float D(vec3 u){return dot(at(a,u,nd),vec4(1))+at(b,u,nd).x;}
  void main(){ivec2 i=ivec2(gl_FragCoord.xy);vec4 w=texelFetch(a,i,0);float z=texelFetch(b,i,0).x;vec4 c=mixed(w,z);float d=dot(w,vec4(1))+z;o=vec4(c.rgb*d,d);q=vec4(0,0,0,1);if(d<.004)return;vec3 u=mid(nd);float e=1.6/float(nd.x);
   q.xyz=-vec3(D(u+vec3(e,0,0))-D(u-vec3(e,0,0)),D(u+vec3(0,e,0))-D(u-vec3(0,e,0)),D(u+vec3(0,0,e))-D(u-vec3(0,0,e)));float s=0.;for(int k=1;k<7;k++)s+=D(u+L*.028*float(k));q.w=exp(-s*.55);}`),
 march:G(`uniform sampler2D c,n;uniform vec3 L,tint;uniform vec2 asp;uniform float dens,op;${VIEW}out vec4 o;void main(){vec2 z=((gl_FragCoord.xy/res*2.-1.)*asp-vw.xy)/vw.z;vec3 ro=vec3(0,0,4)*Rv,rd=normalize(vec3(z*.25,-1)*Rv);float b=dot(ro,rd),h=b*b-dot(ro,ro)+1.;o=vec4(0);if(h<=0.)return;h=sqrt(h);
  float ds=min(.027,2.4/float(nd.x)),t=-b-h+ds*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec4 s=vec4(0);
  for(int i=0;i<110;i++){if(t>h-b||s.a>.985)break;vec3 u=(ro+rd*t)*.5+.5;vec4 k=at(c,u,nd);if(k.a>.012){vec4 m=at(n,u,nd);float g=length(m.xyz);vec3 N=g>1e-4?m.xyz/g:-rd;float f=smoothstep(.02,.35,g),l=mix(.75,max(dot(N,L),0.),f*.8),a=1.-exp(-k.a*dens*ds);
    vec3 x=k.rgb/k.a*(.34+.80*l*(.35+.65*m.w))+pow(max(dot(N,normalize(L-rd)),0.),36.)*.42*f*m.w;s+=vec4(min(x,1.)*a,a)*(1.-s.a);}t+=ds;}
  s*=op;float e=pow(1.-h,3.5)*.30*smoothstep(0.,.10,h);o=s+vec4(mix(tint,vec3(1),.55),1.)*e*(1.-s.a);}`),
 up:F(`uniform sampler2D a;out vec4 o;void main(){o=texture(a,gl_FragCoord.xy/res);}`)});
const cut=n=>({n,tx:n===128?16:n===96?12:8,ty:n===64?8:8}),atlas=(n,k)=>{const c=cut(n);return two(n*c.tx,n*c.ty,k)},toss=o=>[o.r||o,o.w].filter(x=>x?.t).forEach(x=>{x.t.forEach(t=>gl.deleteTexture(t));gl.deleteFramebuffer(x.f)});
function setB(n){const old=B,c=cut(n);B={...c,v:old?.v||two(NV*TV,NV*6),q:old?.q||two(NV*TV,NV*6),x:old?.x||tex(NV*TV,NV*6),c:old?.c||tex(NV*TV,NV*6),d:atlas(n,2),k:tex(n*c.tx,n*c.ty,2)};
  if(old){run(ball().ride,B.d.w,[['v',B.v.r.t[0]],['a',old.d.r.t[0]],['b',old.d.r.t[1]]],{dt:0,keep:1,from:old});B.d.swap();toss(old.d);toss(old.k)}stale=true}
// Going into 3D the flat picture becomes a wavy sheet in the ball. Coming back, the ball is pressed flat, if it was touched.
function cross(){const P=ball();if(S.d3){if(!B)setB(matchMedia('(pointer:coarse)').matches?96:128);[B.v,B.q].forEach(blank);run(P.lift,B.d.w,[['a',T.d.r.t[0]],['b',T.d.r.t[1]]]);B.d.swap();soiled=false;stale=true}
  else if(B&&soiled){[T.v,T.q].forEach(blank);run(P.drop,T.d.w,[['a',B.d.r.t[0]],['b',B.d.r.t[1]]]);T.d.swap()}jobs=[];E=0;inB=S.d3}
function add3(j){const P=ball(),p2=j.p2||j.p;run(P.push,B.v.w,[['v',B.v.r.t[0]]],{p:j.p,p2,f:j.f||[0,0,0],r:Math.max(.07,j.r*1.3),burst:j.b||0});B.v.swap();if(j.c>=0){run(P.dye,B.d.w,[['a',B.d.r.t[0]],['b',B.d.r.t[1]]],{p:j.p,p2,r:Math.max(j.r,2.4/B.n),amt:j.amt??.95,c:j.c});B.d.swap()}E=Math.max(E,1);idle=0;soiled=true}
function flow3(dt){const P=ball(),v=B.v,q=B.q,d=B.d,L=jobs.splice(0),M=[];
  for(const j of L){const l=M.at(-1);if(l&&l.line&&j.line&&l.line===j.line){l.p2=j.p2;l.f=j.f}else M.push(j)}M.forEach(add3); // one stroke piece per frame is enough
  const t=S.thick/100,loss=.35+t*t*7;E*=Math.exp(-loss*dt);const quiet=E<.25?Math.exp(-dt*3):1;
  run(P.curl,B.c,[['v',v.r.t[0]]]);run(P.spin,v.w,[['v',v.r.t[0]],['c',B.c.t[0]]],{k:S.swirl*.20*Math.min(1,E*1.5),dt});v.swap();
  run(P.dive,B.x,[['v',v.r.t[0]]]);for(let i=0;i<18;i++){run(P.press,q.w,[['q',q.r.t[0]],['d',B.x.t[0]]]);q.swap()}run(P.calmv,v.w,[['v',v.r.t[0]],['q',q.r.t[0]]]);v.swap();
  run(P.vecs,v.w,[['v',v.r.t[0]]],{dt,drag:Math.exp(-loss*dt)*quiet});v.swap();run(P.ride,d.w,[['v',v.r.t[0]],['a',d.r.t[0]],['b',d.r.t[1]]],{dt,keep:Math.exp(-dt*Math.pow(S.fade/100,2)*2.5),from:B});d.swap();stale=true}
let shot=null;
function draw3(){const P=ball(),V=K.V,R=V.R,l=[-.45,.62,.64],L=[R[0]*l[0]+R[3]*l[1]+R[6]*l[2],R[1]*l[0]+R[4]*l[1]+R[7]*l[2],R[2]*l[0]+R[5]*l[1]+R[8]*l[2]],pal=K.rgb;
  const now=[S.pal,S.mode,...L.map(v=>v.toFixed(3))].join();if(now!==seenB){seenB=now;stale=true}
  if(stale){stale=false;gl.useProgram(P.bake.p);gl.uniform3fv(P.bake.u.pal,pal.flat());run(P.bake,B.k,[['a',B.d.r.t[0]],['b',B.d.r.t[1]]],{L,bm:modeIndex(S.mode)})}
  const f=Math.min(1,460/Math.min(cv.width,cv.height)),w=Math.round(cv.width*f),h=Math.round(cv.height*f);if(!shot||shot.w!==w||shot.h!==h){if(shot)toss(shot);shot=tex(w,h)}
  gl.useProgram(P.march.p);setView(gl,P.march.u,K);run(P.march,shot,[['c',B.k.t[0]],['n',B.k.t[1]]],{L,tint:pal[0],asp:[ax,ay],dens:4+Math.pow(S.relief/100,2)*90,op:S.op/100});run(P.up,null,[['a',shot.t[0]]])}
K.frame=dt=>{gl.disable(gl.DEPTH_TEST);if(S.d3!==inB)cross();idle+=dt;
  if(pen?.on){E=Math.max(E,.6);if(!pen.moved&&!S.water)jobs.push(S.d3?{p:[pen.x,pen.y,pen.z],c:pen.c,r:rad()*.9,b:.35,amt:.5}:{x:pen.x,y:pen.y,c:pen.c,r:rad()*.9,b:.35,amt:.5})}
  const fading=S.fade&&idle<12/Math.pow(S.fade/100,1.4)&&idle<90,go=jobs.length||E>.02||fading;
  if(go){(S.d3?flow3:flow)(lim(dt||1/60,.004,.033));if(S.d3){slow=dt>.038?slow+1:Math.max(0,slow-.5);if(slow>25&&B.n>64){slow=0;setB(B.n===128?96:64)}}}else E=0; // a slower computer gets a coarser ball
  const V=K.V;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  if(S.d3)draw3();else{const u=show.u;gl.useProgram(show.p);[T.d.r.t[0],T.d.r.t[1]].forEach((t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(i?u.b:u.a,i)});gl.uniform2f(u.ax,ax,ay);gl.uniform2f(u.cell,1/T.d.r.w,1/T.d.r.h);gl.uniform3fv(u.pal,K.rgb.flat());gl.uniform1f(u.op,S.op/100);gl.uniform1i(u.bm,modeIndex(S.mode));setView(gl,u,K);gl.uniform2f(u.res,cv.width,cv.height);gl.drawArrays(gl.TRIANGLES,0,3)}
  if(pen)pen.moved=false;return!!(go||pen?.on)};
// In the ball, the pen moves on a sheet facing you, so turn the view and you pour in a new direction.
const spot=p=>{if(!S.d3)return K.plane(p);const w=K.facing(p,S.near/100),l=Math.hypot(w.x,w.y,w.z);if(l>.9){w.x*=.9/l;w.y*=.9/l;w.z*=.9/l}return w};let lines=0;
touch(K,{down(p){const w=spot(p);if(!w)return;pen={on:true,...w,c:S.water?-1:next++%5,moved:false,line:++lines};jobs.push(S.d3?{p:[w.x,w.y,w.z],c:pen.c,r:rad(),b:S.water?2:.7}:{x:w.x,y:w.y,c:pen.c,r:rad(),b:S.water?2.2:1.6})},
  move(p){const w=spot(p);if(!w||!pen)return;const dt=Math.max(.008,(p.t-pen.t)/1000),v=k=>lim((w[k]-pen[k])/dt,-7,7)*(S.d3?.4:.32);
    jobs.push(S.d3?{p:[pen.x,pen.y,pen.z],p2:[w.x,w.y,w.z],f:[v('x'),v('y'),v('z')],c:pen.c,r:rad()*.75,line:pen.line}:{x:pen.x,y:pen.y,x2:w.x,y2:w.y,fx:v('x'),fy:v('y'),c:pen.c,r:rad()*.75});Object.assign(pen,w,{moved:true})},up(){pen=null},cancel(){pen=null}});
K.onDim=()=>{pen=null};
K.random=()=>{S.thick=Math.random()*80|0;S.swirl=Math.random()*100|0;S.drop=between(20,75)|0;S.fade=0;S.relief=between(30,90)|0;jobs=[];if(S.d3!==inB)cross();wipe();const w=S.water;S.water=false;splash(between(7,16)|0);S.water=w};
main.style.cursor='crosshair';K.start();
