// LEO Y LUMI — motor de Shorts verticales (1080x1920). Todo dibujado y sonado por código.
'use strict';
const VW=1080,VH=1920,GY=1380;
const PI=Math.PI,TAU=PI*2,sin=Math.sin,cos=Math.cos,abs=Math.abs,max=Math.max,min=Math.min;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,k)=>a+(b-a)*k,seg=(t,a,b)=>clamp((t-a)/(b-a),0,1);
const ease=k=>k<.5?2*k*k:1-((-2*k+2)**2)/2,eOut=k=>1-(1-k)**3;
const spring=k=>k<=0?0:1-Math.exp(-5*k)*cos(13*k);
const hash=n=>{const s=sin(n*12.9898)*43758.5453;return s-Math.floor(s)};
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let q=Math.imul(s^s>>>15,1|s);q=q+Math.imul(q^q>>>7,61|q)^q;return((q^q>>>14)>>>0)/4294967296}}
function keys(t,K){if(t<=K[0][0])return K[0].slice(1);for(let i=0;i<K.length-1;i++){const A=K[i],B=K[i+1];if(t<=B[0]){const k=ease(seg(t,A[0],B[0]));return A.slice(1).map((v,j)=>lerp(v,B[j+1],k))}}return K[K.length-1].slice(1)}
// pose por tramos: [[t,nombre],...] -> pose mezclada con transición de .25 s
function poseTrack(t,K,ph=0,bl=.25){let i=0;while(i<K.length-1&&t>=K[i+1][0])i++;const cur=poseOf(K[i][1],ph);if(i===0)return cur;const k=seg(t,K[i][0],K[i][0]+bl);return k>=1?cur:blendPose(poseOf(K[i-1][1],ph),cur,ease(k))}
const pick=(t,K)=>{let v=K[0][1];for(const[a,b]of K)if(t>=a)v=b;return v};
const rgb=(c,a=1)=>`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`;
const mixc=(a,b,k)=>[lerp(a[0],b[0],k),lerp(a[1],b[1],k),lerp(a[2],b[2],k)];
const OUT='#170a22',SKIN='#f9c9a3',FONT='Inter, system-ui, "Segoe UI", Roboto, sans-serif';
let cv,x;
function oval(cx,cy,rx,ry){x.beginPath();x.ellipse(cx,cy,rx,ry,0,0,TAU)}

// ---------- brillo ----------
const GC={};
function glowSpr(c){const k=c.join();if(GC[k])return GC[k];const s=document.createElement('canvas');s.width=s.height=128;const g=s.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64);
 gr.addColorStop(0,rgb(c,1));gr.addColorStop(.22,rgb(c,.5));gr.addColorStop(.55,rgb(c,.13));gr.addColorStop(1,rgb(c,0));g.fillStyle=gr;g.fillRect(0,0,128,128);return GC[k]=s}
function glow(px,py,r,c,a){if(a<=0||r<=0)return;x.globalAlpha=min(1,a);x.drawImage(glowSpr(c),px-r,py-r,r*2,r*2);x.globalAlpha=1}
function addGlow(px,py,r,c,a){x.save();x.globalCompositeOperation='lighter';glow(px,py,r,c,a);x.restore()}

// ---------- cámara ----------
let CAM={x:540,y:960,z:1};
function setCam(c){CAM=c;x.setTransform(1,0,0,1,0,0);x.translate(VW/2+(c.sx||0),VH/2+(c.sy||0));x.scale(c.z,c.z);x.translate(-c.x,-c.y)}
function view(){const hw=VW/2/CAM.z,hh=VH/2/CAM.z;return{l:CAM.x-hw,r:CAM.x+hw,t:CAM.y-hh,b:CAM.y+hh}}
function toScreen(wx,wy){return[(wx-CAM.x)*CAM.z+VW/2+(CAM.sx||0),(wy-CAM.y)*CAM.z+VH/2+(CAM.sy||0)]}
const screenSpace=()=>x.setTransform(1,0,0,1,0,0);
function shake(t,t0,d,amp){const k=seg(t,t0,t0+d);if(k<=0||k>=1)return[0,0];const a=amp*(1-k)**2;return[sin(t*83)*a,cos(t*71)*a]}
// capa del cielo: se mueve al 30% de la cámara
const SP=.3;
const skyW=(p)=>[p[0]+(CAM.x-540)*(1-SP),p[1]+(CAM.y-960)*(1-SP)];

// ---------- mundo: cielo ----------
const R0=rng(7);
const STARS=[...Array(900)].map(()=>({x:-300+R0()*1700,y:-2200+R0()*3200,r:R0()<.85?2.2:3.6,f:.6+R0()*2.2,p:R0()*TAU,b:R0()}));
const MW=document.createElement('canvas');MW.width=900;MW.height=2400;
{const g=MW.getContext('2d'),R=rng(9);
 for(let i=0;i<60;i++){const py=R()*2400,px=450+(R()-.5)*260,r=80+R()*170,gr=g.createRadialGradient(px,py,0,px,py,r),c=R()<.5?'120,110,230':'210,120,210';gr.addColorStop(0,`rgba(${c},.12)`);gr.addColorStop(1,`rgba(${c},0)`);g.fillStyle=gr;g.fillRect(px-r,py-r,2*r,2*r)}
 for(let i=0;i<4200;i++){const py=R()*2400,px=450+(R()+R()+R()-1.5)*190;g.fillStyle=`rgba(255,255,255,${R()*.8})`;g.fillRect(px,py,R()<.9?1.5:2.5,1.5)}}
// o: {stars:0..1 (cuántas), mw:0..1 (vía láctea), moon:0..1}
function drawSky(t,o={}){screenSpace();const g=x.createLinearGradient(0,0,0,VH);const lift=clamp((CAM.y-300)/660,0,1);
 g.addColorStop(0,'#050617');g.addColorStop(.45,rgb(mixc([14,14,52],[24,20,78],lift)));g.addColorStop(.8,rgb(mixc([40,26,92],[92,44,120],lift)));g.addColorStop(1,rgb(mixc([60,34,104],[176,72,118],lift)));
 x.fillStyle=g;x.fillRect(0,0,VW,VH);
 setCam(CAM);const v=view(),sv=o.stars??.35,n=(STARS.length*sv)|0;
 if(o.mw>0){const p=skyW([90,-1300]);x.save();x.globalCompositeOperation='lighter';x.globalAlpha=o.mw;x.translate(p[0]+450,p[1]+1200);x.rotate(.38);x.drawImage(MW,-450,-1200);x.restore()}
 x.fillStyle='#fff';for(let i=0;i<n;i++){const s=STARS[i],p=skyW([s.x,s.y]);if(p[0]<v.l||p[0]>v.r||p[1]<v.t||p[1]>v.b)continue;x.globalAlpha=(.3+.7*abs(sin(t*s.f+s.p)))*(i<n-80?1:(n-i)/80);x.fillRect(p[0],p[1],s.r,s.r)}x.globalAlpha=1;
 const ma=o.moon??1;if(ma>0){const p=skyW(o.mpos||[850,240]);x.save();x.globalCompositeOperation='lighter';glow(p[0],p[1],260,[200,190,255],.35*ma);x.restore();
  x.save();x.globalAlpha=ma;x.beginPath();x.arc(p[0],p[1],64,0,TAU);x.clip();x.beginPath();x.arc(p[0],p[1],64,0,TAU);x.arc(p[0]+30,p[1]-16,58,0,TAU);x.fillStyle='#fff6dc';x.fill('evenodd');x.restore()}}
// cielo detrás de lo ya dibujado (para escenas con apagón: la oscuridad no tapa las estrellas)
let SKYC=null;
function skyBehind(t,o){if(!SKYC){SKYC=document.createElement('canvas');SKYC.width=VW;SKYC.height=VH}const prev=x,c=CAM;x=SKYC.getContext('2d');setCam(c);drawSky(t,o);x=prev;
 screenSpace();x.globalAlpha=1;x.globalCompositeOperation='destination-over';x.drawImage(SKYC,0,0);x.globalCompositeOperation='source-over';setCam(c)}

// ---------- ciudad ----------
function makeCity(seed,ymin,ymax,wmin,wmax,prob,x0,x1){const R=rng(seed),B=[];let px=x0;while(px<x1){const w=wmin+R()*(wmax-wmin),top=ymin+R()*(ymax-ymin),wins=[];
 for(let yy=top+16;yy<GY+40;yy+=26)for(let xx=px+10;xx<px+w-16;xx+=20)if(R()<prob)wins.push(xx,yy,R());B.push({x:px,w,top,wins,ant:R()<.3,wt:R()<.25});px+=w+R()*8}return B}
const CITY=[{B:makeCity(1,560,860,60,130,.5,-700,1900),p:.25,col:'#2c2458',off:'#3a3170',on:'#ffd98a',fog:.35,ws:7},
 {B:makeCity(2,700,1010,90,170,.45,-700,1900),p:.5,col:'#1a1542',off:'#2a2460',on:'#ffc46b',fog:.22,ws:9},
 {B:makeCity(3,880,1160,120,230,.4,-700,1900),p:.75,col:'#0e0b26',off:'#1d1a44',on:'#ffcf6b',fog:0,ws:11}];
