V3='/mnt/user-data/outputs/v3/src/ui/scenes/'
def sub(s,a,b,n=1):
    assert a in s,a; return s.replace(a,b,n)
m=open(V3+'bearcat-model.js').read()
a=m.index('const MESH=[]'); interp_end=m.index('// fuselage: deep round cowl')
helpers=m[a:interp_end]
a=m.index('// flying surfaces'); b=m.index('for(const sd of[1,-1])foil(\'wing\'')
foilfn=m[a:b]
noise=m[m.index('const h2='):m.index('const nr=')]
light=m[m.index('const L=(()=>'):m.index('const SS=4')]
raster=m[m.index('function raster(st){'):m.index('const STEP_P=')]
view=[l for l in m.split('\n') if l.startswith('function view(')][0]
view=sub(view,"v=[v[0]*.84,v[1]*1.07,v[2]*1.03];","")
raster=sub(raster,"const ox=st.x-52,oy=st.y-40;","const ox=st.x-CW/2,oy=st.y-CH/2;")
raster=raster.replace("x>","x>")
model=f"""// Douglas B-26 Invader: long nose, mid wing, two big radial nacelles, tall single fin.
const V={{gloss:.24,pow:15,rim:.35,edge:.5,amb:1,cel:0}};
const YAW=-24*Math.PI/180, ELEV=17*Math.PI/180, MS=.5, CW=150, CH=110;
{view}
const proj=(st,v)=>{{const q=view(v,st.p,st.roll);return[st.x+q[0]*MS,st.y-q[1]*MS]}};
{helpers}
const at_=(rings,dy,dz)=>rings.map(r=>r.map(p=>[p[0],p[1]+dy,p[2]+dz]));
// fuselage: blunt gun nose, deep flat-sided body, tapering to the tail cone
loft('fus',[[66,.5,.5,-1],[64,3.5,3.2,-1],[58,6,5.6,-.6],[46,8,6.8,0],[28,9.6,7.4,0],[6,10,7.4,0],[-16,9,6.8,.4],[-36,6.6,4.8,1.6],[-52,4.2,2.8,3],[-62,1.6,1.2,4]].map(([x,a,b,c])=>ell(x,a,b,c,22)));
// stepped cockpit
loft('canopy',[[46,7.6,.6,3],[41,8,4,5.4],[33,8.4,5.2,6],[24,8.8,4.2,5],[16,9,.8,2]].map(([x,y,h,w])=>[...Array(11)].map((_,i)=>{{const a=i/10*3.1416;return[x,y+Math.sin(a)*h,Math.cos(a)*w]}})),false);
{foilfn}
for(const sd of[1,-1])foil('wing',[[6,21,-13,1,3.2],[26,19,-12,1.6,2.8],[48,15,-9,2.6,2],[70,11,-6,3.8,1.3],[84,8,-4,4.6,.8],[90,4,-2,5,.15]],(x,y,s,o)=>[x,y+o,s*sd]);
for(const sd of[1,-1])foil('tail',[[2,-40,-58,4,1.3],[14,-44,-58,5,1],[26,-49,-57.5,6.2,.6],[31,-52,-56,6.8,.1]],(x,y,s,o)=>[x,y+o,s*sd]);
foil('fin',[[4,-30,-61,0,1.4],[12,-40,-61,0,1.2],[22,-48,-61,0,.9],[30,-52,-60,0,.6],[35,-55,-58,0,.1]],(x,h,s,o)=>[x,s,o]);
// nacelles
for(const sd of[1,-1]){{const z=sd*27;
 loft('nac',at_([[36,7.6],[33,8.8],[24,8.8],[10,7.6],[-4,5.6],[-18,3.2],[-25,.5]].map(([x,r])=>ell(x,r,r,0,20)),-1.5,z));
 loft('face',at_([ell(36,7.6,7.6,0,20),ell(35.2,4.6,4.6,0,20),ell(35.6,2,2,0,20)],-1.5,z));
 loft('spin',at_([[35,2.2],[39,1.9],[41,.3]].map(([x,r])=>ell(x,r,r,0,12)),-1.5,z))}}
// nose guns
for(const [y,z] of[[0,1.6],[-2.6,1.2],[0,-1.6]])loft('pipe',[68,62].map(x=>ell(x,.45,.45,y,6).map(p=>[p[0],p[1],p[2]+z])));
{noise}
const RND=[[1,[190,40,32]],[.6,[228,224,210]],[.22,[34,66,150]]];
function albedo(part,x,y,z,n){{const az=Math.abs(z);let g=V.gloss;
 if(part=='spin')return[[120,122,120],.6];
 if(part=='pipe')return[[40,36,30],.3];
 if(part=='face'){{const dz=az-27,dy=y+1.5,r=Math.hypot(dy,dz),a=Math.atan2(dy,dz);if(r>6.4)return[[96,104,64],.4];if(r<2.6)return[[60,62,62],.3];return[Math.sin(a*9)>.1?[104,98,88]:[24,22,20],.15]}}
 if(part=='canopy'){{const fr=Math.abs(x-41)<.5||Math.abs(x-33)<.45||Math.abs(x-24)<.5||y<9.3||Math.abs(z)<.35;return fr?[[58,62,40],.1]:[[80+(y-9)*9,108+(y-9)*9,116+(y-9)*9],1.3]}}
 let c=n[1]<-.35?[112,122,122]:[88,96,54],d=null,line=false;
 if(part=='fus'){{line=[56,44,30,12,-4,-22,-38].some(v=>Math.abs(x-v)<.35);const r=((x+27)**2+(y-1)**2)/34;for(const[q,col]of RND)if(r<q&&az>2)d=col;if(x>61)c=[58,60,44]}}
 if(part=='wing'){{line=(Math.abs(x+4)<.35&&az>14)||[18,40,62,78].some(v=>Math.abs(az-v)<.35);if(n[1]>0){{const r=((x-4)**2+(az-66)**2)/64;for(const[q,col]of RND)if(r<q)d=col}}if(x>13-(az-6)*.11&&az>36)c=c.map(v=>v*.55)}}
 if(part=='nac'){{line=Math.abs(x-24)<.4||Math.abs(x-10)<.3;if(x>32)c=[104,112,70]}}
 if(part=='fin'&&x<-52&&x>-57.5&&y>18&&y<25)d=x>-53.8?RND[2][1]:x>-55.6?RND[1][1]:RND[0][1];
 if(d)c=d.map((v,i)=>v*.85+c[i]*.15);
 const mix=(col,a)=>{{a=Math.min(1,Math.max(0,a));c=c.map((v,i)=>v+(col[i]-v)*a)}},q=y+z*.8;
 mix([140,142,100],(vn(x*.07+5,q*.1)*.7+vn(x*.25,q*.3+9)*.3-.48)*1.5);           // faded paint
 if(x<20)mix([16,15,10],(vn(q*.9+2,x*.05)-.56)*1.6);                              // oil streaks
 if(part=='wing'&&x<4&&Math.abs(az-27)<5)mix([16,13,10],.3+vn(x*.3,az)*.45);        // exhaust behind the engines
 if((part=='wing'&&n[1]<0)||(part!='wing'&&y<-3))mix([128,100,66],(vn(x*.14+1,z*.25+y*.3)-.4)*1.4); // laterite dust
 const chip=vn(x*.55+3,q*.55)*.65+vn(x*1.6,q*1.6)*.35;if(chip>.82)mix([150,150,140],.6);
 const k=1+(vn(x*1.1+y,z*1.1+y*.7)-.5)*.18;c=c.map(v=>v*k*(line?.6:1));
 return[c,g,0]}}
{light}
const SS=3,OW=CW*SS,OH=CH*SS,off=document.createElement('canvas');off.width=OW;off.height=OH;const oc=off.getContext('2d'),img=oc.createImageData(OW,OH),ZB=new Float32Array(OW*OH);
{raster}
const cache=new Map();
function frame(p,roll){{const i=Math.round(p*360/Math.PI),j=Math.round(roll*180/Math.PI),key=i+','+j;let f=cache.get(key);
 if(!f){{raster({{x:CW/2,y:CH/2,p:i*Math.PI/360,roll:j*Math.PI/180}});f=document.createElement('canvas');f.width=OW;f.height=OH;f.getContext('2d').drawImage(off,0,0);cache.set(key,f)}}return f}}
function drawPlane(c,st,T){{
 c.imageSmoothingQuality='high';
 const prop=sd=>{{const R=12.5,ring=[...Array(28)].map((_,i)=>{{const a=i/28*6.283;return proj(st,[40,-1.5+Math.sin(a)*R,sd*27+Math.cos(a)*R])}});c.beginPath();ring.forEach((q,i)=>c[i?'lineTo':'moveTo'](q[0],q[1]));c.closePath();c.fillStyle='rgba(28,26,20,.12)';c.fill();c.strokeStyle='rgba(232,196,90,.2)';c.lineWidth=.5;c.stroke();
  for(let i=0;i<3;i++){{const a=T*.05+i*2.094+sd;for(const[da,al]of[[0,.75],[-.18,.3]]){{const h=proj(st,[40.5,-1.5,sd*27]),t=proj(st,[40.5,-1.5+Math.sin(a+da)*R,sd*27+Math.cos(a+da)*R]);c.strokeStyle=`rgba(16,15,12,${{al}})`;c.lineWidth=1.3;c.lineCap='round';c.beginPath();c.moveTo(h[0],h[1]);c.lineTo(t[0],t[1]);c.stroke()}}}}}};
 prop(-1);c.drawImage(frame(st.p,st.roll),st.x-CW/2,st.y-CH/2,CW,CH);prop(1);
}}
"""
# the approved fountain explosion, lifted from the mockup
S=open('b13.txt').read().split('\n')
def find(p):
    return next(i for i,l in enumerate(S) if l.startswith(p))+1
