const zzRange=(n,step,a,b)=>[...Array(n)].map((_,i)=>[i%2?b:a,i*step]);
const FRONTS=[null,zzRange(8,16.5,114,176),zzRange(7,26.5,90,182),[[122,0],[170,0],[170,23],[122,23],[122,46],[170,46],[170,69],[122,69],[122,92],[170,92],[170,116],[122,116]]];
const zzClip=(p,z0,z1)=>{const out=[];for(let i=0;i<p.length-1;i++){const[ax,az]=p[i],[bx,bz]=p[i+1];if(Math.max(az,bz)<z0||Math.min(az,bz)>z1)continue;
  const at=z=>bz==az?null:[ax+(bx-ax)*(z-az)/(bz-az),z],s=az<z0?at(z0):[ax,az],e=bz>z1?at(z1):[bx,bz];if(!out.length)out.push(s);out.push(e)}return out};
const zzX=(p,z)=>{for(let i=0;i<p.length-1;i++){const[ax,az]=p[i],[bx,bz]=p[i+1];if(az!=bz&&z>=az&&z<=bz)return ax+(bx-ax)*(z-az)/(bz-az)}return p[p.length-1][0]};
const zzRear=p=>p.map(([x,z])=>[44+(x-136)*.5,z]);
// What a long fight leaves behind. Fixed places, so the ground and the fire layer agree and each level only adds.
const FR=(i,s)=>{const v=Math.sin(i*91.7+s*47.3)*24634.6345;return v-Math.floor(v)};
const fightSites=F=>{F=Math.max(0,Math.min(5,F|0));const band=(i,s)=>{const u=FR(i,s),v=FR(i,s+1);return u<.3?15+v*165:u<.72?185+v*190:375+v*360};
 return{craters:[...Array([0,7,15,25,36,48][F])].map((_,i)=>[band(i,1),6+FR(i,3)*114,3+FR(i,4)*FR(i,5)*8]),
  bodies:[...Array([0,3,7,12,42,72][F])].map((_,i)=>{const fr=i%10<3;return[fr?22+FR(i,7)*180:188+FR(i,8)*(i%3?170:420),10+FR(i,9)*(i%4?110:140),fr?0:1,(FR(i,10)-.5)*2.6+(FR(i,11)<.5?0:3.14)]}),
  fires:[[300,34,.8],[46,108,1],[212,108,.9],[118,14,.8],[430,92,1.1],[262,62,.7],[590,40,1]].slice(0,[0,0,1,2,4,6][F]),
  smoke:[[520,22,.8],[300,34,1],[46,108,1],[212,108,.9],[118,14,.8],[430,92,1.3],[660,70,1.2],[590,40,1.3],[262,62,1],[360,8,1.4],[80,6,1.2],[745,14,1.5],[170,4,1.6],[480,2,1.7],[20,30,1.3],[690,3,1.6],[405,60,1.1],[140,130,1]].slice(0,[0,1,3,5,10,18][F]).map(([w,z,s])=>[w,z,s*(.85+F*.07)])}};
let SMOKE=null;
function drawFight(c,F,gs){const S=fightSites(F);if(!S.smoke.length)return;const now=performance.now()/1000;
 if(!SMOKE){SMOKE=document.createElement('canvas');SMOKE.width=SMOKE.height=64;const q=SMOKE.getContext('2d');for(const[dx,dy,r,a]of[[32,32,30,.55],[23,27,17,.45],[41,36,18,.45],[34,21,14,.35]]){const gr=q.createRadialGradient(dx,dy,0,dx,dy,r);gr.addColorStop(0,`rgba(48,40,34,${a})`);gr.addColorStop(1,'rgba(48,40,34,0)');q.fillStyle=gr;q.fillRect(0,0,64,64)}}
 const at=(w,z)=>{const h=TERRAIN?TERRAIN.h(w,z):0;return[w-gs-.5*h,surf(w)+z-h,.72+z/120]};
 // a brown-grey pall hangs over a position that has been fought over for long
 const veil=[0,0,0,0,.22,.46][F|0]||0,haze=[0,0,0,5,14,30][F|0]||0;
 if(veil){const gr=c.createLinearGradient(0,-90,0,200);gr.addColorStop(0,`rgba(92,80,70,${veil})`);gr.addColorStop(.5,`rgba(122,100,80,${veil*.9})`);gr.addColorStop(.72,`rgba(120,94,72,${veil*.45})`);gr.addColorStop(1,`rgba(90,70,54,${veil*.15})`);c.fillStyle=gr;c.fillRect(0,-220,760,520);
  for(let i=0;i<haze;i++){const u=(now*.008+FR(i,31))%1,px=u*940-110,r=26+FR(i,32)*46;c.globalAlpha=(F>4?.34:.2)*Math.min(1,u*8,(1-u)*8);c.drawImage(SMOKE,px-r*1.9,-88+FR(i,33)*130-r*.6,r*3.8,r*1.3)}c.globalAlpha=1}
 for(let i=0;i<haze;i++){const u=(now*.012+FR(i,21))%1,px=u*900-90-gs,[,y]=at(px+gs,8+FR(i,22)*60),r=34+FR(i,23)*40;c.globalAlpha=(.1+.015*F)*Math.min(1,u*8,(1-u)*8);c.drawImage(SMOKE,px-r*1.8,y-20-r*.6-FR(i,24)*24,r*3.6,r*1.2)}
 S.smoke.forEach(([w,z,sz],n)=>{const[x,y,k]=at(w,z),s=sz*k;if(x<-120||x>820)return;
  for(let i=0;i<20;i++){const u=(now*.09+i/20+FR(n,12))%1,r=(1.8+Math.pow(u,.8)*19)*s*(.8+.4*FR(i,n)),px=x+u*u*66*s+Math.sin(u*8+i*2.4+now*.7)*4*u*s,py=y-2-u*96*s+(FR(i,n+3)-.5)*5*u;c.globalAlpha=Math.min(1,u*14)*(1-u)*.8;c.drawImage(SMOKE,px-r,py-r,2*r,2*r)}});
 c.globalAlpha=1;
 // small ground fires: short ragged tongues that flare and die, a few embers carried up
 S.fires.forEach(([w,z,sz],n)=>{const[x,y,k]=at(w,z),s=sz*k*.85;if(x<-30||x>750)return;c.save();c.globalCompositeOperation='lighter';
  const flick=.8+.2*Math.sin(now*13+n)*Math.sin(now*7.3+n*2),glow=c.createRadialGradient(x,y-s,0,x,y-s,11*s);glow.addColorStop(0,`rgba(200,90,20,${.3*flick})`);glow.addColorStop(1,'rgba(200,80,10,0)');c.fillStyle=glow;c.beginPath();c.ellipse(x,y,12*s,6*s,0,0,7);c.fill();
  for(let i=0;i<22;i++){const u=(now*(1.5+FR(i,n)*.9)+FR(i,n+31))%1,bx=(FR(i,n+7)-.5)*9*s,px=x+bx*(1-u*.6)+Math.sin(now*9+i*1.7)*u*1.6*s+u*u*2*s,py=y-u*(3+FR(i,n+11)*7)*s,r=(1.7*(1-u)+.35)*s;
   c.fillStyle=u<.25?`rgba(255,184,80,${.4*(1-u)})`:u<.6?`rgba(226,100,24,${.5*(1-u)+.1})`:`rgba(170,48,14,${.7*(1-u)})`;c.beginPath();c.ellipse(px,py,r*.7,r*1.5,.2,0,7);c.fill()}
  for(let i=0;i<4;i++){const u=(now*.55+FR(i,n+41))%1;c.fillStyle=`rgba(255,160,60,${.9*(1-u)})`;c.fillRect(x+(FR(i,n+43)-.5)*10*s+u*9*s+Math.sin(now*3+i)*2,y-(4+u*24)*s,.9,.9)}
  c.restore()})}
const frenchPosts=(style,L,P=L,ZZ=0)=>{
 const rear=[...(L>=2?[[24,94]]:[]),...(L>=3?[[58,110]]:[]),...(L>=4?[[26,70]]:[])],rearMen=style!='hill'?rear:rear.map(([x,z])=>{const h=hillH(x,z,Math.max(L,P));return[x-.5*h,z,h]});
 return[...linePosts(style,L,P,ZZ),...rearMen]};
const linePosts=(style,L,P,ZZ)=>{
 if(style=='trench'&&ZZ&&L>=2){const p=FRONTS[ZZ],on=zs=>zs.map(z=>[zzX(p,z),z]);
   return L==2?on([8,24,40,76,92,108]):L==3?on([8,22,36,50,64,80,96,110]):[...on([8,22,38,78,90,102,112]),...[20,38,98].map(z=>[zzX(zzRear(p),z),z])]}
 if(style=='trench')return[[[118,30],[96,70],[126,102]],[[150,12],[132,34],[158,56],[136,80],[154,102]],[[140,14],[160,30],[140,44],[150,76],[162,94],[140,110]],
   [[132,8],[152,24],[132,38],[152,54],[132,68],[152,84],[132,98],[152,112]],[[140,10],[160,26],[64,20],[140,40],[160,56],[64,60],[140,72],[160,88],[140,104],[64,98]]][L];
 if(style=='bunker')return[[[118,30],[100,74],[130,104]],[[140,14],[138,24],[122,56],[120,66],[142,94],[140,104]],[[118,34],[132,70],[146,60],[150,98],[104,24]],
   [[154,40],[84,20],[148,94],[84,84],[140,18],[132,78],[168,50]],[[56,20],[164,42],[172,84],[56,80],[152,14],[148,74],[190,44],[56,110],[196,88]]][L];
 if(SITE&&SITE.domes){const n=[3,5,6,8,10][L],arcs=SITE.domes.flatMap(D=>D.rings.filter(q=>q[1]<=Math.max(1,L)).map(q=>[D,q[0]]));
   return[...Array(n)].map((_,i)=>{const[D,r]=arcs[i%arcs.length],an=(-45+((i*67)%110))*Math.PI/180,x=D.cx+Math.cos(an)*r*D.rx-5,z=Math.max(6,Math.min(112,D.cz+Math.sin(an)*r*D.rz)),h=domeH(x,z);return[x-.5*h,z,h]})}
 const R=HILL_RINGS.filter(q=>q[1]<=L).map(q=>q[0]),n=[3,5,6,8,10][L];return[...Array(n)].map((_,i)=>{const z=8+((i*47)%n)*104/(n-1),r=R.length?R[i%R.length]:110,x=hillX(r,z)-5,h=hillH(x,z,Math.max(L,P));return[x-.5*h,z,h]})};
