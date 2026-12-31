p='ground3d.js';s=open(p).read()
def sub(a,b,c=1):
    global s
    assert a in s,a; s=s.replace(a,b,c)
s+=open('sites.js').read()
sub('const hillH=(x,z,P)=>{const r','const hillH=(x,z,P)=>{if(SITE&&SITE.domes)return domeH(x,z);const r')
# posts for the men follow each knoll's own rings
sub("const R=HILL_RINGS.filter(q=>q[1]<=L).map(q=>q[0])","""if(SITE&&SITE.domes){const n=[3,5,6,8,10][L],arcs=SITE.domes.flatMap(D=>D.rings.filter(q=>q[1]<=Math.max(1,L)).map(q=>[D,q[0]]));
   return[...Array(n)].map((_,i)=>{const[D,r]=arcs[i%arcs.length],an=(-45+((i*67)%110))*Math.PI/180,x=D.cx+Math.cos(an)*r*D.rx-5,z=Math.max(6,Math.min(112,D.cz+Math.sin(an)*r*D.rz)),h=domeH(x,z);return[x-.5*h,z,h]})}
 const R=HILL_RINGS.filter(q=>q[1]<=L).map(q=>q[0])""")
# bare earth of the knolls
sub("if(style=='hill')each(-45,372,-3,171,(n,x,z)=>{const u=cl((205-hillR(x,z))/150);if(!u)return;const hh=","""if(style=='hill'&&SITE&&SITE.domes)each(-45,460,-3,171,(n,x,z)=>{let u=0,riser=0;for(const D of SITE.domes){const d=domeD(D,x,z);u=Math.max(u,cl((1.08-d)/.55));for(const[r]of D.rings)riser=Math.max(riser,1-Math.abs(d-r+.06)/.035)}
     if(!u)return;H[n]+=domeH(x,z);const gr=SITE.bare?0:sm((noise(x*.05,z*.08)*.75+noise(x*.3,z*.4)*.25-.6)*3),e=sm((noise(x*.09+40,z*.13)-.35)*2.4);
     let c=[128+28*e,87+23*e,52+16*e];c=c.map((v,i)=>v+([108,106,56][i]-v)*gr*.55);c=c.map((v,i)=>v+([92,60,34][i]-v)*cl(riser)*.4);paintAt(n,c,sm(u*2.6))});
 else if(style=='hill')each(-45,372,-3,171,(n,x,z)=>{const u=cl((205-hillR(x,z))/150);if(!u)return;const hh=""")
