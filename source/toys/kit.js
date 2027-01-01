// Shared by every toy: remembered settings, tabs, view (zoom, orbit, 2D/3D), pointer handling and a draw loop that sleeps when nothing moves.
const $=i=>document.getElementById(i),TAU=Math.PI*2,main=document.querySelector('main'),cv=$('c'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const lim=(v,a,b)=>Math.max(a,Math.min(b,v)),el=(t,p)=>Object.assign(document.createElement(t),p),FOV=4;
function kit(key,S,{sliders=[],buttons=[],hint='',hint3='',sharp=1,modes=MODES.map(m=>m[0]),opName='Opacity',onLook,skip,orbit,maxZoom=12}){
  S={pal:'Gallery',mode:'Normal',op:100,d3:false,fx:{},...S};
  try{const o=JSON.parse(localStorage.getItem(key));for(const k in S)if(o&&typeof o[k]===typeof S[k])S[k]=o[k]}catch{}
  if(!findPal(S.pal))S.pal='Gallery';if(!modes.includes(S.mode))S.mode='Normal';S.op=lim(S.op,0,100);S.fx=fxClean(S.fx);const FX=makeFX(cv);
  let st,hush=false,sized=false;const save=()=>{if(hush)return;clearTimeout(st);st=setTimeout(()=>{try{localStorage.setItem(key,JSON.stringify(S))}catch{}},250)};
  const f=document.querySelector('footer'),tabs=el('div',{id:'tabs'}),panes=el('div',{className:'panes'}),toy=el('section',{id:'toy'}),color=el('section',{id:'color',className:'away'}),saved=el('section',{id:'saved',className:'away'}),effects=el('section',{id:'effects',className:'away'}),sl=el('div',{className:'sl'}),bt=el('div',{className:'bt'}),syncs=[];
  const slider=(box,[k,name,min,max,say,fn,when])=>{const l=el('label'),s=el('span',{textContent:name}),o=el('output'),r=el('input',{type:'range',min,max,step:1,id:'s-'+k});s.append(o);l.append(s,r);box.append(l);
    S[k]=lim(Math.round(S[k]),min,max);syncs.push(()=>{r.value=S[k];o.textContent=say?say(S[k]):S[k];l.hidden=when?!when():false});r.oninput=()=>{fn?.(+r.value,S[k]);S[k]=+r.value;K.sync();save();K.wake()};r.onchange=()=>K.settle?.()};
  sliders.forEach(s=>slider(sl,s));
  for(const [text,fn,when] of buttons){const b=el('button');syncs.push(()=>{b.textContent=typeof text==='function'?text():text;b.hidden=when?!when():false});b.onclick=()=>{fn();K.sync();save();K.wake()};bt.append(b)}
  // Tabs, 2D/3D and reset
  const tb=[['Toy',toy],['Colors',color],['Effects',effects],['Presets',saved]].map(([n,p],i)=>{const b=el('button',{textContent:n});b.setAttribute('aria-pressed',!i);b.onclick=()=>{[toy,color,saved,effects].forEach(x=>x.classList.toggle('away',x!==p));tb.forEach(x=>x.setAttribute('aria-pressed',x===b))};return b});
  const d2=el('button',{id:'t2d',textContent:'2D'}),d3=el('button',{id:'t3d',textContent:'3D'}),rs=el('button',{innerHTML:HOME,title:'Recenter: reset zoom and angle'}),dice=el('button',{id:'dice',innerHTML:DICE,title:'Randomize'});rs.setAttribute('aria-label',rs.title);dice.setAttribute('aria-label','Randomize');
  d2.onclick=()=>set3(false);d3.onclick=()=>set3(true);rs.onclick=()=>{Object.assign(V,{tz:1,x:0,y:0,az:.45,el:.55});K.recenter?.();K.wake()};
  const set3=v=>{S.d3=v;if(v&&hint3)try{if(!localStorage.getItem(key+'-seen3')){localStorage.setItem(key+'-seen3','1');h.textContent=(matchMedia('(pointer:coarse)').matches?'Turn with two fingers. ':'Turn with the right mouse button. ')+hint3;h.className=''}}catch{}V.x=V.y=0;K.sync();save();K.onDim?.();K.wake()};syncs.push(()=>{d2.setAttribute('aria-pressed',!S.d3);d3.setAttribute('aria-pressed',S.d3)});
  dice.innerHTML+='<span>Randomize</span>';dice.style.cssText='display:flex;align-items:center;justify-content:center;gap:6px';const r2=el('div',{className:'r2'});r2.append(d2,d3,rs,dice);tabs.append(...tb,r2);
  // On the Colors tab, randomize changes only the colors
  dice.onclick=()=>{K.used();if(!effects.classList.contains('away')){S.fx=randomFx();K.sync();save();K.wake();return}roll(!color.classList.contains('away'))};
  const roll=(only,all)=>{S.pal=randomPal();S.mode=Math.random()<.6?'Normal':anyOf(modes.filter(m=>!(skip||['Hue','Saturation','Color','Luminosity']).includes(m)));if(opName==='Opacity')S.op=S.mode==='Normal'&&Math.random()<.7?100:Math.round(between(45,100));if(!only){S.fx=all||Math.random()<.35?randomFx():{};K.random?.()}K.onPal?.();look();K.reload?.(only)};if(sliders.length)toy.append(sl);if(buttons.length)toy.append(bt);
  const mix=el('div',{className:'mix'}),ml=el('label'),ms=el('span',{textContent:'Blend mode'}),sel=el('select',{id:'blend'});ml.append(ms,sel);mix.append(ml);const look=()=>{K.sync();save();onLook?.();K.wake()};
  modeSelect(sel,modes,()=>S.mode,m=>{S.mode=m;look()});slider(mix,['op',opName,0,100,v=>v+'%',()=>queueMicrotask(()=>onLook?.())]);
  const list=el('div');color.append(mix,list);syncs.push(palList(list,()=>S.pal,n=>{S.pal=n;K.onPal?.();look()}));syncs.push(()=>sel.value=S.mode);panes.append(toy,color,effects,saved);syncs.push(fxUI(effects,()=>S.fx,f=>{S.fx=f;save();K.wake()}));presetUI(saved,key,()=>{K.settle?.();return S},p=>{for(const k in S)if(typeof p[k]===typeof S[k])S[k]=p[k];S.fx=fxClean(p.fx);if(!findPal(S.pal))S.pal='Gallery';look();K.reload?.(false);K.onDim?.()},p=>(findPal(p.pal)||PALETTES[0]).c);f.append(tabs,panes);
  const h=$('hint');h.textContent=hint;try{if(localStorage.getItem(key+'-seen'))h.className='off'}catch{}
  // View. m eases between flat (0) and 3D (1); z is zoom, x and y slide the picture.
  const V={m:S.d3?1:0,z:1,tz:1,x:0,y:0,az:.45,el:.55,R:[1,0,0,0,1,0,0,0,1],px:0,py:0};
  const turn=()=>{const a=V.az*V.m,e=V.el*V.m,ca=Math.cos(a),sa=Math.sin(a),ce=Math.cos(e),se=Math.sin(e);V.R=[ca,0,sa,sa*se,ce,-ca*se,-sa*ce,se,ca*ce]}; // rows
  let raf=0,last=0,poked=false;function tick(now){raf=0;const dt=lim((now-last)/1000,0,.05);last=now;let busy=false;const k=1-Math.exp(-dt*(calm?60:14)),t=S.d3?1:0;
    if(Math.abs(t-V.m)>.002){V.m+=(t-V.m)*k*.6;busy=true}else V.m=t;
    if(Math.abs(V.tz/V.z-1)>.001){const o=V.z;V.z*=Math.pow(V.tz/V.z,k);const q=V.z/o;V.x=V.px-(V.px-V.x)*q;V.y=V.py-(V.py-V.y)*q;busy=true}else V.z=V.tz;
    turn();if(K.frame(dt))busy=true;if(FX.draw(dt,S.fx,busy||poked))busy=true;poked=false;if(busy&&!raf)raf=requestAnimationFrame(tick)}
  const K={S,V,W:1,H:1,U:1,dpr:1,save,frame:()=>false,size(){},sync(){syncs.forEach(y=>y())},toy,
    get pal(){return findPal(S.pal).c},get rgb(){return five(findPal(S.pal)).map(hexRgb)},get comp(){return MODES[modeIndex(S.mode)][1]},
    // World to screen, in units of the half-size; w is the perspective scale, d the depth toward the viewer
    proj(x,y,z){const R=V.R,X=R[0]*x+R[1]*y+R[2]*z,Y=R[3]*x+R[4]*y+R[5]*z,Z=R[6]*x+R[7]*y+R[8]*z,w=FOV/Math.max(.25,FOV-Z)*V.z;return{x:X*w+V.x,y:Y*w+V.y,d:Z,w}},
    ray(p){const x=(p.x-V.x)/V.z/FOV,y=(p.y-V.y)/V.z/FOV,R=V.R,T=(a,b,c)=>[R[0]*a+R[3]*b+R[6]*c,R[1]*a+R[4]*b+R[7]*c,R[2]*a+R[5]*b+R[8]*c];return{o:T(0,0,FOV),d:T(x,y,-1)}},
    plane(p,h=0){const{o,d}=K.ray(p);if(Math.abs(d[2])<.05)return null;const t=(h-o[2])/d[2];return t>0&&t<30?{x:o[0]+d[0]*t,y:o[1]+d[1]*t,t:p.t}:null},
    // The place in 3D under the pointer, on a sheet that always faces you. depth moves the sheet toward you or away.
    facing(p,depth=0){const{o,d}=K.ray(p),t=FOV-depth;return{x:o[0]+d[0]*t,y:o[1]+d[1]*t,z:o[2]+d[2]*t,t:p.t}},
    across(x,y){const R=V.R;return[R[0]*x+R[3]*y,R[1]*x+R[4]*y,R[2]*x+R[5]*y]},
    zoom(f,p){V.px=p?.x??0;V.py=p?.y??0;if(S.d3){V.px=V.x;V.py=V.y}V.tz=lim(V.tz*f,.25,maxZoom);K.wake()},
    swing(dx,dy){if(!S.d3&&K.slide)K.slide(dx,dy);else if(S.d3){if(orbit)orbit(dx,dy);else{V.az+=dx*1.6;V.el=lim(V.el-dy*1.6,-1.57,1.57)}}else{V.x+=dx;V.y+=dy}K.wake()},
    tab(i){tb[i].click()},used(){if(h.className)return;h.className='off';try{localStorage.setItem(key+'-seen','1')}catch{}},
    wake(){if(!raf&&!sized)return;poked=true;if(!raf){last=performance.now();raf=requestAnimationFrame(tick)}},
    start(){K.sync();turn();new ResizeObserver(()=>{sized=true;K.W=main.clientWidth||1;K.H=main.clientHeight||1;K.U=Math.min(K.W,K.H)/2;K.dpr=Math.min(3,Math.min(2,devicePixelRatio||1)*sharp);cv.width=Math.round(K.W*K.dpr);cv.height=Math.round(K.H*K.dpr);K.size();cancelAnimationFrame(raf);raf=0;last=performance.now();tick(last)}).observe(main);addEventListener('fidget',()=>K.wake());
      // Random, or a shake of the window: new colors, effect, shape and 2D or 3D. Your own settings stay saved until you touch the controls.
      const surprise=()=>{if(K.W<2){requestAnimationFrame(surprise);return}clearTimeout(st);hush=true;f.addEventListener('pointerdown',()=>hush=false,{once:true,capture:true});S.d3=Math.random()<.5;V.x=V.y=0;K.onDim?.();roll(false,true)};addEventListener('fidget-shake',()=>requestAnimationFrame(surprise))}};
  return K}
// Pointer in units of the half-size, centre 0,0, y up. Left button or one finger plays; right button or two fingers move the view.
function touch(K,{down,move,up,cancel}){let id=null,rid=null,log=[],fing=new Map(),idle;const at=e=>{const r=main.getBoundingClientRect();return{x:(e.clientX-r.left-r.width/2)/K.U,y:-(e.clientY-r.top-r.height/2)/K.U,t:e.timeStamp}};
  const alive=()=>{main.classList.remove('idle');clearTimeout(idle);idle=setTimeout(()=>{if(id===null)main.classList.add('idle');else alive()},1000)};alive();
  let lx=0,ly=0;main.addEventListener('pointermove',e=>{if(e.clientX!==lx||e.clientY!==ly){lx=e.clientX;ly=e.clientY;alive()}});main.addEventListener('contextmenu',e=>e.preventDefault());
  main.addEventListener('pointerdown',e=>{e.preventDefault();alive();K.used();const p=at(e);try{main.setPointerCapture(e.pointerId)}catch{}
    if(e.pointerType==='touch'){fing.set(e.pointerId,p);if(fing.size===2){if(id!==null){id=null;cancel?.()}return}if(fing.size>2)return}
    else if(e.button===2||(e.button===0&&e.ctrlKey)){rid=e.pointerId;log=[p];return}
    if(e.button||id!==null)return;id=e.pointerId;log=[p];down?.(p);K.wake()});
  main.addEventListener('pointermove',e=>{
    if(fing.has(e.pointerId)&&fing.size>=2){const a=[...fing.values()].slice(0,2),c0={x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2},r0=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);fing.set(e.pointerId,at(e));const b=[...fing.values()].slice(0,2),c={x:(b[0].x+b[1].x)/2,y:(b[0].y+b[1].y)/2},r=Math.hypot(b[0].x-b[1].x,b[0].y-b[1].y);if(r0>.02&&r>.02)K.zoom(r/r0,c);K.swing(c.x-c0.x,c.y-c0.y);return}
    if(e.pointerId===rid){const p=at(e),q=log[0];K.swing(p.x-q.x,p.y-q.y);log=[p];return}
    if(e.pointerId!==id)return;for(const q of(e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e])){const p=at(q),b=log.at(-1);if(p.x===b.x&&p.y===b.y)continue;move?.(p,b);log.push(p)}while(log.length>2&&e.timeStamp-log[0].t>80)log.shift();K.wake()});
  const end=e=>{fing.delete(e.pointerId);if(e.pointerId===rid){rid=null;return}if(e.pointerId!==id)return;id=null;const a=log[0],b=log.at(-1),t=(b.t-a.t)/1000,ok=e.type==='pointerup'&&t>.01&&e.timeStamp-b.t<70&&!calm;up?.(ok?(b.x-a.x)/t:0,ok?(b.y-a.y)/t:0,b);K.wake()};main.addEventListener('pointerup',end);main.addEventListener('pointercancel',end);
  main.addEventListener('wheel',e=>{e.preventDefault();K.used();const d=e.deltaY*(e.deltaMode===1?16:1);K.zoom(Math.exp(-lim(d,-120,120)*(e.ctrlKey?.01:.0022)),at(e))},{passive:false})}