// The ground as one 3D height field: x along the ground, z depth towards the viewer, h height.
// Trenches, spoil, craters and the hill are carved into it; sandbags and timber stand on it. One z-buffer, one sun.
const HILL_CX=58,HILL_SX=1.45,HILL_RINGS=[[152,1],[108,2],[64,4]];
const hillR=(x,z)=>Math.hypot((x-HILL_CX)/(x>HILL_CX?HILL_SX:1),(z-60)*1.45);
const hillH=(x,z,P)=>{if(SITE&&SITE.domes)return domeH(x,z);const r=hillR(x,z),u=Math.min(1,Math.max(0,(196-r)/150));let h=20*u*u*(3-2*u);for(const[q]of HILL_RINGS){const v=Math.min(1,Math.max(0,(q-5-r)/10));h+=7.5*v*v*(3-2*v)}return h};
const hillX=(r,z)=>HILL_CX+HILL_SX*Math.sqrt(Math.max(0,r*r-((z-60)*1.45)**2));
let TERRAIN=null;
const WIDTHS=[[1,1],[.74,.82],[.49,.59],[.42,.52]];
function works3d(L,style,siege,surf,P=L,TW=0,ZZ=0,FT=0){const[WC,WB]=WIDTHS[TW]||WIDTHS[0];const t0=performance.now();
 const S=2,X0=-60,Y0=-30,WW=940,HH=300,CW=WW*S,CH=HH*S,K=.5,k=z=>.72+z/120,SUN=(v=>v.map(a=>a/Math.hypot(...v)))([.66,.3,.68]);
 let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,jit=a=>(rnd()-.5)*2*a,cl=v=>v<0?0:v>1?1:v,sm=v=>{v=cl(v);return v*v*(3-2*v)};
 const hs=(i,j)=>{let h=(Math.imul(i,374761393)+Math.imul(j,668265263))|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
 const noise=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),u=sm(x-i),v=sm(z-j),a=hs(i,j),b=hs(i+1,j),c=hs(i,j+1),d=hs(i+1,j+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v};
 // ---- the grid ----
 const G=.85,GX0=-45,GZ0=-3,NX=1080,NZ=205,N=NX*NZ,H=new Float32Array(N),C=new Float32Array(N),R=new Float32Array(N),Gc=new Float32Array(N),B=new Float32Array(N),A=new Float32Array(N),AO=new Float32Array(N);
 const DIST=new Float32Array(N).fill(1e9),SIDE=new Int8Array(N),VAL=new Float32Array(N);
 const at=(arr,x,z)=>{const i=Math.round((x-GX0)/G),j=Math.round((z-GZ0)/G);return i<0||j<0||i>=NX||j>=NZ?0:arr[j*NX+i]},hAt=(x,z)=>at(H,x,z);
 const paintAt=(n,col,w)=>{if(w<=0)return;const a=A[n],na=a+(1-a)*w,f=w/na;R[n]+=(col[0]-R[n])*f;Gc[n]+=(col[1]-Gc[n])*f;B[n]+=(col[2]-B[n])*f;A[n]=na};
 const each=(x0,x1,z0,z1,fn)=>{const i0=Math.max(0,Math.floor((x0-GX0)/G)),i1=Math.min(NX-1,Math.ceil((x1-GX0)/G)),j0=Math.max(0,Math.floor((z0-GZ0)/G)),j1=Math.min(NZ-1,Math.ceil((z1-GZ0)/G));
   for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)fn(j*NX+i,GX0+i*G,GZ0+j*G)};
 // distance to a winding line, and which side of it each point is on (1 = towards +x)
 const field=(pts,reach,fn)=>{const hit=[];for(let s=0;s<pts.length-1;s++){const[ax,az]=pts[s],[bx,bz]=pts[s+1],dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz||1;let nx=dz,nz=-dx;if(nx<0||(nx==0&&nz<0)){nx=-nx;nz=-nz}
     each(Math.min(ax,bx)-reach,Math.max(ax,bx)+reach,Math.min(az,bz)-reach,Math.max(az,bz)+reach,(n,x,z)=>{const t=cl(((x-ax)*dx+(z-az)*dz)/l2),px=ax+dx*t,pz=az+dz*t,d=Math.hypot(x-px,z-pz);
       if(d<reach&&d<DIST[n]){if(DIST[n]>1e8)hit.push(n);DIST[n]=d;SIDE[n]=(x-px)*nx+(z-pz)*nz>=0?1:-1}})}
   for(const n of hit){fn(n,GX0+(n%NX)*G,GZ0+Math.floor(n/NX)*G,DIST[n],SIDE[n]);DIST[n]=1e9}};
 const smooth=p=>{for(let n=0;n<3;n++){const q=[p[0]];for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1];for(const t of[.25,.75])q.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}q.push(p[p.length-1]);p=q}return p};
 const along=(pts,step)=>{const out=[];let acc=0;for(let i=0;i<pts.length-1;i++){const[ax,az]=pts[i],[bx,bz]=pts[i+1],l=Math.hypot(bx-ax,bz-az)||1e-6;for(;acc<l;acc+=step){const t=acc/l;let nx=(bz-az)/l,nz=-(bx-ax)/l;if(nx<0||(nx==0&&nz<0)){nx=-nx;nz=-nz}out.push([ax+(bx-ax)*t,az+(bz-az)*t,nx,nz,Math.atan2(bz-az,bx-ax)])}acc-=l}return out};
 // ---- earth colours ----
 const DUG=[148,100,60],FRESH=[196,146,92],PALE=[214,170,112],FLOOR=[64,40,22],GRASS=[112,112,54];
 // ---- carving ----
 const cut=(pts,hw,depth,o={})=>{const{front=0,back=0,bw=9}=o,reach=hw+bw+2;
   field(pts,reach,(n,x,z,d,side)=>{const s=k(z),w=hw*s,edge=d-w,hh=(side>0?front:back)*s,bank=bw*s*.8;
     if(edge<0){const deep=sm(-edge/(1.5*s));H[n]-=depth*s*deep;AO[n]=Math.max(AO[n],deep*.75);const f=sm((-edge-2*s)/1.5);paintAt(n,[DUG[0]+(FLOOR[0]-DUG[0])*f,DUG[1]+(FLOOR[1]-DUG[1])*f,DUG[2]+(FLOOR[2]-DUG[2])*f],1)}
     else if(edge<bank&&hh){const u=edge/bank,lump=.72+.46*noise(x*.13,z*.13)+.1*noise(x*.4,z*.4);H[n]+=hh*Math.sin(Math.PI*Math.min(1,u*.9+.04))**1.1*lump;
       const c=sm((noise(x*.16+9,z*.16)-.3)*2.2),col=[DUG[0]+(PALE[0]-DUG[0])*c,DUG[1]+(PALE[1]-DUG[1])*c,DUG[2]+(PALE[2]-DUG[2])*c];paintAt(n,col,sm((1-u)*2.2))}
     else paintAt(n,DUG,sm(1-edge/(5*s))*.45*noise(x*.2,z*.2))})};
 const crater=(x,z,r)=>{r*=k(z);each(x-r*2,x+r*2,z-r*1.3,z+r*1.3,(n,px,pz)=>{const d=Math.hypot(px-x,(pz-z)*1.7)/r*(1+.16*(noise(px*.2,pz*.2)-.5));if(d>1.9)return;
     if(d<1){const q=1-d*d;H[n]-=r*.55*q;AO[n]=Math.max(AO[n],q*.6);paintAt(n,[96-50*q,62-34*q,36-22*q],sm((1-d)*5+.6))}
     else{const rim=Math.max(0,1-Math.abs(d-1.15)/.35);H[n]+=r*.2*rim;paintAt(n,noise(px*.5,pz*.5)>.5?FRESH:DUG,sm((1.9-d)*1.3)*(.5+.5*noise(px*.35,pz*.35)))}})};
 const mound=(x,z,r,hh)=>{r*=k(z);hh*=k(z);each(x-r,x+r,z-r*.7,z+r*.7,(n,px,pz)=>{const d=Math.hypot(px-x,(pz-z)*1.6)/r;if(d>=1)return;H[n]+=hh*(1-d*d)*(.8+.4*noise(px*.3,pz*.3));paintAt(n,noise(px*.45,pz*.45)>.55?PALE:FRESH,sm((1-d)*3))})};
 // ---- solids: faces go into the same z-buffer, footprints cast shadows ----
 const faces=[],lines=[],flags=[],later=[];
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mid=q=>q.reduce((s,p)=>[s[0]+p[0]/q.length,s[1]+p[1]/q.length,s[2]+p[2]/q.length],[0,0,0]);
 const face=(q,col,out,o={})=>{let n=cross(sub(q[1],q[0]),sub(q[2],q[0]));if(Math.hypot(...n)<1e-4&&q[3])n=cross(sub(q[2],q[0]),sub(q[3],q[0]));const l=Math.hypot(...n)||1;n=n.map(v=>v/l);if(dot(n,sub(mid(q),out))<0)n=n.map(v=>-v);
   const amb=o.amb??.46,lit=(amb+(1.22-amb)*Math.max(0,dot(n,SUN)))*(1+jit(o.noise??.05));faces.push({q,c:col.map(v=>v*lit)})};
 const stamp=(x0,x1,z0,z1,h)=>each(x0,x1,z0,z1,n=>{if(h>C[n])C[n]=h});
 const SAND=[180,156,108],SAND2=[158,132,86],LOG=[134,94,56],DARKW=[96,66,40],CUT=[178,138,88],STEEL=[58,58,50],LEAF=[[92,104,46],[112,118,52],[72,88,40]];
 const bag=(x,z,h,a,s=1)=>{const col=rnd()<.5?SAND:SAND2,L2=4.5*s,T=2.5*s,Hh=3.6*s,ca=Math.cos(a),sa=Math.sin(a);
   const ring=(f,y)=>[[1,.5],[.68,1],[-.68,1],[-1,.5],[-1,-.5],[-.68,-1],[.68,-1],[1,-.5]].map(([u,v])=>[x+u*L2*f*ca-v*T*f*sa,z+u*L2*f*sa+v*T*f*ca,y]);
   const Rg=[ring(.78,h),ring(1,h+Hh*.42),ring(.93,h+Hh*.78),ring(.6,h+Hh)],c=[x,z,h+Hh*.4];
   for(let j=0;j<3;j++)for(let i=0;i<8;i++)face([Rg[j][i],Rg[j][(i+1)%8],Rg[j+1][(i+1)%8],Rg[j+1][i]],col,c,{amb:.4});face(Rg[3],col,c);stamp(x-L2*.8,x+L2*.8,z-T,z+T,h+Hh)};
 const log=(a,b,r,col=LOG,n=8)=>{const d=sub(b,a),l=Math.hypot(...d)||1,u=d.map(v=>v/l);let p=cross(u,Math.abs(u[2])>.9?[1,0,0]:[0,0,1]);const pl=Math.hypot(...p);p=p.map(v=>v/pl);const q=cross(u,p);
   const ring=c=>[...Array(n)].map((_,i)=>{const t=i/n*6.283;return c.map((v,j)=>v+r*(Math.cos(t)*p[j]+Math.sin(t)*q[j]))}),A1=ring(a),B1=ring(b),m=mid([a,b]);
   for(let i=0;i<n;i++)face([A1[i],A1[(i+1)%n],B1[(i+1)%n],B1[i]],col,m);face(A1,CUT,m);face(B1,CUT,m);
   for(let t=0;t<=l;t+=2){const c=a.map((v,j)=>v+u[j]*t);stamp(c[0]-r,c[0]+r,c[1]-r,c[1]+r,c[2])}};
 const box=(x0,x1,z0,z1,h0,h1,col,o)=>{const p=(x,z,h)=>[x,z,h],c=[(x0+x1)/2,(z0+z1)/2,(h0+h1)/2];
   for(const q of[[p(x0,z0,h1),p(x1,z0,h1),p(x1,z1,h1),p(x0,z1,h1)],[p(x1,z0,h0),p(x1,z1,h0),p(x1,z1,h1),p(x1,z0,h1)],[p(x0,z1,h0),p(x1,z1,h0),p(x1,z1,h1),p(x0,z1,h1)],[p(x0,z0,h0),p(x0,z1,h0),p(x0,z1,h1),p(x0,z0,h1)]])face(q,col,c,o);stamp(x0,x1,z0,z1,h1)};
 // a clump of cut branches, used as camouflage
 const bush=(x,z,s=1)=>later.push(()=>{const h=hAt(x,z);for(let i=0;i<16;i++){const a=rnd()*6.28,r=rnd()*5.5*s,c=[x+Math.cos(a)*r,z+Math.sin(a)*r*.6,h+1.5*s+rnd()*4*s],e=3.2*s;
     face([[c[0]-e,c[1],c[2]-1],[c[0]+jit(e),c[1]+e*.6,c[2]+e*.7],[c[0]+e,c[1],c[2]],[c[0]+jit(e),c[1]-e*.6,c[2]+jit(1.5)]],LEAF[i%3],[c[0],c[1],c[2]-6],{noise:.18,amb:.55})}stamp(x-5*s,x+5*s,z-3*s,z+3*s,h+5*s)});
 // ---- French works ----
 const parapet=(pts,off,rows,bs=.85)=>later.push(()=>{for(let row=0;row<rows;row++){for(const[x,z,nx,nz,a]of along(pts.map(p=>p),8*bs*k(p0z(pts)))){const s=k(z),o=(off-row*.8)*s,px=x+nx*o,pz=z+nz*o;bag(px+(row%2)*Math.cos(a)*3.6*s*bs,pz+(row%2)*Math.sin(a)*3.6*s*bs,(rows>1?hAt(x+nx*off*s,z+nz*off*s):hAt(px,pz))+row*3.2*s*bs-.6,a+jit(.13),s*bs)}}});
 const p0z=pts=>pts.reduce((t,p)=>t+p[1],0)/pts.length;
 const trench=(x0,z0,z1,o={})=>{const{jog=22,step=15,hw=8.5,rows=2,depth=13,boards=1,front=3.5,back=4.5}=o,pts=[];
   for(let z=z0,i=0;z<=z1+.1;z+=step/2,i++)pts.push([x0+((i+1>>1)%2?jog:0),Math.min(z,z1)]);dug(pts,hw,depth,{front,back,rows,boards})};
 const dug=(pts,hw,depth,{front=3.5,back=4.5,rows=2,boards=1,stakes=1}={})=>{hw*=WC;const P2=smooth(pts);cut(P2,hw,depth,{front:front*(.4+.6*WB),back:back*(.4+.6*WB),bw:10*WB});
   later.push(()=>{for(const[x,z,nx,nz]of along(P2,11)){const s=k(z),fl=hAt(x,z);
       if(boards){const w=hw*s*.55;log([x-nx*w,z-nz*w,fl+1],[x+nx*w,z+nz*w,fl+1],.9*s,[146,104,62],5)}
       const px=x-nx*hw*s*.88,pz=z-nz*hw*s*.88;if(stakes)log([px,pz,fl],[px+K*(depth*s*.9),pz,fl+depth*s*1.02],1.15*s,DARKW,6)}
     if(boards)for(const f of[.3,.68]){const Q=along(P2,9);for(let i=0;i<Q.length-1;i++){const[a,b]=[Q[i],Q[i+1]],p=([x,z,nx,nz])=>[x-nx*hw*k(z)*.86+K*depth*k(z)*f,z-nz*hw*k(z)*.86,hAt(x,z)+depth*k(z)*f];log(p(a),p(b),1*k(a[1]),LOG,5)}}});
   if(rows)parapet(P2,hw+2.6,rows)};
 const ringBags=(x,z,rad,rows,a0,a1,base)=>later.push(()=>{const s=k(z),h0=base??hAt(x+rad*s,z);for(let row=0;row<rows;row++){const n=Math.max(2,Math.round((a1-a0)*rad/7.6));for(let i=0;i<=n-(row%2);i++){const a=a0+(a1-a0)*(i+(row%2)*.5)/n;bag(x+Math.cos(a)*rad*s,z+Math.sin(a)*rad*.62*s,h0+row*3.1*s-.5,a+1.571,s*.9)}}});
 const gunpit=(x,z,gun)=>{const s=k(z),ring=[...Array(13)].map((_,i)=>{const a=i/12*6.283;return[x+Math.cos(a)*5*s,z+Math.sin(a)*3*s]});cut(ring,7,8,{front:4,back:3,bw:8});
   ringBags(x,z,15.5,2,-1.9,1.9);later.push(()=>{const f=hAt(x,z);if(gun){log([x-3*s,z,f+2*s],[x+10*s,z,f+19*s],2.1*s,STEEL);log([x+4*s,z,f+11*s],[x+10*s,z+5*s,f],.6*s,STEEL,5);log([x+4*s,z,f+11*s],[x+10*s,z-5*s,f],.6*s,STEEL,5)}
     box(x-19*s,x-12*s,z+3*s,z+8*s,hAt(x-15*s,z+5*s),hAt(x-15*s,z+5*s)+5*s,[108,104,60])})};
 const bunker=(x,z,sc=1)=>later.push(()=>{const s=k(z)*sc,w=18*s,d=9*s,g=hAt(x+w,z);
   box(x-w,x+w-3*s,z-d,z+d-3*s,g-2,g+15*s,[92,62,38]);
   for(let i=0;i<4;i++){const h=g+(2+i*3.9)*s;if(i!=2){log([x-w-3*s,z+d,h],[x+w+2*s,z+d,h],1.9*s);log([x+w,z-d-2*s,h],[x+w,z+d+2*s,h],1.9*s)}
     else{for(const[a,b]of[[-w-3*s,-w*.55],[w*.55,w+2*s]])log([x+a,z+d,h],[x+b,z+d,h],1.9*s);log([x+w,z-d-2*s,h],[x+w,z-d*.55,h],1.9*s);log([x+w,z+d*.55,h],[x+w,z+d+2*s,h],1.9*s)}}
   box(x-w*.55,x+w*.55,z+d-3.5*s,z+d-1.5*s,g+8*s,g+12*s,[16,10,6],{noise:0});box(x+w-3.5*s,x+w-1.5*s,z-d*.55,z+d*.55,g+8*s,g+12*s,[16,10,6],{noise:0});
   for(let i=0;i<8;i++){const lx=x-w-4*s+i*(2*w+5*s)/7;log([lx,z-d-3*s,g+17*s],[lx,z+d+3*s,g+17*s],1.8*s)}
   const n=10,m=8,top=(i,j)=>{const u=i/n*2-1,v=j/m*2-1;return[x+u*w*1.04,z+v*d*1.1,g+(18.6+8*Math.sqrt(Math.max(0,1-u**4))*Math.sqrt(Math.max(0,1-v**4))+(i%n&&j%m?jit(.9):0))*s]};
   for(let i=0;i<n;i++)for(let j=0;j<m;j++)face([top(i,j),top(i+1,j),top(i+1,j+1),top(i,j+1)],noise(i*.7,j*.7+x)>.5?[150,104,64]:[160,113,70],[x,z,g],{noise:.07,amb:.5});
   stamp(x-w,x+w,z-d,z+d,g+26*s);
   for(let i=0;i<5;i++)bag(x-w+4*s+i*9*s,z+d+1.5*s,g+18*s,jit(.2),s*.85);for(let i=0;i<3;i++)bag(x+w+1*s,z-d+5*s+i*8*s,g+18*s,1.571+jit(.2),s*.85);
   for(let r=0;r<2;r++){bag(x-w+r*2*s,z+d+6*s,g+r*3.2*s,jit(.2),s);bag(x-w+9*s,z+d+6*s,g+r*3.2*s,jit(.2),s)}});
 const timbers=(x,z)=>later.push(()=>{const s=k(z),g=hAt(x,z);for(let i=0;i<5;i++){const a=rnd()*6.28,l=(9+rnd()*9)*s,cx=x+jit(16*s),cz=z+jit(8*s);log([cx-Math.cos(a)*l,cz-Math.sin(a)*l*.5,hAt(cx,cz)+1.5*s],[cx+Math.cos(a)*l,cz+Math.sin(a)*l*.5,g+(2+rnd()*8)*s],1.5*s,DARKW,6)}
   for(let i=0;i<4;i++){const bx=x+jit(18*s),bz=z+jit(9*s);bag(bx,bz,hAt(bx,bz),rnd()*3.14,s)}});
 const wire=(x,kind,gap=0)=>later.push(()=>{const Q=[...Array(10)].map((_,i)=>({x:x+(i%2?6:-6),z:i*13}));
   for(let i=0;i<10;i++){const a=Q[i],b=Q[i+1],s=k(a.z),h=kind==2?5*s:12*s,ga=hAt(a.x,a.z);if(gap&&i%gap==gap-1)continue;
     for(const[dx,dz]of[[-4,2],[4,-2]])log([a.x+dx*s,a.z+dz*s,hAt(a.x+dx*s,a.z+dz*s)],[a.x+K*h+(kind==2?jit(9):0),a.z,ga+h],.75*s,[78,56,34],5);
     if(!b)continue;const gb=hAt(b.x,b.z),pt=(o,g,f)=>[o.x+K*h*f,o.z,g+h*f],pts=[];
     if(kind!=2)for(const f of[1,.5])pts.push([pt(a,ga,f),pt(b,gb,f)]);if(kind==2&&i%2==0)pts.push([pt(a,ga,1),[b.x+10,b.z,gb+1]]);
     if(kind==1){let prev;for(let j=0;j<=64;j++){const t=j/64,an=j*.79,cur=[a.x+(b.x-a.x)*t+Math.cos(an)*4.6*s,a.z+(b.z-a.z)*t+Math.sin(an*.5)*.6,ga+(gb-ga)*t+5.5*s+Math.sin(an)*5*s];if(prev)pts.push([prev,cur]);prev=cur}}
     lines.push(...pts)}});
 const flag=(x,z,red)=>later.push(()=>{const s=k(z),g=hAt(x,z);log([x,z,g],[x+K*36*s,z,g+36*s],.9*s,[62,46,30],5);flags.push({x,z,h:g+36*s,s,red})});
 if(style=='hill'&&SITE&&SITE.domes)each(-45,460,-3,171,(n,x,z)=>{let u=0,riser=0;for(const D of SITE.domes){const d=domeD(D,x,z);u=Math.max(u,cl((1.08-d)/.55));for(const[r]of D.rings)riser=Math.max(riser,1-Math.abs(d-r+.06)/.035)}
     if(!u)return;H[n]+=domeH(x,z);const gr=SITE.bare?0:sm((noise(x*.05,z*.08)*.75+noise(x*.3,z*.4)*.25-.6)*3),e=sm((noise(x*.09+40,z*.13)-.35)*2.4);
     let c=[128+28*e,87+23*e,52+16*e];c=c.map((v,i)=>v+([108,106,56][i]-v)*gr*.55);c=c.map((v,i)=>v+([92,60,34][i]-v)*cl(riser)*.4);paintAt(n,c,sm(u*2.6))});
 else if(style=='hill')each(-45,372,-3,171,(n,x,z)=>{const u=cl((205-hillR(x,z))/150);if(!u)return;const hh=hillH(x,z,P);H[n]+=hh;
     const gr=sm((noise(x*.05,z*.08)*.75+noise(x*.3,z*.4)*.25-(P?.6:.5))*3),e=sm((noise(x*.09+40,z*.13)-.35)*2.4);
     let riser=0;for(const[q]of HILL_RINGS){const d=hillR(x,z)-(q-10);riser=Math.max(riser,1-Math.abs(d)/6)}
     let c=[128+28*e,87+23*e,52+16*e];c=c.map((v,i)=>v+([108,106,56][i]-v)*gr*.55);c=c.map((v,i)=>v+([92,60,34][i]-v)*riser*.4);paintAt(n,c,sm(u*3.2))});
 // ---- French: every element has the level it is built at. Up to L it stands; above L and up to the peak it lies wrecked ----
 const state=l=>l<=L?1:l<=P?-1:0,scorch=(x,z,r)=>{r*=k(z);each(x-r,x+r,z-r*.7,z+r*.7,(n,px,pz)=>{const d=Math.hypot(px-x,(pz-z)*1.6)/r*(1+.5*(noise(px*.18,pz*.18)-.5));if(d<1)paintAt(n,[34,23,14],sm((1-d)*1.8)*.85)})};
 const rubble=(x,z,r)=>later.push(()=>{const s=k(z);for(let i=0;i<3;i++){const bx=x+jit(r*s),bz=z+jit(r*.6*s);bag(bx,bz,hAt(bx,bz)-1,rnd()*3.14,s*.8)}
   for(let i=0;i<1;i++){const a=rnd()*6.28,l=(5+rnd()*6)*s,cx=x+jit(r*.6*s),cz=z+jit(r*.4*s);log([cx-Math.cos(a)*l,cz-Math.sin(a)*l*.5,hAt(cx,cz)+.5],[cx+Math.cos(a)*l,cz+Math.sin(a)*l*.5,hAt(cx,cz)+(3+rnd()*11)*s],1.4*s,[96,68,42],6)}});
 // a trench: lit sandbag lip towards the enemy, or caved in with its timbers and bags thrown about
 const line=(lvl,pts,o={})=>{const s=state(lvl),{hw=8,depth=12,rows=1,boards=1,front=3,back=3,stakes=1}=o;if(!s)return;
   if(s>0){dug(pts,hw,depth,{front,back,rows,boards,stakes});return}
   const P2=smooth(pts);cut(P2,hw*1.25*WC,depth*.34,{front:1,back:1,bw:11*WB});for(const[i,[x,z]]of along(P2,38).entries()){if(i%2){crater(x+jit(7),z+jit(5),6+rnd()*4)}else{scorch(x,z,15);rubble(x,z,13)}}};
 const bags=(lvl,pts)=>{const s=state(lvl);if(!s)return;const inner=pts.map(([a,b])=>[a-9,b]);if(s>0){cut(inner,5,5,{back:2,bw:7});parapet(pts,0,3,1)}else{cut(inner,6,2,{back:1,bw:8});const m=pts[1];scorch(m[0]-4,m[1],16);rubble(m[0]-4,m[1],17)}};
 const house=(lvl,x,z,sc)=>{const s=state(lvl);if(!s)return;if(s>0){bunker(x,z,sc);return}
   scorch(x,z,34*sc);crater(x-3,z,13*sc);later.push(()=>{const q=k(z)*sc,w=18*q,d=9*q,g=hAt(x+w,z);
     for(let i=0;i<2;i++){const h=g+(2+i*3.9)*q;log([x-w-3*q,z+d,h],[x-w*.2+jit(5),z+d+jit(3),h+jit(3)],1.9*q,[78,52,32]);log([x+w,z-d-2*q,h],[x+w+jit(4),z-d*.1,h+jit(2)],1.9*q,[78,52,32])}
     log([x-w,z-d,g+16*q],[x-w+2,z+d,g+13*q],2*q,[70,48,30]);for(let i=0;i<3;i++){const lx=x-w*.6+i*w*.55;log([lx+jit(6),z-d*.9,g+(8+rnd()*9)*q],[lx+jit(10),z+d*1.2,g+rnd()*3],1.7*q,i%2?[52,38,26]:[92,62,38],6)}});rubble(x,z,26*sc)};
 const gpit=(lvl,x,z,gun)=>{const s=state(lvl);if(!s)return;if(s>0){gunpit(x,z,gun);return}
   const q=k(z),ring=[...Array(13)].map((_,i)=>{const a=i/12*6.283;return[x+Math.cos(a)*5*q,z+Math.sin(a)*3*q]});cut(ring,8,3,{front:2,back:1,bw:8});scorch(x,z,22);
   ringBags(x,z,15.5,1,-1.7,-.2);later.push(()=>{const f=hAt(x,z);log([x-12*q,z+5*q,f+1.5],[x+9*q,z-2*q,f+3],2.1*q,STEEL)});rubble(x,z,17)};
 const fence=(lvl,x,kind,gap=0)=>{const s=state(lvl);if(s>0)wire(x,kind,gap);else if(s<0)wire(x,2,3)};
 const colours=(lvl,x,z)=>{const s=state(lvl);if(s>0)flag(x,z,0);else if(s<0)later.push(()=>{const q=k(z),g=hAt(x,z);log([x,z,g],[x+K*11*q+1,z,g+11*q],.9*q,[62,46,30],5);
   [[36,66,160],[232,226,210],[194,48,40]].forEach((c,i)=>{const x0=x+3+i*6*q,h=()=>hAt(x0,z+8*q)+1.6;face([[x0,z+4*q,h()],[x0+6*q,z+5*q,h()+jit(1)],[x0+6*q,z+13*q,h()],[x0,z+12*q,h()+jit(1)]],c,[x0,z+8*q,-9],{amb:.75})})})};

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
 if(style=='trench'){
   if(state(1))for(const[x,z]of[[152,12],[134,34],[160,56],[138,80],[156,102]])if(L<2&&P<2){crater(x+2,z,10);if(state(1)>0)ringBags(x,z,13,2,-.9,.9);else rubble(x,z,11)}
   if(P>=2&&L<2)for(const[x,z]of[[150,20],[144,62],[152,100]])if(L==1){crater(x+2,z,10);ringBags(x,z,13,2,-.9,.9)}
   if(!ZZ){
   line(2,[[136,0],[158,8],[136,16],[158,24],[136,32],[158,40],[136,48]],{hw:8,depth:11,boards:0});
   line(2,[[136,68],[158,76],[136,84],[158,92],[136,100],[158,108],[136,116]],{hw:8,depth:11,boards:0});
   line(3,[[136,48],[158,58],[136,68]],{hw:9,depth:13});
   line(4,[[56,0],[72,16],[56,32],[72,48],[56,64],[72,80],[56,96],[72,116]],{hw:8.5,depth:13});
   for(const z of[34,86])line(4,[[74,z],[104,z+7],[140,z]],{hw:5.5,depth:10,rows:0,boards:0});
   }else{const p=FRONTS[ZZ],r=zzRear(p);
   line(2,zzClip(p,0,48),{hw:8,depth:11,boards:0});line(2,zzClip(p,68,160),{hw:8,depth:11,boards:0});
   line(3,zzClip(p,48,68),{hw:9,depth:13});
   line(4,r,{hw:8.5,depth:13});
   for(const z of[34,86]){const x0=zzX(r,z),x1=zzX(p,z);line(4,[[x0,z],[(x0+x1)/2,z+9],[x1,z]],{hw:5.5,depth:10,rows:0,boards:0})}}
   if(!ZZ){house(4,104,14,.9);house(4,100,64,1.05)}else{house(4,zzX(FRONTS[ZZ],58)+6,58,.6);house(4,zzX(zzRear(FRONTS[ZZ]),58)+6,58,.6)}
   fence(1,214,0,5);fence(3,254,0,6);fence(4,222,1);fence(4,290,1,5);
   if(L==0&&P==0){for(const[x,z]of[[30,30],[78,62],[52,98],[150,14],[168,58],[138,92],[205,36],[110,40],[190,104]])crater(x,z,8+rnd()*7);timbers(120,26);timbers(98,78);wire(236,2,3)}
   colours(2,...(SITE&&SITE.flag||[ZZ?74:54,ZZ?18:46]))}
 if(style=='bunker'){
   for(const z of[6,44,84])bags(1,[[156,z],[161,z+13],[150,z+26]]);fence(1,214,0,5);
   house(2,122,24,.9);gpit(2,142,66,0);
   line(3,[[80,0],[102,15],[80,30],[102,45],[80,60],[102,75],[80,90],[102,105],[80,118]],{hw:6.5,depth:11});
   house(3,118,62,1.1);gpit(3,160,40,1);gpit(3,152,100,0);fence(3,254,0,6);
   line(4,[[36,0],[52,30],[36,60],[52,90],[36,118]],{hw:6,depth:10});for(const z of[30,88])line(4,[[62,z],[92,z+6],[150,z]],{hw:5,depth:9,rows:0,boards:0});
   house(4,62,14,.9);house(4,62,100,1.05);gpit(4,180,66,1);fence(4,224,1);fence(4,290,1,5);
   if(L==0){timbers(120,22);timbers(146,70);timbers(100,100);if(P==0)for(const[x,z]of[[60,40],[180,26],[176,96],[40,90],[112,58]])crater(x,z,9+rnd()*6)}
   colours(2,...(SITE&&SITE.flag||[54,46]))}
 if(style=='hill'&&SITE&&SITE.domes){
   for(const D of SITE.domes)for(const[r,lvl]of D.rings){if(lvl>P)continue;const n=Math.max(8,Math.round(r*D.rx/11)),pts=[];for(let q=0;q<=n;q++){const a=(-95+q*(235/n))*Math.PI/180,rr=r*(1+(q%2?.035:-.035)),px=D.cx+Math.cos(a)*rr*D.rx,pz=D.cz+Math.sin(a)*rr*D.rz;
       if(pz>=-1&&pz<=150&&!SITE.domes.some(E=>E!==D&&domeD(E,px,pz)<r*.8))pts.push([px,pz])}if(pts.length>2)line(lvl,pts,{hw:5.6,depth:lvl>=2?9:7.5,rows:1,boards:0,front:1,back:0,stakes:0})}
   fence(2,Math.min(330,Math.max(...SITE.domes.map(D=>D.cx+D.rx*.86))),0,7);if(SITE.flag)colours(2,...SITE.flag)}
 else if(style=='hill'){
   for(const[r,lvl]of HILL_RINGS){if(lvl>P)continue;const pts=[],n=Math.max(8,Math.round(r/9));for(let q=0;q<=n;q++){const a=(-78+q*(232/n))*Math.PI/180,rr=r+(q%2?2.5:-2.5);const pz=60+Math.sin(a)*rr/1.45;if(pz>=-1)pts.push([HILL_CX+Math.cos(a)*rr*(Math.cos(a)>0?HILL_SX:1),pz])}
     line(lvl,pts,{hw:5.6,depth:lvl>=2?9:7.5,rows:1,boards:0,front:1,back:0,stakes:0})}
   house(3,92,56,.9);gpit(3,142,28,1);gpit(3,140,92,0);house(4,80,14,.72);house(4,84,102,.76);
   fence(1,226,0,4);fence(2,240,0,7);fence(4,268,0);fence(4,296,1,5);
   colours(2,88,74);
   if(P==0){for(let i=0;i<14;i++)crater(15+rnd()*170,6+rnd()*108,6+rnd()*9);timbers(70,44);timbers(130,80);wire(248,2,3)}
   else if(L<P)for(let i=0;i<(P-L)*4;i++)crater(40+rnd()*190,6+rnd()*108,5+rnd()*6);
   for(let i=0;i<4;i++)crater(10+rnd()*30,8+rnd()*104,2.5+rnd()*3);
   for(const[x,z,h]of[[22,30,20],[40,96,15],[10,78,24]])later.push(()=>{const b=hAt(x,z);log([x,z,b],[x+K*h,z,b+h],2*k(z),[64,44,28],6);log([x+K*h*.6,z,b+h*.6],[x+K*h+7,z,b+h*.85],.9*k(z),[64,44,28],5)});
   for(let i=0;i<10;i++)bush(6+rnd()*(L?40:150),6+rnd()*108,.34+rnd()*.18)}
 // ---- Viet Minh siege works: deep narrow cuts, raw spoil heaped towards the French, branches for cover ----
 const sap=(pts,w=1)=>{const P2=smooth(pts);cut(P2,4.6*w*WC,11.5,{front:1.6*w*(.4+.6*WB),back:2.9*w*(.4+.6*WB),bw:12*w*WB});
   for(const[x,z,nx,nz]of along(P2,38*w)){const s=k(z),side=rnd()<.7?-1:1,d=(4.6*WC+6*WB)*w*s*side;if(rnd()<.6)bush(x+nx*d,z+nz*d,.8*s*w)}
   later.push(()=>{for(const[x,z,nx,nz]of along(P2,24)){const s=k(z),f=hAt(x,z),px=x-nx*4.2*w*WC*s,pz=z-nz*4.2*w*WC*s;log([px,pz,f],[px+K*13*s,pz,f+14.5*s],1.1*s,[150,122,66],5)}})};
 const zig=(x1,z,x0,amp=8)=>{const n=Math.max(3,Math.round((x1-x0)/40));sap([...Array(n+1)].map((_,i)=>[x1+(x0-x1)*i/n,z+(i%2?amp:-amp)*(i&&i<n?1:.3)]))};
 const parallel=(x,z0=0,z1=118)=>{const n=8;sap([...Array(n+1)].map((_,i)=>[x+(i%2?11:-5),z0+(z1-z0)*i/n]),1.15)};
 // a covered stretch: timbers across the trench, earth and branches on top
 const cover=(x,z)=>later.push(()=>{const s=k(z),g=hAt(x,z-13*s);for(let i=-3;i<=3;i++)log([x+i*4*s,z-9*s*WB,g+2*s],[x+i*4*s,z+9*s*WB,g+2*s],2.1*s,[128,92,52],6);
   const n=8,m=6,top=(i,j)=>{const u=i/n*2-1,v=j/m*2-1;return[x+u*13*s,z+v*8*WB*s,g+(3.5+4*Math.max(0,1-u*u)*Math.max(0,1-v*v)+jit(.8))*s]};for(let i=0;i<n;i++)for(let j=0;j<m;j++)face([top(i,j),top(i+1,j),top(i+1,j+1),top(i,j+1)],(i*3+j)%4?[172,122,76]:[198,150,96],[x,z,g],{noise:.1,amb:.55});stamp(x-13*s,x+13*s,z-8*s,z+8*s,g+8*s)});
 const scrape=(x,z)=>{const s=k(z);cut([[x-2*s,z-6*s],[x+1*s,z],[x-2*s,z+6*s]],4.5,6,{front:0,back:1.4,bw:11});if(rnd()<.5)bush(x-9*s,z+jit(4),.7*s)};
 const mortar=(x,z)=>{const s=k(z);gunpit(x,z,0);later.push(()=>{const f=hAt(x,z);log([x+2*s,z,f+1],[x-10*s,z,f+17*s],2.1*s,STEEL);log([x-4*s,z,f+9*s],[x-10*s,z+5*s,f],.6*s,STEEL,5)});bush(x+17*s,z+4*s,s)};
 if(siege==1)[[430,14],[510,34],[455,58],[560,72],[420,92],[505,104],[600,20]].forEach(([x,z])=>scrape(x,z));
 if(siege==2){zig(800,30,440);zig(800,90,465);mound(432,46,14,5);mound(458,106,13,5);[[480,12],[540,58],[500,108]].forEach(([x,z])=>scrape(x,z))}
 if(siege==3){parallel(455);zig(800,28,458);zig(800,92,458);zig(450,44,348);zig(450,96,368);cover(590,28);cover(660,92);mound(520,54,17,7);mound(618,62,15,6);mortar(548,10);mortar(586,58);flag(524,80,1)}
 if(siege==4){parallel(520);parallel(345);zig(800,30,523);zig(800,94,523);for(const[z,x0]of[[24,270],[68,260],[106,286]])zig(516,z,x0);cover(600,30);cover(680,94);cover(430,68);
   mound(566,56,18,8);mound(636,70,17,7);mound(404,44,15,6);mound(440,104,13,5);mortar(596,8);mortar(620,58);mortar(566,110);flag(348,56,1);flag(614,30,1)}
 // old shell holes across no man's land
 for(const[x,z,r]of[[262,82,7],[318,24,6],[372,62,9],[290,108,6],[470,52,5],[700,60,8]])if(!(style=='hill'&&x<340))crater(x,z,r);
 // French rear area, left of the lines: foxholes, then a mortar pit and stores, a trench back, at last a gun
 {const crate=(lvl,x,z)=>{const s=state(lvl);if(!s)return;later.push(()=>{const q=k(z),n=s>0?4:2;for(let i=0;i<n;i++){const bx=x+(i%2)*9*q+(s<0?jit(14):0),bz=z+(i>1?5*q:0)+(s<0?jit(7):0),h=hAt(bx,bz)+(i>2?5*q:0)-.5;box(bx-4*q,bx+4*q,bz-3*q,bz+3*q,h,h+5*q,i%2?[108,104,60]:[146,108,66])}})};
  for(const[x,z]of[[24,86],[50,108]]){const s=state(1);if(!s)continue;crater(x+2,z,10);if(s>0)ringBags(x,z,13,2,-1.2,1.2);else rubble(x,z,11)}
  gpit(2,30,96,0);crate(2,8,74);
  crate(3,58,102);crate(3,10,108);
  gpit(4,26,74,1);crate(4,50,88)}
 if(style!='hill'){line(2,[[-44,132],[-12,116],[20,130],[52,114],[84,128],[style=='trench'&&ZZ?zzX(FRONTS[ZZ],116):104,116]],{hw:7.5,depth:12,boards:0});
   line(3,[[-20,150],[14,142],[46,154],[80,140],[118,152]],{hw:7,depth:11,boards:0})}
 // the longer the fight, the more the ground is torn up and littered
 {const S=fightSites(FT);
  for(const[x,z,r]of S.craters){if(style=='hill'&&x<290)continue;crater(x,z,r);if(r>7)scorch(x,z,r*1.6)}
  for(const[x,z]of S.fires){scorch(x,z,19);later.push(()=>{const q=k(z);for(let i=0;i<4;i++){const a=rnd()*3.14,l=(5+rnd()*6)*q,cx=x+jit(9*q),cz=z+jit(5*q);log([cx-Math.cos(a)*l,cz-Math.sin(a)*l*.5,hAt(cx,cz)+1],[cx+Math.cos(a)*l,cz+Math.sin(a)*l*.5,hAt(cx,cz)+2+rnd()*7*q],1.2*q,[48,34,24],6)}})}
  for(const[x,z,side,a]of S.bodies){scorch(x,z,9);later.push(()=>{const q=k(z),ca=Math.cos(a),sa=Math.sin(a)*.55,uni=side?[128,122,72]:[104,116,112],hel=side?[172,152,98]:[150,158,150],pt=(u,v,h=1.6)=>{const px=x+(u*ca-v*sa)*q,pz=z+(u*sa+v*ca)*q;return[px,pz,hAt(px,pz)+h*q]};
    log(pt(-2,0,2),pt(4,0,2.2),2.2*q,uni,7);log(pt(-2,.8),pt(-8,2.8),1.1*q,uni.map(v=>v*.8),5);log(pt(-2,-.8),pt(-8,-1.6),1.1*q,uni.map(v=>v*.8),5);log(pt(3,1.5),pt(6,5,1),.8*q,uni,5);
    log(pt(4.8,0,2),pt(7,0,2),1.5*q,[196,148,108],6);log(pt(7.4,.3,1.8),pt(8.6,.3,1.8),2.1*q,hel,8);log(pt(-3,5,.8),pt(7,6,.8),.5*q,[52,40,30],4)})}}
 if(SITE&&SITE.marks)SITE.marks(api);
 later.forEach(f=>f());
 // ---- shade the ground: sun, cast shadows, darkness down in the cuts ----
 const sx=new Float32Array(N),sy=new Float32Array(N),sd=new Float32Array(N),col=new Float32Array(N*4),step=2.6,dhx=SUN[0]/Math.hypot(SUN[0],SUN[1])*step,dhz=SUN[1]/Math.hypot(SUN[0],SUN[1])*step,rise=SUN[2]/Math.hypot(SUN[0],SUN[1])*step;
 const sf=new Float32Array(NX);for(let i=0;i<NX;i++)sf[i]=surf(GX0+i*G);
 for(let j=0;j<NZ;j++){const z=GZ0+j*G;for(let i=0;i<NX;i++){const n=j*NX+i,x=GX0+i*G,h=H[n];
   sx[n]=(x-K*h-X0)*S;sy[n]=(sf[i]+z-h-Y0)*S;sd[n]=K*x+.9*z+h;
   const gx=(H[n+(i<NX-1?1:0)]-H[n-(i>0?1:0)])/(2*G),gz=(H[n+(j<NZ-1?NX:0)]-H[n-(j>0?NX:0)])/(2*G),nl=Math.hypot(gx,gz,1),diff=Math.max(0,(-gx*SUN[0]-gz*SUN[1]+SUN[2])/nl);
   let shade=0;for(let s=1;s<=11;s++){const px=x+dhx*s,pz=z+dhz*s,a=Math.round((px-GX0)/G),b=Math.round((pz-GZ0)/G);if(a<0||b<0||a>=NX||b>=NZ)break;const m=b*NX+a,top=H[m]>C[m]?H[m]:C[m];if(top-(h+rise*s)>.6){shade=1;break}}
   const flat=SUN[2];let lit=(.5+.62*diff/flat*.72)*(1-.42*AO[n])*(1+(noise(x*.5,z*.5)-.5)*.09);if(shade)lit*=.66;
   const a=A[n],o=n*4;if(a>.02){const dim=1-a;col[o]=R[n]*lit;col[o+1]=Gc[n]*lit;col[o+2]=B[n]*lit;col[o+3]=Math.min(1,a+(shade?.2*dim:0))}else{col[o]=22;col[o+1]=11;col[o+2]=3;col[o+3]=shade?.36:0}}}
 // ---- one z-buffer for ground and solids ----
 const cv=document.createElement('canvas');cv.width=CW;cv.height=CH;const g=cv.getContext('2d'),img=g.createImageData(CW,CH),px=img.data,zb=new Float32Array(CW*CH).fill(-1e9);
 const tri=(ax,ay,ad,bx,by,bd,cx,cy,cd,c,ia,ib,ic)=>{let area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);if(!area)return;const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(CW-1,Math.ceil(Math.max(ax,bx,cx))),y0=Math.max(0,Math.floor(Math.min(ay,by,cy))),y1=Math.min(CH-1,Math.ceil(Math.max(ay,by,cy)));
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const qx=x+.5,qy=y+.5,wa=((bx-qx)*(cy-qy)-(by-qy)*(cx-qx))/area,wb=((cx-qx)*(ay-qy)-(cy-qy)*(ax-qx))/area,wc=1-wa-wb;if(wa<-.002||wb<-.002||wc<-.002)continue;
     const d=wa*ad+wb*bd+wc*cd,p=y*CW+x;if(d<=zb[p])continue;zb[p]=d;const o=p*4;
     if(ia<0){px[o]=c[0];px[o+1]=c[1];px[o+2]=c[2];px[o+3]=255}else{px[o]=wa*col[ia]+wb*col[ib]+wc*col[ic];px[o+1]=wa*col[ia+1]+wb*col[ib+1]+wc*col[ic+1];px[o+2]=wa*col[ia+2]+wb*col[ib+2]+wc*col[ic+2];px[o+3]=255*(wa*col[ia+3]+wb*col[ib+3]+wc*col[ic+3])}}};
 for(let j=0;j<NZ-1;j++)for(let i=0;i<NX-1;i++){const a=j*NX+i,b=a+1,c=a+NX+1,d=a+NX;tri(sx[a],sy[a],sd[a],sx[b],sy[b],sd[b],sx[c],sy[c],sd[c],0,a*4,b*4,c*4);tri(sx[a],sy[a],sd[a],sx[c],sy[c],sd[c],sx[d],sy[d],sd[d],0,a*4,c*4,d*4)}
 const proj=([x,z,h])=>[(x-K*h-X0)*S,(surf(x)+z-h-Y0)*S,K*x+.9*z+h];
 for(const f of faces){const p=f.q.map(proj);for(let i=1;i<p.length-1;i++)tri(...p[0],...p[i],...p[i+1],f.c,-1)}
 g.putImageData(img,0,0);
 // ---- wire and flags, hidden where the ground or a solid is in front ----
 g.strokeStyle='#2b241a';g.lineWidth=.65*S;g.beginPath();
 for(const[a,b]of lines){const p=proj(a),q=proj(b),n=Math.max(1,Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/5));let on=false;for(let i=0;i<=n;i++){const t=i/n,x=p[0]+(q[0]-p[0])*t,y=p[1]+(q[1]-p[1])*t,d=p[2]+(q[2]-p[2])*t,see=d>=zb[(y|0)*CW+(x|0)]-2.5;if(see&&on)g.lineTo(x,y);else if(see)g.moveTo(x,y);on=see}}g.stroke();
 for(const{x,z,h,s,red}of flags){const[fx,fy]=proj([x+K*36*s,z,h]);g.save();g.translate(fx,fy);g.scale(s*S,s*S);const wave=t=>Math.sin(t*5.2)*1.6,poly=(u0,u1,c)=>{g.beginPath();for(let u=u0;u<=u1+.01;u+=.1)g.lineTo(u*19,wave(u));for(let u=u1;u>=u0-.01;u-=.1)g.lineTo(u*19,12+wave(u));g.fillStyle=c;g.fill()};
   if(red){poly(0,1,'#c02a1e');g.fillStyle='#f2cf3a';g.beginPath();for(let i=0;i<10;i++){const a=i*.628-1.57,r=i%2?1.7:4;g.lineTo(9+Math.cos(a)*r,6.6+Math.sin(a)*r)}g.fill()}else{poly(0,.34,'#2242a0');poly(.34,.67,'#e8e2d2');poly(.67,1,'#c23028')}g.restore()}
 TERRAIN={h:(x,z)=>{const fx=(x-GX0)/G,fz=(z-GZ0)/G,i=Math.floor(fx),j=Math.floor(fz);if(i<0||j<0||i>=NX-1||j>=NZ-1)return 0;const u=fx-i,v=fz-j,a=j*NX+i;return(H[a]*(1-u)+H[a+1]*u)*(1-v)+(H[a+NX]*(1-u)+H[a+NX+1]*u)*v}};
 const url=cv.toDataURL();console.debug('works3d ms',performance.now()-t0|0);
 return`<image href="${url}" x="${X0}" y="${Y0}" width="${WW}" height="${HH}" preserveAspectRatio="none"/>`}