// lit(t,wx) -> umbral 0..1 (proporción de ventanas encendidas)
function drawCity(t,lit){for(const L of CITY){const ox=(CAM.x-540)*(1-L.p),oy=(CAM.y-960)*(1-L.p)*.6;x.save();x.translate(ox,oy);const v=view(),l=v.l-ox,r=v.r-ox;
  for(const b of L.B){if(b.x+b.w<l||b.x>r)continue;x.fillStyle=L.col;x.fillRect(b.x,b.top,b.w,GY+300-b.top);
   if(b.ant){x.fillRect(b.x+b.w*.5-2,b.top-60,4,60);const k=(sin(t*2+b.x)+1)/2;x.save();x.globalCompositeOperation='lighter';glow(b.x+b.w*.5,b.top-60,18,[255,60,60],.4+.5*k);x.restore()}
   if(b.wt){x.fillRect(b.x+b.w*.2,b.top-40,b.w*.3,40)}
   const W=b.wins;for(let i=0;i<W.length;i+=3){const wx=W[i]+ox,on=W[i+2]<lit(t,wx);x.fillStyle=on?L.on:L.off;x.fillRect(W[i],W[i+1],L.ws,L.ws*1.3)}}
  x.restore();if(L.fog){screenSpace();const g=x.createLinearGradient(0,VH*.35,0,VH*.8);g.addColorStop(0,'rgba(150,90,170,0)');g.addColorStop(1,`rgba(150,90,170,${L.fog*.5})`);x.fillStyle=g;x.fillRect(0,0,VW,VH);setCam(CAM)}}}
// ventana de un edificio cercano para globos de diálogo
function cityWin(li,bi){const L=CITY[li],b=L.B[bi],ox=(CAM.x-540)*(1-L.p),oy=(CAM.y-960)*(1-L.p)*.6;return[b.x+b.w/2+ox,b.top+60+oy]}

// ---------- azotea y utilería ----------
const BULBS=[...Array(15)].map((_,i)=>{const u=i/14,bx=lerp(-40,1120,u),by=lerp(GY-470,GY-430,u)+sin(PI*u)*95;return[bx,by,['#ffd36b','#ff8ad8','#9fe7ff','#b6ff8a'][i%4]]});
function drawRoof(t,o={}){const v=view();
 // antena
 x.fillStyle='#0b0920';x.fillRect(66,GY-560,8,560);x.fillRect(30,GY-500,80,6);x.fillRect(42,GY-440,56,6);
 {const k=(sin(t*3)+1)/2;addGlow(70,GY-566,40,[255,60,60],.3+.6*k*(o.antenna??1));x.fillStyle='#ff5050';oval(70,GY-566,7,7);x.fill()}
 // tanque de agua
 x.fillStyle='#0d0b24';x.fillRect(855,GY-160,10,160);x.fillRect(995,GY-160,10,160);x.fillRect(855,GY-100,150,6);
 x.fillStyle='#1b1840';x.strokeStyle=OUT;x.lineWidth=5;x.beginPath();x.roundRect(840,GY-330,180,175,[14,14,6,6]);x.fill();x.stroke();
 x.fillStyle='#24204f';x.fillRect(846,GY-300,168,8);x.fillRect(846,GY-220,168,8);x.fillStyle='#2e2a62';x.beginPath();x.ellipse(930,GY-330,90,16,0,0,TAU);x.fill();x.stroke();
 // guirnalda
 const on=o.lights??1;x.strokeStyle='#120f2a';x.lineWidth=3;x.beginPath();BULBS.forEach((b,i)=>i?x.lineTo(b[0],b[1]):x.moveTo(b[0],b[1]));x.stroke();
 x.fillStyle='#0b0920';x.fillRect(-48,GY-480,10,480);x.fillRect(1116,GY-440,10,440);
 for(const[bx,by,c]of BULBS){const lit=on>0.5;x.fillStyle=lit?c:'#2b2848';oval(bx,by+12,8,11);x.fill();x.fillStyle='#120f2a';x.fillRect(bx-4,by,8,6)}
 if(on>0){x.save();x.globalCompositeOperation='lighter';for(const[bx,by,c]of BULBS){const cc=[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)];glow(bx,by+12,60,cc,.5*on)}x.restore()}
 // macetas
 for(const[px,h]of[[190,90],[250,60]]){x.fillStyle='#0f2a22';for(let i=0;i<5;i++){x.save();x.translate(px,GY-36);x.rotate(-.7+i*.35+sin(t*1.3+i)*.04);x.beginPath();x.ellipse(0,-h*.5,10,h*.5,0,0,TAU);x.fill();x.restore()}
  x.fillStyle='#6b2f2a';x.strokeStyle=OUT;x.lineWidth=4;x.beginPath();x.moveTo(px-30,GY-40);x.lineTo(px+30,GY-40);x.lineTo(px+22,GY);x.lineTo(px-22,GY);x.closePath();x.fill();x.stroke()}
 // piso de la azotea + fachada
 x.fillStyle='#231d4a';x.fillRect(v.l-50,GY-10,v.r-v.l+100,30);
 x.fillStyle='#120f2c';x.fillRect(v.l-50,GY+20,v.r-v.l+100,v.b-GY+60);
 x.fillStyle='#3a3270';x.fillRect(v.l-50,GY-12,v.r-v.l+100,6);
 x.strokeStyle='rgba(60,50,110,.55)';x.lineWidth=2;x.beginPath();for(let yy=GY+60;yy<v.b;yy+=44){x.moveTo(v.l,yy);x.lineTo(v.r,yy)}x.stroke();
 for(let yy=GY+60,r=0;yy<v.b;yy+=44,r++){x.beginPath();for(let xx=Math.floor(v.l/120)*120+(r%2?60:0);xx<v.r;xx+=120){x.moveTo(xx,yy);x.lineTo(xx,yy+44)}x.stroke()}}

// ---------- Leo ----------
const vec=(a,l)=>[sin(a)*l,cos(a)*l];
function poseOf(n,ph=0){const s=sin(ph);switch(n){
 case'walk':return{L:[[.42*s,.55*max(0,-s)+.05],[-.42*s,.55*max(0,s)+.05]],A:[[-.45*s,.35],[.45*s,.35]],dy:-abs(cos(ph))*4,lean:.04};
 case'run':return{L:[[.95*s+.1,1.3*max(0,-sin(ph+.5))+.25],[-.95*s+.1,1.3*max(0,sin(ph+.5))+.25]],A:[[-1.1*s,1.5],[1.1*s,1.5]],dy:-abs(cos(ph))*10,lean:.22};
 case'jump':return{L:[[1.1,1.6],[-.3,1.2]],A:[[2.3,.4],[-.6,.9]],dy:0,lean:.15};
 case'sit':return{L:[[2,1.6],[1.9,1.5]],A:[[1,.7],[.9,.8]],dy:52,lean:-.12};
 case'sitUp':return{L:[[2,1.6],[1.9,1.5]],A:[[.6,.6],[2.4,.4+.4*s]],dy:52,lean:-.18};
 case'kneel':return{L:[[1.45,1.5],[-.05,1.62]],A:[[.9,1.25],[.9,1.25]],dy:30,lean:.08};
 case'give':return{L:[[.05,0],[-.05,0]],A:[[.2,.3],[1.45,.15]],dy:0,lean:.06};
 case'hold':return{L:[[.05,0],[-.05,0]],A:[[3,0],[3,0]],dy:0,lean:-.08};
 case'startle':return{L:[[.25,.1],[-.2,.1]],A:[[2.1,.5],[1.4,.6]],dy:-6,lean:-.15};
 case'blown':return{L:[[-.35,.3],[.3,.2]],A:[[2.4,.3],[2.1,.4]],dy:-4,lean:-.32};
 case'wave':return{L:[[.05,0],[-.05,0]],A:[[.1,.2],[2.6,.5+.45*s]],dy:0,lean:0};
 case'pray':return{L:[[.05,0],[-.05,0]],A:[[.5,2.2],[.5,2.2]],dy:0,lean:.02};
 case'press':return{L:[[2,1.6],[1.9,1.5]],A:[[1,.7],[.6,.1]],dy:52,lean:-.05};
 case'sitPray':return{L:[[2,1.6],[1.9,1.5]],A:[[.5,2.2],[.5,2.2]],dy:52,lean:-.06};
 case'scared':return{L:[[.3,.5],[-.25,.5]],A:[[2.8,-1.1],[2.8,-1.1]],dy:10,lean:-.1};
 case'shield':return{L:[[.2,.1],[-.25,.1]],A:[[.2,.3],[3,-.5]],dy:0,lean:-.12};
 case'point':return{L:[[.05,0],[-.05,0]],A:[[.12,.25],[2.35,.05]],dy:0,lean:-.04};
 case'cool':return{L:[[.18,0],[-.12,0]],A:[[.25,.3],[1.2,1.3]],dy:0,lean:-.05};
 case'stretch':return{L:[[.1,0],[-.1,0]],A:[[3.3,.25],[3.0,-.25]],dy:-4,lean:-.14};
 case'umbrella':return{L:[[.05,0],[-.05,0]],A:[[.12,.25],[2.75,-.2]],dy:0,lean:-.03};
 case'think':return{L:[[.05,0],[-.05,0]],A:[[.12,.25],[1.2,2.4]],dy:0,lean:-.02};
 case'ready':return{L:[[.6,1.1],[-.1,1.0]],A:[[-.8,.6],[-.8,.6]],dy:14,lean:.18};
 case'boo':return{L:[[.35,.2],[-.3,.2]],A:[[2.7,-.5],[2.5,-.4]],dy:-8,lean:.12};
 case'sleep':return{L:[[2,1.6],[1.9,1.5]],A:[[.7,.4],[.6,.5]],dy:56,lean:-.2};
 default:return{L:[[.05,0],[-.05,0]],A:[[.12,.25],[-.1,.2]],dy:0,lean:0}}}
function blendPose(a,b,k){const f=(p,q)=>p.map((v,i)=>[lerp(v[0],q[i][0],k),lerp(v[1],q[i][1],k)]);return{L:f(a.L,b.L),A:f(a.A,b.A),dy:lerp(a.dy,b.dy,k),lean:lerp(a.lean,b.lean,k)}}
function armPt(sx,b1,b2){const u=vec(b1,25),fa=vec(b1+b2,24);return[sx+u[0]+fa[0],-112+u[1]+fa[1]]}
function leoPts(px,py,P,o){const s=o.s||1,f=o.face||1,c=cos(P.lean),sn=sin(P.lean);
 const tf=p=>{const yy=p[1]+62,rx=p[0]*c-yy*sn,ry=p[0]*sn+yy*c-62;return[px+f*s*rx,py+s*(ry+P.dy)]};
 return{hand:tf(armPt(8,P.A[1][0],P.A[1][1])),head:tf([4,-168]),top:tf([0,-214])}}