function pickPhoto(fn){const i=el('input',{type:'file',accept:'image/*'});i.onchange=()=>{const f=i.files[0];if(!f)return;const u=URL.createObjectURL(f),m=new Image();m.onload=()=>{const k=Math.min(1,1024/Math.max(m.naturalWidth,m.naturalHeight)),c=el('canvas',{width:Math.max(1,m.naturalWidth*k|0),height:Math.max(1,m.naturalHeight*k|0)});c.getContext('2d').drawImage(m,0,0,c.width,c.height);URL.revokeObjectURL(u);fn(c)};
  m.onerror=()=>{URL.revokeObjectURL(u);const h=$('hint');h.textContent='That picture didn’t open. Try a JPEG or PNG.';h.className=''};m.src=u;i.remove()};i.hidden=true;document.body.append(i);i.click()}
function glsl(gl,v,f){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,'#version 300 es\nprecision highp float;precision highp int;\n'+s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i).name;u[a.replace('[0]','')]=gl.getUniformLocation(p,a)}return{p,u}}
const FULL='void main(){vec2 p=vec2(gl_VertexID%2,gl_VertexID/2)*4.-1.;gl_Position=vec4(p,0,1);}';
function texture(gl,c){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);return t}
const VIEW='uniform mat3 Rv;uniform vec3 vw;'; // turning, then slide x, slide y, zoom
function setView(gl,u,K){const V=K.V;if(u.Rv)gl.uniformMatrix3fv(u.Rv,true,V.R);gl.uniform3f(u.vw,V.x,V.y,V.z)}
