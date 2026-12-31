# Squads: one squad per enemy unit, 3 men per hit point, losses follow the damage the game would deal.
exec(open('mkbc.py').read())
import re
BC=p
r=strip(open(V3+'riflemen.js').read())
r=sub(r,'function riflemen(HITS, threat) {','function squads(HITS, threat, SETUP, opt) {')
# ---- who is on the ground
a=r.index('const lo=Math.min('); b=r.index('return (ctx, time) => {')
r=r[:a]+r"""const IMP=HITS.slice().sort((a,b)=>a.t-b.t),lo=Math.min(...IMP.map(h=>h.w)),hi=Math.max(...IMP.map(h=>h.w));
 const LOSS=resolve(SETUP.units,SETUP.dmg),TROOPS=[];
 let n=0,d=0,right=0,left=0;const DOOM=IMP.length?LOSS.reduce((s,u)=>s+u.lost*3,0):0,R=i=>jit[(i*7+3)%80];
 LOSS.forEach((u,ui)=>{
   // the men who fall stand where the fire lands, the front unit under the first of it
   for(let i=0;i<u.lost*3;i++,d++,n++){const h=IMP[Math.floor((d+.5)*IMP.length/DOOM)],kind=u.type;
     TROOPS.push({n,kind,man:i,doomed:h,live:0,act:'fire',pose:kind=='heavy'?'kneel':i%3?'kneel':'stand',off:(i%3-1)*9+(R(n)-.5)*8,z:clamp((h.z??15)+(R(n+2)-.5)*14,2,31),gib:n%opt.gib==1})}
   // the rest of the unit is clear of the fire: beyond it first, then behind it
   for(let i=u.lost*3;i<u.hp*3;i++,n++){const kind=u.type,side=(right<=left+3)?1:0,k=side?right++:left++;
     TROOPS.push({n,kind,man:i,live:1,act:'fire',pose:kind=='heavy'?'kneel':['stand','kneel','run','stand','kneel'][i%5],wx:side?hi+44+k*15+R(n)*8:lo-48-k*17-R(n)*8,z:3+R(n+5)*27})}});
 TROOPS.sort((a,b)=>a.z-b.z);
 const pending=[];
 const DIR=SETUP.dir,[Z0,Z1]=zoneOf(DIR),FL=frontLine(DIR),W=SETUP.works,DEF=[];
 for(const T of TROOPS){if(!T.doomed){T.z=Z0+R(T.n+5)*(Z1-Z0);if(DIR=='rl'&&T.wx<250)T.wx=250+R(T.n)*30}else T.z=clamp(T.z,Z0,Z1)}
 TROOPS.sort((a,b)=>a.z-b.z);
 frenchPosts(SETUP.style,W,Math.max(W,SETUP.peak||0),SETUP.zz).forEach(([w,z,up],i)=>DEF.push({w,z,up:up||0,face:1,i}));
 DEF.sort((a,b)=>a.z-b.z);
"""+"const draw=(ctx, time, zmin=-99, zmax=99) => {"+r[b+len('return (ctx, time) => {'):]
r=sub(r,'const{n,pose,wx,live,act}=T;','const{n,pose,live,act,kind}=T;if(T.z<zmin||T.z>=zmax)continue;let wx=T.doomed?T.doomed.w+T.off:T.wx,z=clamp(T.z+(pose=="run"?(DIR=="toward"?22:DIR=="away"?-22:0)*Math.min(time,T.doomed?T.doomed.t:1):0),2,112);')
r=sub(r,'gy=v=>surf(W0(v)+scroll(v));','gy=v=>surf(W0(v)+scroll(v))+z;')
a=r.index('const h0=HITS.filter'); b=r.index('cx=W0(t),tone=n%3;',a)
r=r[:a]+"const hit=T.doomed?T.doomed.t+(n%3)*.006:9,"+"cx=wx-scroll(t)+move(Math.min(t,hit)),tone=n%3;"+r[b+len('cx=W0(t),tone=n%3;'):]
r=sub(r,'for(let j=0;j<6;j++){const S=shot(j);if(S.tf>hit||S.tf>t||S.tf>.93)break;if(busy(S.tf))continue;','for(let j=0;j<6;j++){const S=shot(j);if(S.tf>hit||S.tf>t||S.tf>.93)break;if(busy(S.tf)||!fires(T,j))continue;')
r=sub(r,"pose=='run'?-45*","pose=='run'?(DIR=='rl'?-62:-10)*")
r=sub(r,'gs=scroll(t);',"""gs=scroll(t);
 for(const D0 of DEF){if(D0.z<zmin||D0.z>=zmax)continue;const cx=D0.w-gs;if(cx<-20||cx>734)continue;const y=surf(D0.w)+D0.z-D0.up,sc=.84+D0.z/150,ph=(t*9+D0.i*.37)%1,fire=ph<.12;
   const dug=SETUP.works>0;x.save();x.beginPath();x.rect(cx-30,y-60,60,dug?60-4.5*sc:61);x.clip();x.translate(cx,y+3.5);x.scale(D0.face*1.08*sc,1.08*sc);soldier(P.stand(.04,0,fire?1:0),D0.i%3,0,'french');x.restore();
   if(fire){x.fillStyle='rgba(255,224,130,.95)';x.beginPath();x.arc(cx+D0.face*10*sc,y-9*sc,1.7*sc,0,7);x.fill()}}
 """)
