// line motion kit: lib.js. Loaded before every reel's scene.js (render.py concatenates head + logo.js + lib.js + scene.js).
// Look: black ground, thin white line icons that draw on, one white dot that never jumps, soft halos, short captions.
// Everything is a pure function of t, so any frame renders on its own (stills, scrubbing, 60 fps export).
// A reel's scene.js only adds scenes, dot holds and sound cues, then calls KIT.start({...}). See example/scene.js.

// ---------- canvas, cues ----------
const W=1080,H=1920,CX=540,CY=990,CAP_Y=452;
const cv=document.getElementById('c'),ctx=cv.getContext('2d');
const Q=window.CUES||[];                       // from voice.py: [{t,dur,text,chunks:[{t,text}]}]
const CH=(i,j=0)=>Q[i].chunks[j].t;            // start of line i, chunk j (real word time)
const CHEND=(i,j=0)=>j+1<Q[i].chunks.length?CH(i,j+1):Q[i].t+Q[i].dur;
const LEND=i=>Q[i].t+Q[i].dur;                 // end of line i's speech

// ---------- math ----------
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const eOC=p=>1-Math.pow(1-p,3), eIOC=p=>p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2, eIC=p=>p*p*p;
const eBack=p=>{const c=1.70158;return 1+(c+1)*Math.pow(p-1,3)+c*Math.pow(p-1,2)};   // small overshoot, for pops
const seg=(t,a,d)=>clamp((t-a)/d);             // 0..1 progress of a window starting at a, length d
const pulse=(t,a,d)=>Math.max(0,1-Math.abs(t-a)/d);   // triangle bump peaking at a

// ---------- line primitives (p = draw-on progress 0..1; p<=0 draws nothing) ----------
function stroke(lw=3.4){ctx.strokeStyle='#fff';ctx.lineWidth=lw;ctx.lineCap='round';ctx.lineJoin='round'}
function plen(P){let L=0;for(let i=1;i<P.length;i++)L+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);return L}
function poly(P,p=1){
  p=clamp(p); if(p<=0||P.length<2)return;
  const L=plen(P)*p; let acc=0; ctx.beginPath(); ctx.moveTo(P[0][0],P[0][1]);
  for(let i=1;i<P.length;i++){
    const d=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);
    if(acc+d>=L){const f=d?(L-acc)/d:0;ctx.lineTo(lerp(P[i-1][0],P[i][0],f),lerp(P[i-1][1],P[i][1],f));break}
    ctx.lineTo(P[i][0],P[i][1]); acc+=d;
  }
  ctx.stroke();
}
const line=(x1,y1,x2,y2,p=1)=>poly([[x1,y1],[x2,y2]],p);
function circ(x,y,r,p=1,a0=-Math.PI/2){p=clamp(p);if(p<=0)return;ctx.beginPath();ctx.arc(x,y,r,a0,a0+Math.PI*2*p);ctx.stroke()}
function arcP(x,y,r,a0,a1,p=1){p=clamp(p);if(p<=0)return;ctx.beginPath();ctx.arc(x,y,r,a0,lerp(a0,a1,p),a1<a0);ctx.stroke()}
function rrPts(x,y,w,h,r){
  const P=[],n=8,c=[[x+w-r,y+r,-Math.PI/2],[x+w-r,y+h-r,0],[x+r,y+h-r,Math.PI/2],[x+r,y+r,Math.PI]];
  for(const [cx,cy,a] of c)for(let k=0;k<=n;k++){const b=a+Math.PI/2*k/n;P.push([cx+r*Math.cos(b),cy+r*Math.sin(b)])}
  P.push(P[0]); return P;
}
const rr=(x,y,w,h,r,p=1)=>poly(rrPts(x,y,w,h,r),p);   // rounded rect, draws on clockwise from top right

