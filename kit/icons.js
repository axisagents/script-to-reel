// line motion kit: icons.js. Second drawing set, loaded after lib.js. Same rules: line art, p = draw-on 0..1,
// pure functions of their arguments. UI parts take a top-left (x,y); objects take a centre (x,y) and a size s.
// Items that move on their own take t (seconds) and t0 (start time).

// ---------- helpers ----------
const rnd=i=>{const s=Math.sin(i*127.1+311.7)*43758.5453;return s-Math.floor(s)};         // stable 0..1 noise
const stag=(p,k,n,span=.5)=>clamp((p-(n>1?k*(1-span)/(n-1):0))/span);                      // item k of n, staggered
function arcPts(cx,cy,r,a0,a1,n=24){const P=[];for(let k=0;k<=n;k++){const a=lerp(a0,a1,k/n);P.push([cx+r*Math.cos(a),cy+r*Math.sin(a)])}return P}
function ptAt(P,p){   // point at fraction p along a polyline (to park the dot on a drawing head)
  const L=plen(P)*clamp(p);let acc=0;
  for(let i=1;i<P.length;i++){const d=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);
    if(acc+d>=L){const f=d?(L-acc)/d:0;return[lerp(P[i-1][0],P[i][0],f),lerp(P[i-1][1],P[i][1],f)]}acc+=d}
  return P[P.length-1].slice();
}
function fillRR(x,y,w,h,r,a=1){if(a<=0||w<=0)return;ctx.save();ctx.globalAlpha*=a;ctx.fillStyle='#fff';ctx.beginPath();ctx.roundRect(x,y,w,h,Math.min(r,w/2,h/2));ctx.fill();ctx.restore()}
function fillPoly(P,a=1){if(a<=0)return;ctx.save();ctx.globalAlpha*=a;ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(P[0][0],P[0][1]);for(const q of P)ctx.lineTo(q[0],q[1]);ctx.closePath();ctx.fill();ctx.restore()}
function lw(w,f){ctx.save();ctx.lineWidth=w;f();ctx.restore()}
const quadPts=(a,c,b,n=20)=>Array.from({length:n+1},(_,k)=>{const u=k/n;return[(1-u)*(1-u)*a[0]+2*u*(1-u)*c[0]+u*u*b[0],(1-u)*(1-u)*a[1]+2*u*(1-u)*c[1]+u*u*b[1]]});