// the French line: u runs along it, off is the distance from it towards the enemy; returns [ground x, depth]
const frontLine=dir=>(u,off)=>dir=='rl'?[150+off,u*116]:dir=='toward'?[u*800,94-off*.45]:[u*800,8+off*.45];
// the ground as a surface seen from above and in front: the ridge is its far edge, everything else lies on it at a depth z
function ground3d(gr,works=3,style='trench',siege=2,peak=0,tw=0,zz=0,ft=0){
 const J=i=>jit[((i%80)+80)%80],R=(i,s)=>{const v=Math.sin(i*127.1+s*311.7)*43758.5453;return v-Math.floor(v)},items=[],k=z=>.72+z/120;
 const line=(o,a=1)=>{let d='';for(let w=0;w<=1600;w+=4)d+=(w?'L':'M')+w+' '+(surf(w)+o+a*Math.sin(w*TW*9+o)).toFixed(1);return d};
 const at=(w,z,body)=>items.push({z,s:[0,800].map(o=>`<g transform="translate(${(w+o).toFixed(1)} ${(surf(w)+z).toFixed(1)}) scale(${k(z).toFixed(2)})">${body}</g>`).join('')});
 // stones and clods, each with its own little shadow
 for(let i=0;i<520;i++){const w=R(i,1)*800,z=2+R(i,2)*125,r=.5+R(i,3)*R(i,4)*2.2;at(w,z,`<ellipse cx="${r*.5}" cy="${r*.35}" rx="${r*1.5}" ry="${r*.55}" fill="#2c1b0f" opacity=".45"/><ellipse rx="${r*1.25}" ry="${r*.7}" fill="${['#9a6f46','#73492c','#b08a5c','#5e3b24'][i%4]}"/>`)}
 // tufts of grass where nothing has hit yet
 for(let i=0;i<[60,100,170,170,150][works];i++){const w=R(i,5)*800,z=1+R(i,6)*120,h=2+R(i,7)*3.4;at(w,z,`<path d="M-2 0l.4 ${-h*.8}M0 0l.3 ${-h}M2 0l-.3 ${-h*.7}M-1 0l-1 ${-h*.6}" stroke="${['#6d6f30','#8d803c','#545a28'][i%3]}" stroke-width=".8" fill="none"/>`)}
 // old shell holes, flattened by the angle of view
 for(const [w,z,r] of[[60,82,9],[212,29,7],[330,99,11],[470,46,6],[566,87,8],[705,17,9],[640,60,10],[300,66,7]])at(w,z,`<ellipse rx="${r*1.25}" ry="${r*.42}" fill="#a57a50" opacity=".75"/><ellipse cy="-.3" rx="${r}" ry="${r*.3}" fill="#2a1a0e"/><path d="M${-r} 0Q0 ${r*.5} ${r} 0" stroke="#5a3a22" stroke-width="1.2" fill="none"/>`);
 items.push({z:999,s:works3d(works,style,siege,surf,Math.max(works,peak),tw,zz,ft)});
 for(const [w,z,h,l] of[[88,65,19,-2],[300,7,13,2],[438,101,22,1],[612,26,15,-1],[772,84,17,2]])at(w,z,`<ellipse cx="6" cy="1.4" rx="9" ry="1.8" fill="#1d1209" opacity=".4"/><path d="M-2.4 1L${-1.4+l*.3} ${-h*.7}L${-2+l} ${-h}L${l*.6} ${-h*.78}L${1+l} ${-h*.92}L${1.6+l*.4} ${-h*.6}L2.6 1Z" fill="#2b1d12"/><path d="M-1 0L${-.6+l*.3} ${-h*.66}" stroke="#7a5a39" stroke-width=".7"/>`);
 items.sort((a,b)=>a.z-b.z);
 gr.innerHTML=`<svg viewBox="0 0 1600 240" width="1600" height="240" style="overflow:hidden"><defs><linearGradient id="g3d" gradientUnits="userSpaceOnUse" x1="0" y1="86" x2="0" y2="222"><stop offset="0" stop-color="#a97e50"/><stop offset=".3" stop-color="#8b5d38"/><stop offset=".75" stop-color="#6c4429"/><stop offset="1" stop-color="#4a2e1c"/></linearGradient></defs><path d="${line(0,0)}L1600 240L0 240Z" fill="url(#g3d)"/><path d="${line(7,1.6)}" stroke="#c09464" stroke-width="3.5" fill="none" opacity=".22"/><path d="${line(19,2.4)}" stroke="#4b2e1a" stroke-width="5" fill="none" opacity=".18"/><path d="${line(31,2)}" stroke="#b08456" stroke-width="3" fill="none" opacity=".16"/><path d="${line(.3,0)}" stroke="#d3a572" stroke-width="1.2" fill="none"/>${items.map(i=>i.s).join('')}</svg>`;
}

