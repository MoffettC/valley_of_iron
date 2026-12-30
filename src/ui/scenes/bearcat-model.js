// The F8F Bearcat as a small 3D model, painted pixel by pixel. x forward, y up, z toward the viewer.
// Plane attitudes are prepared once (quantised) and cached, so playing the scene costs almost nothing per frame.
const V={base:[36,48,76],under:[52,60,80],chin:[52,60,80],nose:[154,42,30],tail:[28,36,62],line:.56,grain:.2,wear:0,soot:0,cel:0,gloss:.28,pow:16,rim:.35,edge:.5,amb:1,mark:.8,grit:1};
export const YAW=-20*Math.PI/180, ELEV=11*Math.PI/180, MS=.5;
function view(v,p,roll){v=[v[0]*.84,v[1]*1.07,v[2]*1.03];let [X,Y,Z]=v;let c=Math.cos(roll),s_=Math.sin(roll);[Y,Z]=[Y*c-Z*s_,Y*s_+Z*c];c=Math.cos(-p);s_=Math.sin(-p);[X,Y]=[X*c-Y*s_,X*s_+Y*c];c=Math.cos(YAW);s_=Math.sin(YAW);[X,Z]=[X*c+Z*s_,-X*s_+Z*c];c=Math.cos(ELEV);s_=Math.sin(ELEV);[Y,Z]=[Y*c-Z*s_,Y*s_+Z*c];return[X,Y,Z]}
export const proj=(st,v)=>{const q=view(v,st.p,st.roll);return[st.x+q[0]*MS,st.y-q[1]*MS]};
export const nose=st=>{const a=view([1,0,0],st.p,st.roll);return Math.atan2(-a[1],a[0])}; // on-screen angle of the guns
const MESH=[]; // triangles: {p:[3 points],n:[3 normals],part}
function loft(part,rings,closed=true){const R=rings.length,N=rings[0].length,NR=rings.map(r=>r.map(()=>[0,0,0])),tris=[];
 for(let k=0;k<R-1;k++)for(let i=0;i<(closed?N:N-1);i++){const j=(i+1)%N;tris.push([[k,i],[k,j],[k+1,j]],[[k,i],[k+1,j],[k+1,i]])}
 for(const t of tris){const [a,b,c]=t.map(([k,i])=>rings[k][i]),u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];let n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];const l=Math.hypot(...n);if(l<1e-6)continue;t.n=n}
 // smooth normals, oriented away from the section centre
 for(let k=0;k<R;k++){const cen=[0,1,2].map(d=>rings[k].reduce((a,p)=>a+p[d],0)/N);for(let i=0;i<N;i++){const p=rings[k][i];let n=[0,0,0];for(const t of tris)if(t.n&&t.some(([a,b])=>a==k&&b==i)){const s=(t.n[0]*(p[0]-cen[0])*.05+t.n[1]*(p[1]-cen[1])+t.n[2]*(p[2]-cen[2]))<0?-1:1;for(let d=0;d<3;d++)n[d]+=s*t.n[d]}const l=Math.hypot(...n)||1;NR[k][i]=n.map(v=>v/l)}}
 for(const t of tris)if(t.n)MESH.push({p:t.map(([k,i])=>rings[k][i]),n:t.map(([k,i])=>NR[k][i]),part})}