const HAIR=[[-40,-2],[-54,-20],[-37,-27],[-50,-47],[-23,-41],[-22,-64],[0,-46],[14,-68],[22,-44],[44,-54],[37,-30],[48,-16],[40,-20],[33,-30],[18,-33],[8,-26],[-6,-34],[-20,-26],[-32,-20],[-42,8]];
function shades(cx,cy,sc){x.save();x.translate(cx,cy);x.scale(sc,sc);x.fillStyle='#111';x.strokeStyle=OUT;x.lineWidth=2.5;
 x.beginPath();x.roundRect(-24,-9,20,16,[3,3,9,9]);x.roundRect(3,-9,20,16,[3,3,9,9]);x.fill();x.stroke();x.beginPath();x.moveTo(-4,-5);x.quadraticCurveTo(0,-8,3,-5);x.stroke();
 x.fillStyle='rgba(255,255,255,.55)';x.fillRect(-20,-6,6,3);x.fillRect(7,-6,6,3);x.restore()}
function drawLeo(px,py,P,o,t){
 const s=o.s||1,f=o.face||1,lk=o.look||[0,0],ex=o.expr||'neutral',m=o.mouth||0,w=o.wind??.25;
 x.save();x.translate(px,py);x.scale(s*f,s);x.lineCap='round';x.lineJoin='round';
 x.fillStyle='rgba(0,0,0,.35)';oval(4,1,46,8);x.fill();
 x.translate(0,P.dy);
 const leg=(hx,a1,a2,front)=>{const k=vec(a1,31),ft=vec(a1-a2,31),h=[hx,-62],kn=[h[0]+k[0],h[1]+k[1]],fo=[kn[0]+ft[0],kn[1]+ft[1]];
  x.strokeStyle=OUT;x.lineWidth=20;x.beginPath();x.moveTo(h[0],h[1]);x.lineTo(kn[0],kn[1]);x.lineTo(fo[0],fo[1]);x.stroke();
  x.strokeStyle=front?'#30437a':'#243262';x.lineWidth=13;x.stroke();
  x.save();x.translate(fo[0],fo[1]);x.rotate(-(a1-a2));x.fillStyle='#1a1028';x.strokeStyle=OUT;x.lineWidth=3;oval(7,2,15,8);x.fill();x.stroke();x.fillStyle='#e8e8f0';x.fillRect(-5,5,22,3);x.restore()};
 const arm=(sx,b1,b2,front)=>{const u=vec(b1,25),fa=vec(b1+b2,24),sh=[sx,-112],el=[sh[0]+u[0],sh[1]+u[1]],ha=[el[0]+fa[0],el[1]+fa[1]];
  x.strokeStyle=OUT;x.lineWidth=17;x.beginPath();x.moveTo(sh[0],sh[1]);x.lineTo(el[0],el[1]);x.lineTo(ha[0],ha[1]);x.stroke();
  x.strokeStyle=front?'#1fa8b4':'#168a94';x.lineWidth=11;x.beginPath();x.moveTo(sh[0],sh[1]);x.lineTo(el[0],el[1]);x.stroke();
  x.strokeStyle=front?SKIN:'#e8b08a';x.lineWidth=9;x.beginPath();x.moveTo(el[0],el[1]);x.lineTo(ha[0],ha[1]);x.stroke();
  x.fillStyle=front?SKIN:'#e8b08a';x.strokeStyle=OUT;x.lineWidth=3;oval(ha[0],ha[1],7,7);x.fill();x.stroke();
  if(front&&o.holdShades)shades(ha[0]+8,ha[1]-6,.8)};
 leg(-5,P.L[0][0],P.L[0][1],false);leg(6,P.L[1][0],P.L[1][1],true);
 x.save();x.translate(0,-62);x.rotate(P.lean);x.translate(0,62);
 const fl=sin(t*(5+w*8))*(3+w*7),ex2=-58-80*w,ey2=-112+(1-w)*44+fl;
 if(!o.noScarf){x.fillStyle='#ffc93a';x.strokeStyle=OUT;x.lineWidth=4;x.beginPath();x.moveTo(-12,-128);x.quadraticCurveTo(-40-20*w,-138+fl*.4,ex2,ey2);x.lineTo(ex2+7,ey2+15);x.quadraticCurveTo(-34-18*w,-118+fl*.4,-10,-114);x.closePath();x.fill();x.stroke();}
 arm(-6,P.A[0][0],P.A[0][1],false);
 x.fillStyle='#1b9aa5';x.strokeStyle=OUT;x.lineWidth=5;x.beginPath();x.roundRect(-29,-126,58,70,[22,22,16,16]);x.fill();x.stroke();
 x.save();x.clip();x.fillStyle='rgba(6,50,60,.45)';x.fillRect(-29,-126,20,70);x.fillStyle='rgba(160,250,255,.25)';x.fillRect(20,-126,9,70);x.fillStyle='#14808a';x.fillRect(-29,-66,58,10);x.restore();
 x.strokeStyle='rgba(6,50,60,.8)';x.lineWidth=3;x.beginPath();x.moveTo(9,-118);x.lineTo(9,-58);x.stroke();
 if(!o.noScarf){x.fillStyle='#ffc93a';x.strokeStyle=OUT;x.lineWidth=4;x.beginPath();x.roundRect(-27,-135,57,17,8);x.fill();x.stroke()}
 // cabeza
 x.save();x.translate(4,-168);x.rotate(o.tilt||0);
 x.fillStyle=SKIN;x.strokeStyle=OUT;x.lineWidth=5;oval(0,0,40,41);x.fill();x.stroke();
 x.fillStyle='rgba(205,120,90,.26)';oval(-17,8,21,30);x.fill();
 x.fillStyle=SKIN;x.lineWidth=4;oval(-24,6,8,11);x.fill();x.stroke();x.strokeStyle='#c98466';x.lineWidth=2.5;x.beginPath();x.arc(-24,6,4,-1.2,1.2);x.stroke();
 x.strokeStyle='#b8704f';x.lineWidth=3;x.beginPath();x.moveTo(38,4);x.quadraticCurveTo(45,12,37,15);x.stroke();
 x.fillStyle=o.blush?'rgba(255,80,110,.55)':'rgba(255,120,120,.28)';oval(4,19,7,4);x.fill();oval(34,18,6,4);x.fill();
 const closed=o.closed||ex==='yawn'||ex==='laugh',blink=closed||((t+(o.bseed||0))%4.1<.13);
 for(const[ecx,rx,ry,side]of[[7,9,11,-1],[28,8,10.5,1]]){
  if(ex==='squint'){x.strokeStyle=OUT;x.lineWidth=4;x.beginPath();x.moveTo(ecx-rx,-6);x.lineTo(ecx+side*-rx*.2,0);x.lineTo(ecx-rx,6);x.stroke();continue}
  if(blink){x.strokeStyle=OUT;x.lineWidth=4;x.beginPath();if(ex==='joy'||ex==='happy'||ex==='laugh')x.arc(ecx,3,rx*.85,PI+.35,TAU-.35);else x.arc(ecx,-2,rx*.85,.35,PI-.35);x.stroke();continue}
  const sr=ex==='surprised'||ex==='shock'?1.12:1;x.fillStyle='#fff';x.strokeStyle=OUT;x.lineWidth=3;oval(ecx,0,rx*sr,ry*sr);x.fill();x.stroke();
  const pr=ex==='shock'?3.3:5.6,qx=ecx+lk[0]*rx*.42,qy=lk[1]*ry*.42;
  x.fillStyle='#2a7fd0';oval(qx,qy,pr,pr);x.fill();x.fillStyle='#0a1a3a';oval(qx,qy,pr*.5,pr*.5);x.fill();x.fillStyle='#fff';oval(qx-pr*.35,qy-pr*.4,pr*.34,pr*.34);x.fill();
  if(ex==='sleepy'){x.fillStyle=SKIN;x.beginPath();x.ellipse(ecx,0,rx+2,ry+2,0,PI,TAU);x.fill();x.strokeStyle=OUT;x.lineWidth=3;x.beginPath();x.moveTo(ecx-rx,0);x.lineTo(ecx+rx,0);x.stroke()}}
 if(o.shades)shades(18,1,1);
 const BR={happy:[-18,-19],joy:[-21,-22],laugh:[-21,-22],sad:[-16,-24],worried:[-16,-25],surprised:[-26,-27],shock:[-27,-28],determined:[-25,-15],curious:[-24,-19],squint:[-14,-12],yawn:[-22,-20],sleepy:[-14,-14]}[ex]||[-18,-18];
 x.strokeStyle='#7a1a12';x.lineWidth=5;x.beginPath();x.moveTo(-3,BR[0]);x.lineTo(13,BR[1]);x.moveTo(21,BR[1]);x.lineTo(36,BR[0]+1);x.stroke();
 x.strokeStyle=OUT;x.lineWidth=3;
 if(ex==='yawn'){x.fillStyle='#7a1f1f';oval(22,25,9,14);x.fill();x.stroke();x.fillStyle='#e86a6a';x.beginPath();x.ellipse(22,32,6,5,0,0,PI);x.fill()}
 else if(m>.05){x.fillStyle='#7a1f1f';oval(22,24,6+m*2,2+m*8);x.fill();x.stroke();x.fillStyle='#e86a6a';x.beginPath();x.ellipse(22,26+m*4,4,1+m*3,0,0,PI);x.fill()}
 else if(ex==='joy'||ex==='laugh'){x.fillStyle='#7a1f1f';x.beginPath();x.moveTo(10,20);x.quadraticCurveTo(22,40,34,19);x.closePath();x.fill();x.stroke()}
 else if(ex==='happy'||ex==='determined'){x.beginPath();x.moveTo(12,22);x.quadraticCurveTo(22,31,33,20);x.stroke()}
 else if(ex==='surprised'||ex==='shock'){x.fillStyle='#7a1f1f';oval(22,26,5,ex==='shock'?9:6);x.fill();x.stroke()}
 else if(ex==='sad'||ex==='worried'||ex==='squint'){x.beginPath();x.moveTo(14,28);x.quadraticCurveTo(22,22,31,28);x.stroke()}
 else{x.beginPath();x.moveTo(14,24);x.quadraticCurveTo(22,28,30,23);x.stroke()}
 x.fillStyle='#d9361f';x.strokeStyle=OUT;x.lineWidth=4;x.beginPath();HAIR.forEach((p,i)=>{const yy=p[1]+(i%2&&i<12?sin(t*7+i)*(o.hairW??1):0);i?x.lineTo(p[0],yy):x.moveTo(p[0],yy)});x.closePath();x.fill();x.stroke();
 x.strokeStyle='#ff9a7a';x.lineWidth=4;x.beginPath();x.moveTo(-18,-36);x.quadraticCurveTo(-4,-46,10,-40);x.moveTo(20,-36);x.quadraticCurveTo(28,-40,34,-36);x.stroke();
 if(o.cap){x.fillStyle='#4b5bd6';x.strokeStyle=OUT;x.lineWidth=4;x.beginPath();x.moveTo(-40,-26);x.quadraticCurveTo(-6,-80,30,-44);x.quadraticCurveTo(-2,-58,-62,-40+sin(t*2)*3);x.quadraticCurveTo(-56,-30,-40,-26);x.fill();x.stroke();
  x.fillStyle='#fff';x.beginPath();x.roundRect(-44,-36,80,13,6);x.fill();x.stroke();x.fillStyle='#fff';oval(-64,-38+sin(t*2)*3,9,9);x.fill();x.stroke();
  x.fillStyle='#ffe27a';for(const[a,b]of[[-20,-52],[4,-60]]){oval(a,b,3,3);x.fill()}}
 x.restore();
 arm(8,P.A[1][0],P.A[1][1],true);
 x.restore();x.restore()}

