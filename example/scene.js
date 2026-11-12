// Example reel: three lines, three scenes, dot glides between them, logo at the end.
// Line i / chunk j start = CH(i,j). Scene-local time = lt (seconds since the scene started).
const PG={x:CX-240,y:CY-200,w:480,h:340};

// 1. a page draws on, the dot lands on its first text line
scene(0,(lt,t)=>{
  page(PG.x,PG.y,PG.w,PG.h,eOC(seg(t,.2,1)));
  textLines(PG.x+40,PG.y+110,[320,260,300],44,seg(t,CH(0,1),.8));
});
hold(0,CH(0,1)-.2,t=>P(CX,CY+260,13,seg(t,.3,.4)));
hold(CH(0,1)+.4,LEND(0),P(PG.x+40,PG.y+110));

// 2. a clock sweeps three seconds, then the dot drops out of frame
scene(CH(1,0)-.1,(lt,t)=>{
  const r=150;circ(CX,CY,r,eOC(seg(lt,0,.6)));
  const a=seg(t,CH(1,0),1.2);arcP(CX,CY,r+26,-Math.PI/2,-Math.PI/2+a*Math.PI*1.5,a);
  txt(String(Math.min(3,1+Math.floor(a*3))),CX,CY,110,seg(lt,.2,.3),'center',700);
});
hold(CH(1,0),CH(1,1),t=>{const a=seg(t,CH(1,0),1.2)*Math.PI*1.5-Math.PI/2;return P(CX+Math.cos(a)*176,CY+Math.sin(a)*176)});
hold(CH(1,1)+.5,LEND(1),t=>P(CX,lerp(CY+176,H+40,eIC(seg(t,CH(1,1)+.5,.6)))));

// 3. one line lifts above the others, check, then the logo
scene(CH(2,0)-.1,(lt,t)=>{
  const up=eIOC(seg(t,CH(2,0)+.3,.6));
  textLines(CX-200,CY+20,[400],0,1);
  alpha(1-up*.6,()=>textLines(CX-200,CY+70,[300,340],44,1));
  alpha(1,()=>{glowOn(up);line(CX-200,CY+20-up*90,CX+200,CY+20-up*90,1);glowOff()});
  check(CX+250,CY-70,60,seg(t,CH(2,0)+1,.3));
  logo(CX,CY+330,420,eOC(seg(t,CH(2,1),.6)));
});
hold(CH(2,0)+.2,CH(2,1),P(CX-200,CY-70));

sfx('tick',CH(1,0),0);sfx('tick',CH(1,0)+.4,1);sfx('tick',CH(1,0)+.8,2);
sfx('drop',CH(1,1)+.5);sfx('check',CH(2,0)+1,0);sfx('accent',CH(2,1));
sfx('chord',CH(2,1)+.1);   // bed stops here, chord rings out

KIT.start({tail:1.4});