const interp=(T,x)=>{for(let i=1;i<T.length;i++)if((x-T[i][0])*(x-T[i-1][0])<=0){const a=T[i-1],b=T[i],u=(x-a[0])/(b[0]-a[0]||1);return a.map((v,d)=>v+(b[d]-v)*u)}return T[T.length-1]};
const ell=(x,ry,rz,yc,N=28)=>[...Array(N)].map((_,i)=>{const a=i/N*6.2832;return[x,yc+Math.sin(a)*ry,Math.cos(a)*rz]});
// fuselage: deep round cowl tapering to a slim tail
loft('fus',[[49,9,9,0],[47,10.4,10.2,0],[42,11.2,10.6,0],[33,11.4,10.2,0],[20,10.8,9,0],[6,10.2,8,.1],[-10,8.6,6.4,.5],[-25,6.6,4.6,1],[-38,4.6,2.8,1.7],[-48,2.8,1.4,2.4],[-52,.6,.4,2.8]].map(([x,a,b,c])=>ell(x,a,b,c)));
loft('face',[ell(49,9,9,0),ell(48.2,6,6,0),ell(48.6,3,3,0)]);
loft('spin',[[48,3.4],[52,3.1],[54.5,2.2],[55.6,.3]].map(([x,r])=>ell(x,r,r,0,14)));
// bubble canopy
loft('canopy',[[18,9.8,.6,3],[13,9.6,4,4],[6,9.2,7.4,4.6],[-1,9,7.6,4.6],[-8,8.6,6,4],[-15,7.6,3.4,2.8],[-21,6.4,.8,1.4]].map(([x,y,h,w])=>[...Array(13)].map((_,i)=>{const a=i/12*3.1416;return[x,y+Math.sin(a)*h,Math.cos(a)*w]})),false);
// flying surfaces: airfoil sections, rounded tips
function foil(part,secs,up){const U=[0,.04,.12,.25,.45,.68,.86,1];loft(part,secs.map(([s,le,te,h,t])=>{const top=U.map(u=>[u,t*Math.sqrt(u)*(1-u)*2.4]),bot=U.slice(1,-1).reverse().map(u=>[u,-t*Math.sqrt(u)*(1-u)*1.1]);return top.concat(bot).map(([u,o])=>up(le+(te-le)*u,h,s,o))}))}
for(const sd of[1,-1])foil('wing',[[4,22,-15,-6,3],[9,21,-16,-5.8,3],[20,18,-15.5,-5,2.6],[32,15,-14,-4.2,2.1],[43,12,-12.5,-3.4,1.6],[50,9,-11,-2.9,1.1],[53.5,6,-9,-2.7,.6],[55,1,-5,-2.6,.1]],(x,y,s,o)=>[x,y+o,s*sd]);
for(const sd of[1,-1])foil('tail',[[1,-32,-48,2,1.2],[10,-35,-47.5,2.3,1],[17,-38,-46.5,2.5,.7],[20.5,-41,-45,2.6,.3],[21.5,-42.8,-43.6,2.6,.05]],(x,y,s,o)=>[x,y+o,s*sd]);
foil('fin',[[3,-19,-52,0,1.3],[8,-28,-52,0,1.1],[15,-34,-51,0,1],[22,-38,-49.5,0,.8],[26,-41,-48,0,.5],[28,-44,-46.5,0,.1]],(x,h,s,o)=>[x,s,o]);
// exhaust stubs, antenna mast, gun barrels
for(const sd of[1,-1]){for(let i=0;i<4;i++)loft('pipe',[[31-i*3.1,-1.8],[28.6-i*3.1,-2.4]].map(([x,y])=>ell(x,1.3,1.3,y+.6,8).map(p=>[p[0],p[1],p[2]+sd*10.2])));
 for(const z of[23,28])loft('pipe',[[19,0],[14,0]].map(([x])=>ell(x+1,.55,.55,-5,6).map(p=>[p[0],p[1],p[2]+sd*z])))}