// ---- rounds and bombs as things in space: smaller when far, larger when near, lighting or shading the ground ----
const depthS=z=>Math.max(.4,.72+z/120);
// A and B are [screen x, screen y, size, ground depth] of the two ends; u runs evenly through space, not across the screen
const along3=(A,B,u)=>{const s0=A[2],s1=B[2],l=u*s0/Math.max(.2,(1-u)*s1+u*s0);
  return{x:A[0]+(B[0]-A[0])*l,y:A[1]+(B[1]-A[1])*l,s:1/Math.max(.35,(1-u)/s0+u/s1),z:A[3]+(B[3]-A[3])*u}};
function tracer3(c,A,B,a,b,w,glow,core,gs){if(b<=a)return;const p=along3(A,B,a),q=along3(A,B,b),dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy)||1,nx=-dy/d,ny=dx/d;
  // its light on the ground, straight below the head, stronger the lower it flies
  const gy=surf(q.x+gs)+Math.min(150,Math.max(0,q.z)),up=gy-q.y;if(up>-6&&up<70){const al=.34*(1-Math.max(0,up)/70);c.fillStyle=`rgba(${glow},${al})`;c.beginPath();c.ellipse(q.x,gy,9*q.s*w,2.6*q.s*w,0,0,7);c.fill()}
  const quad=(k,style)=>{const h0=w*k*p.s*.25,h1=w*k*q.s*.5;c.fillStyle=style;c.beginPath();c.moveTo(p.x+nx*h0,p.y+ny*h0);c.lineTo(q.x+nx*h1,q.y+ny*h1);c.arc(q.x,q.y,h1,Math.atan2(ny,nx),Math.atan2(-ny,-nx),true);c.lineTo(p.x-nx*h0,p.y-ny*h0);c.fill()};
  const gr=c.createLinearGradient(p.x,p.y,q.x,q.y);gr.addColorStop(0,`rgba(${glow},0)`);gr.addColorStop(.6,`rgba(${glow},.75)`);gr.addColorStop(1,`rgba(${core},1)`);
  quad(3,`rgba(${glow},.18)`);quad(1,gr);c.fillStyle=`rgba(${core},.95)`;c.beginPath();c.arc(q.x,q.y,w*q.s*.55,0,7);c.fill()}
