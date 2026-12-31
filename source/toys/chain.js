// Each shape: scale and turn per copy, then where the starting edge sits around the spiral's eye.
// [scale, turn°, radius of dot 1, radius of dot 2, angle between them°, start angle°, eye x, eye y]
const SHAPES=[[1.075,52,.30,.17,48,200,0,.05],[.985,47,.88,.12,14,250,0,0],[.93,38,.92,.62,30,230,0,0],[1.045,-61,.14,.42,-35,260,0,0],[.965,63,.95,.5,-28,240,0,0],[.99,-26,.9,.52,-52,250,0,0],[1.16,34,.12,.27,30,210,0,0],[.955,122,.95,.3,40,270,0,0]];
const toPts=([s,t,r1,r2,p,st,cx,cy])=>{const at=(r,d)=>({x:cx+r*Math.cos(d*TAU/360),y:cy+r*Math.sin(d*TAU/360)});return[at(r1,st),at(r2,st+p),at(r2*s,st+p+t),at(r1*s,st+t)]};

// Change how many corners a shape has. The two joining edges stay put, so the spiral keeps its form:
// new corners go into the two sides between them, turn about. (With 3 corners the joining edges share one.)
function corners(p,n){p=p.map(({x,y,z})=>({x,y,z:z||0}));
  const mix=(a,b,k)=>({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,z:a.z+(b.z-a.z)*k});
  while(p.length<n){const l=p.length,m=l>>1;
    if(l===3){p=[p[0],mix(p[1],p[0],.25),mix(p[1],p[2],.25),p[2]];continue}
    const from=l%2?1:m+1,to=l%2?m:l;let at=from,best=-1;
    for(let i=from;i<to;i++){const a=p[i],b=p[(i+1)%l],d=Math.hypot(a.x-b.x,a.y-b.y);if(d>best){best=d;at=i}}
    const a=p[at],b=p[(at+1)%l],c=mix(a,b,.5),o=p.reduce((s,v)=>({x:s.x+v.x/l,y:s.y+v.y/l}),{x:0,y:0});
    let nx=(b.y-a.y)*.22,ny=(a.x-b.x)*.22;if(nx*(c.x-o.x)+ny*(c.y-o.y)<0){nx=-nx;ny=-ny}
    p.splice(at+1,0,{x:c.x+nx,y:c.y+ny,z:c.z})}
  while(p.length>n){const l=p.length,m=l>>1;
    if(l===4){ // Triangles fan around the spiral's eye, keeping the same growth and turn.
      const[a,b,c,d]=p,x=b.x-a.x,y=b.y-a.y,k=x*x+y*y||1e-9,u=((c.x-d.x)*x+(c.y-d.y)*y)/k,w=((c.y-d.y)*x-(c.x-d.x)*y)/k;
      const bx=d.x-u*a.x+w*a.y,by=d.y-w*a.x-u*a.y,z=(1-u)*(1-u)+w*w;
      if(z<1e-4){p=[a,mix(b,c,.5),d];continue}
      const e={x:((1-u)*bx-w*by)/z,y:(w*bx+(1-u)*by)/z,z:(c.z+d.z)/2},far=v=>Math.hypot(v.x-e.x,v.y-e.y);
      p=far(a)>far(b)?[a,e,d]:[b,e,c];continue}
    const from=l%2?m+2:2,to=l%2?l:m;let at=from,best=1/0;
    for(let i=from;i<to;i++){const a=p[i-1],b=p[i],c=p[(i+1)%l],v=Math.abs((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x));if(v<best){best=v;at=i}}
    p.splice(at,1)}
  return p}