loft('pipe',[ell(0,.45,.45,0,5),ell(0,.3,.3,0,5)].map((r,k)=>r.map(p=>[-14-k*3+p[1],9+k*11,p[2]])));
const h2=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return(h2(i,j)*(1-a)+h2(i+1,j)*a)*(1-b)+(h2(i,j+1)*(1-a)+h2(i+1,j+1)*a)*b};
const nr=(v,t,w=.34)=>Math.abs(v-t)<w;
const RND=[[36,[190,40,32]],[21,[228,224,210]],[7.6,[34,66,150]]];
function albedo(part,x,y,z,n){let c,g=V.gloss;const az=Math.abs(z);
 if(part=='spin')return[[96,100,106],.6];if(part=='face'){const r=Math.hypot(y,z),a=Math.atan2(y,z);if(r>8.3)return[V.base,.4];if(r<4.2)return[[58,60,64],.3];return[Math.sin(a*9)>.1?[104,98,88]:[22,20,18],.15]} // open cowl, radial cylindersif(part=='pipe')return[y<0&&x>15&&az<14?[188,182,164]:[46,38,30],.3];
 if(part=='canopy'){const fr=nr(x,11,.55)||nr(x,-4,.55)||y<10.1||nr(z,0,.3);return fr?[[52,54,38],.1]:[[84+(y-9)*9,112+(y-9)*9,122+(y-9)*9],1.3]}
 c=(n[1]<-.35)?V.under:V.base;
 let line=false,d=null,lift=0;
 if(part=='fus'){if(x>46.5){c=c.map(v=>v*1.25+14);g=.5}else if(x>14&&y<-.4-Math.max(0,37-x)*.3){c=V.chin;lift=V.chin===V.base?0:.62}
  line=nr(x,41.5,.45)||nr(x,33,.3)||nr(x,19,.3)||nr(x,4,.3)||nr(x,-12,.3)||nr(x,-27,.3)||nr(x,-40,.3)||(nr(y,2.6,.28)&&x<33&&x>-40);
  if(az>2){const r=(x+13)*(x+13)+(y-.4)*(y-.4);for(const[q,col]of RND)if(r<q*.85)d=col}
  if(V.soot&&y<0&&y>-7&&x<19&&x>-18&&az>3){const s=V.soot*Math.max(0,1-(19-x)/36)*(.45+.55*vn(x*.25,y*1.3));c=c.map((v,i)=>v+([30,24,18][i]-v)*s*.75)}}
 if(part=='wing'){line=(nr(x,-7-(az<20?1:0),.3)&&az>12)||nr(az,18,.3)||nr(az,33,.3)||nr(az,44,.25)||nr(x,8-az*.12,.25);
  if(n[1]>0){const r=(x-1)*(x-1)+(az-38)*(az-38);for(const[q,col]of RND)if(r<q*1.05)d=col}}
 if(part=='tail')line=nr(x,-43.5,.3);
 if(part=='fin'){line=nr(x,-44.5,.3);if(x<-45.5)c=V.tail;if(x<-40&&x>-44.5&&y>13&&y<18)d=x>-41.5?RND[2][1]:x>-43?RND[1][1]:RND[0][1]}
 if(d)c=d.map((v,i)=>v*V.mark+c[i]*(1-V.mark));
 const nz=vn(x*.22+z*.05,y*.3+z*.22)-.5,fine=vn(x*1.1+y,z*1.1+y*.7)-.5,k=1+nz*V.grain+fine*V.grain*.9;c=c.map(v=>v*k);
 if(V.wear){const chip=vn(x*.9+3,z*.9+y*.9);if(chip>.77&&(part=='wing'&&x>3+(az<30?5:-4)||part=='fus'&&x>30&&x<44||nr(x,33,1.4)||nr(x,4,1)))c=c.map((v,i)=>v+([168,166,152][i]-v)*.6*V.wear);
  const st=vn(y*1.4+z*1.4,x*.07);if(st>.62&&x<8&&part!='tail')c=c.map(v=>v*(1-(st-.62)*.8*V.wear))}
 if(V.grit){const G=V.grit,mix=(col,a)=>{a=Math.min(1,Math.max(0,a));c=c.map((v,i)=>v+(col[i]-v)*a)},q=y+z*.8;
  const fade=vn(x*.085+5,q*.12)*.7+vn(x*.3,q*.34+9)*.3;mix([106,118,134],(fade-.46)*1.7*G); // sun-bleached paint
  const oil=vn(q*1.15+2,x*.055);if(x<26)mix([12,12,14],(oil-.56)*1.8*G); // streaks along the airflow
  if(part=='fus'&&x<30&&x>-34&&y>-8&&y<2.5&&az>2)mix([14,11,9],G*(1-(30-x)/70)*(.35+vn(x*.3,y*1.1)*.75)*.8); // exhaust soot
  if(part=='wing'&&x<6&&(Math.abs(az-23)<3||Math.abs(az-28)<2.4))mix([12,10,9],.55*G*vn(x*.2,az*1.4)+.15); // gun soot
  if((part=='fus'&&y<-2)||(part=='wing'&&n[1]<0))mix([128,100,66],(vn(x*.16+1,z*.3+y*.3)-.4)*1.5*G); // laterite dust
  const edge=part=='wing'&&x>19.5-(az-4)*.38||part=='fus'&&(x>38&&x<44||nr(x,33,1.6)||nr(x,4,.9)||nr(x,-12,.9))||part=='wing'&&az<13&&x>-8&&x<6||part=='tail'&&x>-36-az*.15||part=='fin'&&x>-24-y*.75;
  const chip=vn(x*.62+3,q*.62)*.65+vn(x*1.7,q*1.7)*.35,th=(edge?.7:.85)-.05*(G-1);
  if(chip>th){mix(chip>th+.045?[160,160,156]:[108,74,48],.7)}}
 if(line)c=c.map(v=>v*V.line);
 return[c,g,lift]}