r=sub(r,'const W0=v=>wx-scroll(v)+move(v),gy=v=>surf(W0(v)+scroll(v))+z;',"""const still=act!='run'&&pose!='run';
   if(TERRAIN&&SETUP.siege>0&&still&&T.snap!==TERRAIN){T.snap=TERRAIN;let best=1e9,bx=0,bz=0;for(let dz=-16;dz<=16;dz+=2)for(let dx=-22;dx<=22;dx+=2){const q=Math.abs(dx-(n%5-2)*8)*.8+Math.abs(dz);if(q<best&&z+dz>4&&z+dz<112&&TERRAIN.h(wx+dx,z+dz)<-9){best=q;bx=dx;bz=dz}}T.sx=bx;T.sz=bz}
   if(still&&T.sz!=null){wx+=T.sx;z+=T.sz}
   const deep=pose=='kneel'?5:9,sunk=(X,when)=>{const h=TERRAIN?TERRAIN.h(X,z):0;return X<285?0:Math.max(h,when>=hit?-5:-deep)};
   const W0=v=>wx-scroll(v)+move(v),gy=v=>{const X=W0(v)+scroll(v);return surf(X)+z-sunk(X,v)};""")
r=sub(r,'if(cx<-16||cx>416)continue;','if(cx<-16||cx>730)continue;')
r=r.replace('clamp(p.x,-20,430)','clamp(p.x,-20,750)')
# sappers dig instead of shooting
r=sub(r,'q=pose==\'run\'&&(!live||t<d0-LEAD)?gait:armed(stance);',"""q=pose=='run'&&(!live||t<d0-LEAD)?gait:kind=='sapper'?mixP(P.crouch(),P.reach(),.5+.5*Math.sin(t*34+n*1.7)):armed(stance);""")
r=sub(r,'const s0=base(act==\'kneel\'?\'kneel\':\'stand\');next=armed(s0);',"""const s0=base(act=='kneel'?'kneel':'stand');next=kind=='sapper'?mixP(P.crouch(),P.reach(),.5+.5*Math.sin(t*34+n*1.7)):armed(s0);""")
r=sub(r,'x.save();x.translate(cx+thrown,gy(t)+1-lift);x.rotate(tilt);',"""if(T.gib&&t>=hit){pending.push({x:cx,y:gy(hit),a:t-hit,n,sc:.84+z/150});continue}
   if(kind=='heavy'&&T.man%3==0){x.save();x.translate(cx+9*face,gy(Math.min(t,hit))+1);x.scale((face<0?-1:1)*(.84+z/150),.84+z/150);gun(t<hit&&!busy(t)&&(t*14+n)%3<2);x.restore()}
   x.save();x.translate(cx+thrown,gy(Math.min(t,hit))+1-lift);x.rotate(tilt);""")
# the bank in front of a man hides him up to its crest
r=sub(r,'x.save();x.translate(cx+thrown,gy(Math.min(t,hit))+1-lift);x.rotate(tilt);',"""const X=cx+gs,h=sunk(X,t),fx=cx-.5*h;x.save();
   if(TERRAIN&&X>270){x.beginPath();x.moveTo(fx-24,-200);for(let dx=-24;dx<=24;dx+=2){const col=fx+gs+dx;let lip=1e4;for(let zz=z+1.5;zz<z+30;zz+=1.5){const Xw=col+.5*TERRAIN.h(col,zz),hh=TERRAIN.h(Xw,zz);lip=Math.min(lip,surf(Xw)+zz-hh)}x.lineTo(fx+dx,Math.max(lip+.5,gy(Math.min(t,hit))-8.5*(.84+z/150)))}x.lineTo(fx+24,-200);x.closePath();x.clip()}
   x.translate(fx+thrown,gy(Math.min(t,hit))+1-lift);x.rotate(tilt);if(h<-3&&t<hit){x.shadowColor='rgba(255,214,150,.45)';x.shadowOffsetY=-1.6;x.shadowOffsetX=.8}""")
