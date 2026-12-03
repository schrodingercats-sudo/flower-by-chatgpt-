'use strict';
function createWisteria(scene) {
let active = false;

// All geometry, colors and scenery are generated locally, with a repeatable seed.
function generator(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
const random=generator(824031), tau=2*Math.PI, range=(a,b)=>a+(b-a)*random();
const lerp=(a,b,t)=>a+(b-a)*t, blend=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
const sky=scene.querySelector('canvas:first-child'), garden=scene.querySelector('canvas:last-child');
const skyContext=sky.getContext('2d');
const gl=garden.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,powerPreference:'low-power'});
let fallback, width,height,dpr,spanX,spanY,focusX,focusY;
// Interleaved data: position, RGB, point diameter, sway, wind phase, particle kind.
let data=[];
function point(x,y,z,c,size,sway=0,phase=0,kind=0,light=1){data.push(x,y,z,c[0]*light,c[1]*light,c[2]*light,size,sway,phase,kind);}
function curve(p,t){const m=1-t;return p[0].map((_,i)=>m*m*m*p[0][i]+3*m*m*t*p[1][i]+3*m*t*t*p[2][i]+t*t*t*p[3][i]);}
const woodShadow=[.12,.10,.20],woodLight=[.49,.39,.52],stemShade=[.25,.29,.34];
// Sample a tube with longitudinal ridges for bark or a much finer flower stem.
function twig(path,r0,r1,n,thin=false,sway=0,phase=0){
 for(let i=0;i<n;i++){
  const t=random(),p=curve(path,t),q=curve(path,t+.002),a=range(0,tau),r=lerp(r0,r1,t)*(1+.075*Math.sin(a*8+t*17));
  const dx=q[0]-p[0],dy=q[1]-p[1],length=Math.hypot(dx,dy)||1,nx=-dy/length,ny=dx/length;
  const edge=Math.cos(a),front=Math.sin(a),lit=Math.max(0,(-nx*.45+ny*.78)*edge+.38*front);
  const c=thin?blend(stemShade,[.57,.52,.57],lit):blend(woodShadow,woodLight,lit*(.7+.25*Math.sin(13*a+t*16)));
  point(p[0]+nx*r*edge,p[1]+ny*r*edge,p[2]+r*front,c,thin?.022:range(.021,.039),sway*t*t,phase,0,range(.83,1.16));
 }
}
const limb=[[8,2.08,-.12],[4,4.65,-.18],[-1.5,3.08,.03],[-6.75,2.72,-.35]];
const spur=[[3.85,3.44,-.10],[2.35,3.48,.18],[1.05,2.43,.34],[-.75,2.46,.45]];
const far=[[-.25,3.40,-.2],[-1.65,3.75,-.40],[-3.3,3.9,-.3],[-5.7,4.5,-.4]];
twig(limb,.31,.032,16700);twig(spur,.14,.018,4200);twig(far,.084,.012,2700);
// A second vine actually wraps around the main limb.
for(let i=0;i<8600;i++){
 const t=random(),p=curve(limb,t),a=32*t+.8,r=lerp(.31,.045,t),h=range(0,tau),rr=lerp(.082,.015,t);
 point(p[0],p[1]+r*Math.sin(a)+rr*Math.cos(h),p[2]+r*Math.cos(a)+rr*Math.sin(h),blend(woodShadow,woodLight,.36+.30*Math.cos(h)),.028);
}
// Each leaflet is a folded, tapered blade with a lit midrib.
function leaf(x,y,z,dx,dy,depth,length,phase){
 const mag=Math.hypot(dx,dy),nx=-dy/mag,ny=dx/mag,w=length*range(.13,.19);
 for(let k=0;k<340;k++){
  const u=random(),v=range(-1,1),r=w*Math.pow(Math.sin(Math.PI*u),.82),bend=.11*length*Math.sin(Math.PI*u);
  const c=blend([.08,.15,.19],[.40,.54,.48],.20+.28*(v<0)+.15*u+.13*Math.sin(6*u));
  const vein=Math.abs(v)<.048?.19:0;
  point(x+dx*u+nx*r*v,y+dy*u+ny*r*v-bend,z+depth*u+r*(1-Math.abs(v))*.75,c.map(b=>b+vein),range(.020,.032),.008+u*.019,phase,0,range(.8,1.13));
 }
}
function frond(p,dx,dy,scale){
 const end=[p[0]+dx,p[1]+dy,p[2]+.05], path=[p,[p[0]+dx*.32,p[1]+.14,p[2]],[p[0]+dx*.73,p[1]+dy*.5,p[2]+.03],end];
 twig(path,.016,.005,240,true);const len=Math.hypot(dx,dy), phase=range(0,tau);
 for(let j=0;j<6;j++)for(const side of [-1,1]){
  const t=(j+.5)/6.9,a=curve(path,t+.025*side),l=scale*(1-.56*t), vx=dx/len,vy=dy/len;
  leaf(...a,(.53*vx-side*.77*vy)*l,(.53*vy+side*.77*vx)*l-.12*l,range(-.12,.14),l,phase);
 }
 leaf(...end,dx/len*scale*.48,dy/len*scale*.48,.04,scale*.5,phase);
}
for(const [path,t,dx,dy,l] of [[limb,.14,.75,-1.20,.65],[limb,.21,1.43,.36,.73],[limb,.31,-1.3,.70,.7],[limb,.43,1.1,-.72,.57],[limb,.56,-1.4,.41,.65],[limb,.67,-1.3,-.62,.54],[limb,.82,-1.15,.30,.62],[limb,.93,-.9,-.75,.53],[spur,.51,1.28,-.65,.56],[spur,.9,-.88,-.4,.52],[far,.45,-1.25,.38,.57]])frond(curve(path,t),dx,dy,l);
// A pea-family blossom: broad notched standard, two smaller wings, and a pale keel.
// Sample each petal as a cupped polar surface; its edge catches the moonlight.
const palettes=[[[.26,.15,.55],[.69,.54,.96],[.91,.81,1]],[[.34,.17,.55],[.78,.52,.92],[.98,.81,.99]],[[.25,.22,.55],[.60,.57,.94],[.85,.84,1]]];
function flower(x,y,z,size,angle,tilt,sway,phase,palette,shade){
 const cs=Math.cos(angle),sn=Math.sin(angle),ct=Math.cos(tilt),st=Math.sin(tilt);
 function petal(kind,side,count){
  for(let i=0;i<count;i++){
   const a=range(0,tau),r=Math.sqrt(random()),u=r*Math.cos(a),v=r*Math.sin(a);let px,py,pz,t;
   if(kind===0){px=u*(.79+.14*v);py=.28+.63*v-.16*Math.exp(-19*u*u)*Math.max(0,v);pz=-.18+.22*r*r+.15*u*u;t=.48+.33*v+.15*r;}
   else if(kind===1){px=side*(.30+.25*u-.15*v);py=-.15+.43*v;pz=.14+.16*(1-u*u)+.10*v;t=.41+.37*v+.21*side*u;}
   else {px=.17*u;py=-.22+.30*v;pz=.33+.08*(1-r*r);t=.68+.22*v;}
   let c=blend(palette[0],palette[1],Math.max(0,Math.min(1,t)));
   const rim=Math.max(0,(r-.85)/.15)*(.24+.23*Math.max(0,v));c=blend(c,palette[2],rim+(kind===2?.21:0));
   if(kind===0 && u*u*15+(v+.46)*(v+.46)*8<.70)c=blend(c,[1,.85,.68],.72);
   const xx=px*cs+pz*sn,zz=-px*sn+pz*cs;
   point(x+size*(xx*ct-py*st),y+size*(xx*st+py*ct),z+size*zz,c,size*range(.062,.105),sway,phase,0,shade*range(.90,1.11));
  }
 }
 petal(0,0,300);petal(1,-1,105);petal(1,1,105);petal(2,0,65);
}
function cluster(path,t,length,scale,lean,depth,pal){
 const p=curve(path,t),phase=range(0,tau),bend=range(-.20,.20),rotation=range(0,tau), stem= [p,[p[0]+lean*.40,p[1]-.27*length,p[2]+depth*.6],[p[0]+lean+bend,p[1]-.63*length,p[2]+depth],[p[0]+lean,p[1]-length,p[2]+depth+.06]];
 twig(stem,.027*scale,.009,850,true,.12,phase);
 const count=Math.round(length/scale*4.35),palette=palettes[pal];
 for(let j=0;j<count;j++){
  const u=.035+.94*j/(count-1),a=rotation+j*2.39996+range(-.2,.2),at=curve(stem,u);
  const profile=(.14+.94*Math.pow(1-u,.72))*Math.min(1,.53+u*4.5),s=scale*profile*range(.87,1.13),spread=s*(.73+.22*Math.sin(3.3*u));
  const x=at[0]+Math.sin(a)*spread,y=at[1]-.25*s,z=at[2]+Math.cos(a)*spread;
  for(let k=0;k<36;k++){const f=k/35;point(lerp(at[0],x,f),lerp(at[1],y,f)+.055*s*Math.sin(Math.PI*f),lerp(at[2],z,f),[.42,.43,.48],.016,.12*u*u,phase);}
  flower(x,y,z,s,a,range(-.20,.20)+.22*Math.sin(a),.12*u*u,phase,palette,(.89+.17*Math.cos(a))*(.96+.07*u));
 }
}
// Separate racemes originate on the branches. Spacing and length give the spray its silhouette.
for(const [path,t,len,s,lean,z,pal] of [
 [far,.70,1.86,.39,-.32,-.54,2],[limb,.91,1.75,.38,-.25,-.1,1],[limb,.80,3.21,.45,-.39,.06,0],
 [limb,.72,2.10,.41,-.25,-.51,2],[limb,.60,3.66,.51,-.46,-.18,1],[limb,.52,2.38,.40,.15,-.48,0],
 [spur,.94,4.28,.64,-.37,.44,0],[spur,.65,3.13,.49,.16,.05,2],[spur,.32,3.95,.58,.23,.31,1],
 [limb,.37,2.20,.42,-.18,-.43,2],[limb,.24,3.18,.51,.36,-.09,0],[limb,.12,4.46,.60,-.20,.28,1],
 [limb,.045,2.75,.52,-.12,.3,2]])cluster(path,t,len,s,lean,z,pal);