// ---------- light ----------
function dot(x,y,r=13,a=1){if(a<=0)return;ctx.save();ctx.globalAlpha*=a;ctx.fillStyle='#fff';ctx.shadowColor='rgba(255,255,255,.8)';ctx.shadowBlur=14;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.restore()}
function halo(x,y,R,a){if(a<=0)return;const g=ctx.createRadialGradient(x,y,0,x,y,R);g.addColorStop(0,`rgba(255,255,255,${.17*a})`);g.addColorStop(.5,`rgba(255,255,255,${.06*a})`);g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(x-R,y-R,R*2,R*2)}
function glowOn(g){ctx.shadowColor='rgba(255,255,255,.95)';ctx.shadowBlur=22*g}
function glowOff(){ctx.shadowBlur=0}
function ring(x,y,r,a){if(a<=0)return;ctx.save();ctx.globalAlpha*=a;stroke(2.6);glowOn(1);circ(x,y,r);glowOff();ctx.restore()}
function alpha(a,f){if(a<=0)return;ctx.save();ctx.globalAlpha*=a;f();ctx.restore()}
function at(x,y,s,f){ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.lineWidth/=s;f();ctx.restore()}   // draw f around (0,0), scaled, same stroke width
function clipAbove(y,f){ctx.save();ctx.beginPath();ctx.rect(0,0,W,y);ctx.clip();f();ctx.restore()}

// ---------- type (Montserrat 500/600/700 loaded by head.html) ----------
function txt(s,x,y,size,a=1,align='left',weight=600){if(a<=0)return;ctx.save();ctx.globalAlpha*=a;ctx.fillStyle='#fff';ctx.font=`${weight} ${size}px Montserrat`;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(s,x,y);ctx.restore()}
function tw(s,size,weight=600){ctx.save();ctx.font=`${weight} ${size}px Montserrat`;const w=ctx.measureText(s).width;ctx.restore();return w}
// typewriter: reveals characters with progress p
function typed(s,x,y,size,p,align='left'){txt(s.slice(0,Math.round(s.length*clamp(p))),x,y,size,p>0?1:0,align)}

