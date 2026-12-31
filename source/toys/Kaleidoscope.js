// Three mirrors meeting at a point turn a few sticks into a whole polyhedron.
// Folding a point across the three mirrors until it lands between them is the same as following the reflections.
const gl=cv.getContext('webgl2',{premultipliedAlpha:true,antialias:false});if(!gl){$('hint').textContent='This toy needs WebGL, which is switched off here.';throw Error('webgl')}
const SOLID={3:'Tetra',4:'Octa',5:'Icosa'};
let tex=null,hasPic=false,R=[1,0,0,0,1,0,0,0,1],wx=0,wy=0,held=false,fold=null;
const K=kit('kaleidoscope',{N:5,fold:14,nest:2,thick:42,pal:'Maple',d3:true,mir:true,q:[1,0,0,0,1,0,0,0,1]},{hint:'Drag to look around. Flick to spin it.',skip:['Hue','Saturation','Color','Luminosity','Overlay','Multiply','Darken','Color burn','Soft light'],orbit:(x,y)=>{rot(x*1.5,y*1.5);K.save()},
  sliders:[['fold','Fold',0,99],['nest','Nested',1,3],['thick','Sticks',10,100]],
  buttons:[[()=>SOLID[S.N],()=>S.N=S.N===5?3:S.N+1],[()=>S.mir?'Mirrors':'Bare',()=>S.mir=!S.mir],[()=>hasPic?'No photo':'Photo…',()=>{if(hasPic)hasPic=false;else pickPhoto(c=>{const k=Math.min(c.width,c.height),d=el('canvas',{width:512,height:512});d.getContext('2d').drawImage(c,(c.width-k)/2,(c.height-k)/2,k,k,0,0,512,512);if(tex)gl.deleteTexture(tex);tex=texture(gl,d);hasPic=true;S.mir=true;K.sync();K.wake()})}]]}),S=K.S;
