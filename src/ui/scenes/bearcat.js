// "Bearcat strafing": one low pass, four wing guns walking their fire through riflemen who shoot back.
import { W, H, LOOP, GS, GY, clamp, lerp, scroll, surf, slope, jit, SP, backdrop, dirtBurst } from './kit.js';
import { drawPlane, frame, proj, nose } from './bearcat-model.js';
import { riflemen } from './riflemen.js';
const FT0=.18,FT1=.47,FLY=.036;
// flight path: the nose leads, so the plane travels where it points
const D2R=Math.PI/180,KEYS=[[0,2,2],[.07,3,14],[.18,11.5,6],[.47,11.5,4],[.6,-4,24],[.74,-15,42],[1,-12,20]]; // time, degrees nose-down, degrees of bank
const key=(t,c)=>{for(let i=1;i<KEYS.length;i++)if(t<=KEYS[i][0]){const a=KEYS[i-1],b=KEYS[i];let u=(t-a[0])/(b[0]-a[0]);u=u*u*(3-2*u);return a[c]+(b[c]-a[c])*u}return KEYS[KEYS.length-1][c]};
const PATH=[];{let y=7;for(let i=0;i<=220;i++){const t=i*.005;PATH.push(y);y+=480*Math.tan(key(t,1)*D2R)*.005}}
const PS=t=>{const i=clamp(t/.005,0,219),k=Math.floor(i);return{x:-70+480*t,y:lerp(PATH[k],PATH[k+1],i-k),p:key(t,1)*D2R,roll:key(t,2)*D2R}};
const GUNS=[{v:[15.5,-5.2,23],near:1,ph:0},{v:[14.6,-4.8,28],near:1,ph:.5},{v:[15.5,-5.2,-23],near:0,ph:.25},{v:[14.6,-4.8,-28],near:0,ph:.75}]
const muz=(t,i)=>proj(PS(t),GUNS[i].v);
const exhaust=t=>proj(PS(t),[28,-2,11]);
const brassPt=t=>proj(PS(t),[2,-6,25]);
const RATE=.022; // one visible tracer per gun every few rounds
const aim=(tk,i,k)=>{const st=PS(tk),m=muz(tk,i),ang=nose(st)+lerp(4.5,1,clamp((tk-FT0)/(FT1-FT0)))*D2R,   // every gun is harmonised on the nose line, 220px ahead
 tx=st.x+Math.cos(ang)*220+(jit[(k*4+i)%80]-.5)*7,ty=st.y+Math.sin(ang)*220,g=scroll(tk+FLY),o=GUNS[i].near?1.5:-1;
 for(let f=.1;f<2.2;f+=.004){const xx=m[0]+(tx-m[0])*f,yy=m[1]+(ty-m[1])*f;if(yy>=surf(xx+g)+o)return[xx,yy]}return[m[0]+(tx-m[0])*2.2,m[1]+(ty-m[1])*2.2]};
function hitList(){const L=[];GUNS.forEach((G,i)=>{for(let k=0;;k++){const tk=FT0+(k+G.ph)*RATE;if(tk>FT1)break;const p=aim(tk,i,k);L.push({t:tk+FLY,w:p[0]+scroll(tk+FLY),y:p[1],i,k})}});return L}
function streak(c,m,p,u,near){const dx=p[0]-m[0],dy=p[1]-m[1],d=Math.hypot(dx,dy)||1,ig=Math.min(.3,24/d); // lights up a little way out
 const age=u*FLY*LOOP/1000;if(u>ig&&age<.45){const b=Math.min(1,u);c.strokeStyle=`rgba(214,208,196,${.16*(1-age/.45)})`;c.lineWidth=.5+age*2.4;c.beginPath();c.moveTo(m[0]+dx*ig,m[1]+dy*ig);c.lineTo(m[0]+dx*b,m[1]+dy*b);c.stroke()}
 const L=32/d,a=Math.max(ig,u-L),b=Math.min(1,u);if(b<=a)return;const x0=m[0]+dx*a,y0=m[1]+dy*a,x1=m[0]+dx*b,y1=m[1]+dy*b,w=near?1:.72;
 const g=c.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,'rgba(255,60,20,0)');g.addColorStop(.55,'rgba(255,120,40,.85)');g.addColorStop(1,'rgba(255,236,190,1)');
 c.lineCap='round';c.strokeStyle='rgba(255,100,30,.2)';c.lineWidth=3.6*w;c.beginPath();c.moveTo(lerp(x0,x1,.35),lerp(y0,y1,.35));c.lineTo(x1,y1);c.stroke();
 c.strokeStyle=g;c.lineWidth=1.25*w;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();
 c.fillStyle='rgba(255,252,232,.95)';c.beginPath();c.arc(x1,y1,.85*w,0,7);c.fill()}