r=sub(r,'*1.08,1.08+breathe*.01);','*1.08*(.84+z/150),(1.08+breathe*.01)*(.84+z/150));')
r=sub(r,'soldier(q,tone,bolt);','soldier(q,tone,bolt,kind,T.man);')
# ---- how each kind looks
r=sub(r,"const soldier=(q,tone,bolt=0)=>{","""const gun=on=>{ // machine gun on its tripod
   limb([[-1,-4],[-4,0]],.9,'#15130f');limb([[-1,-4],[2,0]],.9,'#15130f');limb([[-3.5,-4.6],[4,-4.6]],2,'#1d1c18');limb([[4,-4.8],[9,-5.2]],1,'#1d1c18');x.fillStyle='#5a4a2c';x.fillRect(-1.5,-4,3,2.4);
   if(on){x.fillStyle='rgba(255,226,130,.95)';x.beginPath();x.moveTo(9,-6.6);x.lineTo(15,-5.4);x.lineTo(9,-4.2);x.fill()}};
 const soldier=(q,tone,bolt=0,kind='regional',man=0)=>{""")
r=sub(r,"const UNI=['#3b4127','#4a4228','#333a2a'][tone]","const UNI={regional:['#26251d','#2e2a1f','#211f19'],main:['#717a42','#7d8248','#67713c'],sapper:['#7a5230','#6d4a2c','#85603a'],heavy:['#44583a','#3c5034','#4c6040'],french:['#8a8f86','#7d8379','#949a8f']}[kind][tone]")
a=r.index('// palm-leaf helmet'); b=r.index("limb([at_(sh,1.3,-.6)",a)
r=r[:a]+"""x.save();x.translate(-3.6*q.hat,(-.4-hd[1])*q.hat);const X=hd[0],Y=hd[1];
   if(kind=='regional'){poly([[X-3.6,Y-.1],[X-1.4,Y-1.8],[X+.2,Y-2.5],[X+1.8,Y-1.7],[X+3.7,Y-.2]],'#a7965a');limb([[X-2.2,Y-.9],[X+2.4,Y-.9]],.5,'#6b5c32')}
   else if(kind=='main'){poly([[X-2.6,Y-.3],[X-1.7,Y-.6],[X-1.6,Y-1.8],[X-.5,Y-2.7],[X+.8,Y-2.6],[X+1.8,Y-1.7],[X+1.9,Y-.6],[X+2.9,Y-.2]],'#b3a566');x.fillStyle='#c2321f';x.beginPath();x.arc(X+1,Y-1.5,.55,0,7);x.fill()}
   else if(kind=='sapper'){poly([[X-1.5,Y-.4],[X-1.1,Y-1.5],[X+.3,Y-1.7],[X+1.4,Y-.9],[X+1.4,Y-.3]],'#14110d');limb([[X-1.5,Y-.5],[X+1.5,Y-.6]],.8,'#d23a22');limb([[X-1.4,Y-.4],[X-2.9,Y+1]],.6,'#d23a22')}
   else if(kind=='french'){poly([[X-2.4,Y-.3],[X-1.7,Y-1.9],[X+.2,Y-2.6],[X+1.9,Y-1.8],[X+2.5,Y-.3]],'#c9cbbd');limb([[X-2.6,Y-.2],[X+2.8,Y-.2]],.7,'#5d6158')}
   else{poly([[X-2.5,Y-.2],[X-1.6,Y-1.9],[X+.1,Y-2.5],[X+1.7,Y-1.8],[X+2.4,Y-.2]],'#2c3b28')}
   x.restore();
   if(kind=='sapper'){const s=at_(sh,-2.6,-2.4);poly([[s[0]-1.6,s[1]-1.5],[s[0]+1.4,s[1]-1.5],[s[0]+1.4,s[1]+1.8],[s[0]-1.6,s[1]+1.8]],'#8c7746')} // satchel charge
   """+r[b:]