// ---------- Lumi ----------
function lumiPow(pw,t){return clamp(pw*(pw<.55?(.72+.28*abs(sin(t*23)*sin(t*7.1+1))):1),0,2.6)}
function drawLumi(px,py,o,t){const s=o.s||1,P=lumiPow(o.pow??1,t),gl=o.glowMul??1;
 const gc=o.tint?mixc([255,200,90],o.tint,o.tintK??1):[255,200,90];x.save();x.globalCompositeOperation='lighter';glow(px,py,(70+150*min(P,1.6))*s,gc,(.25+.45*min(P,1.2))*gl);glow(px,py,40*s,[255,250,215],.6*min(P,1)*gl);
 if(P>1.05)for(let i=0;i<4;i++){const a=t*2+i*PI/2,r=62*s;glow(px+cos(a)*r,py+sin(a)*r,10*s,[255,255,230],min(1,P-1))}x.restore();
 x.save();x.translate(px,py);x.rotate(o.rot||0);const sq=o.sq||1;x.scale(s/sq*(o.face||1),s*sq);
 const pts=[];for(let i=0;i<10;i++){const a=-PI/2+i*PI/5,rr=i%2?20:40;pts.push([cos(a)*rr,sin(a)*rr])}
 x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();
 const k=clamp(P,0,1),tn=o.tint,tk=o.tintK??1;let bc=mixc([128,132,160],[255,212,72],k),lc=mixc([175,180,205],[255,248,196],k);if(tn){bc=mixc(bc,tn,tk*k);lc=mixc(lc,mixc(tn,[255,255,255],.6),tk*k)}
 x.lineJoin='round';x.lineCap='round';x.strokeStyle=OUT;x.lineWidth=17;x.stroke();x.strokeStyle=rgb(bc);x.lineWidth=10;x.stroke();
 const g=x.createRadialGradient(-6,-8,2,0,0,40);g.addColorStop(0,rgb(lc));g.addColorStop(1,rgb(bc));x.fillStyle=g;x.fill();
 const ex=o.expr||'happy',lk=o.look||[0,0],blink=ex==='closed'||ex==='laugh'||((t+.7)%3.3<.12);x.strokeStyle=OUT;
 if(ex==='dizzy'){x.lineWidth=2.5;for(const e of[-10,10]){x.beginPath();for(let a=0;a<12;a+=.4){const r=a*.55;x.lineTo(e+cos(a+t*8)*r,1+sin(a+t*8)*r)}x.stroke()}}
 else if(ex==='strain'||ex==='sneeze'){x.lineWidth=3;for(const e of[-10,10]){const d=e<0?1:-1;x.beginPath();x.moveTo(e-5*d,-4);x.lineTo(e+4*d,1);x.lineTo(e-5*d,6);x.stroke()}}
 else if(blink){x.lineWidth=3;for(const e of[-10,10]){x.beginPath();x.arc(e,3,5.5,PI+.3,TAU-.3);x.stroke()}}
 else{for(const e of[-10,10]){if(ex==='wink'&&e>0){x.lineWidth=3;x.beginPath();x.arc(e,3,5.5,PI+.3,TAU-.3);x.stroke();continue}
  x.fillStyle='#fff';x.lineWidth=2.5;oval(e,1,6.5,8);x.fill();x.stroke();const pr=ex==='surprised'?3.2:4.6,qx=e+lk[0]*2.4,qy=2+lk[1]*2.8;
  x.fillStyle='#2b1a3a';oval(qx,qy,pr,pr);x.fill();x.fillStyle='#fff';oval(qx-1.6,qy-2,1.6,1.6);x.fill()}
  if(ex==='sad'||ex==='worried'){x.lineWidth=2.5;x.beginPath();x.moveTo(-16,-9);x.lineTo(-6,-12);x.moveTo(16,-9);x.lineTo(6,-12);x.stroke()}
  if(ex==='determined'){x.lineWidth=2.5;x.beginPath();x.moveTo(-16,-12);x.lineTo(-5,-8);x.moveTo(16,-12);x.lineTo(5,-8);x.stroke()}}
 if(o.shades)shades(0,1,.5);
 const m=o.mouth||0;x.lineWidth=2.5;
 if(ex==='sneeze'){x.fillStyle='#8b2a2a';oval(0,14,4,3+3*abs(sin(t*9)));x.fill();x.stroke()}
 else if(m>.05){x.fillStyle='#8b2a2a';oval(0,13,3.5+m,1.5+m*4);x.fill();x.stroke()}
 else if(ex==='sad'||ex==='worried'){x.beginPath();x.arc(0,17,4.5,PI+.4,TAU-.4);x.stroke()}
 else if(ex==='surprised'||ex==='dizzy'){x.fillStyle='#8b2a2a';oval(0,13,3,4);x.fill();x.stroke()}
 else if(ex==='strain'){x.beginPath();x.moveTo(-5,13);x.lineTo(5,13);x.stroke()}
 else if(ex==='laugh'){x.fillStyle='#8b2a2a';x.beginPath();x.moveTo(-6,10);x.quadraticCurveTo(0,21,6,10);x.closePath();x.fill();x.stroke()}
 else{x.beginPath();x.arc(0,10,5,.3,PI-.3);x.stroke()}
 x.fillStyle='rgba(255,110,110,.45)';oval(-17,9,4,2.5);x.fill();oval(17,9,4,2.5);x.fill();
 if(o.helmet){x.save();x.rotate(o.helmetRot||0);x.fillStyle='#e2453c';x.strokeStyle=OUT;x.lineWidth=3;x.beginPath();x.ellipse(0,-22,24,20,0,PI,TAU);x.closePath();x.fill();x.stroke();
  x.fillStyle='#fff';x.fillRect(-26,-25,52,6);x.strokeRect(-26,-25,52,6);x.fillStyle='#ffd348';oval(0,-34,4,4);x.fill();x.restore()}
 if(o.sweat){for(let i=0;i<2;i++){const k=((t*1.3+i*.5)%1);x.fillStyle=`rgba(159,231,255,${1-k})`;const sx=i?-30:30,sy=-26+k*26;x.beginPath();x.moveTo(sx,sy-7);x.quadraticCurveTo(sx+6,sy+3,sx,sy+5);x.quadraticCurveTo(sx-6,sy+3,sx,sy-7);x.fill()}}
 x.restore()}
function rays(px,py,P,t,s){if(P<.9)return;const a=min(1,(P-.9)*1.2);x.save();x.globalCompositeOperation='lighter';x.translate(px,py);x.rotate(t*.25);
 for(let i=0;i<12;i++){x.rotate(TAU/12);const g=x.createLinearGradient(0,0,0,-1200*s);g.addColorStop(0,`rgba(255,230,150,${.22*a})`);g.addColorStop(1,'rgba(255,230,150,0)');x.fillStyle=g;const wd=(26+12*sin(t+i))*s;x.beginPath();x.moveTo(0,0);x.lineTo(-wd,-1200*s);x.lineTo(wd,-1200*s);x.closePath();x.fill()}x.restore()}
function trail(pts,s,a){if(a<=0)return;x.save();x.globalCompositeOperation='lighter';pts.forEach((p,i)=>{const k=i/pts.length;glow(p[0],p[1],(14+40*k)*s,[255,210,120],a*k*.7)});x.restore()}

