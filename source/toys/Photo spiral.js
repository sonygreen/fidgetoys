// The picture is one tile of a grid. Wrapping that grid around a point turns its rows and columns into spiral arms.
function art(k){const c=el('canvas',{width:512,height:512}),x=c.getContext('2d'),B=(a,...p)=>{x.fillStyle=a;x.beginPath();x.moveTo(...p[0]);p.slice(1).forEach(q=>x.bezierCurveTo(...q));x.fill()},O=(a,X,Y,r,q=r)=>{x.fillStyle=a;x.beginPath();x.ellipse(X,Y,r,q,0,0,TAU);x.fill()};
  // darkest color is the water, the rest go by brightness
  const [d,e,m,a,l]=five(findPal(S.pal)).map(h=>[lumOf(hexRgb(h)),h]).sort((p,q)=>p[0]-q[0]).map(p=>p[1]);
  if(k===0){x.fillStyle=d;x.fillRect(0,0,512,512);x.strokeStyle=e;x.lineWidth=12;for(let i=0;i<4;i++){x.beginPath();x.arc(110+i*30,440-i*110,60,.3,2.6);x.stroke()}
    B(m,[90,256],[190,90,350,110,410,240],[350,400,190,420,90,256]);B(a,[385,240],[430,150,480,130,490,120],[470,220,470,280,490,390],[440,360,420,320,385,240]);B(a,[220,150],[250,60,330,70,340,140],[300,130,260,130,220,150]);
    x.strokeStyle=l;x.lineWidth=20;for(const q of[230,300]){x.beginPath();x.arc(q-60,256,110,-.75,.75);x.stroke()}O('#fff',160,225,26);O('#14141f',154,225,13)}
  else if(k===1){x.fillStyle=d;x.fillRect(0,0,512,512);for(let i=0;i<8;i++){x.save();x.translate(256,256);x.rotate(i*TAU/8);O(i%2?m:a,0,-138,58,100);x.restore()}O(l,256,256,78);for(let i=0;i<14;i++){const t=i*2.4,r=15*Math.sqrt(i);O(e,256+r*Math.cos(t),256+r*Math.sin(t),7)}for(const[X,Y]of[[40,40],[472,40],[40,472],[472,472]])O(e,X,Y,26)}
  else if(k===2){x.fillStyle=d;x.fillRect(0,0,512,512);x.fillStyle=m;x.fillRect(0,0,62,512);x.fillStyle=e;x.fillRect(0,0,512,62);O(l,287,287,120);O(d,245,262,15);O(d,329,262,15);x.strokeStyle=d;x.lineWidth=13;x.lineCap='round';x.beginPath();x.arc(287,290,62,.35,2.8);x.stroke()}
  else{[d,m,l,a,e].forEach((q,i)=>{x.fillStyle=q;x.fillRect(i*103,0,103,512)});x.fillStyle=d;x.fillRect(0,0,512,40)}
  return c}
const NAME=['Fish','Flower','Smile','Stripes'],gl=cv.getContext('webgl2',{premultipliedAlpha:true,antialias:false});if(!gl){$('hint').textContent='This toy needs WebGL, which is switched off here.';throw Error('webgl')}
let tex=null,asp=1,tw=512,photo=null,a=0,b=0,ox=0,oy=0,vx=0,vy=0,held=false;
const load=()=>{if(tex)gl.deleteTexture(tex);const c=photo||art(S.pic);tex=texture(gl,c);asp=c.height/c.width;tw=c.width};
const K=kit('photo-spiral',{pal:'Koi',op:0,a:7,b:4,flip:false,pic:0,form:0},{hint:'Drag in and out, or around. Flick to fly through.',opName:'Tint',onPal(){},onLook:()=>{if(!photo)load()},
  sliders:[['a','Arms left',0,18],['b','Arms right',0,18]],
  buttons:[[()=>photo?'Your photo':NAME[S.pic],()=>{if(photo)photo=null;else S.pic=(S.pic+1)%NAME.length;load()}],['Photo…',()=>pickPhoto(c=>{photo=c;load();K.sync();K.wake()})],[()=>S.form?'Funnel':'Globe',()=>S.form=1-S.form,()=>S.d3],['Flip',()=>S.flip=!S.flip]]}),S=K.S;S.pic=lim(S.pic|0,0,3);S.form=S.form?1:0;a=S.a;b=S.b;