// ---------- web / page parts ----------
function cursor(x,y,p,s=1){   // arrow, tip at (x,y)
  const P=[[0,0],[0,46],[11,35],[20,55],[29,51],[20,32],[34,32],[0,0]].map(q=>[x+q[0]*s,y+q[1]*s]);poly(P,p);
}
function cursorClick(x,y,t,t0){const k=seg(t,t0,.45);if(k>0&&k<1)ring(x,y,10+40*eOC(k),1-k)}
function form(x,y,w,rows,p,filled=-1){
  for(let k=0;k<rows;k++){const q=stag(p,k,rows,.6),yy=y+k*120;
    line(x,yy,x+w*.3,yy,q*2);rr(x,yy+20,w,66,14,q*1.6-.4);
    if(k===filled)line(x+24,yy+53,x+w*.55,yy+53,q*3-2);}
}
function priceCard(x,y,w,h,p,price='$400',bullets=3){
  rr(x,y,w,h,22,p);line(x+36,y+50,x+w*.45,y+50,p*2-.4);
  txt(price,x+36,y+130,72,clamp(p*3-1),'left',700);
  for(let k=0;k<bullets;k++){const q=clamp(p*3-1.3-k*.2);alpha(q,()=>{ctx.beginPath();ctx.arc(x+44,y+210+k*48,5,0,Math.PI*2);ctx.stroke()});line(x+66,y+210+k*48,x+w-60-k*30,y+210+k*48,q)}
  button(x+36,y+h-100,w-72,66,clamp(p*3-2));
}
function priceTag(x,y,s,p,label=''){
  poly([[x-s,y-s*.42],[x+s*.55,y-s*.42],[x+s,y],[x+s*.55,y+s*.42],[x-s,y+s*.42],[x-s,y-s*.42]],p);
  circ(x+s*.55,y,s*.08,p*2-1);if(label)txt(label,x-s*.22,y,s*.42,clamp(p*2-1),'center',700);
}
function navbar(x,y,w,p){
  rr(x,y,w,90,22,p);circ(x+48,y+45,15,p*2-.6);
  for(let k=0;k<3;k++)line(x+w-330+k*80,y+45,x+w-280+k*80,y+45,p*2-.8-k*.12);
  rr(x+w-120,y+22,92,46,23,p*2-1);
}
function hero(x,y,w,p){
  lw(14,()=>{line(x,y,x+w,y,stag(p,0,5));line(x,y+44,x+w*.7,y+44,stag(p,1,5))});
  line(x,y+100,x+w*.85,y+100,stag(p,2,5));line(x,y+132,x+w*.6,y+132,stag(p,3,5));
  button(x,y+176,w*.42,70,stag(p,4,5));
}
function cardGrid(x,y,cols,rows,cw,ch,gap,p,hi=-1){
  const n=cols*rows;for(let k=0;k<n;k++){const cx=x+(k%cols)*(cw+gap),cy=y+Math.floor(k/cols)*(ch+gap),q=stag(p,k,n,.4);
    if(k===hi){glowOn(q);rr(cx,cy,cw,ch,14,q);glowOff()}else alpha(hi>=0?.55:1,()=>rr(cx,cy,cw,ch,14,q));
    line(cx+16,cy+ch-26,cx+cw*.6,cy+ch-26,q*2-1);}
}
function toggle(x,y,p,on=0){
  rr(x,y,124,66,33,p);const kx=lerp(x+33,x+91,eIOC(clamp(on)));
  alpha(clamp(p*2-1),()=>{circ(kx,y+33,22);fillRR(kx-22,y+11,44,44,22,on*.95)});
}
function checkbox(x,y,s,p,checked=0){rr(x-s/2,y-s/2,s,s,s*.2,p);check(x,y,s*.62,checked)}
function progressBar(x,y,w,p,fill=0){rr(x,y,w,30,15,p);fillRR(x+6,y+6,(w-12)*clamp(fill),18,9,clamp(p*2-1))}
function scrollbar(x,y,h,p,pos=0){alpha(.4,()=>line(x,y,x,y+h,p));fillRR(x-6,y+clamp(pos)*(h-130),12,130,6,clamp(p*2-1))}
function tabs(x,y,w,n,p,active=0){
  const tw_=w/n;for(let k=0;k<n;k++){const x0=x+k*tw_,x1=x0+tw_-6,q=stag(p,k,n,.6);
    alpha(k===active?1:.55,()=>poly([[x0,y+56],[x0+14,y],[x1-14,y],[x1,y+56]],q));
    if(k!==active)line(x0,y+56,x1+6,y+56,q);}
}
function search(x,y,w,p,q='',qp=0){
  rr(x,y,w,84,42,p);circ(x+46,y+38,15,p*2-.6);line(x+57,y+49,x+68,y+60,p*2-1);
  if(q)typed(q,x+94,y+42,36,qp);
}
function loader(x,y,r,t,a=1){alpha(a,()=>{const s=t*5,l=1.4+Math.sin(t*3)*1.1;arcP(x,y,r,s,s+l)})}
function cookieBanner(x,y,w,p){
  rr(x,y,w,180,24,p);line(x+34,y+48,x+w*.7,y+48,p*2-.6);line(x+34,y+84,x+w*.5,y+84,p*2-.8);
  rr(x+w-330,y+112,140,48,24,p*2-1);rr(x+w-174,y+112,140,48,24,p*2-1);
}