// ---------- Michi (gato) ----------
function drawCat(px,py,o,t){const s=o.s||1;x.save();x.translate(px,py);x.scale(s*(o.face||1),s);x.lineJoin='round';
 const tl=sin(t*2.2)*.35;x.strokeStyle='#07060f';x.lineWidth=9;x.lineCap='round';x.beginPath();x.moveTo(22,-8);x.quadraticCurveTo(52+tl*20,-10,48+tl*30,-46);x.stroke();
 x.fillStyle='#07060f';x.strokeStyle='#2a2550';x.lineWidth=2;oval(0,-26,30,28);x.fill();x.stroke();
 if(o.curl){oval(-22,-24,20,17);x.fill()}else{oval(-14,-64,22,20);x.fill();x.stroke();
  for(const d of[-1,1]){x.beginPath();x.moveTo(-14+d*8,-78);x.lineTo(-14+d*20,-96);x.lineTo(-14+d*20,-70);x.closePath();x.fill();x.stroke()}}
 if(o.paw>0&&!o.curl){x.fillStyle='#07060f';x.strokeStyle='#2a2550';x.lineWidth=2;x.lineCap='round';const k=o.paw;x.strokeStyle='#07060f';x.lineWidth=11;x.beginPath();x.moveTo(-14,-30);x.lineTo(-14-40*k,-30+10*k-24*sin(PI*k));x.stroke();oval(-14-40*k,-30+10*k-24*sin(PI*k),8,6);x.fill()}
 if(o.snow>0&&!o.curl){x.fillStyle='#f4f8ff';x.strokeStyle='#9fb4e8';x.lineWidth=2;x.beginPath();x.ellipse(-14,-80,25*o.snow,16*o.snow,0,PI,TAU);x.closePath();x.fill();x.stroke()}
 x.restore()}
function catEyes(px,py,o,t){if(o.curl)return;const s=o.s||1,f=o.face||1,bl=o.closed||((t+.3)%3.7<.14);x.save();x.translate(px,py);x.scale(s*f,s);
 if(bl){x.strokeStyle='#ffd348';x.lineWidth=2.5;x.beginPath();x.arc(-21,-64,5,.2,PI-.2);x.moveTo(-2,-64);x.arc(-7,-64,5,.2,PI-.2);x.stroke()}
 else{x.globalCompositeOperation='lighter';glow(-21,-64,14,[255,220,90],.8*(o.glowA??1));glow(-7,-64,14,[255,220,90],.8*(o.glowA??1));x.globalCompositeOperation='source-over';
  x.fillStyle='#ffd348';oval(-21,-64,5,6);x.fill();oval(-7,-64,5,6);x.fill();x.fillStyle='#000';oval(-21+(o.lx||0),-64,1.6,4.5);x.fill();oval(-7+(o.lx||0),-64,1.6,4.5);x.fill()}
 x.restore()}

// ---------- constelaciones ----------
// polilíneas en coordenadas de cielo; progreso por longitud
function makeConst(polys,extra=[]){const segs=[];let L=0;for(const pl of polys)for(let i=0;i<pl.length-1;i++){const a=pl[i],b=pl[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]);segs.push({a,b,l,L0:L});L+=l}
 const V=[];for(const pl of polys)for(const p of pl)if(!V.some(q=>abs(q[0]-p[0])<1&&abs(q[1]-p[1])<1))V.push(p);
 return{segs,L,V:V.concat(extra),start:polys[0][0],at(k){const d=clamp(k,0,1)*L;for(const s of segs)if(d<=s.L0+s.l){const u=(d-s.L0)/s.l;return[lerp(s.a[0],s.b[0],u),lerp(s.a[1],s.b[1],u)]}const s=segs[segs.length-1];return s.b},end(){return segs[segs.length-1].b}}}
function drawConst(C,k,a,t,o={}){if(a<=0)return;const d=clamp(k,0,1)*C.L;x.save();x.lineCap='round';x.lineJoin='round';
 x.globalCompositeOperation='lighter';x.strokeStyle=`rgba(150,200,255,${.55*a})`;x.lineWidth=o.lw||4;x.beginPath();
 for(const s of C.segs){if(s.L0>=d)break;const u=min(1,(d-s.L0)/s.l),p=skyW(s.a),q=skyW([lerp(s.a[0],s.b[0],u),lerp(s.a[1],s.b[1],u)]);x.moveTo(p[0],p[1]);x.lineTo(q[0],q[1])}x.stroke();
 x.strokeStyle=`rgba(220,240,255,${.5*a})`;x.lineWidth=1.5;x.stroke();
 C.V.forEach((v,i)=>{const near=(p)=>abs(p[0]-v[0])<1&&abs(p[1]-v[1])<1;let inSeg=false,seen=false;
  for(const s of C.segs){if(near(s.a)){inSeg=true;if(s.L0<=d+.01)seen=true}if(near(s.b)){inSeg=true;if(s.L0+s.l<=d+.01)seen=true}}
  if(!inSeg)seen=k>=1;if(!seen)return;
  const p=skyW(v),tw=.75+.25*sin(t*3+i*1.7)+(o.flash?o.flash*abs(sin(t*6+i)):0);glow(p[0],p[1],26*tw,[200,225,255],.9*a);glow(p[0],p[1],8,[255,255,255],a)});
 x.restore()}

// ---------- texto ----------
function wrap(txt,maxW){const words=txt.split(' '),out=[];let cur='';for(const w of words){const tr=cur?cur+' '+w:w;if(x.measureText(tr).width>maxW&&cur){out.push(cur);cur=w}else cur=tr}if(cur)out.push(cur);return out}
function bubble(px,py,tx,ty,txt,a,o={}){if(a<=0)return;screenSpace();x.save();x.globalAlpha=a;const sc=.6+.4*spring(min(1,a*1.4));x.translate(px,py);x.scale(sc,sc);
 x.font=`800 ${o.size||44}px ${FONT}`;const L=wrap(txt,o.w||520),lh=(o.size||44)*1.18,w=max(...L.map(l=>x.measureText(l).width))+56,h=L.length*lh+34;
 x.fillStyle='#fff';x.strokeStyle=OUT;x.lineWidth=6;x.beginPath();x.roundRect(-w/2,-h/2,w,h,26);x.fill();x.stroke();
 x.beginPath();x.moveTo(-18,h/2-3);x.lineTo((tx-px)/sc,(ty-py)/sc);x.lineTo(18,h/2-3);x.fill();x.stroke();x.fillRect(-16,h/2-8,32,6);
 x.fillStyle=OUT;x.textAlign='center';x.textBaseline='middle';L.forEach((l,i)=>x.fillText(l,0,-h/2+17+lh*(i+.5)));x.restore()}
// onomatopeya de cómic
function fxText(txt,px,py,t,t0,d,o={}){const k=(t-t0)/d;if(k<0||k>1)return;screenSpace();x.save();const sz=o.size||120;x.translate(px,py);x.rotate(o.rot||-.08);const sc=spring(min(1,k*d/.45))*(1+k*.08);x.scale(sc,sc);
 x.globalAlpha=k>.8?(1-k)/.2:1;x.font=`900 ${sz}px ${FONT}`;x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';
 x.strokeStyle=OUT;x.lineWidth=sz*.2;x.strokeText(txt,0,0);x.fillStyle=o.col||'#ffe14a';x.fillText(txt,0,0);x.fillStyle='rgba(255,255,255,.35)';x.fillText(txt,0,-sz*.06);x.restore()}

// ---------- diálogos ----------
let LINES=[];
function setLines(arr){LINES=arr.map(([t,who,text,o={}])=>{const sp=text.replace(/\(.*\)/,'');const n=o.n||max(2,Math.round(sp.length/(who==='LUMI'||who==='ZUM'?4:3.1)));return{t,who,text,n,end:t+n*.13,sub:o.sub??true,d:o.d}})}
function mouthOf(who,t){for(const L of LINES){if(L.who!==who||t<L.t||t>L.end)continue;const k=((t-L.t)%.13)/.1;return k<1?sin(PI*k):0}return 0}
function subtitles(t){screenSpace();const S=LINES.filter(L=>L.sub);let cur=null;for(let i=0;i<S.length;i++){const L=S[i],nx=S[i+1]?S[i+1].t:1e9,e=L.d?L.t+L.d:min(nx-.05,max(L.end+.9,L.t+1.2+L.text.length*.045),L.t+3.4);if(t>=L.t-.05&&t<e){cur={L,a:min(1,(t-L.t+.05)/.12)*min(1,(e-t)/.15)}}}
 if(!cur)return;const{L,a}=cur;x.save();x.globalAlpha=a;x.font=`800 58px ${FONT}`;x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';
 const parts=L.text.match(/^(.*?)\s*(\(.*\))?$/),main=parts[1],tr=parts[2]||'';const lines=wrap(main,880);let tl=[];if(tr){x.font=`700 46px ${FONT}`;tl=wrap(tr,880)}
 const lh=70,lh2=56,H=lines.length*lh+tl.length*lh2,y0=(EP.subY?EP.subY(t):1545)-H/2;
 const col={LEO:'#ffffff',LUMI:'#ffe14a',MICHI:'#c9b8ff',VEC:'#9fe7ff',ZUM:'#8fd8ff'}[L.who]||'#fff';
 x.font=`800 58px ${FONT}`;lines.forEach((l,i)=>{const yy=y0+lh*(i+.5);x.strokeStyle='rgba(10,5,25,.95)';x.lineWidth=14;x.strokeText(l,VW/2,yy);x.fillStyle=col;x.fillText(l,VW/2,yy)});
 x.font=`700 46px ${FONT}`;tl.forEach((l,i)=>{const yy=y0+lines.length*lh+lh2*(i+.5);x.strokeStyle='rgba(10,5,25,.95)';x.lineWidth=12;x.strokeText(l,VW/2,yy);x.fillStyle='#fff6c4';x.fillText(l,VW/2,yy)});x.restore()}

// ---------- tarjetas ----------
function logo(cx,cy,sc,t){x.save();x.translate(cx,cy);x.scale(sc,sc);x.textAlign='center';x.textBaseline='middle';x.font=`900 104px ${FONT}`;x.lineJoin='round';
 x.strokeStyle=OUT;x.lineWidth=22;x.strokeText('LEO Y LUMI',0,0);const g=x.createLinearGradient(0,-50,0,50);g.addColorStop(0,'#fff6c4');g.addColorStop(1,'#ffc93a');x.fillStyle=g;x.fillText('LEO Y LUMI',0,0);x.restore()}