K.onPal=()=>{if(photo&&!S.op)S.op=60};K.random=()=>{do{S.a=Math.random()*13|0;S.b=Math.random()*13|0}while(S.a+S.b<2);S.flip=Math.random()<.5;S.pic=Math.random()*NAME.length|0;S.form=Math.random()*2|0;S.op=Math.random()<.5?(photo?60:0):Math.round(between(30,90))};K.reload=()=>{S.pic=lim(S.pic|0,0,3);load();K.sync();K.wake()}; // a palette only shows on a photo as a tint
const P=glsl(gl,FULL,`uniform vec2 res,off,inv,arm;uniform float asp,tw,flat_,sgn,op;uniform int form,bm;uniform vec3 pal[5];uniform sampler2D im;${VIEW}${BLEND}out vec4 o;
vec3 tile(vec2 w,float len){ // w is a point on the flat strip, len how much strip one pixel covers
 w.y*=sgn;w+=off;vec2 s=vec2(w.x*inv.x-w.y*inv.y,w.x*inv.y+w.y*inv.x);float lod=log2(max(len*tw*length(inv),1e-3));
 vec3 c=textureLod(im,fract(vec2(-s.x,s.y/asp)),lod).rgb;vec2 q=floor(vec2(-s.x,s.y/asp));int k=int(mod(q.x*arm.y+q.y*arm.x+.5+(arm.x<.5||arm.y<.5?q.x+q.y:0.),5.));
 return op>0.?mix(c,clamp(blend(bm,c,pal[k]),0.,1.),op):c;}
void main(){vec2 z=((gl_FragCoord.xy*2.-res)/min(res.x,res.y)-vw.xy)/vw.z;float r=length(z),px=2./min(res.x,res.y)/vw.z;
 if(form==0){float edge=1.-smoothstep(.985-px*1.5,.985,r);if(edge<=0.){o=vec4(0);return;}
  if(flat_>.5){vec2 q=z*vec2(1.,-1.)*.5;q.y/=asp;q/=max(1.,1./asp);o=vec4(texture(im,q+.5).rgb,1.)*edge;return;}
  o=vec4(tile(vec2(log(max(r,1e-6)),atan(z.y,z.x)),px/max(r,1e-5)),1.)*edge*smoothstep(0.,.012,r);return;}
 vec3 ro=vec3(0,0,4)*Rv,rd=normalize(vec3(z*.25,-1)*Rv);
 if(form==1){float b=dot(ro,rd),h=b*b-dot(ro,ro)+.86;float edge=smoothstep(0.,px*2.5,h);if(h<=0.){o=vec4(0);return;}vec3 n=(ro+rd*(-b-sqrt(h)))/sqrt(.86);float cl=max(length(n.xz),1e-4),f=max(-dot(n,rd),.12);
  vec3 c=tile(vec2(asinh(n.y/cl),-atan(n.x,n.z)),px*1.08/(cl*f));vec3 L=vec3(-.5,.65,.75)*Rv;c*=.5+.62*max(dot(n,normalize(L)),0.);o=vec4(c,1.)*edge*smoothstep(0.,.02,cl);return;}
 // funnel: z = 1.5 * (radius - .55), open toward you
 const float k=1.5,z0=-.82;vec3 q=ro-vec3(0,0,z0);float A=dot(rd.xy,rd.xy)*k*k-rd.z*rd.z,B=dot(q.xy,rd.xy)*k*k-q.z*rd.z,C=dot(q.xy,q.xy)*k*k-q.z*q.z,h=B*B-A*C;o=vec4(0);if(h<0.)return;float s=sqrt(h),t1=(-B-s)/A,t2=(-B+s)/A;if(t1>t2){float t=t1;t1=t2;t2=t;}
 for(int i=0;i<2;i++){float t=i==0?t1:t2;if(t<0.)continue;vec3 p=q+rd*t;float R=length(p.xy);if(p.z<0.||R>1.)continue;vec3 n=normalize(vec3(p.xy/max(R,1e-5)*k,-1.));if(dot(n,rd)>0.)n=-n;
  vec3 c=tile(vec2(sqrt(1.+k*k)*log(max(R,1e-5)),atan(p.y,p.x)),px*1.1/(max(R,1e-4)*max(-dot(n,rd),.12)));c*=.42+.62*max(dot(n,normalize(vec3(-.5,.65,.75)*Rv)),0.)+.12*R;o=vec4(c,1.)*smoothstep(1.,1.-px*2.5,R);return;}}`);
