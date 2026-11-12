// Gallery: every icons.js item in a 3x6 grid, 18 per page, 4 s per page (draw-on 0-2 s, held 2-4 s).
// Check visually: render.py gallery --still 1,3,5,7,9,11  (half drawn / full, per page). No voice.
const G=[
 ['cursor',(x,y,p,t)=>{cursor(x-20,y-40,p,1.4);cursorClick(x-20,y-40,t,1.2)}],
 ['form',(x,y,p)=>form(x-120,y-120,240,2,p,1)],
 ['priceCard',(x,y,p)=>at(x,y,.5,()=>priceCard(-150,-210,300,420,p))],
 ['priceTag',(x,y,p)=>priceTag(x,y,80,p,'$49')],
 ['navbar',(x,y,p)=>at(x,y,.55,()=>navbar(-280,-45,560,p))],
 ['hero',(x,y,p)=>hero(x-130,y-110,260,p)],
 ['cardGrid',(x,y,p)=>cardGrid(x-130,y-100,3,2,80,90,12,p,4)],
 ['toggle',(x,y,p,t)=>toggle(x-62,y-33,p,seg(t,2.2,.4))],
 ['checkbox',(x,y,p,t)=>checkbox(x,y,90,p,seg(t,1.4,.4))],
 ['progressBar',(x,y,p)=>progressBar(x-130,y-15,260,p,p*.7)],
 ['scrollbar',(x,y,p)=>scrollbar(x,y-110,220,p,p)],
 ['tabs',(x,y,p)=>tabs(x-140,y-30,280,3,p,1)],
 ['search',(x,y,p)=>search(x-140,y-42,280,p,'pricing',seg(p,.5,.5))],
 ['loader',(x,y,p,t)=>loader(x,y,60,t,p>0?1:0)],
 ['cookieBanner',(x,y,p)=>at(x,y,.5,()=>cookieBanner(-280,-90,560,p))],
 ['phoneScreen',(x,y,p)=>phoneScreen(x-60,y-115,120,230,p,(sx,sy,sw,sh)=>textLines(sx+10,sy+20,[70,50,60],22,p))],
 ['watch',(x,y,p,t)=>watch(x,y,55,p,t)],
 ['envelope',(x,y,p,t)=>envelope(x-100,y-50,200,p,seg(t,2.2,.6))],
 ['bell',(x,y,p,t)=>bell(x,y,140,p,t,pulse(t,2.6,.6))],
 ['cart',(x,y,p)=>cart(x,y,140,p)],
 ['bag',(x,y,p)=>bag(x,y,140,p)],
 ['creditCard',(x,y,p)=>creditCard(x-110,y-70,220,p)],
 ['coin',(x,y,p)=>coin(x,y,70,p)],
 ['coinStack',(x,y,p)=>coinStack(x,y+80,120,6,p)],
 ['keyIcon',(x,y,p)=>keyIcon(x,y,150,p)],
 ['lock',(x,y,p,t)=>lock(x,y,150,p,seg(t,2.2,.5))],
 ['lightbulb',(x,y,p,t)=>lightbulb(x,y,150,p,seg(t,2.2,.4))],
 ['hourglass',(x,y,p)=>hourglass(x,y,180,p,p*.6)],
 ['calendar',(x,y,p)=>calendar(x,y,180,p,17)],
 ['megaphone',(x,y,p,t)=>megaphone(x,y,170,p,t)],
 ['eye',(x,y,p,t)=>eye(x,y,90,p,1-pulse(t,3.5,.15))],
 ['brain',(x,y,p)=>brain(x,y,200,p)],
 ['handPoint',(x,y,p)=>handPoint(x,y,170,p)],
 ['magnet',(x,y,p)=>magnet(x,y+20,160,p,p)],
 ['door',(x,y,p,t)=>door(x,y,170,p,seg(t,2.2,.8))],
 ['crowd',(x,y,p)=>crowd(x,y+20,5,26,p,2)],
 ['speech',(x,y,p)=>speech(x-130,y-70,260,100,p,'hello',38)],
 ['thought',(x,y,p)=>thought(x-120,y-80,240,100,p,'hmm',38)],
 ['chartLine',(x,y,p)=>{const h=chartLine(x-130,y-90,260,170,[.1,.3,.25,.55,.5,.9],p);dot(h[0],h[1],8,p>0?1:0)}],
 ['pie',(x,y,p)=>pie(x,y,90,[.5,.3,.2],p,1)],
 ['counter',(x,y,p)=>counter(x,y,0,12400,p,72,'$')],
 ['funnel',(x,y,p)=>at(x,y,.5,()=>funnel(0,-200,400,4,p,['visit','read','click','buy']))],
 ['bigNum',(x,y,p,t)=>bigNum('3x',x,y,t,.3,130)],
 ['percentRing',(x,y,p)=>percentRing(x,y,90,.72,p,56)],
 ['shake',(x,y,p,t)=>{const [dx,dy]=shake(t,2.2,.8,16);ctx.save();ctx.translate(dx,dy);rr(x-80,y-50,160,100,14,p);ctx.restore()}],
 ['particles',(x,y,p,t)=>{dot(x,y,10,p>0?1:0);particles(x,y,t,.6+(t>2?2:0),16,130)}],
 ['confetti',(x,y,p,t)=>confetti(x,y+60,t,.3+(t>2?1.5:0),26,200)],
 ['scanline',(x,y,p)=>scanline(x-120,y-100,240,200,p,()=>page(x-110,y-90,220,180,1))],
 ['strike',(x,y,p)=>{txt('drill',x,y,64,1,'center');strikeText('drill',x,y,64,p,'center')}],
 ['underline',(x,y,p)=>{txt('hole',x,y-10,64,1,'center');underline('hole',x,y-10,64,p,'center')}],
 ['wordPop',(x,y,p,t)=>wordPop('make it count',x,y,40,t,.3)],
 ['countdown',(x,y,p,t)=>countdown(x,y,3,t,.3,1.1,100,80)],
];
const CW=360,CHh=300,PER=18,PAGE=4;
scene(0,(lt,t)=>{
  const pg=Math.min(Math.floor(t/PAGE),Math.ceil(G.length/PER)-1),te=t-pg*PAGE,p=eIOC(clamp(te/2));
  for(let k=0;k<PER;k++){const it=G[pg*PER+k];if(!it)break;
    const x=CW/2+(k%3)*CW,y=110+CHh/2+Math.floor(k/3)*CHh;
    alpha(.18,()=>rr(x-CW/2+8,y-CHh/2+8,CW-16,CHh-16,16));
    ctx.save();stroke();it[1](x,y-14,p,te);ctx.restore();
    txt(it[0],x,y+CHh/2-28,24,.7,'center',500);}
  txt('icons.js  page '+(pg+1),CX,60,30,.6,'center',500);
},{noExit:true});
KIT.start({duration:Math.ceil(G.length/PER)*PAGE,captions:false,popOnScene:false});