// A bomb as a solid: its axis in space is (ax along, ad towards the viewer, ah up)
function bomb3(c,x,y,s,ax,ad,ah,spin){const l=Math.hypot(ax,ad,ah)||1,n=[ax/l,ad/l,ah/l];
  const side=Math.hypot(n[0],n[1])>.05?[-n[1],n[0],0]:[1,0,0],sl=Math.hypot(...side),e1=side.map(v=>v/sl),e2=[n[1]*e1[2]-n[2]*e1[1],n[2]*e1[0]-n[0]*e1[2],n[0]*e1[1]-n[1]*e1[0]];
  const P=(t,r=0,a=0)=>{const v=[0,1,2].map(i=>n[i]*t+(e1[i]*Math.cos(a)+e2[i]*Math.sin(a))*r);return[x+v[0]*s,y+(v[1]*.45-v[2])*s,v[1]]};
  const fins=[0,1,2,3].map(i=>{const a=spin+i*1.5708,q=[P(-3.4,.9,a),P(-6.8,3.2,a),P(-5.2,3.3,a)];return{q,d:(q[0][2]+q[1][2]+q[2][2])/3,i}}),mid=P(-5)[2];
  const fin=f=>{c.fillStyle=f.i%2?'#2c3016':'#454b27';c.strokeStyle='#14160a';c.lineWidth=.35*s;c.beginPath();f.q.forEach((q,i)=>c[i?'lineTo':'moveTo'](q[0],q[1]));c.closePath();c.fill();c.stroke()};
  fins.filter(f=>f.d<mid).forEach(fin);
  const R=[[-5.2,.8],[-4,1.2],[-2.8,1.7],[-1.6,2.1],[-.4,2.4],[.8,2.45],[2,2.35],[3.2,2.05],[4.4,1.55],[5.4,.85]];
  const ball=[];for(let i=0;i<R.length-1;i++)for(const f of[0,.5]){const t=R[i][0]+(R[i+1][0]-R[i][0])*f,r=R[i][1]+(R[i+1][1]-R[i][1])*f,q=P(t);ball.push({q,r:r*s,t})}
  ball.sort((a,b)=>a.q[2]-b.q[2]);
  for(const b of ball){c.fillStyle='#12140a';c.beginPath();c.arc(b.q[0],b.q[1],b.r+.35*s,0,7);c.fill()}
  for(const b of ball){const band=b.t>2.2&&b.t<3.4;c.fillStyle=band?'#c7a63e':'#3f4526';c.beginPath();c.arc(b.q[0],b.q[1],b.r,0,7);c.fill();
    c.fillStyle=band?'#f0d779':'#79804c';c.beginPath();c.arc(b.q[0]-b.r*.22,b.q[1]-b.r*.34,b.r*.45,0,7);c.fill()}
  fins.filter(f=>f.d>=mid).forEach(fin)}