// ---------- devices / objects (centre x,y; size s) ----------
function phoneScreen(x,y,w,h,p,content){   // top-left; content(sx,sy,sw,sh) draws clipped inside the screen
  phone(x,y,w,h,p);if(!content||p<.5)return;
  ctx.save();ctx.beginPath();ctx.roundRect(x+12,y+40,w-24,h-64,14);ctx.clip();content(x+12,y+40,w-24,h-64);ctx.restore();
}
function watch(x,y,r,p,t=0){
  rr(x-r*.62,y-r*1.85,r*1.24,r*.9,12,p*1.5);rr(x-r*.62,y+r*.95,r*1.24,r*.9,12,p*1.5);
  circ(x,y,r,p);const s=clamp(p*2-1);if(s<=0)return;
  const a=t*Math.PI*2/6-Math.PI/2;line(x,y,x+Math.cos(a)*r*.7*s,y+Math.sin(a)*r*.7*s);line(x,y,x+r*.42*s,y);
}
function envelope(x,y,w,p,open=0){   // top-left
  const h=w*.64;rr(x,y,w,h,10,p);
  poly([[x,y+4],[x+w/2,lerp(y+h*.55,y-h*.5,eIOC(clamp(open)))],[x+w,y+4]],p*1.5-.5);
  alpha(.5,()=>{line(x,y+h,x+w*.4,y+h*.5,p*2-1);line(x+w,y+h,x+w*.6,y+h*.5,p*2-1)});
}
function bell(x,y,s,p,t=0,shake_=0){
  ctx.save();ctx.translate(x,y-s*.5);ctx.rotate(Math.sin(t*28)*.28*shake_);ctx.translate(-x,-(y-s*.5));
  const P=[[x-s*.52,y+s*.4],[x-s*.38,y+s*.25],[x-s*.38,y-s*.05],...arcPts(x,y-s*.05,s*.38,Math.PI,2*Math.PI),[x+s*.38,y+s*.25],[x+s*.52,y+s*.4],[x-s*.52,y+s*.4]];
  poly(P,p);circ(x,y+s*.52,s*.08,p*2-1);circ(x,y-s*.5,s*.06,p*2-1);ctx.restore();
}
function cart(x,y,s,p){
  poly([[x-s*.7,y-s*.5],[x-s*.5,y-s*.5],[x-s*.3,y+s*.22],[x+s*.55,y+s*.22],[x+s*.72,y-s*.32],[x-s*.43,y-s*.32]],p);
  circ(x-s*.2,y+s*.44,s*.09,p*2-1);circ(x+s*.42,y+s*.44,s*.09,p*2-1);
}
function bag(x,y,s,p){
  poly([[x-s*.45,y-s*.22],[x+s*.45,y-s*.22],[x+s*.52,y+s*.58],[x-s*.52,y+s*.58],[x-s*.45,y-s*.22]],p);
  arcP(x,y-s*.22,s*.22,Math.PI,2*Math.PI,p*2-1);
}
function creditCard(x,y,w,p){   // top-left
  const h=w*.63;rr(x,y,w,h,w*.06,p);rr(x+w*.1,y+h*.24,w*.16,h*.2,6,p*2-1);
  for(let k=0;k<4;k++)line(x+w*.1+k*w*.2,y+h*.68,x+w*.24+k*w*.2,y+h*.68,p*3-2-k*.15);
}
function coin(x,y,r,p,sym='$'){circ(x,y,r,p);alpha(.6,()=>circ(x,y,r*.8,p*1.5-.5));txt(sym,x,y+2,r*.95,clamp(p*2-1),'center',700)}
function coinStack(x,y,w,n,p){   // bottom-centre; coins rise one by one
  for(let k=0;k<n;k++){const q=stag(p,k,n,.35),yy=y-k*26-(1-eOC(q))*30;if(q>0)alpha(q,()=>rr(x-w/2,yy-22,w,22,11))}
}
function keyIcon(x,y,s,p){
  circ(x-s*.45,y,s*.24,p*1.5);line(x-s*.21,y,x+s*.55,y,p*2-.6);
  line(x+s*.3,y,x+s*.3,y+s*.18,p*3-2);line(x+s*.46,y,x+s*.46,y+s*.24,p*3-2);
}
function lock(x,y,s,p,open=0){
  rr(x-s*.45,y-s*.08,s*.9,s*.72,s*.12,p);const up=eIOC(clamp(open))*s*.24,q=p*2-.6;
  const P=[[x-s*.27,y-s*.08-(open>0?up:0)],...arcPts(x,y-s*.3-up,s*.27,Math.PI,2*Math.PI),[x+s*.27,y-s*.08-up]];
  if(open<=0)P[0]=[x-s*.27,y-s*.08];poly(P,q);
  circ(x,y+s*.22,s*.07,p*2-1);line(x,y+s*.29,x,y+s*.42,p*2-1);
}
function lightbulb(x,y,s,p,on=0){
  if(on>0){halo(x,y-s*.15,s*1.6,on);for(let k=0;k<7;k++){const a=Math.PI*(1.1+k*.13);line(x+Math.cos(a)*s*.55,y-s*.15+Math.sin(a)*s*.55,x+Math.cos(a)*s*.72,y-s*.15+Math.sin(a)*s*.72,on)}}
  const P=[[x-s*.17,y+s*.35],[x-s*.2,y+s*.18],...arcPts(x,y-s*.15,s*.4,Math.PI*.7,Math.PI*2.3,40),[x+s*.2,y+s*.18],[x+s*.17,y+s*.35]];
  poly(P,p);line(x-s*.16,y+s*.44,x+s*.16,y+s*.44,p*2-1);line(x-s*.11,y+s*.53,x+s*.11,y+s*.53,p*2-1);
}
function hourglass(x,y,s,p,fill=0){
  const w=s*.38,h=s*.5;line(x-w-12,y-h,x+w+12,y-h,p*1.5);line(x-w-12,y+h,x+w+12,y+h,p*1.5);
  poly([[x-w,y-h],[x-s*.05,y],[x-w,y+h]],p*1.5-.3);poly([[x+w,y-h],[x+s*.05,y],[x+w,y+h]],p*1.5-.3);
  const a=clamp(p*2-1),f=clamp(fill),ht=(1-f)*h*.75,hb=f*h*.75;
  if(ht>1)fillPoly([[x-w*ht/h,y-ht],[x+w*ht/h,y-ht],[x,y-4]],.85*a);
  if(hb>1)fillPoly([[x-w*.9,y+h-2],[x+w*.9,y+h-2],[x,y+h-hb]],.85*a);
  if(f>0&&f<1)alpha(a,()=>line(x,y,x,y+h-hb));
}
function calendar(x,y,s,p,day=-1){
  rr(x-s/2,y-s*.45,s,s*.95,s*.08,p);line(x-s/2,y-s*.2,x+s/2,y-s*.2,p*1.5-.3);
  line(x-s*.25,y-s*.55,x-s*.25,y-s*.38,p*2-.6);line(x+s*.25,y-s*.55,x+s*.25,y-s*.38,p*2-.6);
  const a=clamp(p*2-1);for(let k=0;k<28;k++){const cx=x-s*.36+(k%7)*s*.12,cy=y-s*.06+Math.floor(k/7)*s*.12;
    alpha(a*(k===day?1:.55),()=>{ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(cx,cy,s*.018,0,Math.PI*2);ctx.fill()});
    if(k===day)ring(cx,cy,s*.06,a);}
}
function megaphone(x,y,s,p,t=0){
  poly([[x-s*.4,y-s*.15],[x+s*.38,y-s*.45],[x+s*.38,y+s*.45],[x-s*.4,y+s*.15],[x-s*.4,y-s*.15]],p);
  rr(x-s*.56,y-s*.15,s*.16,s*.3,6,p*1.5-.5);line(x-s*.2,y+s*.1,x-s*.12,y+s*.38,p*2-1);
  for(let k=0;k<3;k++)alpha(clamp(p*2-1)*(.4+.6*Math.abs(Math.sin(t*3-k))),()=>arcP(x+s*.38,y,s*(.2+k*.14),-.6,.6));
}
function eye(x,y,s,p,open=1){
  const o=clamp(open);poly(quadPts([x-s,y],[x,y-s*.75*o],[x+s,y]),p);poly(quadPts([x-s,y],[x,y+s*.75*o],[x+s,y]),p);
  if(o>.25){const a=clamp(p*2-1)*clamp((o-.25)*3),r=s*.3*Math.min(1,o*1.4);alpha(a,()=>{circ(x,y,r);dot(x,y,r*.38,1)})}
}
function brain(x,y,s,p){
  const P=[];for(let k=0;k<=120;k++){const a=k/120*Math.PI*2,w=1+.07*Math.sin(a*10);P.push([x+Math.cos(a)*s*.62*w,y+Math.sin(a)*s*.45*w])}
  poly(P,p);const q=clamp(p*2-1);
  poly(Array.from({length:13},(_,k)=>[x+Math.sin(k*1.4)*s*.03,y-s*.45+k*s*.075]),q);
  poly(quadPts([x-s*.45,y-s*.05],[x-s*.25,y-s*.3],[x-s*.1,y+s*.05]),q*1.2-.2);
  poly(quadPts([x+s*.45,y+s*.05],[x+s*.25,y+s*.3],[x+s*.1,y-s*.05]),q*1.2-.2);
}
function handPoint(x,y,s,p){   // points right; fingertip at about (x+s*.55, y)
  rr(x-s*.48,y-s*.08,s*.5,s*.46,s*.12,p);rr(x-s*.05,y-s*.08,s*.6,s*.17,s*.08,p*1.5-.3);
  rr(x-s*.68,y-s*.04,s*.18,s*.4,6,p*2-1);
  line(x-s*.3,y+s*.12,x,y+s*.12,p*2-1);line(x-s*.3,y+s*.24,x,y+s*.24,p*2-1);
}
function magnet(x,y,s,p,pull=0){
  const P=[[x-s*.5,y-s*.5],[x-s*.5,y+s*.05],...arcPts(x,y+s*.05,s*.5,Math.PI,0),[x+s*.5,y-s*.5],[x+s*.22,y-s*.5],[x+s*.22,y+s*.05],...arcPts(x,y+s*.05,s*.22,0,Math.PI),[x-s*.22,y-s*.5],[x-s*.5,y-s*.5]];
  poly(P,p);line(x-s*.5,y-s*.3,x-s*.22,y-s*.3,p*2-1);line(x+s*.22,y-s*.3,x+s*.5,y-s*.3,p*2-1);
  if(pull>0)for(let k=0;k<3;k++)alpha(pull*(1-k*.25),()=>arcP(x,y-s*.5,s*(.14+k*.11),Math.PI*1.2,Math.PI*1.8));
}
function door(x,y,s,p,open=0){
  const o=eIOC(clamp(open)),L=x-s*.35,T=y-s*.6,B=y+s*.6,w=s*.7*Math.cos(o*1.25);
  rr(L,T,s*.7,s*1.2,4,p);if(o>0){halo(x,y,s*.9,o);fillPoly([[L,T],[L+s*.7,T],[L+s*.7,B],[L,B]],o*.08)}
  poly([[L,T],[L+w,T+o*s*.1],[L+w,B-o*s*.1],[L,B]],p*1.5-.5);circ(L+w-s*.1,y,s*.03,p*2-1);
}

