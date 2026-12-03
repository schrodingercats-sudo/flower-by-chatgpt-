'use strict';
function createCoral(scene) {
let active = false;

const TAU=2*Math.PI;
let state=12907;
function rnd(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
const between=(a,b)=>a+(b-a)*rnd();
const garden=scene.querySelector('canvas:first-child'), plant=scene.querySelector('canvas:last-child');
const back=garden.getContext('2d'), front=plant.getContext('2d');
function surface(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function stops(g,values){for(const [offset,color] of values)g.addColorStop(offset,color);return g}
function dot(g,x,y,r,color){g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=color;g.fill()}
function line(g,x,y,cx,cy,ex,ey,width,color){g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(cx,cy,ex,ey);g.lineWidth=width;g.strokeStyle=color;g.lineCap='round';g.stroke()}

// Draw a folded leaf in local coordinates, then turn it toward its light source.
function leaf(g,x,y,angle,length,width,tone){
 g.save();g.translate(x,y);g.rotate(angle);const bend=between(-.13,.13)*length;
 const path=new Path2D();path.moveTo(0,0);path.bezierCurveTo(.23*length,-width,.67*length,bend-width*1.22,length,bend);path.bezierCurveTo(.74*length,bend+width,.29*length,width*1.22,0,0);
 const pigment=v=>'hsl('+ (91+tone*.25)+' 25% '+(v+tone)+'%)';
 g.fillStyle=stops(g.createLinearGradient(0,-width,length*.15,width),[[0,pigment(45)],[.36,pigment(35)],[.55,pigment(31)],[.57,pigment(23)],[.94,pigment(18)],[1,pigment(34)]]);g.fill(path);
 g.save();g.clip(path);
 // Fine lateral veins curve toward the tapered tip.
 for(let i=1;i<9;i++){const t=i/10,at=length*t,h=width*Math.sin(Math.PI*t);
  for(const s of [-1,1])line(g,at,bend*t*t,at+.10*length,bend*t+s*.18*h,at+.155*length,bend*t+s*.86*h,.55,'rgba(223,232,165,.26)');}
 for(let i=0;i<96;i++)dot(g,between(0,length),between(-width+Math.min(bend,0),width+Math.max(bend,0)),between(.15,.7),'rgba(235,235,177,.13)');
 line(g,0,0,length*.45,-.045*width,length,bend,1.05,'rgba(226,229,173,.75)');g.restore();
 g.strokeStyle='rgba(209,218,159,.38)';g.lineWidth=.8;g.stroke(path);g.restore();
}
function stem(g,x,y,cx,cy,ex,ey,w){
 line(g,x,y,cx,cy,ex,ey,w,'#43492b');line(g,x-w*.12,y,cx-w*.12,cy,ex,ey,w*.64,'#82834c');line(g,x-w*.23,y,cx-w*.23,cy,ex,ey,w*.20,'#b9ad72');
}
// A blossom has a colored throat, four pointed lobes and a central pollen mark.
function star(g,x,y,r,heading,tilt,warm){
 g.save();g.translate(x,y);g.rotate(heading);g.scale(1,tilt);g.rotate(between(-.65,.65));
 for(let k=0;k<4;k++){g.save();g.rotate(k*Math.PI/2+between(-.12,.12));const l=r*between(.85,1.14),w=l*between(.27,.43);
  g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-w*.57,-l*.12,-w*1.14,-l*.64,0,-l);g.bezierCurveTo(w*.82,-l*.8,w*1.25,-l*.28,0,0);
  g.fillStyle=stops(g.createLinearGradient(0,0,-w,-l),[[0,'#cb6764'],[.27,warm?'#f4a198':'#f5b6b2'],[.62,warm?'#ffb9b2':'#ffd9d2'],[1,warm?'#ffdbcc':'#ffebe2']]);g.fill();
  line(g,0,-.1*l,-w*.19,-.47*l,0,-.85*l,.44,'#ffe6dc91');g.restore();
 }dot(g,0,0,r*.13,'#ad514a');dot(g,-.02*r,-.055*r,r*.061,'#ffd49b');g.restore();
}
// Place florets on a shallow dome. Back-facing stalks are painted first.
function head(g,x,y,scale,number){
 g.save();g.translate(x,y);g.scale(scale,scale);
 const tips=[];
 for(let i=0;i<number;i++){const a=i*2.399963+between(-.17,.17),h=(i+rnd())/number,ring=Math.sqrt(1-h*h);
  const xx=Math.cos(a)*ring,zz=Math.sin(a)*ring;
  tips.push({x:xx*between(78,107),y:-h*73+zz*35-35+between(-6,6),z:zz,h,open:rnd()<.57,r:between(12,18),warm:rnd()<.44});}
 tips.sort((a,b)=>a.z-b.z);
 for(const f of tips){const bx=f.x*.28,by=8+f.z*8,base=[f.x*.57,f.y*.48],dx=f.x-base[0],dy=f.y-base[1],angle=Math.atan2(dy,dx),len=Math.hypot(dx,dy);
  line(g,bx,by,base[0]*.9,base[1]+10,f.x,f.y,2.8,f.z<0?'#98564d':'#b1604f');
  g.save();g.translate(...base);g.rotate(angle);const w=f.open?2.8:4.1;
  g.beginPath();g.moveTo(0,0);g.bezierCurveTo(len*.36,-w*.35,len*.75,-w*1.55,len,-w*.15);g.quadraticCurveTo(len+(f.open?0:4),0,len,w*.28);g.bezierCurveTo(len*.64,w*1.65,len*.64,w*.48,0,0);
  g.fillStyle=stops(g.createLinearGradient(0,-w,len*.03,w),[[0,'#ffb19b'],[.4,'#ec806f'],[.8,'#cc5e51'],[1,'#973f3f']]);g.fill();g.restore();
  if(!f.open){g.save();g.translate(f.x,f.y);g.rotate(angle);g.beginPath();g.moveTo(-12,-1);g.quadraticCurveTo(-6,-4.6,4,-.3);g.quadraticCurveTo(-2,3.7,-12,1.0);g.fillStyle='#ef897b';g.fill();line(g,-9,-1,-3,-1.4,3,-.4,.48,'#ffb6a4');g.restore();}
  if(f.open)star(g,f.x,f.y,f.r,Math.atan2(f.y+52,f.x)+Math.PI/2,.38+.56*Math.max(.12,f.z*.76+f.h*.53),f.warm);
 }g.restore();
}
function shoot(g){
 stem(g,340,870,296,660,301,364,9);
 stem(g,305,562,351,532,406,489,5.4);
 const blades=[[329,785,2.90,129,27],[324,754,-.55,160,31],[321,722,-2.20,130,30],[314,682,-.12,143,31],[308,629,-2.95,152,31],[308,623,-.86,124,23],[302,553,-2.48,128,28],[302,551,-.30,125,25],[302,486,-2.94,109,25],[301,476,-.65,122,27],[300,401,-2.47,104,26],[300,398,-.33,108,24],[384,506,-.78,65,15]];
 for(const [x,y,a,l,w] of blades)leaf(g,x,y,a,l,w,between(-5,9));
 head(g,406,484,.55,56);head(g,300,371,1,98);
}
function paintHedge(g,w,h){
 const grad=g.createLinearGradient(0,0,w*.2,h);stops(grad,[[0,'#dbdfd0'],[.17,'#c9cd9f'],[.44,'#778264'],[.66,'#425645'],[1,'#253c34']]);g.fillStyle=grad;g.fillRect(0,0,w,h);
 function glow(x,y,r,col){const a=g.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,col);a.addColorStop(1,'rgba(225,225,160,0)');g.fillStyle=a;g.fillRect(x-r,y-r,r*2,r*2);}
 for(let i=0;i<80;i++)glow(between(0,w),between(0,h*.48),between(12,82),'rgba(255,249,200,.32)');
 // Branch silhouettes and individually placed flecks of canopy.
 for(let j=0;j<9;j++){const x=between(-w*.25,w*1.2),base=between(.40,.74)*h;
  line(g,x,base,x+between(-50,50),h*.26,x+between(-135,135),-20,between(4,18),'rgba(57,68,52,.40)');
  line(g,x,base*.72,x+40,base*.45,x+between(105,190),-10,between(2,5),'rgba(63,72,57,.36)');}
 for(let i=0;i<1250;i++){const x=rnd()*w,y=rnd()*h*.56;if(Math.sin(x*.017+y*.021)+Math.cos(x*.034-y*.013)<-.35)continue;g.save();g.translate(x,y);g.rotate(between(-1,1));g.fillStyle='hsla('+between(64,114)+' 22% '+between(28,69)+'% / .38)';g.beginPath();g.ellipse(0,0,between(4,16),between(2,6),0,0,TAU);g.fill();g.restore();}
 for(let row=0;row<14;row++){const n=Math.ceil(w/32)+1;
  for(let k=0;k<n;k++){const x=(k+rnd()*.8)*w/(n-1),y=h*(.39+row*.051)+Math.sin(x*.009+row*.62)*30+between(-h*.055,h*.055);
   for(let i=0;i<7;i++){const a=between(-3.2,-.04),l=between(29,72)*(1+row*.025);g.save();g.translate(x,y);g.rotate(a);
    g.fillStyle='hsl('+between(92,130)+' '+between(13,30)+'% '+between(17,40)+'%)';g.beginPath();g.moveTo(0,0);g.bezierCurveTo(l*.4,-l*.31,l*.8,-l*.18,l,0);g.bezierCurveTo(l*.67,l*.24,l*.22,l*.25,0,0);g.fill();g.restore();}
   if(rnd()<.20){const r=between(10,22),cx=x+between(-10,10),cy=y-22;for(let s=0;s<54;s++){const a=rnd()*TAU,d=Math.sqrt(rnd());dot(g,cx+Math.cos(a)*d*r,cy+Math.sin(a)*d*r*.72,between(1.4,3.5),'hsl('+between(0,14)+' '+between(32,53)+'% '+between(50,77)+'%)');}}
  }
 }
}
let sprite,viewScale,W,H,ratio;
function prepare(){
 W=window.innerWidth;H=window.innerHeight;ratio=Math.min(window.devicePixelRatio||1,2,2400/Math.max(W,H));viewScale=Math.min(W/415,H/765);
 for(const c of [garden,plant]){c.width=Math.round(W*ratio);c.height=Math.round(H*ratio);}
 // Cache the distant hedge separately at a lower resolution for optical softness.
 const factor=Math.max(.65,H/820),bw=Math.max(1,Math.round(W/factor)),bh=Math.max(1,Math.round(H/factor));
 const bg=surface(Math.ceil(bw*.65),Math.ceil(bh*.65)),b=bg.getContext('2d');b.scale(.65,.65);state=91827;paintHedge(b,bw,bh);
 back.setTransform(ratio,0,0,ratio,0,0);back.filter='blur('+Math.max(2,Math.min(W,H)*.006)+'px)';back.drawImage(bg,-12,-12,W+24,H+24);back.filter='none';
 const shade=back.createLinearGradient(0,0,0,H);stops(shade,[[0,'rgba(255,250,222,.1)'],[.42,'rgba(35,52,40,.10)'],[1,'rgba(12,34,25,.28)']]);back.fillStyle=shade;back.fillRect(0,0,W,H);
 const q=Math.min(2.6,viewScale*ratio);sprite=surface(Math.ceil(510*q),Math.ceil(660*q));const g=sprite.getContext('2d');g.scale(q,q);g.translate(-66,-219);state=4210;shoot(g);
 draw();
}
let time=0,last=0,frameId=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,look=0,target=0;
function draw(){
 front.setTransform(ratio,0,0,ratio,0,0);front.clearRect(0,0,W,H);
 const floor=H+.04*H,root=Math.min(860,H/viewScale*.64+364);
 front.save();front.translate(W*.49,floor);front.scale(viewScale,viewScale);front.rotate((Math.sin(time*.72)*.007+Math.sin(time*1.41+.4)*.002)+look*.014);
 front.drawImage(sprite,66-302,219-root,510,660);
 // All foreground layers share the stem's pivot at the bottom of the frame.
 front.restore();
}
function queue(){if(active&&!frameId&&!document.hidden)frameId=requestAnimationFrame(tick)}
function tick(now){frameId=0;const dt=last?Math.min((now-last)/1000,.06):0;last=now;if(!paused)time+=dt;look+=(target-look)*(1-Math.exp(-dt*8));draw();if(!paused||Math.abs(look-target)>.001)queue();else last=0;}
plant.addEventListener('pointermove',e=>{target=e.clientX/W*2-1;queue()});plant.addEventListener('pointerleave',()=>{target=0;queue()});plant.addEventListener('pointerup',()=>{target=0;queue()});

function setActive(next) {
  active = next;
  cancelAnimationFrame(frameId);
  frameId = 0;
  last = 0;
  if (!active || document.hidden) return;
  if (W !== innerWidth || H !== innerHeight) prepare();
  queue();
}
window.addEventListener('resize', () => { if (active) prepare(); });
document.addEventListener('visibilitychange', () => setActive(active));
prepare();
return {
  setActive,
  get paused() { return paused; },
  toggle() { paused = !paused; last = 0; queue(); }
};
}
