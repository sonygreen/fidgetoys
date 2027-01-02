// Soft blobs that merge where they meet. Each one is a point with a radius; the skin is where their pulls add up.
const MAX=12;let B=[],grab=null;
const K=kit('goo',{pal:'Sherbet',n:6,stick:50,size:50,d3:true},{hint:'Grab it, stretch it, let go.',hint3:'Pull it toward you too.',
  sliders:[['n','Blobs',1,MAX],['stick','Stickiness',0,100],['size','Size',15,100]],buttons:[['Splat',()=>B.forEach(b=>{const a=between(0,TAU),h=between(-1,1)*(S.d3?1:0),q=Math.sqrt(1-h*h),s=between(2.5,5);b.v=[q*Math.cos(a)*s,q*Math.sin(a)*s,h*s]})]]}),S=K.S;
const make=(i)=>({p:[between(-.35,.35),between(-.35,.35),between(-.3,.3)],v:[0,0,0],s:between(.7,1.25),w:0,wv:0,c:i%5});for(let i=0;i<MAX;i++)B.push(make(i));
const P=screenProg(`uniform vec4 b[${MAX}];uniform float cs[${MAX}],k;uniform int n;out vec4 o;
 float field(vec3 p,out vec3 g,out vec3 c){float s=0.;g=vec3(0);c=vec3(0);for(int i=0;i<n;i++){vec3 d=p-b[i].xyz;float l=length(d),w=exp(-max(l-b[i].w,-1.5)/k);s+=w;g+=w*d/max(l,1e-4);float cw=w*w;c+=vec3(0);}return -k*log(max(s,1e-20));}
 vec3 tint(vec3 p){vec3 c=vec3(0);float s=0.;for(int i=0;i<n;i++){float w=exp(-max(length(p-b[i].xyz)-b[i].w,-1.5)/(k*.8+.02));c+=w*pal[int(cs[i])];s+=w;}return c/max(s,1e-20);}
 void main(){vec2 z=((gl_FragCoord.xy*2.-res)/min(res.x,res.y)-vw.xy)/vw.z;float px=2./min(res.x,res.y)/vw.z;o=vec4(0);vec3 g,c;
  if(m<.01){float d=field(vec3(z,0),g,c);if(d>px)return;vec3 t=tint(vec3(z,0));float e=clamp(-d/.16,0.,1.);vec2 q=normalize(g.xy+1e-5)*(1.-e);vec3 N=vec3(q,sqrt(max(0.,1.-dot(q,q))));t=mx(pal[4],t);c=mix(t*.72,t,smoothstep(0.,.25,e));float h=max(dot(N,normalize(vec3(-.5,.7,.5))),0.);c=mix(c,vec3(1),smoothstep(.975,.99,h)*.75);o=vec4(c,1.)*smoothstep(px,-px,d)*op;return;}
  vec3 ro=vec3(0,0,4)*Rv,rd=normalize(vec3(z*.25,-1)*Rv);float t=2.2;bool hit=false;float near=9.;for(int i=0;i<72;i++){float d=field(ro+rd*t,g,c);near=min(near,d/(px*t*.25*1.6));if(d<.0015){hit=true;break;}t+=d*.95;if(t>6.)break;}
  if(!hit&&near>1.)return;vec3 p=ro+rd*t;vec3 N=Rv*normalize(g),a=mx(pal[4],tint(p));vec3 L=normalize(vec3(-.45,.75,.55));float df=dot(N,L)*.5+.5,fr=pow(1.-max(N.z,0.),3.);float thin=clamp(field(p-normalize(g)*.18,g,c)/-.18,0.,1.);
  c=a*(.30+.78*df*df)+a*a*.28*(1.-thin)+mix(pal[2],vec3(1),.5)*fr*.38;vec3 R=reflect(vec3(0,0,-1),N);c+=smoothstep(.955,.985,dot(R,L))*.85+smoothstep(.80,.98,dot(R,normalize(vec3(.7,.1,.5))))*.12;c+=.16*smoothstep(.1,.9,R.y)*a;o=vec4(min(c,1.),1.)*(hit?1.:clamp(1.-near,0.,1.))*op;}`);