// ---- the fifteen positions: one look each, from what is known of the ground ----
let SITE=null;
const dome=(cx,cz,rx,rz,h,rings=[[.78,1],[.54,2],[.3,4]])=>({cx,cz,rx,rz,h,rings});
const domeD=(D,x,z)=>Math.hypot((x-D.cx)/D.rx,(z-D.cz)/D.rz);
const domeH=(x,z)=>{let best=0;for(const D of SITE.domes){const d=domeD(D,x,z);if(d>=1)continue;const s=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
  let h=D.h*.62*s((1-d)/.75);for(const[r]of D.rings)h+=D.h*.38/D.rings.length*s((r-.02-d)/.09);best=Math.max(best,h)}return best};
const F=1;
const SITES={
 gabrielle:{name:'Gabrielle',note:'One long hill in the north, the best-built position. Algerian riflemen, two belts of wire.',style:'hill',flag:[96,50],
  domes:[dome(70,60,330,80,36,[[.82,1],[.6,2],[.34,3]])],
  marks:a=>{a.wire(268,1);a.wire(322,1,5);a.wire(348,0,4);a.bunker(120,48,.7);a.bunker(196,70,.62);a.gun(60,92)}},
 annemarie:{name:'Anne-Marie',note:'A low rise held by the 3rd Tai Battalion: bamboo palisade and stilt huts, lightly dug.',style:'hill',flag:[70,44],
  domes:[dome(80,56,250,90,18,[[.8,1],[.5,3]])],
  marks:a=>{a.hut(52,30,1);a.hut(128,86,.9);a.hut(40,92,.85);a.palisade(236,4,116);a.wire(282,0,4)}},
 beatrice:{name:'Béatrice',note:'Three knolls in a triangle, held by the 3/13 Foreign Legion. Log blockhouses on each.',style:'hill',flag:[52,78],
  domes:[dome(62,88,150,52,34),dome(196,36,120,44,26),dome(20,18,120,44,28)],
  marks:a=>{a.bunker(60,88,.9);a.bunker(184,36,.75);a.bunker(30,20,.62);a.wire(300,1,5);a.wire(332,0,4)}},
 huguette:{name:'Huguette 6',note:'Flat ground at the north end of the airstrip, cut off by trenches. Wire on every side, a wrecked Dakota.',style:'trench',flag:[64,40],
  ground:a=>a.airstrip(-45,900,2,34),
  marks:a=>{a.dakota(286,17);a.wire(196,1);a.wire(306,1,5);for(const[x,z]of[[236,26],[352,14],[420,28],[196,10]])a.crater(x,z,9)}},
 huguette1:{name:'Huguette 1',note:'Beside the airstrip with the drop zone behind: collapsed parachutes and the knocked-out tank Mulhouse.',style:'trench',flag:[70,52],
  ground:a=>a.airstrip(-45,900,2,26),
  marks:a=>{a.tank(232,40);for(const[x,z,c]of[[40,24,0],[96,12,1],[182,20,2],[262,14,0],[340,22,1],[60,64,2]])a.chute(x,z,c);for(const[x,z]of[[48,30],[190,26],[268,20]])a.stores(x,z)}},
 dominique:{name:'Dominique 2',note:'The highest hill on the east bank, bare and steep. 3/3 Algerian Tirailleurs.',style:'hill',flag:[104,72],
  domes:[dome(44,60,286,82,58,[[.8,1],[.56,2],[.3,3]])],
  marks:a=>{a.bunker(56,54,.8);a.gun(108,86);a.wire(284,0,4);a.wire(316,1,5)}},
 dominique1:{name:'Dominique 1',note:'A lower twin of Dominique 2, joined to it by a saddle, overlooking the airstrip.',style:'hill',flag:[110,58],
  domes:[dome(120,66,200,66,38),dome(0,30,150,52,30,[[.6,2]])],
  marks:a=>{a.bunker(128,62,.7);a.wire(316,0,4);for(const[x,z]of[[60,92],[206,40],[250,90]])a.crater(x,z,9)}},
 dominique3:{name:'Dominique 3',note:'Low ground above the Nam Yum river. Legion mortars, and 105 guns firing with barrels levelled.',style:'bunker',flag:[54,46],
  ground:a=>a.river([[-45,30],[90,16],[230,12],[420,26],[620,8],[900,20]],13),
  marks:a=>{a.gun(196,58);a.gun(214,96);a.mortar(96,50);a.mortar(78,92);a.stores(132,84);a.stores(60,66)}},
 eliane1:{name:'Éliane 1',note:'A bare hill fought over for three weeks and changing hands. No cover left, shell holes everywhere.',style:'hill',flag:[80,54],bare:1,
  domes:[dome(84,60,236,70,42,[[.76,1],[.48,2]])],
  marks:a=>{for(let i=0;i<34;i++)a.crater(-10+a.r(i,1)*330,8+a.r(i,2)*104,4+a.r(i,3)*8);for(const[x,z]of[[50,40],[150,80],[96,96],[210,46],[20,70]])a.stump(x,z);a.wire(296,2,3)}},
 eliane:{name:'Éliane 2 (A1)',note:'The Governor’s house ruin and its cellar on top, a knocked-out tank, and the crater from the 6 May mine.',style:'hill',flag:[96,72],
  domes:[dome(84,62,250,82,46,[[.82,1],[.6,2],[.38,4]])],
  marks:a=>{a.ruin(128,42);a.mineCrater(184,84,23);a.tank(244,42);a.wire(302,1,5);a.wire(328,2,3)}},
 eliane4:{name:'Éliane 4',note:'The last ground east of the river, a broad low hill where the paratroop command ran the fight.',style:'hill',flag:[62,60],
  domes:[dome(66,58,270,88,24,[[.8,1],[.5,2]])],
  marks:a=>{a.hq(112,56,.75);a.mast(168,46);a.mortar(150,92);a.stores(40,90);a.stores(190,38);a.wire(276,0,5)}},
 claudine5:{name:'Claudine 5',note:'The west face of the main position, held by the 1/13 Legion throughout: dense flat trenches and blockhouses.',style:'trench',flag:[58,50],
  marks:a=>{a.bunker(62,22,.8);a.bunker(48,80,.9);a.bunker(112,104,.7);a.gun(92,58);a.wire(200,1);a.wire(262,1,5);a.stores(34,48);a.stores(98,32)}},
 claudine:{name:'Claudine 1 (command post)',note:'De Castries’ arched command bunker, the underground hospital, the guns and the last tanks.',style:'bunker',flag:[118,40],
  marks:a=>{a.hq(72,26,1.15);a.hq(58,82,.95);a.cross(216,58);a.gun(196,22);a.gun(214,104);a.tank(182,86,1);a.mast(140,14)}},
 isabelle5:{name:'Isabelle 5',note:'Outer works east of the river, Algerian Tirailleurs and Tai partisans, cut off from late March.',style:'bunker',flag:[96,56],
  ground:a=>a.river([[30,-4],[6,30],[-8,66],[-40,120]],17),
  marks:a=>{a.hut(70,24,.85);a.hut(84,100,.8);a.palisade(212,30,96);a.stores(130,44);a.wire(284,0,4)}},
 isabelle:{name:'Isabelle 1',note:'The isolated southern base: 105mm gun pits, a reserve airstrip and the river. Colonel Lalande’s legionnaires.',style:'bunker',flag:[110,48],
  ground:a=>{a.airstrip(-45,900,2,22);a.river([[-45,44],[60,32],[190,40],[330,30],[520,38],[900,30]],9)},
  marks:a=>{a.gun(184,42);a.gun(204,76);a.gun(172,108);a.gun(92,86);a.stores(130,56);a.stores(70,40);a.hq(98,30,.7);a.wire(262,1,5)}},
};