// ---------- icons (all line art; p = draw-on progress) ----------
function page(x,y,w,h,p){   // browser window: frame, top bar, three dots
  rr(x,y,w,h,18,p);line(x,y+52,x+w,y+52,p*1.4-.3);
  alpha(clamp(p*2-1),()=>{for(let k=0;k<3;k++){ctx.beginPath();ctx.arc(x+30+k*22,y+26,5,0,Math.PI*2);ctx.stroke()}});
}
function laptop(x,y,w,h,p){  // screen top-left at (x,y); base below
  rr(x,y,w,h,14,eOC(seg(p,0,.6)));
  const b=seg(p,.55,.45);line(x-60,y+h+32,x+w+60,y+h+32,eOC(b));
  const cx=x+w/2;line(cx-50,y+h+32,cx-40,y+h+18,b*2-1);line(cx+50,y+h+32,cx+40,y+h+18,b*2-1);line(cx-40,y+h+18,cx+40,y+h+18,b*2-1);
}
function clock(x,y,r,p,hour=11){
  circ(x,y,r,eOC(seg(p,0,.7)));const s=eOC(seg(p,.7,.3));if(s<=0)return;
  const h=-Math.PI/2+hour/12*Math.PI*2;line(x,y,x+Math.cos(h)*r*.5*s,y+Math.sin(h)*r*.5*s);line(x,y,x,y-r*.72*s);
}
function sun(cx,cy,r,p,rays=1,rot=0){
  circ(cx,cy,r,p);
  for(let k=0;k<8;k++){const a=rot+k*Math.PI/4;line(cx+Math.cos(a)*(r+22),cy+Math.sin(a)*(r+22),cx+Math.cos(a)*(r+50),cy+Math.sin(a)*(r+50),rays*8-k)}
}
function moon(x,y,r,p){     // crescent outline as one closed path
  const ix=x+r*.5,iy=y-r*.3,ir=r*.85,P=[];
  const inside=(px,py)=>Math.hypot(px-ix,py-iy)<ir;
  const N=96;let start=0;for(let k=0;k<N;k++){const a=k/N*Math.PI*2;if(inside(x+r*Math.cos(a),y+r*Math.sin(a))&&!inside(x+r*Math.cos(a+Math.PI*2/N),y+r*Math.sin(a+Math.PI*2/N))){start=a+Math.PI*2/N;break}}
  let a=start;while(!inside(x+r*Math.cos(a),y+r*Math.sin(a))&&a<start+Math.PI*2){P.push([x+r*Math.cos(a),y+r*Math.sin(a)]);a+=Math.PI/90}
  const last=P[P.length-1],first=P[0];
  const b0=Math.atan2(last[1]-iy,last[0]-ix),b1=Math.atan2(first[1]-iy,first[0]-ix);
  let d=b1-b0;while(d>0)d-=Math.PI*2;if(-d>Math.PI)d+=Math.PI*2;
  for(let k=0;k<=40;k++){const b=b0+d*k/40;P.push([ix+ir*Math.cos(b),iy+ir*Math.sin(b)])}
  poly(P,p);
}
const DRILL_TIP=118;
function drill(x,y,s,p){    // profile, centred on (x,y); body, handle, chuck, bit draw in order
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.lineWidth/=s;
  rr(-120,-36,150,72,28,p*4);poly([[-30,36],[-44,128],[-84,128],[-74,36]],p*4-1);
  rr(30,-22,30,44,5,p*4-2);line(60,0,DRILL_TIP,0,p*4-3);ctx.restore();
}
const drillTip=(x,y,s)=>[x+DRILL_TIP*s,y];
function cup(x,y,p,t=0,steamSpeed=3){   // (x,y) = bottom centre; steam drifts with t
  poly([[x-40,y-70],[x-33,y],[x+33,y],[x+40,y-70]],p);arcP(x+44,y-38,20,-Math.PI/2,Math.PI/2,p*1.4-.4);
  const P=[];for(let s=0;s<=12;s++)P.push([x+Math.sin(s*.8+t*steamSpeed)*9,y-88-s*9]);alpha(.75,()=>poly(P,p*1.6-.6));
}
function phoneDown(x,y,p){rr(x,y-54,140,54,14,p);alpha(p,()=>{ctx.beginPath();ctx.arc(x+20,y-36,5,0,Math.PI*2);ctx.stroke()})}   // (x,y) = bottom left on a table
function phone(x,y,w,h,p){rr(x,y,w,h,26,p);line(x+w*.4,y+18,x+w*.6,y+18,p*2-1)}
function pencil(x,y,p,rot=-.7,lift=0){ctx.save();ctx.translate(x,y-lift);ctx.rotate(rot);poly([[0,0],[12,-22],[12,-170],[-12,-170],[-12,-22],[0,0]],p);line(-12,-140,12,-140,p*1.4-.4);line(-12,-22,12,-22,p*1.4-.4);ctx.restore()}
function check(x,y,s,p){poly([[x-s*.45,y],[x-s*.1,y+s*.35],[x+s*.5,y-s*.35]],p)}
function cross(x,y,s,p){line(x-s/2,y-s/2,x+s/2,y+s/2,p*2);line(x+s/2,y-s/2,x-s/2,y+s/2,p*2-1)}
function person(cx,cy,s,p){circ(cx,cy-s*.95,s*.42,p);arcP(cx,cy+s*.75,s*.82,Math.PI,2*Math.PI,p)}
function arrow(x1,y1,x2,y2,p,head=18){line(x1,y1,x2,y2,p);const a=Math.atan2(y2-y1,x2-x1),h=clamp(p*4-3);if(h>0){line(x2,y2,x2-Math.cos(a-.5)*head,y2-Math.sin(a-.5)*head,h);line(x2,y2,x2-Math.cos(a+.5)*head,y2-Math.sin(a+.5)*head,h)}}
function textLines(x,y,widths,gap,p,stagger=.13){widths.forEach((w,k)=>line(x,y+k*gap,x+w,y+k*gap,eOC(clamp((p-k*stagger)/.4))))}   // fake paragraph
function button(x,y,w,h,p){rr(x,y,w,h,h/4,p);line(x+w*.32,y+h/2,x+w*.68,y+h/2,p*1.5-.5)}
function bars(x,y,heights,p,bw=10,gap=8){heights.forEach((h,k)=>{const g=eOC(clamp(p*1.5-k*.2));if(g>0)poly([[x+k*(bw+gap),y],[x+k*(bw+gap),y-h*g],[x+k*(bw+gap)+bw,y-h*g],[x+k*(bw+gap)+bw,y]])})}
function doc(x,y,w,h,p,rows=4){rr(x,y,w,h,5,p*1.4);for(let k=0;k<rows;k++)line(x+10,y+14+k*12,x+w-10,y+14+k*12,p*3-1.4-k*.15)}

