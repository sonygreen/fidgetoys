// A tiling of curved space, squeezed into a circle. Every tile is the same size in its own world; they only look smaller toward the rim.
const STYLE=['Flowers','Tiles','Swirl','Lace'];
const K=kit('infinity-disc',{pal:'Peacock',p:5,q:4,line:30,curl:45,style:0},{hint:'Drag to glide. Flick to keep going.',hint3:'Both halves of the ball go on forever.',
  sliders:[['p','Sides',3,9,null,()=>{last='p'}],['q','Meeting',3,9,null,()=>{last='q'}],['line','Lines',0,100],['curl','Curl',-100,100,null,null,()=>S.style===2]],buttons:[[()=>STYLE[S.style],()=>S.style=(S.style+1)%4]]}),S=K.S;let last='p';S.style=lim(S.style|0,0,3);
const cx=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],cj=a=>[a[0],-a[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],dv=(a,b)=>{const d=b[0]*b[0]+b[1]*b[1];return[(a[0]*b[0]+a[1]*b[1])/d,(a[1]*b[0]-a[0]*b[1])/d]};
// A glide of the disc, kept as a pair of complex numbers a and b: z goes to (a z + b) / (b* z + a*)
const after=(A,B)=>{let a=add(cx(A[0],B[0]),cx(A[1],cj(B[1]))),b=add(cx(A[0],B[1]),cx(A[1],cj(B[0])));const n=Math.sqrt(Math.max(1e-12,a[0]**2+a[1]**2-b[0]**2-b[1]**2));return[a.map(v=>v/n),b.map(v=>v/n)]},slide=c=>{const k=1/Math.sqrt(1-c[0]**2-c[1]**2);return[[k,0],[c[0]*k,c[1]*k]]},spin=f=>[[Math.cos(f/2),Math.sin(f/2)],[0,0]];
let T=[[1,0],[0,0]],v=[0,0],held=false,glide=[];
// The mirror that forms one side of the middle tile: a circle centered at d on the x axis, with radius r
function mirror(){const a=Math.sin(Math.PI/S.p),b=Math.cos(Math.PI/S.q),k=Math.sqrt(b*b-a*a);return{d:b/k,r:a/k}}
function legal(){while((S.p-2)*(S.q-2)<=4){if(last==='p'&&S.q<9)S.q++;else if(S.p<9)S.p++;else S.q++}K.sync()}
// After a long glide, step back to the matching spot near the middle. The picture is the same, and the numbers stay small.
function home(){const{d,r}=mirror(),e=d-r,H=after(after(slide([e,0]),spin(Math.PI)),slide([-e,0])),w=TAU/S.p;for(let i=0;i<80;i++){let c=dv(T[1],cj(T[0]));const k=Math.round(Math.atan2(c[1],c[0])/w);if(k)T=after(spin(-k*w),T);c=dv(T[1],cj(T[0]));if(Math.hypot(c[0]-d,c[1])>=r-1e-9)break;T=after(H,T)}}
const P=screenProg(`uniform vec2 a,b,mir;uniform float p,line,curl,rv;uniform int style;out vec4 o;
 vec2 mul(vec2 x,vec2 y){return vec2(x.x*y.x-x.y*y.y,x.x*y.y+x.y*y.x);}vec2 con(vec2 x){return vec2(x.x,-x.y);}vec2 dvd(vec2 x,vec2 y){return mul(x,con(y))/dot(y,y);}
 vec3 look(vec2 z,float px){vec2 den=mul(con(b),z)+con(a);px/=dot(den,den);z=dvd(mul(a,z)+b,den);float w=3.14159265/p,n=0.;int i=0;
  for(;i<48;i++){float f=atan(z.y,z.x),s=floor((f+w)/(2.*w));f-=s*2.*w;if(f<0.){f=-f;n+=1.;}z=length(z)*vec2(cos(f),sin(f));vec2 e=z-vec2(mir.x,0);float k=dot(e,e);if(k>=mir.y*mir.y)break;k=mir.y*mir.y/k;z=vec2(mir.x,0)+e*k;px*=k;n+=1.;}
  bool odd=mod(n,2.)>.5;float r=length(z)/rv,f=atan(z.y,z.x)*p,u=odd?-f:f,A=px*1.4;float side=abs(length(z-vec2(mir.x,0))-mir.y),spoke=abs(z.y),ray=abs(sin(w)*z.x-cos(w)*z.y),L=line*line*.10;
  vec3 c;float ink=9.;
  if(style==0){float R=rv*mix(.50,.97,pow(.5-.5*cos(f),1.4)),d=length(z)-R,e=length(z)-R*.66,g=length(z)-rv*.24;c=odd?pal[4]:mix(pal[4],pal[3],.38);vec3 pe=mix(pal[1],pal[0],smoothstep(.2,.95,r));c=mix(c,pe,smoothstep(A,-A,d));c=mix(c,mix(pal[2],pe,.25),smoothstep(A,-A,e));c=mix(c,pal[0],smoothstep(A,-A,g));ink=min(abs(d),min(abs(e),abs(g)));}
  else if(style==1){float g=length(z)-rv*.42;c=odd?pal[0]:pal[3];c=mix(c,odd?pal[1]:pal[2],smoothstep(A,-A,g));ink=min(side,min(spoke,ray));ink=min(ink,abs(g));}
  else if(style==2){float t=u+curl*6.*(r*r),g=cos(t),e=cos(t*2.+r*5.);float G=max(fwidth(t)*.0+A*p/max(length(z),.02),.004);c=mix(pal[0],pal[3],smoothstep(-G,G,g));c=mix(c,mix(pal[2],pal[1],step(0.,g)),smoothstep(-G,G,e-.55));c=mix(c,pal[4],smoothstep(A,-A,length(z)-rv*.13));ink=min(side,abs(g)/p*max(length(z),.02));}
  else{c=mix(pal[4],pal[3],.25+.25*r)*.55;ink=min(side*1.0,min(spoke,ray));float q=min(length(z),length(z-rv*vec2(cos(w),sin(w))));c=mix(c,pal[2],smoothstep(A,-A,q-rv*.11));vec3 l=side<min(spoke,ray)?pal[0]:spoke<ray?pal[1]:pal[2];float W=L*.9+rv*.012;return mix(c,l,smoothstep(W+A,W-A,ink));}
  c=mx(pal[int(mod(floor(r*3.),5.))],c);vec3 dk=pal[0];for(int k=1;k<5;k++)if(dot(pal[k],vec3(.3,.59,.11))<dot(dk,vec3(.3,.59,.11)))dk=pal[k];return mix(c,dk*.35,smoothstep(L+A,L-A,ink)*step(.0005,L)*smoothstep(1.,.15,A/rv));}
 void main(){o=vec4(0);for(int k=0;k<4;k++){vec2 j=vec2(k%2,k/2)*.5+.25,z=((floor(gl_FragCoord.xy)+j)*2.-res)/min(res.x,res.y);z=(z-vw.xy)/vw.z;float px=1./min(res.x,res.y)/vw.z;
  if(m<.01){z/=.985;float r=dot(z,z);if(r<1.)o+=vec4(look(z,px),1.);}
  else{vec3 ro=vec3(0,0,4)*Rv,rd=normalize(vec3(z*.25,-1)*Rv);float b_=dot(ro,rd),h=b_*b_-dot(ro,ro)+.88;if(h<=0.)continue;vec3 n=(ro+rd*(-b_-sqrt(h)))/sqrt(.88);vec2 q=n.xy/(1.+abs(n.z));o+=vec4(shade(look(q,px/max(-dot(n,rd),.2)),Rv*n,.5),1.);}}o*=.25*op;}`);
K.frame=dt=>{legal();let busy=false;if(!held&&Math.hypot(...v)>.01){T=after(T,slide([-v[0]*dt*.5,-v[1]*dt*.5].map(q=>lim(q,-.3,.3))));const f=Math.exp(-dt*.9);v=v.map(q=>q*f);busy=true}else if(!held)v=[0,0];home();
  const{d,r}=mirror(),w=Math.PI/S.p,rv=d*Math.cos(w)-Math.sqrt(Math.max(0,r*r-(d*Math.sin(w))**2));clear();use(P,{a:T[0],b:T[1],mir:[d,r],p:S.p,line:S.line/100,curl:S.curl/100,rv,style:{i:S.style}});gl.disable(gl.BLEND);quad();return busy};
function spot(p){let q;if(!S.d3)q=[(p.x-K.V.x)/K.V.z/.985,(p.y-K.V.y)/K.V.z/.985];else{const{o,d}=K.ray(p),l=Math.hypot(...d),e=d.map(x=>x/l),b=o[0]*e[0]+o[1]*e[1]+o[2]*e[2],h=Math.max(0,b*b-(o[0]**2+o[1]**2+o[2]**2)+.88),t=-b-Math.sqrt(h),n=o.map((x,i)=>(x+e[i]*t)/Math.sqrt(.88)),k=1+Math.abs(n[2]);q=[n[0]/k,n[1]/k]}const r=Math.hypot(...q),c=.9;return r>c?q.map(x=>x*c/r):q}
touch(K,{down(){held=true;v=[0,0];glide=[]},move(p,o){const a=spot(p),b=spot(o);T=after(T,after(slide(b),slide(a.map(x=>-x))));home();glide.push([a[0]-b[0],a[1]-b[1],(p.t-o.t)/1000,1-(a[0]**2+a[1]**2)]);if(glide.length>8)glide.shift()},
  up(x,y){held=false;if(x||y){const t=glide.reduce((s,g)=>s+g[2],0)||1;v=[0,1].map(i=>lim(glide.reduce((s,g)=>s+g[i]/Math.max(g[3],.3),0)/t*2,-7,7))}},cancel(){held=false;v=[0,0]}});
K.random=()=>{do{S.p=Math.round(between(3,8.4));S.q=Math.round(between(3,8.4))}while((S.p-2)*(S.q-2)<=4);S.style=Math.random()*4|0;S.line=Math.round(between(10,70));S.curl=Math.round(between(-95,95));T=after(T,slide([between(-.5,.5),between(-.5,.5)]))};K.reload=()=>{S.style=lim(S.style|0,0,3);K.sync();K.wake()};K.recenter=()=>{T=[[1,0],[0,0]];v=[0,0]};
K.start();
