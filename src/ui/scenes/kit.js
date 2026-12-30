// Shared look of the card-strike scenes: noise sprites, the valley backdrop, the cut-earth ground and small impacts.
// Every scene draws in a 400 x 122 box; time t runs 0 to 1 over LOOP milliseconds of scene time.
export const W = 400, H = 122, LOOP = 3000, GS = 125, GY = 103;
export const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),lerp=(a,b,u)=>a+(b-a)*u,seg=(t,a,b)=>clamp((t-a)/(b-a)),smooth=u=>{u=clamp(u);return u*u*(3-2*u)};
export const scroll=t=>t*GS*LOOP/1000;
export const rng=s=>()=>(s=(s*16807)%2147483647)/2147483647;
export const jit=(r=>[...Array(80)].map(()=>r()))(rng(77));
function hash(i,j,sd){let h=(i*374761393+j*668265263+sd*1442695041)|0;h=(h^(h>>13))*1274126177|0;return((h^(h>>16))>>>0)/4294967295}
function vnoise(x,y,sd){const i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);return hash(i,j,sd)*(1-u)*(1-v)+hash(i+1,j,sd)*u*(1-v)+hash(i,j+1,sd)*(1-u)*v+hash(i+1,j+1,sd)*u*v}
function fbm(x,y,sd){let a=.5,f=1,s=0;for(let o=0;o<5;o++){s+=a*vnoise(x*f,y*f,sd+o);a*=.5;f*=2}return s}
function mkPuff(tint,seed,{stretch=1,contrast=1}={}){const N=96,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),im=g.createImageData(N,N),D=new Float32Array(N*N);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const nx=(x/N-.5)*2,ny=(y/N-.5)*2/stretch,rr=Math.hypot(nx,ny),w=fbm(x/N*3.2+seed,y/N*3.2,seed)+.35*fbm(x/N*8+seed,y/N*8,seed+9)-.2;D[y*N+x]=Math.max(0,(1-rr*rr)*1.5*w)}
 for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++){const d=D[y*N+x],al=Math.min(1,Math.max(0,(d-.08)*4.6)),lit=(D[(y+3>N-1?N-1:y+3)*N+(x+3>N-1?N-1:x+3)]-D[(y-3<0?0:y-3)*N+(x-3<0?0:x-3)]),sh=Math.min(1.25,Math.max(.45,.85-lit*1.4*contrast));const k=(y*N+x)*4;im.data[k]=Math.min(255,tint[0]*sh);im.data[k+1]=Math.min(255,tint[1]*sh);im.data[k+2]=Math.min(255,tint[2]*sh);im.data[k+3]=al*255}
 g.putImageData(im,0,0);return c}