// Fireflies and petal-shaped flecks use a separate blended pass.
const solidCount=data.length/10;
for(let i=0;i<90;i++)point(range(-9,9),range(-4.6,3.5),range(-1,1),[.96,.83,.64],range(.036,.09),1,range(0,tau),1);
for(let i=0;i<50;i++)point(range(-9,9),range(-5,5),range(-.8,1.4),[.86,.72,1],range(.035,.085),1,range(0,tau),2);
const verts=new Float32Array(data),count=verts.length/10;data=null;
function paintSky(){
 const g=skyContext,w=width,h=height,rng=generator(1001);g.setTransform(dpr,0,0,dpr,0,0);
 const night=g.createLinearGradient(0,0,0,h);[[0,'#090c20'],[.43,'#272349'],[.72,'#595078'],[1,'#211e3d']].forEach(([t,c])=>night.addColorStop(t,c));g.fillStyle=night;g.fillRect(0,0,w,h);
 const mx=w*(w<h?.22:.28),my=h*(w<h?.39:.43),mr=.055*Math.min(w,h);
 function glow(x,y,r,colors){const grad=g.createRadialGradient(x,y,0,x,y,r);for(const [at,c] of colors)grad.addColorStop(at,c);g.fillStyle=grad;g.fillRect(x-r,y-r,r*2,r*2);}
 glow(mx,my,mr*6,[[0,'#cfc5f06b'],[.27,'#ada4e132'],[1,'#9790dc00']]);
 for(let i=0;i<430;i++){let x=rng()*w,y=rng()*h*.78,r=.15+.72*rng();g.fillStyle=`rgba(224,220,255,${(.13+rng()*.51)*(1-y/h)})`;g.beginPath();g.arc(x,y,r,0,tau);g.fill();}
 glow(mx,my,mr*1.5,[[0,'#fff6ef'],[.66,'#f7effc'],[.68,'#e2cfe050'],[1,'#eee0ff00']]);
 g.save();g.beginPath();g.arc(mx,my,mr,0,tau);g.clip();const moon=g.createLinearGradient(mx-mr,my-mr,mx+mr,my+mr);moon.addColorStop(0,'#fff5e2');moon.addColorStop(1,'#d8cbdc');g.fillStyle=moon;g.fillRect(mx-mr,my-mr,mr*2,mr*2);
 for(let i=0;i<150;i++){const x=mx+(rng()*2-1)*mr,y=my+(rng()*2-1)*mr,r=mr*(.02+.12*rng());glow(x,y,r,[[0,'#6f638714'],[1,'#8f7e9900']]);}g.restore();
 // Ink-like mountain ridges, from distant lavender slopes to the nearest pines.
 for(let layer=0;layer<4;layer++){
  const tones=['#665a7d','#4e4568','#342f50','#1c1d34'];const profile=x=>{const u=x/w;return h*(.665+layer*.083 +.042*Math.sin(u*8+layer*2)+.030*Math.sin(u*17+layer*4)+.012*Math.sin(u*38+layer)+.006*Math.sin(u*71+layer*3)+.002*Math.sin(u*207));};
  g.fillStyle=tones[layer];g.beginPath();g.moveTo(0,h);for(let x=0;x<=w+3;x+=3)g.lineTo(x,profile(x));g.lineTo(w+3,h);g.closePath();g.fill();
  if(layer>0){for(let i=0;i<w*.64;i++){const x=rng()*w,y=profile(x)+1,sz=(1+rng()*3)*layer*h/750;g.beginPath();g.moveTo(x-sz*.26,y+2);g.lineTo(x,y-sz);g.lineTo(x+sz*.28,y+2);g.fill();}}
  if(layer<3){const y=h*(.74+layer*.07),mist=g.createLinearGradient(0,y-h*.09,0,y+h*.07);mist.addColorStop(0,'#bfa7e100');mist.addColorStop(.56,'#bfa7e118');mist.addColorStop(1,'#bfa7e100');g.fillStyle=mist;g.fillRect(0,y-h*.09,w,h*.16);}
 }
}
const vertex=`precision highp float;
attribute vec3 position,color; attribute vec4 detail;
uniform vec2 extent,focus,look;uniform float time,pixelScale;
varying mediump vec3 tint;varying mediump float kind,alpha,phase;
void main(){vec3 p=position;float sway=detail.y;phase=detail.z;kind=detail.w;alpha=1.;
 if(kind<.5){p.x+=sway*(sin(time*.84+phase)+.38*sin(time*1.41+phase));p.z+=sway*.48*cos(time*.69+phase);p.y+=sway*.13*sin(time*.8+phase);}
 else if(kind<1.5){p.x+=.19*sin(time*.45+phase);p.y+=.13*cos(time*.63+phase);alpha=.22+.73*pow(.5+.5*sin(time*1.22+phase),2.);}
 else{p.y=5.-mod(5.-p.y+time*(.11+.018*phase),10.);p.x+=.42*sin(phase+p.y*1.3+time*.35);alpha=.66;}
 float ax=look.x*.115,ay=look.y*.065;float x=p.x-focus.x;vec3 q=vec3(cos(ax)*x+sin(ax)*p.z,p.y-focus.y,-sin(ax)*x+cos(ax)*p.z);
 q.y=cos(ay)*q.y-sin(ay)*q.z;gl_Position=vec4(q.xy/extent,-q.z*.12,1.);gl_PointSize=max(1.12,pixelScale*detail.x*(kind>.5&&kind<1.5?2.7:1.));tint=color;if(kind>1.5)phase+=time*.85;
}`;
const fragment=`precision mediump float;varying mediump vec3 tint;varying mediump float kind,alpha,phase;
void main(){vec2 uv=gl_PointCoord*2.-1.; if(kind>1.5){float a=phase;uv=mat2(cos(a),-sin(a),sin(a),cos(a))*uv;uv.y*=2.35;}
 float r=dot(uv,uv);if(r>1.)discard;float opacity=alpha;if(kind>.5&&kind<1.5)opacity*=exp(-3.8*r);gl_FragColor=vec4(tint,opacity);}`;