// ---------- people ----------
function crowd(x,y,n,s,p,hi=-1,gap){
  gap=gap||s*2.1;for(let k=0;k<n;k++){const px=x+(k-(n-1)/2)*gap,q=stag(p,k,n,.4);
    if(k===hi){glowOn(1);person(px,y,s,q);glowOff()}else alpha(hi>=0?.45:1,()=>person(px,y,s,q));}
}
function speech(x,y,w,h,p,text='',size=40){   // top-left; tail at bottom left
  poly(rrPts(x,y,w,h,Math.min(30,h/2)),p);poly([[x+50,y+h],[x+40,y+h+40],[x+90,y+h]],p*2-1);
  if(text)txt(text,x+w/2,y+h/2,size,clamp(p*2-1),'center');
}
function thought(x,y,w,h,p,text='',size=40){
  rr(x,y,w,h,h/2,p);circ(x+w*.18,y+h+26,14,p*2-1);circ(x+w*.1,y+h+58,8,p*2.25-1.25);
  if(text)txt(text,x+w/2,y+h/2,size,clamp(p*2-1),'center');
}

// ---------- data ----------
function chartLine(x,y,w,h,vals,p,axes=true){   // top-left box; vals 0..1; returns the head point (for a dot hold)
  if(axes)alpha(.5,()=>{line(x,y,x,y+h,p*2);line(x,y+h,x+w,y+h,p*2)});
  const P=vals.map((v,k)=>[x+k/(vals.length-1)*w,y+h-v*h]),q=eIOC(clamp(p*1.25-.25));poly(P,q);
  return ptAt(P,q);
}
function pie(x,y,r,parts,p,hi=-1){
  arcP(x,y,r,-Math.PI/2,Math.PI*1.5,p);let c=0;
  parts.forEach((f,k)=>{const a0=-Math.PI/2+c*Math.PI*2;c+=f;const a1=-Math.PI/2+c*Math.PI*2;
    if(p>=c-f&&f<1)line(x,y,x+Math.cos(a0)*r,y+Math.sin(a0)*r);
    if(k===hi&&p>=c){ctx.save();ctx.globalAlpha*=.22;ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y,r,a0,a1);ctx.closePath();ctx.fill();ctx.restore()}});
}
function counter(x,y,from,to,p,size=120,pre='',suf='',align='center'){
  const v=Math.round(lerp(from,to,eOC(clamp(p))));txt(pre+v.toLocaleString('en-US')+suf,x,y,size,p>0?1:0,align,700);
}
function funnel(x,y,w,levels,p,labels=[]){   // top-centre at (x,y)
  const n=levels,th=96,g=14;for(let k=0;k<n;k++){const w0=w*(1-k/n*.72),w1=w*(1-(k+1)/n*.72),yy=y+k*(th+g),q=stag(p,k,n,.45);
    poly([[x-w0/2,yy],[x+w0/2,yy],[x+w1/2,yy+th],[x-w1/2,yy+th],[x-w0/2,yy]],q);
    if(labels[k])txt(labels[k],x,yy+th/2,34,clamp(q*2-1),'center');}
}
function bigNum(s,x,y,t,t0,size=220){
  const k=seg(t,t0,.45);if(k<=0)return;halo(x,y,size*1.6,pulse(t,t0+.15,.6));
  ctx.save();ctx.translate(x,y);const sc=Math.max(0,eBack(k));ctx.scale(sc,sc);txt(s,0,0,size,clamp(k*3),'center',700);ctx.restore();
}
function percentRing(x,y,r,pct,p,size=80){
  alpha(.25,()=>circ(x,y,r,clamp(p*3)));const f=pct*eOC(clamp(p));
  lw(10,()=>{glowOn(.6);arcP(x,y,r,-Math.PI/2,-Math.PI/2+Math.PI*2*f);glowOff()});
  txt(Math.round(f*100)+'%',x,y,size,p>0?1:0,'center',700);
}