# the landmarks
API="""
 const flat=(x0,x1,z0,z1,fn)=>each(x0,x1,z0,z1,fn);
 const api={crater,scorch,wire:(x,kind,gap)=>wire(x,kind,gap||0),r:(i,s)=>{const v=Math.sin(i*127.1+s*311.7)*43758.5453;return v-Math.floor(v)},
  bunker:(x,z,sc)=>bunker(x,z,sc),gun:(x,z)=>gunpit(x,z,1),mortar:(x,z)=>{const s=k(z);gunpit(x,z,0);later.push(()=>{const f=hAt(x,z);log([x-2*s,z,f+1],[x+10*s,z,f+17*s],2.1*s,STEEL);log([x+4*s,z,f+9*s],[x+10*s,z+5*s,f],.6*s,STEEL,5)})},
  airstrip:(x0,x1,z0,z1)=>flat(x0,x1,z0,z1,(n,x,z)=>{const edge=Math.min(1,(z-z0)/2,(z1-z)/2);if(edge<=0)return;const rib=(Math.floor(x/4.5)%2),hole=noise(x*1.3,z*1.3)>.72,joint=Math.abs(z%9-4.5)<.6;paintAt(n,joint?[66,66,58]:hole?[84,82,66]:rib?[136,132,108]:[116,112,92],edge*(.92-.5*sm((noise(x*.06,z*.2)-.55)*4)))}),
  river:(pts,w)=>{const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]);flat(Math.min(...xs)-w*3,Math.max(...xs)+w*3,Math.min(...zs)-w*2,Math.max(...zs)+w*2,(n,x,z)=>{let d=1e9;for(let i=1;i<pts.length;i++){const[ax,az]=pts[i-1],[bx,bz]=pts[i],dx=bx-ax,dz=(bz-az)*1.8,t=cl(((x-ax)*dx+(z-az)*1.8*dz)/(dx*dx+dz*dz));d=Math.min(d,Math.hypot(x-ax-dx*t,(z-az)*1.8-dz*t))}
     d+=(noise(x*.12,z*.2)-.5)*5;if(d>w+7)return;if(d>w){H[n]-=4*cl((w+7-d)/7);paintAt(n,[78,58,36],cl((w+7-d)/5));return}H[n]-=5;const rip=noise(x*.09,z*.7)>.64;paintAt(n,rip?[176,170,140]:d>w-4?[88,86,60]:[110,116,92],1)})},
  dakota:(x,z)=>later.push(()=>{const s=k(z),g=hAt(x,z),AL=[168,170,160],DK=[92,94,88];for(let i=0;i<7;i++)log([x+(i*8-28)*s,z,g+(6+(i>4?1:0))*s],[x+(i*8-20)*s,z,g+(6+(i>4?.6:0))*s],(i==6?3.4:i<2?3.2+i*1.4:6)*s,AL,10);
     face([[x-4*s,z,g+7*s],[x+16*s,z,g+7*s],[x+4*s,z+26*s,g+2*s],[x-8*s,z+26*s,g+2*s]],AL,[x,z,g-20],{amb:.7});face([[x-2*s,z,g+9*s],[x+14*s,z,g+9*s],[x+10*s,z-16*s,g+14*s],[x+2*s,z-16*s,g+14*s]],DK,[x,z,g-20],{amb:.7});
     face([[x-30*s,z,g+8*s],[x-18*s,z,g+8*s],[x-28*s,z,g+25*s],[x-34*s,z,g+25*s]],AL,[x,z+20,g],{amb:.8});log([x+2*s,z+8*s,g+4*s],[x+12*s,z+8*s,g+4*s],3.4*s,DK,8);scorch(x+18*s,z+6,16)}),
  tank:(x,z,whole)=>{if(!whole)scorch(x,z,20);later.push(()=>{const s=k(z),g=hAt(x,z),O=whole?[104,108,62]:[88,86,58],D=[46,42,32];box(x-15*s,x+15*s,z+4*s,z+9*s,g,g+6*s,D);box(x-15*s,x+15*s,z-9*s,z-4*s,g,g+6*s,D);box(x-13*s,x+13*s,z-6*s,z+6*s,g+4*s,g+10*s,O);box(x-6*s,x+6*s,z-4.5*s,z+4.5*s,g+10*s,g+15*s,O);
     log([x+5*s,z,g+12.5*s],[x+24*s,z+(whole?0:5*s),g+(whole?13:9)*s],1.3*s,D,8);for(let i=-2;i<=2;i++)log([x+i*6*s,z+8*s,g+3*s],[x+i*6*s,z+10*s,g+3*s],2.7*s,D,8)})},
  ruin:(x,z)=>{scorch(x,z,40);later.push(()=>{const s=k(z),g=hAt(x,z),BR=[164,92,62],PL=[196,176,140];for(let i=0;i<9;i++){const h=(i<3?22-i*3:5+rnd()*9)*s,x0=x+(i*6-27)*s;box(x0,x0+5.6*s,z-12*s,z-8*s,g-2,g+h,i%3?BR:PL)}
     for(let i=0;i<3;i++){const h=(16-i*4)*s;box(x-29*s,x-25*s,z+(i*6-8)*s,z+(i*6-3)*s,g-2,g+h,i%2?PL:BR)}box(x+22*s,x+27*s,z-8*s,z+2*s,g-2,g+11*s,BR);
     for(let i=0;i<14;i++){const bx=x+jit(30*s),bz=z+2*s+jit(10*s),b=hAt(bx,bz);box(bx-2*s,bx+2*s,bz-1.4*s,bz+1.4*s,b,b+2.4*s,i%3?BR:PL)}box(x-9*s,x+9*s,z+1*s,z+9*s,g-1,g+2,[20,14,10])})},
  mineCrater:(x,z,r)=>{const q=k(z),R0=r*q;flat(x-R0*2,x+R0*2,z-R0*1.3,z+R0*1.3,(n,px,pz)=>{const d=Math.hypot(px-x,(pz-z)*1.7)/R0*(1+.3*(noise(px*.14,pz*.14)-.5));if(d>1.9)return;if(d<1){H[n]-=26*q*(1-d*d);paintAt(n,d<.55?[40,28,18]:[96,62,38],1)}else{H[n]+=9*q*Math.max(0,1-Math.abs(d-1.3)/.5);paintAt(n,noise(px*.4,pz*.4)>.5?[196,150,100]:[160,112,70],sm((1.9-d)*1.6))}})},
  stump:(x,z)=>later.push(()=>{const s=k(z),g=hAt(x,z);log([x,z,g],[x+K*17*s,z,g+17*s],2*s,[58,40,26],6);log([x+K*10*s,z,g+10*s],[x+K*10*s+8*s,z,g+15*s],.9*s,[58,40,26],5)}),
  hut:(x,z,sc)=>later.push(()=>{const s=k(z)*sc,g=hAt(x,z),W=[122,88,52],TH=[190,158,92];for(const dx of[-14,14])for(const dz of[-7,7])log([x+dx*s,z+dz*s,g],[x+dx*s,z+dz*s,g+11*s],1.2*s,W,6);
     box(x-16*s,x+16*s,z-8*s,z+8*s,g+9*s,g+11*s,W);box(x-13*s,x+13*s,z-7*s,z+5*s,g+11*s,g+20*s,[158,126,78]);box(x-3*s,x+4*s,z+5*s,z+5.6*s,g+11*s,g+18*s,[34,24,14]);
     const e=g+19*s,t=g+31*s;face([[x-19*s,z+11*s,e],[x+19*s,z+11*s,e],[x+12*s,z,t],[x-12*s,z,t]],TH,[x,z,g],{noise:.16,amb:.65});face([[x-19*s,z-11*s,e],[x+19*s,z-11*s,e],[x+12*s,z,t],[x-12*s,z,t]],TH,[x,z,g],{noise:.16,amb:.65});
     for(const d of[-1,1])face([[x+d*19*s,z+11*s,e],[x+d*19*s,z-11*s,e],[x+d*12*s,z,t]],[150,122,70],[x,z,g],{amb:.6})}),
  palisade:(x,z0,z1)=>later.push(()=>{for(let z=z0;z<z1;z+=3.6){if(rnd()<.1){z+=7;continue}const s=k(z),g=hAt(x,z),h=(13+rnd()*4)*s,xx=x+jit(1.4);log([xx,z,g],[xx+K*h,z,g+h],1.15*s,rnd()<.5?[186,160,92]:[158,134,76],5)}
     for(let z=z0;z<z1-9;z+=9){const s=k(z);log([x+4*s,z,hAt(x,z)+8*s],[x+4*s,z+9,hAt(x,z+9)+8*s],.8*s,[120,96,56],5)}}),
  chute:(x,z,c)=>later.push(()=>{const s=k(z),g=hAt(x,z),col=[[232,228,214],[182,62,46],[150,160,110]][c],ring=[...Array(11)].map((_,i)=>{const a=i/11*6.283,r=(9+rnd()*7)*s,px=x+Math.cos(a)*r*1.4,pz=z+Math.sin(a)*r*.6;return[px,pz,hAt(px,pz)+.8]});
     ring.forEach((p,i)=>face([p,ring[(i+1)%11],[x,z,g+(4+rnd()*3)*s]],i%2?col:col.map(v=>v*.82),[x,z,g-20],{amb:.8}));log([x+8*s,z+4*s,g+1],[x+24*s,z+7*s,hAt(x+24*s,z+7*s)+1],.45*s,[96,86,62],4);box(x+24*s,x+32*s,z+4*s,z+9*s,hAt(x+28*s,z+7*s),hAt(x+28*s,z+7*s)+5*s,[146,108,66])}),
  stores:(x,z)=>later.push(()=>{const s=k(z);for(let i=0;i<5;i++){const bx=x+(i%3)*9*s,bz=z+(i>2?5*s:0),h=hAt(bx,bz)+(i>3?5*s:0)-.5;box(bx-4*s,bx+4*s,bz-3*s,bz+3*s,h,h+5*s,i%2?[108,104,60]:[146,108,66])}for(let i=0;i<3;i++){const bx=x-9*s,bz=z+(i*4-4)*s,h=hAt(bx,bz);log([bx,bz,h],[bx+K*7*s,bz,h+7*s],2.4*s,[92,84,52],8)}}),
  hq:(x,z,sc)=>{const s=k(z)*sc;mound(x,z,26*sc,9*sc);later.push(()=>{const g=hAt(x,z+17*s)+0,R2=15*s,n=9;for(let j=0;j<4;j++){const zz=z+(j*6-6)*s;for(let i=0;i<n;i++){const a=Math.PI*i/n,b=Math.PI*(i+1)/n;face([[x+Math.cos(a)*R2*1.35,zz,g+Math.sin(a)*R2],[x+Math.cos(b)*R2*1.35,zz,g+Math.sin(b)*R2],[x+Math.cos(b)*R2*1.35,zz+5.4*s,g+Math.sin(b)*R2],[x+Math.cos(a)*R2*1.35,zz+5.4*s,g+Math.sin(a)*R2]],j%2?[136,132,112]:[112,108,92],[x,zz,g-10],{amb:.55})}}
     box(x-8*s,x+8*s,z+17*s,z+18*s,g,g+9*s,[24,18,12]);for(let i=0;i<9;i++)bag(x+(i-4)*5.6*s,z+21*s,hAt(x+(i-4)*5.6*s,z+21*s),jit(.2),s);stamp(x-21*s,x+21*s,z-6*s,z+18*s,g+R2)})},
  mast:(x,z)=>later.push(()=>{const s=k(z),g=hAt(x,z),top=g+52*s;log([x,z,g],[x+K*52*s,z,top],.7*s,STEEL,5);for(const[dx,dz]of[[-16,6],[18,-4],[6,12]])lines.push([[x+dx*s,z+dz*s,hAt(x+dx*s,z+dz*s)],[x+K*46*s,z,g+46*s]])}),
  cross:(x,z)=>later.push(()=>{const s=k(z),g=hAt(x,z)+1.2,pad=(x0,x1,z0,z1,c,l)=>face([[x+x0*s,z+z0*s,g+l],[x+x1*s,z+z0*s,g+l],[x+x1*s,z+z1*s,g+l],[x+x0*s,z+z1*s,g+l]],c,[x,z,g-20],{amb:.95});pad(-9,9,-5,5,[214,210,196],0);pad(-2.2,2.2,-4,4,[176,44,36],.4);pad(-6.4,6.4,-1.5,1.5,[176,44,36],.5)}),
 };
 if(SITE&&SITE.ground)SITE.ground(api);
"""
sub(" if(style=='trench'){\n",API+" if(style=='trench'){\n")
# a site has its own flag and no stock hill furniture
sub("if(style=='hill'){\n   for(const[r,lvl]of HILL_RINGS)","""if(style=='hill'&&SITE&&SITE.domes){
   for(const D of SITE.domes)for(const[r,lvl]of D.rings){if(lvl>P)continue;const n=Math.max(8,Math.round(r*D.rx/11)),pts=[];for(let q=0;q<=n;q++){const a=(-95+q*(235/n))*Math.PI/180,rr=r*(1+(q%2?.035:-.035)),px=D.cx+Math.cos(a)*rr*D.rx,pz=D.cz+Math.sin(a)*rr*D.rz;
       if(pz>=-1&&pz<=150&&!SITE.domes.some(E=>E!==D&&domeD(E,px,pz)<r*.8))pts.push([px,pz])}if(pts.length>2)line(lvl,pts,{hw:5.6,depth:lvl>=2?9:7.5,rows:1,boards:0,front:1,back:0,stakes:0})}
   fence(2,Math.min(330,Math.max(...SITE.domes.map(D=>D.cx+D.rx*.86))),0,7);if(SITE.flag)colours(2,...SITE.flag)}
 else if(style=='hill'){
   for(const[r,lvl]of HILL_RINGS)""")
sub(" later.forEach(f=>f());\n // ---- shade the ground"," if(SITE&&SITE.marks)SITE.marks(api);\n later.forEach(f=>f());\n // ---- shade the ground")
# sites put their own flag
sub("colours(2,ZZ?74:54,ZZ?18:46)}","colours(2,...(SITE&&SITE.flag||[ZZ?74:54,ZZ?18:46]))}")
sub("colours(2,54,46)}","colours(2,...(SITE&&SITE.flag||[54,46]))}")
open(p,'w').write(s)