K.frame=dt=>{let busy=false;const k=1-Math.exp(-dt*(calm?60:11));for(const[v,t,f]of[[a,S.a,x=>a=x],[b,S.b,x=>b=x]]){if(Math.abs(t-v)>.004){f(v+(t-v)*k);busy=true}else f(t)}
  if(!held&&(vx||vy)){ox-=vx*dt;oy-=vy*dt;const f=Math.exp(-dt*1.15);vx*=f;vy*=f;if(Math.hypot(vx,vy)<.012)vx=vy=0;else busy=true}
  oy%=TAU;const A=a,B=b*asp,n=1/TAU,u=P.u; // 1/e = (a + i b asp)/(2 pi i)
  gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(P.p);setView(gl,u,K);gl.uniform2f(u.res,cv.width,cv.height);gl.uniform2f(u.off,ox,oy);gl.uniform2f(u.inv,B*n,-A*n);gl.uniform2f(u.arm,S.a,S.b);gl.uniform1f(u.asp,asp);gl.uniform1f(u.tw,tw);gl.uniform1f(u.sgn,S.flip?-1:1);
  const flat=a+b<.02&&!S.d3;gl.uniform1f(u.flat_,flat?1:0);gl.uniform1f(u.op,S.op/100);gl.uniform1i(u.bm,modeIndex(S.mode));gl.uniform1i(u.form,S.d3?1+S.form:0);gl.uniform3fv(u.pal,K.rgb.flat());
  gl.bindTexture(gl.TEXTURE_2D,tex);gl.drawArrays(gl.TRIANGLES,0,3);return busy};
const cen=p=>({x:(p.x-K.V.x)/K.V.z,y:(p.y-K.V.y)/K.V.z}),ln=p=>[Math.log(Math.max(.04,Math.hypot(p.x,p.y))),Math.atan2(p.y,p.x)*(S.flip?-1:1)],turnBy=d=>d-TAU*Math.round(d/TAU);let log=[];
touch(K,{down(){held=true;vx=vy=0;log=[]},move(p,q){const P=cen(p),Q=cen(q);let dx,dy;if(S.d3&&!S.form){dx=(P.y-Q.y)*1.15;dy=-(P.x-Q.x)*1.15*(S.flip?-1:1)}else{const m=ln(P),n=ln(Q);dx=m[0]-n[0];dy=turnBy(m[1]-n[1])}ox-=dx;oy-=dy;log.push([dx,dy,(p.t-q.t)/1000]);if(log.length>8)log.shift()},
  up(u,v){held=false;if(u||v){const t=log.reduce((s,l)=>s+l[2],0)||1;vx=lim(log.reduce((s,l)=>s+l[0],0)/t,-6,6);vy=lim(log.reduce((s,l)=>s+l[1],0)/t,-7,7)}},cancel(){held=false;vx=vy=0}});
load();K.start();