// ---------- logo ----------
let LOGO=null;
const LOGO_AR=(()=>{const m=LOGO_SVG.match(/viewBox="\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/);return m?m[2]/m[1]:.25})();   // height / width
function logo(x,y,w=520,a=1){if(!LOGO||a<=0)return;const h=w*LOGO_AR;ctx.save();ctx.globalAlpha*=a;ctx.drawImage(LOGO,x-w/2,y-h/2+(1-a)*20,w,h);ctx.restore()}
window.READY=new Promise(r=>{const im=new Image();im.onload=()=>{LOGO=im;r(true)};im.onerror=()=>r(false);
  im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(LOGO_SVG.replaceAll('currentColor','#fff'))});

// ---------- scenes: scene(t0, draw(lt,t), {noExit}) ----------
// One scene shows at a time. A scene grows out of the centre (0.7 to 1 over .35 s) and collapses back into it
// over the last EXIT seconds before the next one. Group beats that must stay continuous into ONE scene.
const V=[];
const scene=(t0,draw,o={})=>V.push(Object.assign({t0,draw},o));

// ---------- the dot: holds joined by eased glides, so it never teleports ----------
// hold(a, b, f): between a and b the dot sits at f(t) -> [x,y,r,alpha]. Between holds it glides (ease in-out).
const DK=[];
const hold=(a,b,f)=>DK.push({a,b,f:typeof f==='function'?f:()=>f});
const P=(x,y,r=13,al=1)=>[x,y,r,al];
function DOT(t){
  if(!DK.length)return null;
  let i=DK.length-1;while(i>0&&DK[i].a>t)i--;
  const k=DK[i];if(t<k.a)return k.f(k.a);
  if(t<=k.b||i===DK.length-1)return k.f(Math.min(t,k.b));
  const n=DK[i+1],u=eIOC(seg(t,k.b,n.a-k.b)),A=k.f(k.b),B=n.f(n.a);
  return A.map((v,j)=>lerp(v,B[j],u));
}

// ---------- sound cues (audio.py kinds) ----------
// pop tick(i) check(i) step accent pulse wire hit thud drop wipe chord | bed_stop (music ends) | hush(d: seconds of bed silence)
const EV=[];const sfx=(k,t,i,extra={})=>EV.push(Object.assign({k,t,i},extra));

// ---------- captions: one chunk at a time, from the voice cues ----------
const CAPS=[];Q.forEach((q,i)=>q.chunks.forEach((c,j)=>CAPS.push({t:c.t-.05,text:c.text,i,j})));

// ---------- boot ----------
// KIT.start({tail, exit, popOnScene, captions, captionY, captionSize, drawOver(t), duration})
const KIT={opts:{}};
KIT.start=function(o={}){
  const op=KIT.opts=Object.assign({tail:1.6,exit:.24,popOnScene:true,captions:true,captionY:CAP_Y,captionSize:46},o);
  window.DURATION=+(op.duration||((window.VO_END||0)+op.tail)).toFixed(2);
  if(op.popOnScene)V.forEach((v,k)=>{if(k)sfx('pop',v.t0)});
  V.sort((a,b)=>a.t0-b.t0);DK.sort((a,b)=>a.a-b.a);
  window.EVENTS=EV.sort((a,b)=>a.t-b.t);
  window.render=function(t){
    ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.shadowBlur=0;ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);
    if(V.length){
      let i=V.length-1;while(i>0&&V[i].t0>t)i--;
      const v=V[i],t1=i<V.length-1?V[i+1].t0:window.DURATION+1,lt=t-v.t0;
      const ex=v.noExit?0:eIOC(seg(t,t1-op.exit,op.exit)),en=i===0?1:eOC(seg(lt,0,.35));
      ctx.save();ctx.translate(CX,CY);const sc=lerp(.7,1,en)*(1-ex*.94);ctx.scale(sc,sc);ctx.translate(-CX,-CY);ctx.globalAlpha=1-ex*.8;
      stroke();v.draw(lt,t);ctx.restore();ctx.globalAlpha=1;
    }
    const d=DOT(t);if(d)dot(d[0],d[1],d[2],d[3]);
    if(op.drawOver)op.drawOver(t);
    if(op.captions){let c=null;for(const k of CAPS)if(k.t<=t)c=k;
      if(c){const a=eOC(seg(t,c.t,.12));txt(c.text,CX,op.captionY+(1-a)*6,op.captionSize,a,'center')}}
    const fo=seg(t,window.DURATION-.35,.35);if(fo>0){ctx.fillStyle=`rgba(0,0,0,${fo})`;ctx.fillRect(0,0,W,H)}
  };
};