export const SP={grey:[1,2,3].map(i=>mkPuff([150,148,142],i*7)),dark:[1,2,3].map(i=>mkPuff([74,70,66],i*11,{contrast:1.2})),tan:[1,2,3].map(i=>mkPuff([176,146,104],i*13)),white:[1,2,3].map(i=>mkPuff([214,212,206],i*17,{stretch:.7})),warm:[1,2,3].map(i=>mkPuff([128,108,92],i*19))};
// the ground: one function drives the drawing and everything standing on or hitting it
const TW=2*Math.PI/800;
export const surf=w=>95+8*Math.sin(w*TW*2)+3.5*Math.sin(w*TW*5+1.3)+1.1*Math.sin(w*TW*16);
export const slope=w=>Math.atan((surf(w+3)-surf(w-3))/6);
function buildGround(gr,uid){const line=(o,f=surf)=>{let d='';for(let w=0;w<=1600;w+=3)d+=(w?'L':'M')+w+' '+(f(w)+o).toFixed(1);return d};
 const J=i=>jit[((i%80)+80)%80],id=uid,on=(w,body)=>`<g transform="translate(${w.toFixed(1)} ${surf(w).toFixed(1)}) rotate(${(slope(w)*180/Math.PI).toFixed(1)})">${body}</g>`;
 let d='';
 // clods, stones and roots in the cut earth
 for(let i=0;i<190;i++){const w=J(i)*40+i*4.2,dp=4+J(i*7+3)*J(i*3+1)*30,r=.35+J(i*5+2)*.9;d+=`<ellipse cx="${(w%800).toFixed(1)}" cy="${(surf(w%800)+dp).toFixed(1)}" rx="${(r*1.5).toFixed(1)}" ry="${r.toFixed(1)}" fill="${['#8a6440','#3a2517','#a07c50','#4a301d'][i%4]}" opacity=".6"/>`}
 // grass in ragged clumps, leaving bare earth between
 for(let i=0;i<120;i++){const w=i*6.7+J(i*3)*5;if(J(Math.floor(i/6)*11+2)<.38)continue;const h=1.6+J(i*5+1)*3;d+=on(w,`<path d="M-1.6 1l.6 ${-h}M0 1l.2 ${-h-1.2}M1.6 1l-.3 ${-h+.4}" stroke="${i%3?'#6d6f30':'#97893f'}" stroke-width=".7" fill="none"/>`)}
 // splintered trunks
 for(const [w,h,l] of [[48,17,-2],[268,11,2],[452,21,1],[694,13,-1]])d+=on(w,`<path d="M-2.2 2L${-1.4+l*.3} ${-h*.7}L${-2+l} ${-h}L${l*.6} ${-h*.78}L${1+l} ${-h*.92}L${1.4+l*.4} ${-h*.6}L2.4 2Z" fill="#2b1d12"/><path d="M${l*.3} ${-h*.45}l${5*(l>0?1:-1)} -4" stroke="#2b1d12" stroke-width="1" fill="none"/><path d="M-1 0L${-.6+l*.3} ${-h*.66}" stroke="#7a5a39" stroke-width=".6"/>`);
 // trench bays with sandbag parapets
 for(const w of[150,590]){let bags='';for(let r=0;r<2;r++)for(let k=0;k<6-r;k++){const x0=-17+k*6.6+r*3.3;bags+=`<rect x="${x0}" y="${1-r*3.1}" width="7" height="3.6" rx="1.7" fill="${(k+r)%2?'#9c8a5c':'#877650'}" stroke="#3b301d" stroke-width=".5"/>`}
  d+=on(w,`<path d="M20 2l3 11h16l4 -11Z" fill="#1d130b"/><path d="M21 4Q31 8 42 4M24 4l1 9M38 4l-1 9" stroke="#4a3220" stroke-width=".9" fill="none"/>${bags}`)}
 // barbed wire on pickets
 for(const w0 of[95,335,520,755]){let p='';for(let k=0;k<4;k++){const w=w0+k*9,y=surf(w%800);p+=`<path d="M${w-2.2} ${y+1}L${w} ${y-8}L${w+2.2} ${y+1}" stroke="#241a10" stroke-width=".9" fill="none"/>`}
  for(const h of[2.5,6]){let q='';for(let k=0;k<=27;k+=1.5){const w=w0+k;q+=(k?'L':'M')+w+' '+(surf(w%800)-h+Math.sin(k*2.1)*1.7).toFixed(1)}p+=`<path d="${q}" stroke="#3a3326" stroke-width=".55" fill="none"/>`}d+=p}
 // old shell holes
 for(const [w,r] of[[205,9],[405,6],[645,11]])d+=on(w,`<ellipse cx="0" cy="2.2" rx="${r}" ry="${r*.3}" fill="#21150c"/><path d="M${-r-2} 2Q${-r*.5} -1.6 0 1.4Q${r*.5} -1.6 ${r+2} 2" stroke="#a9815a" stroke-width="1.3" fill="none"/>`);
 gr.style.cssText='left:0;top:0;width:1600px;height:122px';
 gr.innerHTML=`<svg viewBox="0 0 1600 122" width="1600" height="122" style="overflow:hidden"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="84" x2="0" y2="124"><stop offset="0" stop-color="#8a5c38"/><stop offset=".35" stop-color="#654028"/><stop offset="1" stop-color="#2a1a10"/></linearGradient></defs><path d="${line(0)}L1600 130L0 130Z" fill="url(#${id})"/><path d="${line(8,w=>surf(w)+2.5*Math.sin(w*TW*9))}" fill="none" stroke="#3f2818" stroke-width="2.4" opacity=".55"/><path d="${line(17,w=>surf(w)*.5+52+2*Math.sin(w*TW*13))}" fill="none" stroke="#9a7048" stroke-width="1.6" opacity=".3"/><path d="${line(.4)}" fill="none" stroke="#c08f5e" stroke-width="1.3"/><g>${d}</g><g transform="translate(800 0)">${d}</g></svg>`}
export function dirtBurst(x,floor,e,ex,ey,k,sz=1){ // small strafing impact: flash, dirt spray, dust puff
 if(e<0||e>.9)return;ex-=GS*e;const a=seg(e,0,.9);
 if(e<.07){const g=x.createRadialGradient(ex,ey-2,0,ex,ey-2,9*sz);g.addColorStop(0,`rgba(255,240,190,${1-e/.07})`);g.addColorStop(1,'rgba(255,170,60,0)');x.fillStyle=g;x.beginPath();x.arc(ex,ey-2,9*sz,0,7);x.fill()}
 // dust puff (tan sprite)
 {const sp=SP.tan[k%3],rad=(5+a*14)*sz;x.globalAlpha=Math.min(1,1.1*Math.pow(1-a,1))*1;x.drawImage(sp,ex-rad*1.4,ey-rad*1.3-a*12*sz,rad*2.8,rad*1.9);x.globalAlpha=1}
 // clods
 for(let i=0;i<6;i++){const vx=(jit[(k*6+i)%80]-.5)*70*sz,vy=40+jit[(k*6+i+7)%80]*70*sz,te=e;const xx=ex+vx*te,yy=ey-vy*te+260*te*te;if(yy>floor(xx)+1||te>.5)continue;x.fillStyle=`rgba(70,52,36,${1-te/.5})`;x.fillRect(xx-1,yy-1,2*sz,1.6*sz)}
 // scorch spot
 x.fillStyle=`rgba(20,16,10,${.5*(1-a)})`;x.beginPath();x.ellipse(ex,ey+1,4*sz,1.3*sz,0,0,7);x.fill()}