let program,buffer,uniforms;
function prepareGL(){
 function compile(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
 program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,verts,gl.STATIC_DRAW);
 for(const [name,n,offset] of [['position',3,0],['color',3,12],['detail',4,24]]){const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,40,offset);}
 uniforms=Object.fromEntries(['extent','focus','look','time','pixelScale'].map(n=>[n,gl.getUniformLocation(program,n)]));gl.clearColor(0,0,0,0);
}
if(gl){prepareGL();garden.addEventListener('webglcontextlost',e=>e.preventDefault());garden.addEventListener('webglcontextrestored',()=>{prepareGL();resize();});}
else fallback=garden.getContext('2d');
let lookX=0,lookY=0,targetX=0,targetY=0,clock=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
let fallbackImage;
function resize(){
 width=innerWidth;height=innerHeight;dpr=Math.min(devicePixelRatio||1,1.8,2400/Math.max(width,height));
 for(const el of [sky,garden]){el.width=Math.round(width*dpr);el.height=Math.round(height*dpr);}
 const aspect=width/height;spanY=Math.max(3.98,Math.min(5.0,5.8/aspect));spanX=spanY*aspect;focusX=aspect<.9?-.55:.02;focusY=aspect<.9?.72:.28;
 paintSky();if(gl)gl.viewport(0,0,garden.width,garden.height);else bakeFallback();draw();
}
function bakeFallback(){
 // Draw a cached, depth-sorted version of the same point cloud on older browsers.
 fallbackImage=document.createElement('canvas');fallbackImage.width=garden.width;fallbackImage.height=garden.height;const ctx=fallbackImage.getContext('2d');
 const indices=Array.from({length:solidCount},(_,i)=>i*10).sort((a,b)=>verts[a+2]-verts[b+2]),px=garden.height/(2*spanY);
 for(const i of indices){const x=(verts[i]-focusX)*px+garden.width/2,y=garden.height/2-(verts[i+1]-focusY)*px,r=Math.max(1,verts[i+6]*px);if(x<0||x>garden.width||y<0||y>garden.height)continue;ctx.fillStyle=`rgb(${Math.round(verts[i+3]*255)},${Math.round(verts[i+4]*255)},${Math.round(verts[i+5]*255)})`;ctx.fillRect(x-r/2,y-r/2,r,r);}
}
function draw(){if(!gl){fallback.clearRect(0,0,garden.width,garden.height);fallback.drawImage(fallbackImage,0,0);const px=garden.height/(2*spanY);for(let j=solidCount;j<count;j++){const i=j*10,ph=verts[i+8],petal=verts[i+9]>1.5;let y=verts[i+1],x=verts[i];if(petal){y=5-((5-y+clock*(.11+.018*ph))%10);x+=.42*Math.sin(ph+y*1.3+clock*.35);}else{x+=.19*Math.sin(clock*.45+ph);y+=.13*Math.cos(clock*.63+ph);}fallback.fillStyle=petal?'#dbbaff88':`rgba(250,224,171,${.38+.28*Math.sin(ph+clock)})`;fallback.beginPath();fallback.ellipse((x-focusX)*px+garden.width/2,garden.height/2-(y-focusY)*px,verts[i+6]*px*.50,verts[i+6]*px*(petal?.22:.50),ph+clock*.5,0,tau);fallback.fill();}return;}
 if(gl.isContextLost())return;gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform2f(uniforms.extent,spanX,spanY);gl.uniform2f(uniforms.focus,focusX,focusY);gl.uniform2f(uniforms.look,lookX,lookY);gl.uniform1f(uniforms.time,clock);gl.uniform1f(uniforms.pixelScale,garden.height/(2*spanY));
 gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.drawArrays(gl.POINTS,0,solidCount);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.drawArrays(gl.POINTS,solidCount,count-solidCount);
}
let previous=0,frameID=0;
function requestFrame(){if(active&&!frameID&&!document.hidden)frameID=requestAnimationFrame(tick);}
function tick(stamp){frameID=0;const dt=previous?Math.min(.05,(stamp-previous)/1000):0;previous=stamp;if(!paused)clock+=dt;
 const f=1-Math.exp(-dt*7);lookX+=(targetX-lookX)*f;lookY+=(targetY-lookY)*f;draw();if(!paused||Math.abs(targetX-lookX)+Math.abs(targetY-lookY)>.001)requestFrame();else previous=0;}
garden.addEventListener('pointermove',e=>{targetX=e.clientX/width*2-1;targetY=e.clientY/height*2-1;requestFrame();});
function center(){targetX=targetY=0;requestFrame();}garden.addEventListener('pointerleave',center);garden.addEventListener('pointerup',e=>{if(e.pointerType==='touch')center();});

function setActive(next) {
  active = next;
  cancelAnimationFrame(frameID);
  frameID = 0;
  previous = 0;
  if (!active || document.hidden) return;
  if (width !== innerWidth || height !== innerHeight) resize();
  requestFrame();
}
window.addEventListener('resize', () => { if (active) resize(); });
document.addEventListener('visibilitychange', () => setActive(active));
resize();
return {
  setActive,
  get paused() { return paused; },
  toggle() { paused = !paused; previous = 0; requestFrame(); }
};
}