function titleCard(t,ep,title){const a=seg(t,.15,.45)*(1-seg(t,3.4,3.9));if(a<=0)return;screenSpace();x.save();x.globalAlpha=a;
 const g=x.createLinearGradient(0,0,0,420);g.addColorStop(0,'rgba(5,4,20,.75)');g.addColorStop(1,'rgba(5,4,20,0)');x.fillStyle=g;x.fillRect(0,0,VW,420);
 logo(VW/2,175,.72*(.85+.15*spring(seg(t,.15,.9))),t);x.textAlign='center';x.textBaseline='middle';x.font=`800 64px ${FONT}`;x.lineJoin='round';
 x.strokeStyle=OUT;x.lineWidth=14;x.strokeText(title,VW/2,280);x.fillStyle='#fff';x.fillText(title,VW/2,280);
 x.font=`700 34px ${FONT}`;x.fillStyle='#9fe7ff';x.fillText('Episodio '+ep,VW/2,112);x.restore()}
function endCard(t,t0,next,ask){const a=seg(t,t0,t0+.6);if(a<=0)return;screenSpace();x.save();x.fillStyle=`rgba(6,5,22,${.82*a})`;x.fillRect(0,0,VW,VH);x.globalAlpha=a;
 const k=seg(t,t0,t0+1.2);x.save();x.globalCompositeOperation='lighter';glow(VW/2,640,420,[255,200,90],.5);x.restore();
 drawLumi(VW/2,640+sin(t*2.4)*14,{s:2.6,pow:1.15,expr:(t%3)<.25?'wink':'happy',sq:1+.04*sin(t*4.8)},t);
 logo(VW/2,940,1.05*(.8+.2*spring(k)),t);x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';
 x.font=`700 44px ${FONT}`;x.fillStyle='#9fe7ff';x.fillText('Mañana:',VW/2,1080);
 x.font=`800 62px ${FONT}`;x.strokeStyle=OUT;x.lineWidth=12;x.strokeText(next,VW/2,1155);x.fillStyle='#fff';x.fillText(next,VW/2,1155);
 const b=seg(t,t0+1,t0+1.6);x.globalAlpha=a*b;x.font=`800 50px ${FONT}`;const L=wrap(ask,860);
 x.fillStyle='#ffc93a';x.beginPath();x.roundRect(80,1255,VW-160,L.length*64+60,32);x.fill();x.fillStyle=OUT;L.forEach((l,i)=>x.fillText(l,VW/2,1255+30+64*(i+.5)));
 x.globalAlpha=a;x.font=`700 38px ${FONT}`;x.fillStyle='rgba(255,255,255,.8)';x.fillText('Un episodio nuevo cada día',VW/2,1255+L.length*64+120);x.restore()}

// ---------- post ----------
const NOISE=document.createElement('canvas');NOISE.width=NOISE.height=256;{const g=NOISE.getContext('2d'),d=g.createImageData(256,256),R=rng(3);for(let i=0;i<d.data.length;i+=4){const v=R()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=14}g.putImageData(d,0,0)}
function post(t,END){screenSpace();const g=x.createRadialGradient(VW/2,VH/2,VH*.3,VW/2,VH/2,VH*.75);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,10,.5)');x.fillStyle=g;x.fillRect(0,0,VW,VH);
 const f=Math.floor(t*24);x.save();x.globalCompositeOperation='overlay';x.translate(-(f*67%256),-(f*131%256));x.fillStyle=x.createPattern(NOISE,'repeat');x.fillRect(0,0,VW+256,VH+256);x.restore();
 const fi=1-seg(t,0,.25),fo=seg(t,END-.35,END);if(fi>0||fo>0){x.fillStyle=`rgba(0,0,0,${max(fi,fo)})`;x.fillRect(0,0,VW,VH)}}
function darkness(sx,sy,rad,a){if(a<=0)return;screenSpace();const g=x.createRadialGradient(sx,sy,rad*.12,sx,sy,rad);g.addColorStop(0,'rgba(4,6,20,0)');g.addColorStop(1,`rgba(4,6,20,${a})`);x.fillStyle=g;x.fillRect(0,0,VW,VH)}
function flash(a,c=[255,250,220]){if(a<=0)return;screenSpace();x.fillStyle=rgb(c,a);x.fillRect(0,0,VW,VH)}

// ---------- AUDIO (todo sintetizado) ----------
let A=null,master,musicBus,sfxBus,verb,NB,live=[];
function audioSetup(ctx){A=ctx;const comp=A.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=3;comp.connect(A.destination);
 master=A.createGain();master.gain.value=.9;master.connect(comp);
 verb=A.createConvolver();const L=A.sampleRate*2.2|0,ir=A.createBuffer(2,L,A.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<L;i++)d[i]=(Math.random()*2-1)*(1-i/L)**2.5}verb.buffer=ir;
 const vg=A.createGain();vg.gain.value=.3;verb.connect(vg);vg.connect(master);
 musicBus=A.createGain();musicBus.gain.value=.7;musicBus.connect(master);const ms=A.createGain();ms.gain.value=.4;musicBus.connect(ms);ms.connect(verb);
 sfxBus=A.createGain();sfxBus.connect(master);const ss=A.createGain();ss.gain.value=.15;sfxBus.connect(ss);ss.connect(verb);
 NB=A.createBuffer(1,A.sampleRate*2,A.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
function stopAll(){for(const n of live){try{n.stop()}catch(e){}}live=[]}
function envG(w,d,pk,atk,rel,dest){atk=min(atk,d*.4);rel=min(rel,d*.5);const g=A.createGain();g.gain.setValueAtTime(0,w);g.gain.linearRampToValueAtTime(pk,w+atk);g.gain.setValueAtTime(pk,max(w+atk,w+d-rel));g.gain.exponentialRampToValueAtTime(.0001,w+d);g.connect(dest);return g}
function osc(type,f,w,d,pk,dest,atk=.01,rel=.2,slide=0,det=0){const o=A.createOscillator();o.type=type;o.frequency.setValueAtTime(f,w);if(slide)o.frequency.exponentialRampToValueAtTime(slide,w+d);o.detune.value=det;o.connect(envG(w,d,pk,atk,rel,dest));o.start(w);o.stop(w+d+.05);live.push(o);return o}
function nz(w,d,pk,type,f0,f1,dest,atk=.01,rel=.3,q=1){const s=A.createBufferSource();s.buffer=NB;s.loop=true;const f=A.createBiquadFilter();f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,w);f.frequency.exponentialRampToValueAtTime(f1,w+d);s.connect(f);f.connect(envG(w,d,pk,atk,rel,dest));s.start(w,Math.random()*1.5);s.stop(w+d+.05);live.push(s)}
function bp(fr,q,dest){const f=A.createBiquadFilter();f.type='bandpass';f.frequency.value=fr;f.Q.value=q;f.connect(dest);return f}
const mf=n=>440*2**((n-69)/12);
const lp=(fr)=>{const f=A.createBiquadFilter();f.type='lowpass';f.frequency.value=fr;f.connect(musicBus);return f};
const I={
 pad:(n,w,d,g)=>{const f=lp(1000);[-8,8].forEach(dt=>osc('sawtooth',mf(n),w,d,g,f,.8,1.2,0,dt))},
 bell:(n,w,g)=>{osc('sine',mf(n),w,1.8,g,musicBus,.005,1.7);osc('sine',mf(n)*2.76,w,.6,g*.25,musicBus,.005,.55);osc('triangle',mf(n)*2,w,.4,g*.2,musicBus,.005,.35)},
 pluck:(n,w,g)=>osc('triangle',mf(n),w,.4,g,musicBus,.005,.38),
 uke:(n,w,g)=>{const f=lp(2600);osc('triangle',mf(n),w,.5,g,f,.003,.46);osc('square',mf(n),w,.12,g*.18,f,.002,.1)},
 bass:(n,w,d,g)=>{const f=lp(500);osc('triangle',mf(n),w,d,g,f,.01,.15);osc('sine',mf(n-12),w,d,g*.7,f,.01,.15)},
 kick:(w,g=.9)=>osc('sine',150,w,.32,g,musicBus,.002,.3,40),
 snare:(w,g=.35)=>{nz(w,.18,g,'bandpass',1900,1500,musicBus,.002,.17,.8);osc('triangle',190,w,.1,g*.5,musicBus,.002,.09,120)},
 hat:(w,g=.12)=>nz(w,.05,g,'highpass',7000,7000,musicBus,.001,.045),
 clap:(w,g=.3)=>{[0,.012,.024].forEach(o=>nz(w+o,.12,g,'bandpass',1400,1200,musicBus,.001,.11,1.2))},
 tom:(w,g=.5)=>osc('sine',120,w,.45,g,musicBus,.003,.4,55),
 trem:(n,w,d,g)=>{const f=lp(1500),tg=A.createGain();tg.gain.value=.5;tg.connect(f);const l=A.createOscillator(),lg=A.createGain();l.frequency.value=11;lg.gain.value=.5;l.connect(lg);lg.connect(tg.gain);l.start(w);l.stop(w+d+.05);live.push(l);osc('sawtooth',mf(n),w,d,g,tg,.3,.5)}};