const L=(()=>{const v=[.45,.7,.55],l=Math.hypot(...v);return v.map(a=>a/l)})(),HV=(()=>{const v=[L[0],L[1],L[2]+1],l=Math.hypot(...v);return v.map(a=>a/l)})();
const SS=4,OW=104*SS,OH=80*SS,off=document.createElement('canvas');off.width=OW;off.height=OH;const oc=off.getContext('2d'),img=oc.createImageData(OW,OH),ZB=new Float32Array(OW*OH);
function raster(st){const D=img.data;D.fill(0);ZB.fill(-1e9);const ox=st.x-52,oy=st.y-40;
 for(const t of MESH){const P=t.p.map(v=>{const q=view(v,st.p,st.roll);return[(st.x+q[0]*MS-ox)*SS,(st.y-q[1]*MS-oy)*SS,q[2]]}),[a,b,d]=P,den=(b[1]-d[1])*(a[0]-d[0])+(d[0]-b[0])*(a[1]-d[1]);if(Math.abs(den)<1e-7)continue;
  const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],d[0]))),x1=Math.min(OW-1,Math.ceil(Math.max(a[0],b[0],d[0]))),y0=Math.max(0,Math.floor(Math.min(a[1],b[1],d[1]))),y1=Math.min(OH-1,Math.ceil(Math.max(a[1],b[1],d[1])));if(x0>x1||y0>y1)continue;
  const N=t.n.map(v=>view(v,st.p,st.roll)),bias=(t.part=='pipe'||t.part=='canopy')?.3:0;
  for(let py=y0;py<=y1;py++)for(let px=x0;px<=x1;px++){const X=px+.5,Y=py+.5,u=((b[1]-d[1])*(X-d[0])+(d[0]-b[0])*(Y-d[1]))/den,v=((d[1]-a[1])*(X-d[0])+(a[0]-d[0])*(Y-d[1]))/den,w=1-u-v;if(u<-.002||v<-.002||w<-.002)continue;
   const z=u*a[2]+v*b[2]+w*d[2]+bias,i=py*OW+px;if(z<=ZB[i])continue;ZB[i]=z;
   let nx=u*N[0][0]+v*N[1][0]+w*N[2][0],ny=u*N[0][1]+v*N[1][1]+w*N[2][1],nz=u*N[0][2]+v*N[1][2]+w*N[2][2];const ln=Math.hypot(nx,ny,nz)||1;nx/=ln;ny/=ln;nz/=ln;if(nz<-.15){nx=-nx;ny=-ny;nz=-nz}
   const p=t.p,m=t.n,[col,g,lift=0]=albedo(t.part,u*p[0][0]+v*p[1][0]+w*p[2][0],u*p[0][1]+v*p[1][1]+w*p[2][1],u*p[0][2]+v*p[1][2]+w*p[2][2],[0,u*m[0][1]+v*m[1][1]+w*m[2][1],0]);
   let df=Math.max(0,nx*L[0]+ny*L[1]+nz*L[2]);df=Math.max(df,lift);if(V.cel){const q=df>.8?.86:df>.42?.66:.28;df=q*.75+df*.25}
   const sky=(ny+1)/2,gr=Math.max(0,-ny),sp=Math.pow(Math.max(0,nx*HV[0]+ny*HV[1]+nz*HV[2]),V.pow)*g,rim=V.rim*Math.pow(1-Math.max(0,nz),2.4)*(nx>-.4?1:.35),j=i*4;
   D[j]=col[0]*(.34*V.amb+.2*sky*V.amb+.82*df+.2*gr)+255*sp*.55+255*rim*.55;
   D[j+1]=col[1]*(.34*V.amb+.21*sky*V.amb+.76*df+.13*gr)+232*sp*.55+168*rim*.55;
   D[j+2]=col[2]*(.36*V.amb+.27*sky*V.amb+.62*df+.08*gr)+196*sp*.55+96*rim*.55;D[j+3]=255}}
 // thin dark edge, as on the painted sprite
 if(V.edge){const A=new Uint8Array(OW*OH);for(let i=0;i<A.length;i++)A[i]=D[i*4+3];for(let y=2;y<OH-2;y++)for(let x=2;x<OW-2;x++){const i=y*OW+x;if(A[i]){let e=!A[i-2]||!A[i+2]||!A[i-2*OW]||!A[i+2*OW];const z=ZB[i];if(!e&&(ZB[i+1]-z>5||ZB[i+OW]-z>5||ZB[i-1]-z>5||ZB[i-OW]-z>5))e=1;if(e){const j=i*4,k=1-.68*V.edge;D[j]*=k;D[j+1]*=k;D[j+2]*=k}}}}
 oc.putImageData(img,0,0);
}