L=lambda a,b:'\n'.join(S[a-1:b])
P=S[find('function P(o)')-1]
pickf=S[find('function pick(')-1]
gen=L(find('function genSmoke'),find('function drawSmoke')-1)
draw=L(find('function drawSmoke'),find('const W=400')-1)
draw=draw.replace('(p.sp===SP.paint[0]||p.col)?1:1.9','1.9').replace("if(p.col){","if(0){")
boom=L(find('function boom'),find('function mk(i)')-1)
mk=L(find('function mk(i)'),find('const Sg=mk(3)')-1)
boomjs=f"""const STYLE='dirt';
const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
{P}
{pickf}
{gen}
{draw}
let x; // the canvas being drawn
{boom}
{mk}
"""
import re
def strip(src):
    src=re.sub(r'^import .*$','',src,flags=re.M)
    return re.sub(r'^export ','',src,flags=re.M)
kit=strip(open(V3+'kit.js').read())
rif=strip(open(V3+'riflemen.js').read())
rif=sub(rif,'function riflemen(HITS, threat) {','function riflemen(HITS, threat, blast=1) {')
rif=sub(rif,'thrown=smooth(a/.2)*(3+n%3*2);lift=Math.sin(clamp(a/.2)*Math.PI)*(1.5+n%3);','thrown=smooth(a/.2)*(3+n%3*2)*blast;lift=Math.sin(clamp(a/.22)*Math.PI)*(1.5+n%3)*blast*blast;')
scene="""
const LIFT=16, Z=.56, VW=Math.round(400/Z), VH=Math.round(122/Z), UP=VH-122;
const DROP=k=>.14+k*.03;
// level bombing run, banking to show the top of the wing, then climbing away
// rough air, a balloon upward as the load leaves, then a banking climb away. Forward speed stays steady.
const rough=t=>1-.75*smooth((t-.08)/.08)*(1-smooth((t-.38)/.1));
const height=t=>{const u=smooth((t-.5)/.5);return -39+t*4-u*u*5+rough(t)*(2*Math.sin(t*14+.6)+.6*Math.sin(t*31+2))-3.5*smooth((t-.17)/.2)+1.5*smooth((t-.45)/.3)};
const PS=t=>{const u=smooth((t-.5)/.5),climb=(height(t+.012)-height(t-.012))/(.024*830);
 return{x:-70+830*t,y:height(t),p:Math.atan(climb)*.9+(1.5-u*11+.5*rough(t)*Math.sin(t*19))*Math.PI/180,roll:(9+rough(t)*(3.2*Math.sin(t*10.5+1)+1*Math.sin(t*27))+u*22)*Math.PI/180}};
// Bombs leave the bay with the aircraft's own speed, so they fall beneath it in a curve, lagging slightly from drag.
// They drop level, wobble as the fins bite, then nose over along their path. [drag, depth on ground, burst, release jitter]
const GRAV=330, SEC=LOOP/1000;
const SCATTER=[[70,8,.95,-.012],[10,26,1.12,.014],[120,1,.8,.018],[35,17,.86,-.016],[140,30,1.05,.004],[0,4,.76,.022],[95,23,1.16,-.022],[20,12,.92,.012]];
const where=(b,u)=>({x:b.x0+b.vx*u-.5*b.drag*u*u,y:b.y0+b.vy*u+.5*GRAV*u*u,vx:b.vx-b.drag*u,vy:b.vy+GRAV*u});
const BOMBS=SCATTER.map(([drag,dy,size,dt],k)=>{const t0=DROP(k)+dt,st=PS(t0),p0=proj(st,[4-(k%2)*8,-9,0]),p1=PS(t0+.004),
  b={k,t0,size,z:dy,drag,x0:p0[0],y0:p0[1],vx:(p1.x-st.x)/(.004*SEC),vy:(p1.y-st.y)/(.004*SEC)+6,phase:k*2.3};
  let u=0,q=b;for(;u<2;u+=.004){q=where(b,u);if(q.y>=surf(q.x+scroll(t0+u/SEC))+dy)break}
  b.t=t0+u/SEC;b.sx=q.x;b.w=q.x+scroll(b.t);b.y=surf(b.w)+dy;return b});
function mount(root){
 const back=backdrop(root);
 // zoomed out: a taller, wider view shrunk into the same panel, with the sky opened up above the old frame
 const layer=c=>root.querySelector('.'+c);for(const c of['sc-far','sc-mid','sc-ground'])layer(c).style.top=(UP-LIFT)+'px';ground3d(layer('sc-ground'));
 const size=(c,res)=>{const e=layer(c);e.width=VW*res;e.height=VH*res;e.style.width=VW+'px';e.style.height=VH+'px';const g=e.getContext('2d');g.setTransform(res,0,0,res,0,(UP-LIFT)*res);return g};
 const top=size('sc-top',2.4),under=size('sc-under',1.5),troops=riflemen(BOMBS,PS,2.4),B=BOMBS.map(b=>mk(b.k));
 return T=>{const t=Math.min(T,LOOP-1)/LOOP,gs=scroll(t),st=PS(t);x=top;
  top.clearRect(0,-UP,VW,VH+LIFT);under.clearRect(0,-UP,VW,VH+LIFT);back.move(t);
  under.fillStyle=`rgba(8,12,4,${clamp(.08+(st.y+UP)/300,0,.3)})`;under.beginPath();for(let d=-34;d<=34;d+=4){const th=3*Math.sqrt(Math.max(0,1-(d/34)**2));under[d==-34?'moveTo':'lineTo'](st.x+d,surf(st.x+d+gs)+15-th)}for(let d=34;d>=-34;d-=4){const th=3*Math.sqrt(Math.max(0,1-(d/34)**2));under.lineTo(st.x+d,surf(st.x+d+gs)+15+th)}under.fill();
  // craters stay
  for(const b of BOMBS){if(b.t>t)continue;const cx=b.w-gs;if(cx<-20||cx>VW+20)continue;top.save();top.translate(cx,b.y+1);top.rotate(slope(b.w)*.6);const cs=.75+b.z/45;top.scale(cs,cs*1.15);top.fillStyle='rgba(16,10,6,.8)';top.beginPath();top.ellipse(0,0,11,2.8,0,0,7);top.fill();top.strokeStyle='rgba(169,129,90,.8)';top.lineWidth=1.3;top.beginPath();top.ellipse(0,0,12.5,3.4,0,3.3,6.1);top.stroke();top.restore()}
  let shake=0;
  let from=-99;
  for(const b of BOMBS.slice().sort((p,q)=>p.z-q.z)){troops(top,t,from,b.z);from=b.z;const e=(t-b.t)*LOOP/1000;if(e<0||e>1.9)continue;const ex=b.w-scroll(b.t),ey=b.y;
   top.save();const ax=ex-GS*e;top.translate(ax,ey);const bs=b.size*(.84+b.z/80);top.scale(bs,bs);top.translate(-ax,-ey);boom(B[b.k],e,ex,ey);top.restore();shake+=Math.max(0,1-e/.22)}
  troops(top,t,from,99);troops.flush(top);
  // the bombs, drawn before the aircraft so each one comes out from inside the bay
  for(const b of BOMBS){const u=(t-b.t0)*SEC;if(u<=0||t>=b.t)continue;const q=where(b,u),
    a=Math.atan2(q.vy,q.vx+GS)*.92+Math.sin(u*24+b.phase)*.32*Math.exp(-u*4.5);
   // its shadow closes in on the spot where it will land
   const near=clamp(1-(b.t-t)*SEC/.45);if(near>0){under.fillStyle=`rgba(8,10,4,${.4*near})`;under.beginPath();under.ellipse(b.w-gs,b.y+2,2+near*3,.8+near*.9,slope(b.w),0,7);under.fill()}
   top.save();top.translate(q.x,q.y);top.rotate(a);top.scale(1.3,1.3);const g=top.createLinearGradient(0,-2.2,0,2.2);g.addColorStop(0,'#8a9160');g.addColorStop(.5,'#4a5030');g.addColorStop(1,'#1a1d0d');
   top.fillStyle='#23260f';for(const sg of[-1,1]){top.beginPath();top.moveTo(-3.6,0);top.lineTo(-7,sg*2.7);top.lineTo(-5.4,sg*2.7);top.lineTo(-2,sg*.8);top.fill()}
   top.fillStyle=g;top.beginPath();top.moveTo(5.6,0);top.bezierCurveTo(4.6,-2.5,0,-2.3,-4.6,-.7);top.lineTo(-4.6,.7);top.bezierCurveTo(0,2.3,4.6,2.5,5.6,0);top.fill();
   top.fillStyle='#d9b84a';top.fillRect(2.4,-1.8,.8,3.6);top.restore()}
  drawPlane(top,st,t*LOOP);
  // bomb bay doors hang open while the stick is leaving
  const open=smooth((t-DROP(0)+.06)/.04)*(1-smooth((t-DROP(7)-.04)/.05));
  if(open>.02){for(const sd of[-1,1]){const h0=proj(st,[16,-9,sd*3.4]),h1=proj(st,[-12,-8.6,sd*3.4]),o=[sd*open*1.2,-9-open*5.5],o0=proj(st,[14,o[1],sd*3.4+o[0]]),o1=proj(st,[-11,o[1],sd*3.4+o[0]]);
    top.fillStyle=sd>0?'#59633a':'#333a20';top.strokeStyle='#15180c';top.lineWidth=.5;top.beginPath();[h0,h1,o1,o0].forEach((p,i)=>top[i?'lineTo':'moveTo'](p[0],p[1]));top.closePath();top.fill();top.stroke()}}
  shake=Math.min(2.6,shake*1.6);root.style.translate=shake?`${(Math.random()-.5)*shake}px ${(Math.random()-.5)*shake}px`:'';
 };
}
"""
page="""<title>B-26 bombing run</title>
<meta name="claude:search" content="Preview of the Valley of Iron B-26 card scene: a green Douglas Invader drops a stick of eight bombs on a hillside where riflemen fire back, dive and fall. Painted style matching the Bearcat scene, with a slow-motion button.">
<style>
:root{--bg:#14170f;--fg:#ece4cb;--mut:#a39d84;--acc:#e8b84a;color-scheme:dark}
body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.45 system-ui,sans-serif;padding-block:20px;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}
h1{font:400 24px Georgia,serif;margin:0 0 4px}p{color:var(--mut);margin:0 0 14px;max-width:60ch}
.row{display:flex;gap:10px;margin:0 0 12px}button{background:#2a3020;color:var(--fg);border:1px solid #4a523a;border-radius:4px;padding:5px 12px;font:600 13px system-ui;cursor:pointer}button[aria-pressed=true]{background:var(--acc);color:#14170f}
#box{max-width:806px}#panel{width:400px;border:3px solid #6f9bd1;border-radius:8px;background:#171a12;overflow:hidden;transform-origin:0 0}
.art{position:relative;width:400px;height:122px;overflow:hidden}#full{position:absolute;left:0;top:0;width:714px;height:218px;transform-origin:0 0;transform:scale(.5602)}#full>*{position:absolute}svg,canvas{display:block}
.txt{padding:8px 12px 9px;display:grid;gap:3px}.txt b{font:400 20px Georgia,serif}
</style>
<h1>B-26 bombing run</h1><p>Green Douglas B-26 Invader, eight bombs, same ground and riflemen as the Bearcat.</p>
<div class="row"><button data-s="1" aria-pressed="true">1x</button><button data-s=".25" aria-pressed="false">Slow 0.25x</button></div>
<div id="box"><div id="panel"><div class="art"><div id="full"></div></div><div class="txt"><b>B-26 raid</b><span>4 damage to the attackers at one front.</span></div></div></div>
<script>
(()=>{
%s
const draw=mount(document.getElementById('full'));
const box=document.getElementById('box'),panel=document.getElementById('panel');
const fit=()=>{const s=Math.min(2,box.clientWidth/406);panel.style.transform=`scale(${s})`;box.style.height=panel.offsetHeight*s+'px'};addEventListener('resize',fit);fit();
let speed=1,acc=0,last=performance.now();
const loop=n=>{acc+=(n-last)*speed;last=n;draw(window.fz!=null?window.fz:acc%%(LOOP+400));requestAnimationFrame(loop)};requestAnimationFrame(loop);
document.querySelectorAll('button').forEach(b=>b.onclick=()=>{speed=+b.dataset.s;document.querySelectorAll('button').forEach(o=>o.setAttribute('aria-pressed',o===b))});
})();
</script>
"""%('\n'.join([kit,open('ground3d.js').read(),open('gibs.js').read(),'__RIF__',model,boomjs,scene]))
rif=sub(rif,'const lo=Math.min(','const NEAR=26;\nconst lo=Math.min(')
rif=sub(rif,'return (ctx, time) => {',"if(blast>1)for(const T of TROOPS){const at=T.wx+(T.pose=='run'?20:0);T.live=HITS.some(h=>Math.abs(h.w-at)<NEAR)?0:1}\nreturn (ctx, time) => {")
rif=sub(rif,'HITS.filter(h=>h.w>=wx+move(h.t))','HITS.filter(h=>blast>1?Math.abs(h.w-wx-move(h.t))<NEAR+3:h.w>=wx+move(h.t))')
rif=sub(rif,'if(cx<-16||cx>416)continue;','if(cx<-16||cx>730)continue;')
rif=rif.replace('clamp(p.x,-20,430)','clamp(p.x,-20,750)')
rif=sub(rif,".concat([{n:8,",".concat([{n:12,pose:'stand',wx:lo-58,live:1,act:'fire'},{n:13,pose:'kneel',wx:lo-112,live:1,act:'kneel'},{n:14,pose:'run',wx:lo-168,live:1,act:'fire'},{n:8,")
rif=sub(rif,'return (ctx, time) => {',"HITS.forEach((h,i)=>{if(i!=1&&i!=6)TROOPS.push({n:20+i,pose:i%2?'kneel':'stand',wx:h.w+(i%3-1)*9,live:0,act:'fire',z:clamp(h.z+(i%2?3:-3),2,29)})});\nfor(const T of TROOPS)if(T.z==null)T.z=2+((jit[(T.n*13+5)%80]*3.7+T.n*.37)%1)*27;\nconst pending=[];\nTROOPS.sort((a,b)=>a.z-b.z);\nconst draw = (ctx, time, zmin=-99, zmax=99) => {")
rif=sub(rif,'const{n,pose,wx,live,act}=T;','const{n,pose,wx,live,act,z}=T;if(z<zmin||z>=zmax)continue;')
rif=sub(rif,'gy=v=>surf(W0(v)+scroll(v));','gy=v=>surf(W0(v)+scroll(v))+z;')
rif=sub(rif,'T.live=HITS.some(h=>Math.abs(h.w-at)<NEAR)?0:1','T.live=HITS.some(h=>Math.hypot(h.w-at,(h.z-T.z)*1.5)<NEAR+2)?0:1')
rif=sub(rif,'Math.abs(h.w-wx-move(h.t))<NEAR+3','Math.hypot(h.w-wx-move(h.t),(h.z-z)*1.5)<NEAR+6')
rif=sub(rif,'*1.08,1.08+breathe*.01);','*1.08*(.84+z/62),(1.08+breathe*.01)*(.84+z/62));')
rif=sub(rif,'T.live=HITS.some','T.gib=HITS.some(h=>Math.hypot(h.w-T.wx-(T.pose=="run"?20:0),(h.z-T.z)*1.5)<NEAR*.85);T.live=HITS.some')
rif=sub(rif,'cx=W0(t),','cx=wx-scroll(t)+move(Math.min(t,hit)),')
rif=sub(rif,'x.save();x.translate(cx+thrown,gy(t)+1-lift);','if(T.gib&&t>=hit){pending.push({x:cx,y:gy(hit),a:t-hit,n,sc:.84+z/62});continue}\n   x.save();x.translate(cx+thrown,gy(Math.min(t,hit))+1-lift);')
rif=rif.rstrip()
assert rif.endswith('}')
rif=rif[:-1].rstrip()
assert rif.endswith('};'),rif[-200:]
rif+='\ndraw.flush=ctx=>{for(const p of pending.splice(0))drawPieces(ctx,p)};\nreturn draw;\n}\n'
rif=sub(rif,'TROOPS.sort((a,b)=>a.z-b.z);','TROOPS.sort((a,b)=>a.z-b.z);\nfor(const T of TROOPS){const at=T.wx+(T.pose=="run"?20:0);T.gib=HITS.some(h=>Math.hypot(h.w-at,(h.z-T.z)*1.5)<NEAR*.6);if(T.gib)T.live=0}')
page=page.replace('__RIF__',rif)
open('cmp/b26new.html','w').write(page)