const S={
 whistle:(w,d)=>{osc('sine',2400,w,d,.06,sfxBus,.3,.2,500);nz(w,d,.08,'bandpass',3000,600,sfxBus,.4,.2,3)},
 boom:w=>{nz(w,1.6,.7,'lowpass',3500,60,sfxBus,.005,1.4);osc('sine',90,w,1,.6,sfxBus,.005,.9,28)},
 thud:w=>{osc('sine',110,w,.25,.5,sfxBus,.002,.2,50);nz(w,.12,.25,'lowpass',900,200,sfxBus,.002,.1)},
 pop:w=>osc('sine',300,w,.18,.3,sfxBus,.005,.16,1100),
 sparkle:(w,g=.06)=>[0,4,7,12,16].forEach((iv,i)=>osc('sine',mf(88+iv),w+i*.06,.5,g,sfxBus,.005,.45)),
 down:w=>{osc('sine',900,w,1.2,.12,sfxBus,.02,1,180);osc('triangle',600,w,1.2,.05,sfxBus,.02,1,120)},
 whoosh:(w,d=.8,g=.35)=>nz(w,d,g,'bandpass',300,4000,sfxBus,d*.5,d*.45,1.5),
 step:w=>nz(w,.08,.25,'lowpass',800,300,sfxBus,.002,.07),
 click:w=>{nz(w,.03,.35,'highpass',3000,3000,sfxBus,.001,.025);osc('square',1800,w,.02,.05,sfxBus,.001,.015)},
 inhale:(w,d)=>nz(w,d,.16,'bandpass',800,2600,sfxBus,d*.8,.1,2),
 sneeze:(w,g=1)=>{osc('sine',700,w,.12,.12*g,sfxBus,.01,.08,1400);nz(w+.1,.35,.6*g,'highpass',2500,5500,sfxBus,.005,.3,1);nz(w+.1,.25,.35*g,'bandpass',1500,900,sfxBus,.005,.2,2);osc('sine',1800,w+.1,.3,.08*g,sfxBus,.005,.25,600)},
 bark:w=>{const f=bp(900,2,sfxBus);osc('square',420,w,.14,.18,f,.005,.1,300);nz(w,.12,.2,'bandpass',700,500,sfxBus,.005,.1,3)},
 meow:(w,f0=700,g=.12)=>{const f=bp(1400,3,sfxBus),o=A.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(f0,w);o.frequency.linearRampToValueAtTime(f0*1.35,w+.22);o.frequency.linearRampToValueAtTime(f0*.8,w+.6);o.connect(envG(w,.6,g,.05,.25,f));o.start(w);o.stop(w+.65);live.push(o)},
 purr:(w,d)=>{const f=A.createBiquadFilter();f.type='lowpass';f.frequency.value=180;f.connect(sfxBus);const o=A.createOscillator(),tg=A.createGain(),l=A.createOscillator(),lg=A.createGain();o.type='sawtooth';o.frequency.value=48;tg.gain.value=.5;l.frequency.value=24;lg.gain.value=.5;l.connect(lg);lg.connect(tg.gain);o.connect(tg);tg.connect(envG(w,d,.25,.4,.6,f));o.start(w);l.start(w);o.stop(w+d+.05);l.stop(w+d+.05);live.push(o,l)},
 powerDown:w=>{const f=A.createBiquadFilter();f.type='lowpass';f.frequency.value=900;f.connect(sfxBus);osc('sawtooth',220,w,1.3,.18,f,.01,.6,35);nz(w,.4,.2,'bandpass',3000,1200,sfxBus,.002,.3,4)},
 powerUp:w=>{const f=A.createBiquadFilter();f.type='lowpass';f.frequency.value=900;f.connect(sfxBus);osc('sawtooth',45,w,1,.14,f,.3,.2,240);osc('sine',120,w+.8,.6,.08,sfxBus,.01,.5)},
 buzz:(w,d)=>{const f=A.createBiquadFilter();f.type='lowpass';f.frequency.value=1200;f.connect(sfxBus);osc('sawtooth',120,w,d,.07,f,.01,.05)},
 zip:(w,d=.6)=>{osc('sine',300,w,d,.12,sfxBus,.02,.2,2400);nz(w,d,.18,'bandpass',600,5000,sfxBus,.05,.2,2)},
 boing:w=>{const o=A.createOscillator(),l=A.createOscillator(),lg=A.createGain();o.type='triangle';o.frequency.setValueAtTime(160,w);o.frequency.exponentialRampToValueAtTime(420,w+.5);l.frequency.value=18;lg.gain.value=40;l.connect(lg);lg.connect(o.frequency);o.connect(envG(w,.6,.25,.005,.4,sfxBus));o.start(w);l.start(w);o.stop(w+.65);l.stop(w+.65);live.push(o,l)},
 slideUp:(w,d=.5)=>osc('sine',400,w,d,.12,sfxBus,.02,.1,1600),
 slideDown:(w,d=.6)=>osc('sine',1400,w,d,.12,sfxBus,.02,.1,300),
 yawn:(w,d=1.4)=>{const f=A.createBiquadFilter();f.type='bandpass';f.Q.value=3;f.frequency.setValueAtTime(500,w);f.frequency.linearRampToValueAtTime(1300,w+d*.4);f.frequency.linearRampToValueAtTime(450,w+d);f.connect(sfxBus);osc('sawtooth',330,w,d,.22,f,.1,.4,190);nz(w,d,.06,'bandpass',900,600,sfxBus,.2,.4,2)},
 snore:(w,d=1.6)=>{nz(w,d*.55,.18,'lowpass',260,160,sfxBus,d*.3,d*.2,4);nz(w+d*.6,d*.35,.06,'bandpass',1200,900,sfxBus,.1,.15,3)},
 chatter:(w,d)=>{for(let i=0;i<d/.07;i++)nz(w+i*.07,.03,.12,'bandpass',2600,2200,sfxBus,.001,.025,5)},
 tada:w=>{[60,64,67,72].forEach((n,i)=>osc('triangle',mf(n+12),w+i*.07,.9,.09,musicBus,.005,.8));[72,76,79,84].forEach(n=>osc('sine',mf(n+12),w+.3,1.2,.04,musicBus,.005,1.1))},
 heart:w=>{osc('sine',mf(84),w,.25,.08,sfxBus,.005,.2);osc('sine',mf(91),w+.12,.4,.08,sfxBus,.005,.35)},
 shimmer:(w,d,g=.035)=>{for(let i=0;i<14;i++)osc('sine',mf(72+i*2),w+i*d/14,.6,g,sfxBus,.005,.55)},
 twinkle:(w,n=0)=>osc('sine',mf(96+n),w,.35,.04,sfxBus,.005,.32),
 crickets:(w,d)=>{for(let s=0;s<d;s+=1.7){for(let i=0;i<3;i++)osc('sine',4300,w+s+i*.06,.04,.012,sfxBus,.004,.03)}},
 swell:(w,d)=>nz(w,d,.22,'highpass',1500,6000,sfxBus,d*.9,.1),
 night:(w,d)=>nz(w,d,.03,'lowpass',300,300,sfxBus,1,1),
 hic:(w,g=1)=>{osc('sine',520,w,.14,.16*g,sfxBus,.004,.1,1250);osc('triangle',260,w,.08,.08*g,sfxBus,.002,.06,520);nz(w,.06,.1*g,'bandpass',1800,2600,sfxBus,.002,.05,3)},
 thunder:(w,d=2.6)=>{nz(w,d,.55,'lowpass',420,70,sfxBus,.03,d*.8,.7);nz(w+.05,.5,.35,'lowpass',2200,300,sfxBus,.005,.45,.7);osc('sine',55,w,d*.7,.25,sfxBus,.05,d*.5,32)},
 rain:(w,d,g=.12)=>{nz(w,d,g,'highpass',2400,2400,sfxBus,min(1.5,d*.3),min(1.5,d*.3),.5);nz(w,d,g*.7,'bandpass',900,900,sfxBus,min(1.5,d*.3),min(1.5,d*.3),.6)},
 tsss:(w,d=.7,g=.22)=>{nz(w,d,g,'highpass',4200,6800,sfxBus,.005,d*.85,.8);osc('sine',2600,w,.08,.04,sfxBus,.002,.06,1800)},
 fump:w=>{nz(w,.32,.45,'lowpass',1600,180,sfxBus,.004,.28,1);osc('sine',140,w,.25,.3,sfxBus,.003,.22,70)},
 splash:w=>{nz(w,.7,.55,'bandpass',1400,500,sfxBus,.004,.6,.8);nz(w+.03,.45,.3,'highpass',3500,2500,sfxBus,.004,.4,.8);for(let i=0;i<6;i++)osc('sine',900+i*170,w+.08+i*.05,.09,.05,sfxBus,.002,.07,500)},
 meteor:(w,d=.9,g=.05)=>{osc('sine',3200,w,d,g,sfxBus,.02,d*.6,900);nz(w,d,g*1.4,'bandpass',5000,1500,sfxBus,.02,d*.6,4)},
 tick:(w,hi=1)=>osc('square',hi?2100:1600,w,.03,.035,sfxBus,.001,.025),
 drip:w=>osc('sine',1400,w,.12,.08,sfxBus,.002,.1,520),
 scream:(w,d=1)=>{osc('sine',1300,w,d,.12,sfxBus,.01,.3,2600);osc('sine',1950,w,d,.04,sfxBus,.01,.3,3900)}};
function voice(who,w,i){if(who==='LEO'){const f=190+((i*37)%7)*14+Math.random()*20,fl=A.createBiquadFilter();fl.type='lowpass';fl.frequency.value=1400;fl.connect(sfxBus);
  osc('square',f,w,.11,.05,fl,.01,.06,f*(Math.random()<.3?1.25:.92));osc('triangle',f*2,w,.11,.04,fl,.01,.06)}
 else if(who==='VEC'){const f=110+((i*29)%5)*12,fl=A.createBiquadFilter();fl.type='lowpass';fl.frequency.value=900;fl.connect(sfxBus);osc('square',f,w,.11,.05,fl,.01,.06,f*.9)}
 else if(who==='VECA'){const f=260+((i*29)%5)*20,fl=A.createBiquadFilter();fl.type='lowpass';fl.frequency.value=1600;fl.connect(sfxBus);osc('square',f,w,.11,.04,fl,.01,.06,f*1.1)}
 else if(who==='ZUM'){const f=640+((i*41)%5)*90;osc('triangle',f,w,.1,.08,sfxBus,.005,.07,f*.78);osc('sine',f*1.5,w,.08,.025,sfxBus,.005,.06,f*1.2)}
 else if(who==='LUMI'){const f=1100+((i*53)%5)*120;osc('sine',f,w,.1,.09,sfxBus,.005,.07,f*1.4);osc('sine',f*2,w,.08,.02,sfxBus,.005,.06)}}