if(!SOLID[S.N])S.N=5;K.random=()=>{S.N=anyOf([3,4,5,5]);S.fold=Math.random()*100|0;S.nest=anyOf([1,2,2,3]);S.thick=Math.round(between(15,90));S.mir=Math.random()<.75;rot(between(-2,2),between(-2,2))};K.recenter=()=>{S.q=[1,0,0,0,1,0,0,0,1];rot(.45,.3)};
const P=glsl(gl,FULL,`uniform vec2 res,ext;uniform mat3 R;uniform vec3 nc,v1,v2,cA,cB,cC,col[5];uniform int N,nest,bm,two;uniform float op;uniform float th,mir,pic;uniform sampler2D im;${VIEW}${BLEND}out vec4 o;
float fwidth_;int fc;vec3 fold(vec3 p){fc=0;for(int i=0;i<N;i++){if(p.x<0.){p.x=-p.x;fc++;}if(p.y<0.){p.y=-p.y;fc++;}float d=dot(p,nc);if(d<0.){p-=2.*d*nc;fc++;}}if(p.x<0.){p.x=-p.x;fc++;}if(p.y<0.){p.y=-p.y;fc++;}return p;}
float beam(vec3 q,vec3 v,vec3 m,float s){float a=dot(v,m);if(a<.012*s)return 9.;vec3 p=q-v;float h=clamp(-dot(p,m),0.,a);p+=m*h;vec3 r=normalize(v-m*a*.5);vec3 b=cross(r,m);
 vec3 d=max(vec3(abs(dot(p,b))-th*.085*s,abs(dot(p,r))-.022*s,abs(dot(p,m))),0.);return length(d)-.006*s;}
bool seam=true;int only=-1;float mat_;float map(vec3 p){vec3 q=fold(p);float d=9.,s=1.;for(int l=0;l<nest;l++){if(only>=0&&only!=l){s*=.62;continue;}vec3 v=(l%2==0?v1:v2)*s,x=vec3(1,0,0);float e=min(beam(q,v,x.xyy,s),min(beam(q,v,x.yxy,s),beam(q,v,nc,s)));if(e<d){d=e;mat_=float(l);}s*=.62;}
 if(mir>.5&&seam&&only<1){float j=9.;j=min(length(q-cA*clamp(dot(q,cA),0.,.8)),min(length(q-cB*clamp(dot(q,cB),0.,.8)),length(q-cC*clamp(dot(q,cC),0.,.8))))-.0035;if(j<d){d=j;mat_=5.;}}return d;}
float n3(vec3 p){return fract(sin(dot(floor(p),vec3(12.9,78.2,37.7)))*43758.5);}
vec3 room(vec3 f){vec2 u=f.xy/ext;if(pic>.5)return texture(im,vec2(u.x,1.-u.y)).rgb;
 vec3 c=mix(mix(vec3(.10,.12,.17),col[4],.3)*.7,mix(vec3(.45,.52,.58),col[4],.5),smoothstep(-.2,1.2,u.y+.35*sin(u.x*3.)));c=mix(c,col[3]*.9,smoothstep(.52,.50,length(u-vec2(.85,.12))));c=mix(c,vec3(.93,.95,.97),smoothstep(.03,.02,abs(u.x*.8+u.y-.72))*.7);return mix(c,vec3(.07,.10,.16),smoothstep(.25,.23,length(u-vec2(.2,.75))));}
// March to the nearest stick (or one nested layer at a time) and shade it. Alpha 0 means nothing there.
vec4 sticks(vec3 ro,vec3 rd,float B){float b=dot(ro,rd),h=b*b-dot(ro,ro)+B*B;if(h<0.)return vec4(0);float t=-b-sqrt(h),te=-b+sqrt(h);bool hit=false;
 for(int i=0;i<90;i++){float d=map(ro+rd*t);if(d<.0012){hit=true;break;}t+=d*.92;if(t>te)break;}if(!hit)return vec4(0);
 vec3 p=ro+rd*t;map(p);float m=mat_;int f=fc;vec2 e=vec2(.0015,-.0015);vec3 n=normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));if(m>4.)return vec4(vec3(.13,.15,.18),1.);
 vec3 L=R*normalize(vec3(-.5,.8,.75)),q=fold(p);vec3 a=m<.5?col[0]:m<1.5?col[1]:col[2];a*=.93+.1*n3(vec3(q.x*9.+q.y*70.,q.z*8.,m));seam=false;float nl=max(dot(n,L),0.),ao=clamp(map(p+n*.07)/.07,.25,1.);seam=true;
 vec3 c=a*(nl*.95+.34+.18*max(dot(n,-rd),0.))*mix(.6,1.,ao)+pow(max(dot(reflect(rd,n),L),0.),24.)*.16;c*=mix(1.,pow(.972,float(f)),mir);c*=mix(.62,1.,smoothstep(-1.,1.1,dot(p,R*vec3(0,0,1))));return vec4(clamp(c,0.,1.),1.);}
vec4 over(vec4 d,vec4 s){ // put s on top of d with the chosen blend mode
 float k=s.a*op;vec3 c=d.a>.001?d.rgb/d.a:vec3(0),x=mix(s.rgb,clamp(blend(bm,c,s.rgb),0.,1.),d.a);return vec4(c*d.a*(1.-k)+x*k,k+d.a*(1.-k));}
float arc(vec3 q,vec3 v,vec3 m){float a=dot(v,m);if(a<.012)return 9.;vec3 g=normalize(v-m*a),k=normalize(cross(v,g));return dot(q,m)<=a?abs(dot(q,k)):length(q-v);}
vec4 shot(vec2 z){float r=length(z);if(r>.985)return vec4(0);if(mir>.5&&r>.925){float k=(r-.925)/.06;return vec4(col[3]*(.62+.5*sin(k*3.1416))*(.85+.25*z.y),1.);}
 bool mix_=bm>0||op<1.;
 if(two>0){ // flat: the same reflections spread out on a plane
  vec2 u=z*1.45;vec3 q=fold(R*vec3(2.*u,1.-dot(u,u))/(1.+dot(u,u)));int f=fc;vec4 c=vec4(0);
  if(mir>.5){vec3 w=vec3(dot(q,cA)/dot(v1,cA),dot(q,cB)/dot(v1,cB),dot(q,cC)/dot(v1,cC));vec3 a=pic>.5?room(q):w.x>w.y&&w.x>w.z?col[3]:w.y>w.z?col[4]:mix(col[2],col[4],.5);c=vec4(a*(f%2==0?1.:.84)*(pic>.5?1.:.8),1.);}
  for(int l=0;l<nest;l++){vec3 v=l==0?v1:l==1?v2:normalize(v1+v2);float d=min(arc(q,v,vec3(1,0,0)),min(arc(q,v,vec3(0,1,0)),arc(q,v,nc))),t=th*(l==0?.105:l==1?.06:.034),px=fwidth_*(1.+dot(u,u));
   float k=1.-smoothstep(t-px,t+px,d);vec3 a=l==0?col[0]:l==1?col[1]:col[2];a*=mix(.55,1.,smoothstep(0.,.3,1.-d/max(t,1e-4)));c=over(c,vec4(a,k));}
  return c;}
 vec3 ro=R*vec3(0,0,3.3),rd=R*normalize(vec3(z*(mir>.5?.94:.98),-2.75));vec4 bg=vec4(0);
 vec4 s=vec4(0);if(!mix_){s=sticks(ro,rd,mir>.5?1.12:1.12);if(s.a>.5)return s;}
 if(mir>.5){vec3 p=ro-rd*dot(ro,rd),f=fold(normalize(p+rd*.55));float k=float(fc);vec3 g=room(f)*mix(.62,.9,pic)*pow(.955,k);g*=fc%2==0?1.:.86;g*=1.-.35*smoothstep(.5,.95,r);bg=vec4(mix_?min(g*1.7+.05,1.):g,1.);}
 if(mix_){for(int l=nest-1;l>=0;l--){only=l;bg=over(bg,sticks(ro,rd,l==0?1.12:l==1?.70:.44));}only=-1;}
 return bg;}
void main(){vec4 s=vec4(0);fwidth_=1.5/min(res.x,res.y)/vw.z;for(int i=0;i<4;i++){vec2 j=vec2(i%2,i/2)*.5+.25;s+=shot((((floor(gl_FragCoord.xy)+j)*2.-res)/min(res.x,res.y)-vw.xy)/vw.z);}o=s/4.;}`);
const nrm=a=>{const l=Math.hypot(...a);return a.map(x=>x/l)};
function rot(x,y){const a=Math.hypot(x,y);if(a<1e-7)return;const u=y/a,v=-x/a,c=Math.cos(a),s=Math.sin(a),k=1-c,M=[c+u*u*k,u*v*k,-v*s,u*v*k,c+v*v*k,u*s,v*s,-u*s,c]; // column order, turning the viewer
  const A=S.q,o=[];for(let i=0;i<3;i++)for(let j=0;j<3;j++)o[i*3+j]=A[j]*M[i*3]+A[3+j]*M[i*3+1]+A[6+j]*M[i*3+2];
  const X=nrm(o.slice(0,3)),y0=o.slice(3,6),d=X[0]*y0[0]+X[1]*y0[1]+X[2]*y0[2],Y=nrm(y0.map((q,i)=>q-d*X[i]));S.q=[...X,...Y,X[1]*Y[2]-X[2]*Y[1],X[2]*Y[0]-X[0]*Y[2],X[0]*Y[1]-X[1]*Y[0]]}