function flash(c,m,p,age,near){if(age<0||age>.007)return;const a=Math.atan2(p[1]-m[1],p[0]-m[0]),s=(near?1:.75)*(1-age/.007*.5);c.save();c.translate(m[0],m[1]);c.rotate(a);const g=c.createRadialGradient(2,0,0,2,0,7*s);g.addColorStop(0,'rgba(255,250,210,.9)');g.addColorStop(1,'rgba(255,150,40,0)');c.fillStyle=g;c.beginPath();c.arc(2,0,7*s,0,7);c.fill();
 c.fillStyle='rgba(255,225,130,.95)';c.beginPath();c.moveTo(0,-1.6*s);c.lineTo(11*s,0);c.lineTo(0,1.6*s);c.fill();c.restore()}
let HITS=null;
export const hitsOfPass=()=>HITS||(HITS=hitList());
// Prepare the plane frames in idle time, so the first play is as smooth as the rest.
export function warm(){
 let i=0;const idle=window.requestIdleCallback||(f=>setTimeout(()=>f({timeRemaining:()=>8}),60));
 const step=d=>{do{const s=PS(i/180);frame(s.p,s.roll);i++}while(i<=180&&d.timeRemaining()>18);if(i<=180)idle(step)};
 idle(step);
}
// Returns draw(ms): paints the scene at that moment of its {LOOP} ms.
export function mount(root){
 const back=backdrop(root),x=back.top,sx=back.under,HITS=hitsOfPass(),troops=riflemen(HITS,PS);
 return T=>{const t=Math.min(T,LOOP-1)/LOOP;
 const gs=scroll(t),fire=t>FT0&&t<FT1,st=PS(t),floor=xx=>surf(xx+gs);
 x.clearRect(0,0,W,H);sx.clearRect(0,0,W,H);back.move(t);
 {const cx=st.x+8;sx.fillStyle=`rgba(8,12,4,${clamp(.1+(st.y-20)/110,0,.45)})`;sx.beginPath();for(let d=-18;d<=18;d+=2){const th=2.2*Math.sqrt(Math.max(0,1-(d/18)**2));sx[d==-18?'moveTo':'lineTo'](cx+d,surf(cx+d+gs)+3-th)}for(let d=18;d>=-18;d-=2){const th=2.2*Math.sqrt(Math.max(0,1-(d/18)**2));sx.lineTo(cx+d,surf(cx+d+gs)+3+th)}sx.fill()}
 // craters stay in the ground once a round has landed
 for(const h of HITS){if(h.t>t||h.i%2)continue;const cx=h.w-gs;if(cx<-8||cx>408)continue;x.save();x.translate(cx,surf(h.w)+1.5);x.rotate(slope(h.w));x.fillStyle='rgba(12,9,5,.75)';x.beginPath();x.ellipse(0,0,3.6,1.4,0,0,7);x.fill();x.fillStyle='rgba(150,122,80,.6)';x.fillRect(-4.2,-1.4,2,1);x.fillRect(2.4,-1.4,2,1);x.restore()}
 drawPlane(x,st,t*LOOP);
 // far-wing guns are drawn on the layer behind the plane
 GUNS.forEach((G,i)=>{const c=G.near?x:sx;for(let k=0;;k++){const tk=FT0+(k+G.ph)*RATE;if(tk>FT1||tk>t)break;const m=muz(tk,i),p=aim(tk,i,k);
   // gun smoke stays in the air where it was made
   const age=(t-tk)/.12;if(age<1){const r=1+age*4;c.globalAlpha=.5*(1-age);c.drawImage(SP.white[(k+i)%3],m[0]-r-age*5,m[1]-r-age*4,r*2,r*2);c.globalAlpha=1}
   c.save();c.globalAlpha=.92;if((k+i)%2==0)streak(c,m,p,(t-tk)/FLY,G.near);const mz=muz(t,i);c.translate(mz[0],mz[1]);c.scale(.55,.55);c.translate(-mz[0],-mz[1]);flash(c,mz,p,t-tk,G.near);c.restore()}});
 // brass falls from under the near wing
 for(let k=0;k<20;k++){const tk=FT0+k*.02;if(tk>FT1||t<tk)break;const dt=(t-tk)*LOOP/1000;if(dt>.7)continue;const m=brassPt(tk);if(m[1]+20*dt+170*dt*dt>surf(m[0]+25*dt+gs))continue;x.save();x.translate(m[0]+25*dt,m[1]+20*dt+170*dt*dt);x.rotate(dt*17+k);x.fillStyle=`rgba(226,184,74,${1-dt/.7})`;x.fillRect(-.9,-.4,1.8,.8);x.restore()}
 // engine exhaust from the stacks
 for(let k=1;k<12;k++){const tk=t-k*.012;if(tk<0)break;const m=exhaust(tk),age=k/12,r=1.2+age*3.5;x.globalAlpha=.3*(1-age);x.drawImage(SP.grey[k%3],m[0]-r-2,m[1]-r+age*2,r*2,r*2);x.globalAlpha=1}
 // prop wash dust on the ground, left behind the plane
 for(let k=1;k<18;k++){const tk=t-k*.014;if(tk<.02)break;const ps=PS(tk),cx=ps.x-9+scroll(tk)-gs,low=clamp((ps.y-36)/28,0,1),age=k/18,rad=5+age*15;if(cx<-20||cx>420)continue;x.globalAlpha=.7*(1-age)*low;x.drawImage(SP.tan[k%3],cx-rad,GY-rad*.9-age*6,rad*2,rad*1.3);x.globalAlpha=1}
 // impacts where each round lands
 GUNS.forEach((G,i)=>{for(let k=0;;k++){const tk=FT0+(k+G.ph)*RATE;if(tk>FT1||tk+FLY>t)break;const p=aim(tk,i,k),e=(t-tk-FLY)*LOOP/1000;
   if(e<.09){const g=x.createRadialGradient(p[0]-GS*e,p[1],0,p[0]-GS*e,p[1],7);g.addColorStop(0,`rgba(255,230,150,${1-e/.09})`);g.addColorStop(1,'rgba(255,150,50,0)');x.fillStyle=g;x.beginPath();x.arc(p[0]-GS*e,p[1],7,0,7);x.fill()}
   if((k+i)%3==0&&jit[(k*7+i*3)%80]>.35&&e<.45){ // tracer element skipping off the ground
     const vx=70+jit[(k+i*11)%80]*130,vy=-(60+jit[(k*3+i)%80]*120),at_=v=>[p[0]-GS*e+vx*v,p[1]+vy*v+240*v*v],h=at_(e),q=at_(Math.max(0,e-.03));
     x.strokeStyle=`rgba(255,${150+90*(1-e/.45)|0},70,${1-e/.45})`;x.lineWidth=1;x.lineCap='round';x.beginPath();x.moveTo(q[0],q[1]);x.lineTo(h[0],h[1]);x.stroke()}
   if(i%2==0||k%2==0)dirtBurst(x,floor,e,p[0],p[1],k*4+i,.8)}});
 troops(x,t);
 root.style.translate=fire?`${(Math.random()-.5)*1.8}px ${(Math.random()-.5)*1.8}px`:'';
 };
}