a=r.index('// rifle and arms'); b=r.index('const front=[',a)
r=r[:a]+"""// weapon and arms
   const d=[Math.cos(q.A),-Math.sin(q.A)],o=q.o,pt=k=>[o[0]+d[0]*k,o[1]+d[1]*k],b=pt(-1.6),g=pt(1.4-bolt*1.6),f=pt(4.4),m=pt(8.6);
   if(q.hat>.5||(kind!='sapper'&&!(kind=='heavy'&&man%3==0))){
     if(kind=='main'){limb([b,pt(1.4)],1.7,'#4a2e16');limb([pt(1),pt(6.8)],1.2,'#17140f');limb([pt(3),[pt(3.6)[0]-d[1]*2.6,pt(3.6)[1]+d[0]*2.6]],1,'#17140f')}
     else if(!(kind=='heavy'&&man%3==1)){limb([b,pt(1.4)],1.7,'#4a2e16');limb([pt(1.4),f],1.15,'#5a3a1c');limb([f,m],.65,'#17140f')}
     else{limb([pt(-.6),pt(1.8)],3,'#5a4a2c')} } // ammunition box
   else if(kind=='sapper'){limb([pt(-2),pt(6)],.9,'#8a5f34');const e=pt(6),h=pt(8.8);poly([[e[0]-d[1]*1.5,e[1]+d[0]*1.5],[h[0],h[1]],[e[0]+d[1]*1.5,e[1]-d[0]*1.5]],'#9a9c94')}
   """+r[b:]
r=r.rstrip(); assert r.endswith('}'); r=r[:-1].rstrip(); assert r.endswith('};'),r[-200:]
r+='\ndraw.flush=ctx=>{for(const p of pending.splice(0))drawPieces(ctx,p)};\ndraw.loss=LOSS;\nreturn draw;\n}\n'
r="""const NAMES={regional:'Regional infantry',main:'Main-force battalion',sapper:'Sapper company',heavy:'Heavy weapons company'},HP={regional:1,main:3,sapper:2,heavy:3};
// as the engine does it: the front unit takes what it can, the rest carries on
const resolve=(units,dmg)=>{let left=dmg;return units.map(type=>{const lost=Math.min(left,HP[type]);left-=lost;return{type,hp:HP[type],lost}})};
const fires=(T,j)=>T.kind=='sapper'?false:T.kind=='heavy'?T.man%3==0:(T.n+j)%2==0;
"""+r

def build(page,old,call,newcall,extra):
    s=sub(page,old,r)
    s=sub(s,call,newcall)
    for a,b in extra: s=sub(s,a,b)
    s=sub(s,"const draw=mount(document.getElementById('full'));","""const root=document.getElementById('full');
let SETUP={units:['main','regional','regional','sapper'],dmg:%DMG%,works:3,dir:'rl',style:'trench',siege:2,peak:0,tw:2,zz:2},draw;
const build=()=>{root.innerHTML='';root.removeAttribute('style');draw=mount(root);acc=0};""")
    s=sub(s,"let speed=1,acc=0,last=performance.now();","""let speed=1,acc=0,last=performance.now();
addEventListener('message',e=>{const m=e.data;if(m&&Array.isArray(m.units)){SETUP={units:m.units,dmg:Math.min(m.dmg??SETUP.dmg,99),works:m.works??SETUP.works,dir:'rl',style:m.style??SETUP.style,siege:m.siege??SETUP.siege,peak:m.peak??SETUP.peak,tw:m.tw??SETUP.tw,zz:m.zz??SETUP.zz};build()}});
build();""")
    s=sub(s,"function mount(root){","function mount(root){const SET=SETUP;")
    s=sub(s,"ground3d(layer('sc-ground'))","ground3d(layer('sc-ground'),SET.works,SET.style,SET.siege,SET.peak,SET.tw,SET.zz)")
    s=sub(s,"VH=Math.round(122/Z), UP=VH-122","VH=Math.round(170/Z), UP=96")
    s=sub(s,".art{position:relative;width:400px;height:122px",".art{position:relative;width:400px;height:170px")
    s=sub(s,"width:714px;height:218px","width:714px;height:304px")
    s=sub(s,"function mount(root){","const zoneOf=d=>({rl:[6,108],toward:[3,56],away:[44,110]})[d];\nfunction mount(root){")
    # the camera pans slowly in the right-to-left view so the French line stays in sight
    s=sub(s,"GS = 125, GY = 103;","GY = 103;\nlet GS = 125;")
    s=sub(s,"translateX(${-t*40}px)","translateX(${-t*40*GS/125}px)")
    s=sub(s,"translateX(${-t*140}px)","translateX(${-t*140*GS/125}px)")
    s=sub(s,"const SET=SETUP;","const SET=SETUP;GS=SET.dir=='rl'?30:125;")
    if 'const BOMBS=SCATTER.map(' in s:
        s=sub(s,"const BOMBS=SCATTER.map(","let BOMBS;const makeBombs=()=>{const[Z0,Z1]=zoneOf(SETUP.dir);return SCATTER.map(")
        s=sub(s,"b={k,t0,size,z:dy,","dz=Z0+dy/26*(Z1-Z0)*.92,b={k,t0,size,z:dz,")
        s=sub(s,">=surf(q.x+scroll(t0+u/SEC))+dy)break}",">=surf(q.x+scroll(t0+u/SEC))+dz)break}")
        s=sub(s,"b.y=surf(b.w)+dy;return b});","b.y=surf(b.w)+dz;return b})};")
        s=sub(s,"const SET=SETUP;","const SET=SETUP;BOMBS=makeBombs();")
        s=sub(s,".84+b.z/80",".84+b.z/220")
    else:
        s=sub(s,"const depth=(i,k)=>3+jit[(k*11+i*29)%80]*24;","const depth=(i,k)=>{const[Z0,Z1]=zoneOf(SETUP.dir);return Z0+jit[(k*11+i*29)%80]*(Z1-Z0)};")
        s=sub(s,"const SET=SETUP;","const SET=SETUP;resetHits();")
        s=sub(s,"let HITS=null;","let HITS=null;const resetHits=()=>{HITS=null};")
        s=sub(s,"x.scale(.7+h.z/40,.7+h.z/40);","x.scale(.7+h.z/120,.7+h.z/120);")
    return s