// ---------- effects ----------
function shake(t,t0,dur=.4,amp=12){const k=seg(t,t0,dur);if(k<=0||k>=1)return[0,0];const d=amp*(1-k);return[Math.sin(t*90)*d,Math.cos(t*73)*d*.6]}
// usage: const [dx,dy]=shake(t,T); ctx.save(); ctx.translate(dx,dy); ...draw...; ctx.restore();
function particles(x,y,t,t0,n=14,dist=160,seed=1){
  const u=seg(t,t0,.8);if(u<=0||u>=1)return;const e=eOC(u);
  for(let k=0;k<n;k++){const a=rnd(seed*31+k)*Math.PI*2,d=dist*(.5+.5*rnd(seed*17+k));dot(x+Math.cos(a)*d*e,y+Math.sin(a)*d*e,3+3*rnd(k+seed),1-u)}
}
function confetti(x,y,t,t0,n=26,dist=280,seed=2){
  const u=seg(t,t0,1.3);if(u<=0||u>=1)return;const e=eOC(u);
  for(let k=0;k<n;k++){const a=-Math.PI*(.1+.8*rnd(seed*13+k)),d=dist*(.4+.6*rnd(seed*7+k)),px=x+Math.cos(a)*d*e,py=y+Math.sin(a)*d*e+260*u*u,r=rnd(k)*6+t*(4+rnd(k+9)*6);
    alpha(1-u*u,()=>line(px-Math.cos(r)*10,py-Math.sin(r)*10,px+Math.cos(r)*10,py+Math.sin(r)*10))}
}
function scanline(x,y,w,h,p,f){   // reveals f() top to bottom inside the box, with a bright edge
  if(p<=0)return;const yy=y+h*clamp(p);ctx.save();ctx.beginPath();ctx.rect(x,y,w,yy-y);ctx.clip();f();ctx.restore();
  if(p<1)alpha(1,()=>{glowOn(1);line(x,yy,x+w,yy);glowOff()});
}
function strike(x1,y1,x2,y2,p){lw(5,()=>{glowOn(.5);line(x1,y1,x2,y2,eOC(clamp(p)));glowOff()})}
function strikeText(s,x,y,size,p,align='left',weight=600){const w=tw(s,size,weight),x0=align==='center'?x-w/2:align==='right'?x-w:x;strike(x0-8,y,x0+w+8,y,p)}
function underline(s,x,y,size,p,align='left',weight=600){const w=tw(s,size,weight),x0=align==='center'?x-w/2:align==='right'?x-w:x;line(x0,y+size*.68,x0+w,y+size*.68,eOC(clamp(p)))}

// ---------- text ----------
function wordPop(s,x,y,size,t,t0,per=.18,align='center',weight=600){
  const ws=s.split(' '),sp=tw(' ',size,weight),wd=ws.map(w=>tw(w,size,weight)),total=wd.reduce((a,b)=>a+b,0)+sp*(ws.length-1);
  let cx=align==='center'?x-total/2:align==='right'?x-total:x;
  ws.forEach((w,k)=>{const q=eOC(seg(t,t0+k*per,.3));txt(w,cx,y+(1-q)*18,size,q,'left',weight);cx+=wd[k]+sp});
}
function countdown(x,y,n,t,t0,step=1,size=200,r=170){
  const e=t-t0;if(e<0||e>=n*step)return;const k=Math.floor(e/step),u=(e-k*step)/step;
  alpha(.25,()=>circ(x,y,r));arcP(x,y,r,-Math.PI/2,Math.PI*1.5,1-u);
  ctx.save();ctx.translate(x,y);const sc=eBack(clamp(u*3));ctx.scale(sc,sc);txt(String(n-k),0,0,size,1,'center',700);ctx.restore();
}