const STEP_P=Math.PI/360,STEP_R=Math.PI/180,cache=new Map();
// the body at one attitude, centred at (52, 40) of a 312 x 240 canvas
export function frame(p,roll){
 const i=Math.round(p/STEP_P),j=Math.round(roll/STEP_R),key=i+','+j;let f=cache.get(key);
 if(!f){raster({x:52,y:40,p:i*STEP_P,roll:j*STEP_R});f=document.createElement('canvas');f.width=312;f.height=240;const g=f.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(off,0,0,312,240);cache.set(key,f)}
 return f}
export function drawPlane(c,st,T){
 c.drawImage(frame(st.p,st.roll),st.x-52,st.y-40,104,80);
 // propeller: blur disc, four smeared blades with yellow tips
 const R=21.5,ring=r=>[...Array(32)].map((_,i)=>{const a=i/32*6.283;return proj(st,[53,Math.sin(a)*r,Math.cos(a)*r])}),path=p=>{c.beginPath();p.forEach((q,i)=>c[i?'lineTo':'moveTo'](q[0],q[1]));c.closePath()};
 path(ring(R));c.fillStyle='rgba(28,26,20,.1)';c.fill();c.strokeStyle='rgba(232,196,90,.18)';c.lineWidth=.5;c.stroke();
 for(let i=0;i<4;i++){const a=T*.047+i*Math.PI/2;for(const[da,al]of[[0,.85],[-.13,.34],[-.27,.16]]){const pt=(r,o)=>proj(st,[53.5,Math.sin(a+da+o)*r,Math.cos(a+da+o)*r]),h=pt(4,0),l=pt(R*.62,-.12),tp=pt(R,0),q=pt(R*.62,.12);c.fillStyle=`rgba(16,15,12,${al})`;c.beginPath();c.moveTo(h[0],h[1]);c.quadraticCurveTo(l[0],l[1],tp[0],tp[1]);c.quadraticCurveTo(q[0],q[1],h[0],h[1]);c.fill()}}}