if(S.q.length!==9||!S.q.every(Number.isFinite)||S.q.join()==='1,0,0,0,1,0,0,0,1'){S.q=[1,0,0,0,1,0,0,0,1];rot(.45,.3)}
K.frame=dt=>{let busy=false;if(fold===null)fold=S.fold;if(Math.abs(S.fold-fold)>.05){fold+=(S.fold-fold)*(1-Math.exp(-dt*12));busy=true}else fold=S.fold;
  if(!held&&(wx||wy)){rot(wx*dt,wy*dt);const f=Math.exp(-dt*1.2);wx*=f;wy*=f;if(Math.hypot(wx,wy)<.015){wx=wy=0;K.save()}else busy=true}
  const c=Math.cos(Math.PI/S.N),s=Math.sqrt(.75-c*c),nc=[-.5,-c,s],A=[0,0,1],B=nrm([s,0,.5]),C=nrm([0,s,c]);
  // The Fold slider walks the corner of the shape around the space between the mirrors.
  const at=f=>{const T=[A,B,C],x=((f%1)+1)%1*3,i=Math.floor(x)%3,k=x%1,e=.10;return nrm([0,1,2].map(j=>T[i][j]*(1-k)+T[(i+1)%3][j]*k+e*(A[j]+B[j]+C[j])*Math.sin(Math.PI*k)))};
  const u=P.u;gl.viewport(0,0,cv.width,cv.height);gl.useProgram(P.p);gl.uniform2f(u.res,cv.width,cv.height);gl.uniform2f(u.ext,B[0],C[1]);gl.uniformMatrix3fv(u.R,false,S.q);
  gl.uniform3fv(u.nc,nc);gl.uniform3fv(u.v1,at(fold/100));gl.uniform3fv(u.v2,at(fold/100+.45));gl.uniform3fv(u.cA,A);gl.uniform3fv(u.cB,B);gl.uniform3fv(u.cC,C);gl.uniform3fv(u.col,K.rgb.flat());setView(gl,u,K);gl.uniform1i(u.bm,modeIndex(S.mode));gl.uniform1f(u.op,S.op/100);gl.uniform1i(u.two,S.d3?0:1);gl.uniform1i(u.N,S.N);gl.uniform1i(u.nest,S.nest);gl.uniform1f(u.th,S.thick/100*1.3);gl.uniform1f(u.mir,S.mir?1:0);gl.uniform1f(u.pic,hasPic?1:0);
  if(tex)gl.bindTexture(gl.TEXTURE_2D,tex);gl.drawArrays(gl.TRIANGLES,0,3);return busy};
touch(K,{cancel(){held=false},down(){held=true;wx=wy=0},move(p,q){rot((p.x-q.x)*1.5,(p.y-q.y)*1.5)},up(x,y){held=false;const k=Math.min(1,7/(Math.hypot(x,y)*1.5||1))*1.5;wx=x*k;wy=y*k;K.save()}});
K.start();