let uid=0;
// Fills `root` with the parallax layers and returns them: a canvas under the aircraft (ctx under) and one over it (ctx top).
export function backdrop(root){
uid++;
const dup=(w,h,d)=>{const i=`sc${uid}-${dup.n=(dup.n||0)+1}`;return `<svg viewBox="0 0 1600 ${h}" width="1600" height="${h}"><g id="${i}">${d}</g><use href="#${i}" x="800"/></svg>`};
root.style.background='linear-gradient(#d99a6c 0%,#efc489 30%,#f6dfae 55%,#cfd0b0 75%)';
const ridge=(fn,fill,extra='')=>{let d='M0 122';for(let w=0;w<=800;w+=2)d+='L'+w+' '+fn(w).toFixed(1);return `<path d="${d}L800 122Z" fill="${fill}"/>${extra}`},C=(w,n,ph=0)=>Math.sin(w/800*2*Math.PI*n+ph);
const far=w=>50-13*Math.pow(Math.abs(C(w,2,.4)),3)-9*Math.pow(Math.abs(C(w,5,1.9)),6)+3*C(w,11)+1.2*C(w,37);
const far2=w=>62-9*Math.pow(Math.abs(C(w,3,2.2)),2)+3*C(w,7,.6)+.9*C(w,43);
const bumps=(w,n,h)=>-h*Math.sqrt(Math.abs(C(w,n)));
const jungle=w=>72+5*C(w,3,.9)+2.5*C(w,7)+bumps(w,61,2.6)+bumps(w,37,1.4);
const near=w=>80+2.5*C(w,4,2.5)+bumps(w,83,2)+bumps(w,29,1.2);
let trees='';for(let i=0;i<14;i++){const w=20+i*56+(Math.abs(Math.sin(i*91.7))*30),y=jungle(w)+1;trees+=`<path d="M${w} ${y}q.6 -6 -.2 -10" stroke="#46573a" stroke-width=".9" fill="none"/><path d="M${w-5} ${y-9}q5 -5 10 0q-5 -2 -10 0M${w-4} ${y-11}q4 -3 8 1q-4 -1 -8 -1" fill="#46573a"/>`}
let floor=`<rect x="0" y="82" width="800" height="40" fill="#76804a"/>`;
[[83,3,'#8b8f55'],[87,4,'#6c7843'],[92,4,'#837f48'],[97,6,'#5f6b3c'],[104,8,'#716a3c']].forEach(([y,h,f],r)=>{for(let i=0;i<8;i++){const w=i*100+((r*37)%100),L=60+Math.abs(Math.sin(r*8.3+i*47.1))*30;floor+=`<path d="M${w} ${y}h${L}l-6 ${h}h${-L}Z" fill="${f}"/>`;if((i+r)%3==0)floor+=`<path d="M${w+8} ${y+h*.45}h${L*.5}" stroke="#d8d9b2" stroke-width=".7" opacity=".7"/>`}});
const mist=(id,y,h,al)=>`<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3e3bd" stop-opacity="0"/><stop offset=".6" stop-color="#f3e3bd" stop-opacity="${al}"/><stop offset="1" stop-color="#f3e3bd" stop-opacity="0"/></linearGradient><rect x="0" y="${y}" width="800" height="${h}" fill="url(#${id})"/>`;
const uq=`sk${uid}`;
root.innerHTML=`<div style="left:0;top:0;width:100%;height:100%;background:radial-gradient(circle at 76% 26%,#fff8dc 0,#fff1c4aa 9%,#fff1c400 34%)"></div>
<div class="sc-far" style="left:0;top:0;width:1600px">${dup(800,122,ridge(far,'#a8a28f')+mist(uq+'a',38,30,.75)+ridge(far2,'#86907a')+mist(uq+'b',52,24,.6))}</div>
<div class="sc-mid" style="left:0;top:0;width:1600px">${dup(800,122,trees+ridge(jungle,'#53643f')+mist(uq+'c',66,18,.45)+ridge(near,'#3f5031')+floor+mist(uq+'d',76,18,.4))}</div>
<div class="sc-ground" style="left:0;top:0;width:1600px"></div>
<canvas class="sc-under" width="800" height="244" style="left:0;top:0;width:400px;height:122px"></canvas>
<canvas class="sc-top" width="1200" height="366" style="left:0;top:0;width:400px;height:122px"></canvas>`;
const q=c=>root.querySelector('.'+c),far_=q('sc-far'),mid=q('sc-mid'),gr=q('sc-ground'),under=q('sc-under').getContext('2d'),top=q('sc-top').getContext('2d');
top.scale(3,3);under.scale(2,2);
buildGround(gr,`sg${uid}`);
return{under,top,move(t){far_.style.transform=`translateX(${-t*40}px)`;mid.style.transform=`translateX(${-t*140}px)`;gr.style.transform=`translateX(${-scroll(t)}px)`}};
}