// Draw the chain. Points q are in pixels. The map that sends the first edge onto the opposite edge is applied over and over.
// op: fill opacity 0..1, with colored outlines taking over as it drops. cur: edge curve -1..1, 0 is straight.
function chain(g,q,W,H,dpr,pal,tex,max,op=1,cur=0){
  const N=q.length,A=q[N>>1],B=q[(N>>1)+1];
  g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
  let dx=q[1].x-q[0].x,dy=q[1].y-q[0].y,d=dx*dx+dy*dy;if(d<1){dx=1;dy=0;d=1}
  const ex=A.x-B.x,ey=A.y-B.y,ax=(ex*dx+ey*dy)/d,ay=(ey*dx-ex*dy)/d;
  const bx=B.x-(ax*q[0].x-ay*q[0].y),by=B.y-(ay*q[0].x+ax*q[0].y);
  let size=0;for(const a of q)for(const b of q)size=Math.max(size,Math.hypot(a.x-b.x,a.y-b.y));
  // Matching edges bend the same way in space, so curved copies still fit together like puzzle pieces.
  let area=0;q.forEach((a,i)=>{const b=q[(i+1)%N];area+=a.x*b.y-b.x*a.y});
  const bend=cur*.4*Math.max(-1,Math.min(1,area/(.02*size*size+1)));
  const trace=()=>{g.beginPath();g.moveTo(q[0].x,q[0].y);q.forEach((a,i)=>{const b=q[(i+1)%N],x=b.x-a.x,y=b.y-a.y,h=(i?bend:-bend)*4/3;
    if(bend)g.bezierCurveTo(a.x+x*.2+y*h,a.y+y*.2-x*h,b.x-x*.2+y*h,b.y-y*.2-x*h,b.x,b.y);else g.lineTo(b.x,b.y)});g.closePath()};
  let pat=null;
  if(tex){const xs=q.map(p=>p.x),ys=q.map(p=>p.y),x0=Math.min(...xs),y0=Math.min(...ys),w=Math.max(...xs)-x0,h=Math.max(...ys)-y0,k=Math.max(w/tex.width,h/tex.height,.001);
    pat=g.createPattern(tex,'repeat');pat.setTransform(new DOMMatrix([k,0,0,k,x0+(w-k*tex.width)/2,y0+(h-k*tex.height)/2]))}
  g.lineJoin='round';
  let cx=1,cy=0,tx=0,ty=0;const list=[];
  for(let i=0;i<max;i++){
    const s=Math.hypot(cx,cy),px=s*size;if(px<.6||px>60*(W+H))break;
    const v=q.map(p=>[cx*p.x-cy*p.y+tx,cy*p.x+cx*p.y+ty]);
    if(i&&[[0,0],[W,0],[0,H],[W,H]].every(c=>inside(c,v)))break; // a copy that would flood the screen
    const xs=v.map(p=>p[0]),ys=v.map(p=>p[1]);
    const o=px*.5*Math.abs(cur);
    if(Math.max(...xs)>-o&&Math.min(...xs)<W+o&&Math.max(...ys)>-o&&Math.min(...ys)<H+o){
      list.push([i,s,px,cx,cy,tx,ty]);
    }
    const nx=ax*tx-ay*ty+bx,ny=ay*tx+ax*ty+by;[cx,cy]=[ax*cx-ay*cy,ay*cx+ax*cy];tx=nx;ty=ny;
  }
  // Growing triangles all share the eye, so the big ones go behind; otherwise each copy lands on top of the last.
  if(N===3&&Math.hypot(ax,ay)>1)list.reverse();
  for(const[i,s,px,cx,cy,tx,ty]of list){
      g.setTransform(dpr*cx,dpr*cy,-dpr*cy,dpr*cx,dpr*tx,dpr*ty);
      trace();
      if(op){g.globalAlpha=op;g.fillStyle=pat||pal[i%pal.length];g.fill();g.strokeStyle='#17142f';g.lineWidth=Math.min(1,px*.02)/s;g.stroke()}
      if(op<1){g.globalAlpha=1-op;g.strokeStyle=pal[i%pal.length];g.lineWidth=Math.min(1.6,px*.03)/s;g.stroke()}
  }
  g.globalAlpha=1;
}
function inside([x,y],v){let r=false;for(let i=0,j=v.length-1;i<v.length;j=i++)if(v[i][1]>y!==v[j][1]>y&&x<(v[j][0]-v[i][0])*(y-v[i][1])/(v[j][1]-v[i][1])+v[i][0])r=!r;return r}