B=build(B26,rif,'troops=riflemen(BOMBS,PS,2.4)','troops=squads(BOMBS,PS,SET,{gib:2})',[])
C=build(BC,r_bc,'troops=riflemen(HITS,PS)','troops=squads(HITS,PS,SET,{gib:7})',[(' troops(x,t);\n',' troops(x,t);troops.flush(x);\n')])

def frame(s,title,dmg):
    s=s.replace('%DMG%',str(dmg)).replace('<title>B-26 bombing run</title>','<title>'+title+'</title>')
    s=re.sub(r'<meta name="claude:search"[^>]*>\n','',s)
    s=re.sub(r'<h1>.*?</h1>(<p>.*?</p>)?','<h1>'+title+'</h1>',s,count=1)
    return s.replace('padding-block:20px','padding-block:10px')
C=frame(C,'Bearcat strafing',2)
C=re.sub(r'<b>B-26 raid</b><span>.*?</span>','<b>Bearcat strafing</b><span>2 damage to the attackers at one position.</span>',C)
B=frame(B,'B-26 bombing run',4)
open('cmp/both/bearcat.html','w').write(C); open('cmp/both/b26.html','w').write(B)

for _f in ['cmp/both/bearcat.html','cmp/both/b26.html']:
    _s=open(_f).read();_a=_s.index('const surf=w=>95+');_b=_s.index(';',_a)
    _s=_s[:_a]+"const grade=w=>{const u=Math.min(1,Math.max(0,(w-10)/690));return 10-48*(1-(u*.55+u*u*(3-2*u)*.45))},surf=w=>95+grade(w)+3.5*Math.sin(w*2*Math.PI/400)+2*Math.sin(w*2*Math.PI/160+1.3)+1.1*Math.sin(w*2*Math.PI/50)"+_s[_b:]
    open(_f,'w').write(_s)

# the ground now reaches lower than the old clear area
_s=open('cmp/both/bearcat.html').read();assert 'x.clearRect(0,-200,VW,400);sx.clearRect(0,-200,VW,400);' in _s
open('cmp/both/bearcat.html','w').write(_s.replace('x.clearRect(0,-200,VW,400);sx.clearRect(0,-200,VW,400);','x.clearRect(0,-200,VW,700);sx.clearRect(0,-200,VW,700);'))

exec(open('fly3d.py').read())
exec(open('fight.py').read())
exec(open('depth.py').read())
exec(open('crowd.py').read())
exec(open('fire.py').read())
exec(open('bombs.py').read())
exec(open('sitepage.py').read())
exec(open('galindex.py').read())