K.frame=dt=>{const n=S.n,D=S.d3?1:0,base=(.13+S.size/100*.26)*Math.pow(6/Math.max(n,2),.33),st=S.stick/100;let busy=!!grab;const R=i=>base*B[i].s*(1+B[i].w),sub=2,h=Math.min(dt,.033)/sub;
  for(let q=0;q<sub;q++){for(let i=0;i<n;i++){const a=B[i],f=[-a.p[0]*.5,-a.p[1]*.5,-a.p[2]*(D?.5:14)];for(let j=0;j<n;j++){if(i===j)continue;const b=B[j],d=[0,1,2].map(k=>b.p[k]-a.p[k]),l=Math.hypot(...d)||1e-3,rest=(R(i)+R(j))*.78,x=l-rest;let F=x<0?x*34:x<.9?x*(3+st*13)*Math.exp(-x*2.2):0;for(let k=0;k<3;k++){f[k]+=d[k]/l*F;if(x<.35)f[k]+=(b.v[k]-a.v[k])*(.5+st*1.8)}}
      if(grab&&grab.i===i)for(let k=0;k<3;k++)f[k]+=(grab.to[k]-a.p[k])*260-a.v[k]*24;a.f=f}
    for(let i=0;i<n;i++){const a=B[i],c=Math.exp(-h*1.5);for(let k=0;k<3;k++){a.v[k]=lim((a.v[k]+a.f[k]*h)*c,-9,9);a.p[k]+=a.v[k]*h;const W=k===0?Math.max(1,K.W/K.H)*1.05:k===1?Math.max(1,K.H/K.W)*1.05:1.1;if(Math.abs(a.p[k])>W){a.p[k]=Math.sign(a.p[k])*W;a.v[k]*=-.6}}a.wv+=(-a.w*190-a.wv*6)*h;a.w=lim(a.w+a.wv*h,-.4,.4)}}
  for(let i=0;i<n;i++)if(Math.hypot(...B[i].v)>.012||Math.abs(B[i].wv)>.01||Math.abs(B[i].w)>.002)busy=true;
  const u=new Float32Array(MAX*4),cs=new Float32Array(MAX);B.forEach((b,i)=>{u.set([b.p[0],b.p[1],b.p[2]*(K.V.m),i<n?R(i):0],i*4);cs[i]=b.c});clear();use(P,{b:{v4:u},n:{i:n},k:.03+st*.085});gl.uniform1fv(P.u.cs,cs);gl.disable(gl.BLEND);quad();return busy};
const depthOf=b=>{const r=K.V.R;return r[6]*b.p[0]+r[7]*b.p[1]+r[8]*b.p[2]};
touch(K,{down(p){let best=null,bd=9;for(let i=0;i<S.n;i++){const b=B[i],s=K.proj(b.p[0],b.p[1],b.p[2]*K.V.m),d=Math.hypot(s.x-p.x,s.y-p.y)-(S.d3?s.d*.12:0);if(d<bd){bd=d;best=i}}if(bd>.6)return;const d=S.d3?depthOf(B[best]):0,w=K.facing(p,d);grab={i:best,d,to:[w.x,w.y,S.d3?w.z:0],at:p.t,far:0};B[best].wv-=2.6},
  move(p,q){if(!grab)return;const w=K.facing(p,grab.d);grab.to=[lim(w.x,-2,2),lim(w.y,-2,2),S.d3?lim(w.z,-1,1):0];grab.far+=Math.hypot(p.x-q.x,p.y-q.y)},up(x,y){if(grab){const b=B[grab.i],v=S.d3?K.across(x,y):[x,y,0];if(x||y)b.v=v.map(a=>lim(a/K.V.z,-7,7));else if(grab.far<.03)B.forEach(o=>o.wv+=3.2)}grab=null},cancel(){grab=null}});
K.random=()=>{S.n=Math.round(between(2,MAX));S.stick=Math.round(between(15,95));S.size=Math.round(between(35,85));B.forEach((b,i)=>Object.assign(b,make(i),{v:[between(-2,2),between(-2,2),between(-2,2)]}))};K.onDim=()=>{grab=null};
K.start();
