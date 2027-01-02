// ---- Drawing helpers for toys on the graphics chip ----
const gl=cv.getContext('webgl2',{premultipliedAlpha:true,antialias:MS});if(!gl){$('hint').textContent='This toy needs WebGL, which is switched off here.';throw Error('webgl')}
const num=v=>Number.isInteger(v)?v+'.':String(v);
// Matches the kit's own view, so a point drawn here lands exactly where the finger thinks it is. m is 0 in 2D and 1 in 3D.
const COMMON=`uniform vec2 res,asp;uniform vec3 pal[5];uniform float op,m;uniform int bm;${VIEW}`,
 PJ=`vec4 pj(vec3 p){vec3 q=Rv*p;float w=max(4.-q.z,.05);return vec4((q.xy*4.*vw.z+vw.xy*w)/asp,-q.z*.12*w,w);}`,
 SHADE=`vec3 mx(vec3 b,vec3 s){return bm>0?clamp(blend(bm,b,s),0.,1.):s;}
 // n faces the viewer in view space. Flat and bright in 2D, rounded and shiny in 3D.
 vec3 shade(vec3 c,vec3 n,float gloss){vec3 L=normalize(vec3(-.45,.7,.62));float d=dot(n,L),f=mix(.86+.16*d,.42+.68*max(d,0.)+.10*max(-d,0.),.35+.65*m);return c*f+gloss*(.35+.65*m)*(pow(max(dot(n,normalize(L+vec3(0,0,1))),0.),48.)*.8+pow(1.-abs(n.z),3.)*.18);}`;
const prog=(v,f)=>glsl(gl,COMMON+PJ+v,COMMON+BLEND+SHADE+f),screenProg=f=>glsl(gl,FULL,COMMON+BLEND+SHADE+f);
function use(P,x={}){const u=P.u,a=Math.min(cv.width,cv.height);gl.useProgram(P.p);gl.uniform2f(u.res||null,cv.width,cv.height);gl.uniform2f(u.asp||null,cv.width/a,cv.height/a);if(u.pal)gl.uniform3fv(u.pal,K.rgb.flat());gl.uniform1f(u.op||null,K.S.op/100);gl.uniform1f(u.m||null,K.V.m);gl.uniform1i(u.bm||null,modeIndex(K.S.mode));setView(gl,u,K);
  for(const k in x){const v=x[k],l=u[k];if(!l)continue;if(typeof v==='number')gl.uniform1f(l,v);else if(v.i!==undefined)gl.uniform1i(l,v.i);else if(v.v4)gl.uniform4fv(l,v.v4);else if(v.v3)gl.uniform3fv(l,v.v3);else gl['uniform'+v.length+'f'](l,...v)}return u}
function clear(){gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)}
const quad=()=>{gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);gl.drawArrays(gl.TRIANGLES,0,3)};
// A mesh whose numbers can change every frame. sizes lists how many numbers each input takes.
function mesh(sizes,idx){const vao=gl.createVertexArray(),vb=gl.createBuffer(),n=sizes.reduce((a,b)=>a+b,0);let len=0,cap=0,ib=null,ni=0;gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vb);let o=0;sizes.forEach((s,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,s,gl.FLOAT,false,n*4,o);o+=s*4});
  const M={set(a,k=a.length/n){gl.bindBuffer(gl.ARRAY_BUFFER,vb);if(a.length>cap){gl.bufferData(gl.ARRAY_BUFFER,a,gl.DYNAMIC_DRAW);cap=a.length}else gl.bufferSubData(gl.ARRAY_BUFFER,0,a,0,k*n);len=k},index(a){gl.bindVertexArray(vao);if(!ib)ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,a,gl.DYNAMIC_DRAW);ni=a.length;gl.bindVertexArray(null)},
    draw(t=gl.TRIANGLES){gl.bindVertexArray(vao);if(ib)gl.drawElements(t,ni,gl.UNSIGNED_INT,0);else gl.drawArrays(t,0,len);gl.bindVertexArray(null)}};if(idx)M.index(idx);gl.bindVertexArray(null);return M}
const solid=()=>{gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND)};
function balls(k=18){const I=[],V=[];for(let i=0;i<=k;i++)for(let j=0;j<=k*2;j++){const a=Math.PI*i/k,b=Math.PI*j/k;V.push(Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b));if(i<k&&j<k*2){const q=i*(k*2+1)+j;I.push(q,q+1,q+k*2+1,q+1,q+k*2+2,q+k*2+1)}}return{V:new Float32Array(V),I:new Uint32Array(I)}}
// A page drawn with ordinary 2D drawing, then shown through the graphics chip.
let sheetP=null,sheetT=null;const sheet=document.createElement('canvas'),sx=sheet.getContext('2d');
function showSheet(){if(!sheetP){sheetP=glsl(gl,FULL,'uniform sampler2D a;uniform vec2 res;out vec4 o;void main(){vec2 u=gl_FragCoord.xy/res;o=texture(a,vec2(u.x,1.-u.y));}');sheetT=gl.createTexture()}gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,sheetT);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,sheet);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.useProgram(sheetP.p);gl.uniform2f(sheetP.u.res,cv.width,cv.height);gl.disable(gl.BLEND);quad()}
// A device that can't keep up gets a slightly softer picture instead of a slow one.
function easy(K){const f=K.frame,z=K.size;let late=0,n=0;const shrink=()=>{if(n){K.dpr*=.75**n;cv.width=Math.round(K.W*K.dpr);cv.height=Math.round(K.H*K.dpr)}z.call(K)};K.size=shrink;K.frame=dt=>{late=dt>.036?late+1:Math.max(0,late-.5);if(late>16&&n<3){late=0;n++;K.dpr=Math.min(2,devicePixelRatio||1);shrink()}return f(dt)}}
const len3=(x,y,z)=>Math.hypot(x,y,z),css=c=>`rgb(${c.map(v=>Math.round(lim(v,0,1)*255))})`,mixc=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