// partitura: E.add(t,d,fn,sus)
function scoreKit(){const E=[],add=(t,d,fn,sus=false)=>E.push({t,d,fn,sus});
 const chord=(t,d,ns,g)=>ns.forEach(n=>add(t,d,(w,dd)=>I.pad(n,w,dd,g),true));
 const JING=[[0,72],[.5,76],[1,79],[1.5,84],[2.25,83],[2.5,79],[3,81],[3.5,84]];
 const jingle=(t0,g=.06,sp=.24)=>{JING.forEach(([b,n])=>add(t0+b*sp*2,1.8,w=>I.bell(n,w,g)));chord(t0,sp*8+.8,[48,55,60,64],.03)};
 // groove alegre: prog de acordes (cada uno 1 compás)
 const groove=(t0,t1,bpm,prog,o={})=>{const b=60/bpm;let i=0;for(let t=t0;t<t1-.01;t+=b*4,i++){const ch=prog[i%prog.length];
   for(let k=0;k<4;k++){const tt=t+k*b;if(tt>=t1)break;add(tt,b*.9,w=>I.bass(ch[0]-12+(k===2?7:0),w,b*.85,o.bass??.16));
    if(o.drums!==false){if(k%2===0)add(tt,.3,w=>I.kick(w,o.kick??.5));else add(tt,.2,w=>I.clap(w,o.clap??.16));add(tt+b/2,.05,w=>I.hat(w,o.hat??.07))}
    for(let s=0;s<2;s++){const n=ch[(k*2+s)%ch.length]+12;add(tt+s*b/2,.5,w=>I.uke(n,w,o.uke??.05))}}}};
 const pads=(t0,step,prog,g=.03)=>prog.forEach((ch,i)=>chord(t0+i*step,step+.3,ch,g));
 return{E,add,chord,jingle,groove,pads}}

// ---------- reproductor + exportación ----------
let EP=null,SC=[],done=new Set(),T=0,playing=false,last=0,dirty=true,muted=false;
function render(t){screenSpace();x.globalAlpha=1;x.globalCompositeOperation='source-over';x.fillStyle='#000';x.fillRect(0,0,VW,VH);
 EP.scene(t);screenSpace();x.globalAlpha=1;x.globalCompositeOperation='source-over';
 subtitles(t);titleCard(t,EP.num,EP.title);endCard(t,EP.endAt,EP.next,EP.ask);post(t,EP.END)}
function schedule(t){if(!A||A.state!=='running')return;for(let i=0;i<SC.length;i++){const e=SC[i];if(e.t>t+.3)break;if(done.has(i))continue;done.add(i);if(e.t+e.d<t)continue;const late=t-e.t;if(late>.06&&!e.sus)continue;
 const w=A.currentTime+max(0,-late)+.02,off=max(0,late);try{e.fn(w,e.d-off,off)}catch(err){}}}
function buildAll(){const K=scoreKit();EP.score(K);LINES.forEach(L=>{if(L.who==='MICHI')return;for(let i=0;i<L.n;i++)K.add(L.t+i*.13,.12,w=>voice(L.who,w,i))});return K.E.sort((a,b)=>a.t-b.t)}
async function renderWav(){const sr=44100,len=Math.ceil((EP.END+.5)*sr);audioSetup(new OfflineAudioContext(2,len,sr));const E=buildAll();for(const e of E){try{e.fn(e.t+.001,e.d,0)}catch(err){console.error(err)}}
 const buf=await A.startRendering(),L=buf.getChannelData(0),R=buf.getChannelData(1),n=L.length,ab=new ArrayBuffer(44+n*4),dv=new DataView(ab);
 const ws=(o,s)=>{for(let i=0;i<s.length;i++)dv.setUint8(o+i,s.charCodeAt(i))};ws(0,'RIFF');dv.setUint32(4,36+n*4,true);ws(8,'WAVE');ws(12,'fmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,2,true);dv.setUint32(24,sr,true);dv.setUint32(28,sr*4,true);dv.setUint16(32,4,true);dv.setUint16(34,16,true);ws(36,'data');dv.setUint32(40,n*4,true);
 let pk=0;for(let i=0;i<n;i++)pk=max(pk,abs(L[i]),abs(R[i]));const gn=pk>.98?.98/pk:1;
 for(let i=0;i<n;i++){dv.setInt16(44+i*4,clamp(L[i]*gn,-1,1)*32767,true);dv.setInt16(46+i*4,clamp(R[i]*gn,-1,1)*32767,true)}
 const u8=new Uint8Array(ab);let s='';for(let i=0;i<u8.length;i+=32768)s+=String.fromCharCode.apply(null,u8.subarray(i,i+32768));return btoa(s)}
function boot(ep){EP=ep;setLines(ep.lines);
 document.title=`Leo y Lumi · Ep. ${ep.num}: ${ep.title}`;
 document.body.insertAdjacentHTML('beforeend',`<style>
html,body{margin:0;height:100%;background:#05040f;overflow:hidden;font-family:${FONT}}#wrap{position:fixed;inset:0;display:grid;place-items:center}
#cv{height:100vh;width:auto;max-width:100vw;aspect-ratio:9/16;object-fit:contain;display:block;cursor:pointer;background:#000}
@media (max-aspect-ratio:9/16){#cv{width:100vw;height:auto}}
#poster{position:fixed;inset:0;display:grid;place-items:center;background:rgba(5,4,15,.35);cursor:pointer;border:0;padding:0;color:#fff}
#poster span{width:110px;height:110px;border-radius:50%;background:#ffc93a;display:grid;place-items:center;font-size:44px;color:#170a22;box-shadow:0 0 60px rgba(255,201,58,.6)}
#bar{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);display:flex;gap:10px;align-items:center;background:rgba(10,8,30,.75);padding:8px 12px;border-radius:999px;color:#fff;font-size:14px;transition:opacity .4s}
#bar.hide{opacity:0}#bar button{background:none;border:0;color:#fff;font-size:18px;cursor:pointer;min-width:32px;min-height:32px}#bar[hidden]{display:none}
#trk{width:min(46vw,260px);height:6px;background:rgba(255,255,255,.25);border-radius:3px;cursor:pointer;position:relative}#fill{position:absolute;left:0;top:0;bottom:0;background:#ffc93a;border-radius:3px}
</style><div id="wrap"><canvas id="cv" width="${VW}" height="${VH}" aria-label="Episodio animado"></canvas></div>
<button id="poster" aria-label="Reproducir"><span>▶</span></button>
<div id="bar" hidden><button id="pp" aria-label="Pausa">❚❚</button><div id="trk" role="slider" aria-label="Progreso" aria-valuemin="0" aria-valuemax="${ep.END}"><div id="fill"></div></div><span id="tm">0:00</span><button id="mu" aria-label="Silenciar">🔊</button></div>`);
 cv=document.getElementById('cv');x=cv.getContext('2d');
 window.__ep={W:VW,H:VH,END:ep.END,frame(t,q=.92){render(t);return cv.toDataURL('image/jpeg',q)},wav:renderWav};
 const $=id=>document.getElementById(id),bar=$('bar'),fill=$('fill'),tm=$('tm'),pp=$('pp');let hideT=0;
 const fmt=s=>{s=max(0,s|0);return(s/60|0)+':'+String(s%60).padStart(2,'0')};
 const seek=v=>{T=clamp(v,0,ep.END-.01);if(A)stopAll();done=new Set();dirty=true};
 const poke=()=>{bar.classList.remove('hide');hideT=performance.now()+2200};
 const play=()=>{if(T>=ep.END-.05)seek(0);playing=true;last=performance.now();if(A)A.resume();poke()};
 const pause=()=>{playing=false;if(A)A.suspend();dirty=true;bar.classList.remove('hide')};
 const frame=now=>{if(playing){T+=min(.1,(now-last)/1000);last=now;if(T>=ep.END){T=ep.END;pause()}dirty=true}
  if(dirty){render(T);fill.style.width=(T/ep.END*100)+'%';tm.textContent=fmt(T)+' / '+fmt(ep.END);pp.textContent=playing?'❚❚':'▶';pp.setAttribute('aria-label',playing?'Pausa':'Reproducir');dirty=false}
  if(playing)schedule(T);if(playing&&now>hideT)bar.classList.add('hide');requestAnimationFrame(frame)};
 pp.onclick=()=>{playing?pause():play()};cv.onclick=()=>{if(!$('poster'))playing?pause():play()};
 $('mu').onclick=()=>{muted=!muted;if(master)master.gain.value=muted?0:.9;$('mu').textContent=muted?'🔇':'🔊';$('mu').setAttribute('aria-label',muted?'Activar sonido':'Silenciar')};
 let drag=false;const posT=e=>{const r=$('trk').getBoundingClientRect();return clamp((e.clientX-r.left)/r.width,0,1)*ep.END};
 $('trk').addEventListener('pointerdown',e=>{drag=true;$('trk').setPointerCapture(e.pointerId);seek(posT(e))});$('trk').addEventListener('pointermove',e=>{if(drag)seek(posT(e))});$('trk').addEventListener('pointerup',()=>drag=false);
 addEventListener('pointermove',poke);addEventListener('keydown',e=>{if($('poster'))return;if(e.code==='Space'){e.preventDefault();playing?pause():play()}else if(e.code==='ArrowRight')seek(T+5);else if(e.code==='ArrowLeft')seek(T-5);poke()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)pause()});
 $('poster').onclick=()=>{$('poster').remove();bar.hidden=false;try{const AC=window.AudioContext||window.webkitAudioContext;if(AC){audioSetup(new AC());SC=buildAll();A.resume()}}catch(e){A=null}seek(0);play()};
 const q=new URLSearchParams(location.search);
 if(q.has('export')){$('poster').remove();return}
 if(q.get('t')!==null){$('poster').remove();T=+q.get('t');render(T);return}
 T=ep.poster??2;const go=()=>requestAnimationFrame(frame);document.fonts?document.fonts.ready.then(go):go()}
