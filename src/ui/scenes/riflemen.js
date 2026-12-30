// Viet Minh riflemen in leaf helmets. They fire at the aircraft, work the bolt, dive for cover when rounds or bombs
// come close, get up again (or fall). HITS = [{t, w, y}] impacts in ground coordinates; threat(t) = where the aircraft is.
import { clamp, lerp, smooth, scroll, surf, slope, jit, rng, LOOP, SP } from './kit.js';
export function riflemen(HITS, threat) {
const PS=threat, STRIDE=12, LEAD=.22;
let x, t, gs; // the canvas and moment being drawn
 const POSE=['stand','kneel','run','stand','kneel','run','kneel','stand'];
 const limb=(pts,w,col)=>{x.strokeStyle=col;x.lineWidth=w;x.beginPath();pts.forEach((p,i)=>x[i?'lineTo':'moveTo'](p[0],p[1]));x.stroke()};
 const poly=(pts,col)=>{x.fillStyle=col;x.beginPath();pts.forEach((p,i)=>x[i?'lineTo':'moveTo'](p[0],p[1]));x.closePath();x.fill()};
 // ---- skeleton poses (facing +x, feet at 0,0); any two can be blended so nobody snaps between stances ----
 const D=(hip,sh,kA,fA,kB,fB,o,A,hx,hy,two=1,fh=[2.6,2.8])=>({hat:0,hip,sh,kA,fA,kB,fB,o,A,head:[sh[0]+hx,sh[1]+hy],two,fh});
 const aimed=(sh,aim,kick)=>[sh[0]+.2-Math.cos(aim)*kick,sh[1]+.6+Math.sin(aim)*kick];
 const P={
  stand:(aim,ph,kick)=>D([0,-6],[.7,-10.6],[1.7,-3.2],[2.3,0],[-1.4,-3],[-2.4,0],aimed([.7,-10.6],aim,kick),aim,.7,-2),
  kneel:(aim,ph,kick)=>D([-.6,-4],[.2,-8.6],[2.8,-3.6],[2.6,0],[-1.6,-.5],[-4.4,-.4],aimed([.2,-8.6],aim,kick),aim,.7,-2),
  crouch:()=>D([-1,-3.8],[1.9,-7],[2.4,-3],[1.8,0],[-.4,-1.4],[-3,-.2],[2.6,-4.6],.15,1,-1.6),
  prone:()=>D([-1.4,-1.4],[3,-2.1],[-4.2,-1.1],[-7.2,-.4],[-4,-.7],[-6.8,-.2],[3.6,-1.2],.06,1.5,-1),
  run:(aim,ph)=>{const leg=o=>{const s=Math.sin(ph+o),c=Math.cos(ph+o),lift=Math.max(0,c);return[[s*2.3+.9,-3.1-lift*.5],[s*3.3-.9*lift,-.2-lift*1.9]]},b=Math.abs(Math.cos(ph))*.45,[kA,fA]=leg(0),[kB,fB]=leg(Math.PI),sh=[2,-9.8-b];
    return D([0,-5.6-b],sh,kA,fA,kB,fB,[sh[0]+.3+Math.sin(ph)*.5,sh[1]+3.1],.55,.8,-1.9)},
  cheer:(aim,ph)=>{const w=Math.sin(ph);return D([0,-6],[.3,-10.8],[1.7,-3.2],[2.3,0],[-1.4,-3],[-2.4,0],[.4+w*.8,-15.2-w*.5],1.45+w*.22,.6,-1.9,0)},
  hit:()=>D([.2,-5.6],[-1.4,-9.8],[1.9,-3.2],[2,0],[-.8,-2.8],[-2.6,-.2],[1.6,-13.4],2.1,-.9,-1.8,0),
  down:()=>D([-.6,-1.5],[-5,-1.5],[2,-3.4],[3.6,-.3],[1.8,-1.2],[5,-.3],[-8.6,-.8],3.05,-2,-.2,0)};
 for(const[k,h]of[['down',1]]){const f=P[k];P[k]||0;if(f)P[k]=(...a)=>({...f(...a),hat:h})}
 const mixP=(a,b,u)=>{const o={};for(const k in a)o[k]=Array.isArray(a[k])?[lerp(a[k][0],b[k][0],u),lerp(a[k][1],b[k][1],u)]:lerp(a[k],b[k],u);return o};
 Object.assign(P,{
  flinch:()=>D([-.5,-5.6],[-.5,-10],[1.3,-3],[2.3,0],[-1.8,-2.8],[-2.8,0],[1.2,-7.6],.55,-.5,-2,.6,[2.4,-.6]),
  brace:()=>D([-.8,-3.7],[2.3,-6.4],[2.8,-3.4],[2.8,0],[-1.2,-.4],[-4,-.3],[2.2,-4.2],.05,1.3,-1.4,0,[3,5]),
  allfours:()=>D([-1.6,-3],[3,-4.2],[-.6,-.4],[-4.2,-.5],[-2,-.4],[-5.4,-.3],[3,-2],.04,1.7,-.9,0,[1.6,3.9]),
  cover:()=>D([-1.4,-1.5],[3,-1.5],[-4.2,-1.3],[-7.2,-.4],[-4,-.7],[-6.8,-.2],[4.4,-.7],.02,1.2,.1,0,[2.2,-.6]),
  buckle:()=>D([.4,-4.3],[-.6,-8.6],[2.4,-2.2],[1.8,0],[.2,-1.6],[-2.2,0],[3.4,-6.4],-.5,-.6,-1.8,0,[-3,-1]),
  onknees:()=>D([-.4,-2.6],[-1.4,-6.9],[1.8,-.5],[-1.4,-.2],[1,-.4],[-2.6,-.1],[2.6,-2],-.9,-1,-1.6,0,[-2.8,2.4]),
  topple:()=>D([-.6,-2],[-4,-4.3],[2.2,-2.4],[1,0],[1.6,-1.6],[3.2,-.3],[-.5,-4],2.2,-1.7,-1,0,[-1,-3]),
  bounce:()=>D([-.6,-2.2],[-5,-2.4],[2,-4],[3.8,-1.1],[1.8,-1.9],[5,-1],[-8.6,-1.8],2.9,-2,-.5,0,[1,-2.4]),
  reach:()=>D([-.8,-3.9],[1.9,-7.5],[2.8,-3.6],[2.6,0],[-1.6,-.5],[-4.4,-.4],[-.2,-4],1.35,1,-1.7,0,[3.4,4.6])});
 // eight-key run cycle: contact, down, passing, push, lift, fold, swing, reach
 const FOOT=[[3.2,-.2],[1.6,0],[0,0],[-1.8,0],[-3.3,-.6],[-2.8,-2.5],[-.4,-2.7],[2.2,-1.6]],KNEE=[[2.3,-3],[1.9,-2.7],[.8,-2.9],[-.2,-3],[-.9,-2.8],[.2,-3.2],[1.9,-3.5],[2.8,-3.5]];
 const cyc=(K,k)=>{const i=Math.floor(k),u=k-i,p=j=>K[((i+j)%8+8)%8];return[0,1].map(d=>{const a=p(-1)[d],b=p(0)[d],c=p(1)[d],e=p(2)[d];return b+.5*u*(c-a+u*(2*a-5*b+4*c-e+u*(3*(b-c)+e-a)))})};
 const stepRun=ph=>{const k=ph/(Math.PI*2)*8,b=Math.cos(ph*2)*.42,arm=Math.sin(ph),sh=[2+Math.sin(ph*2)*.2,-9.7+b];
   return D([0,-5.6+b],sh,cyc(KNEE,k),cyc(FOOT,k),cyc(KNEE,k+4),cyc(FOOT,k+4),[sh[0]+.3+arm*1.1,sh[1]+3.1-Math.abs(arm)*.4],.55+arm*.18,.8,-1.9)};
 for(const[k,h]of[['bounce',1],['topple',.4]]){const f=P[k];P[k]=()=>({...f(),hat:h})}
 // blend along a list of [time, pose] keys
 const along=(keys,v)=>{if(v<=keys[0][0])return keys[0][1];for(let i=1;i<keys.length;i++)if(v<=keys[i][0])return mixP(keys[i-1][1],keys[i][1],smooth((v-keys[i-1][0])/(keys[i][0]-keys[i-1][0])));return keys[keys.length-1][1]};
 // one bolt-action cycle, seconds around the shot: lower, lean, head down, bolt, muzzle lift, knees give
 const CYCLE=[[-.5,.55,0,0,0,0,0],[-.32,.25,.2,0,0,.12,0],[-.14,0,.4,.7,0,0,.1],[0,0,.4,.7,0,0,.1],[.06,0,-1.1,0,0,.24,.6],[.18,0,-.3,.3,0,.06,.3],[.3,.35,0,0,0,0,0],[.38,.4,0,.5,.3,0,0],[.46,.45,0,.7,1,0,0],[.55,.45,0,.4,0,0,0],[.66,.55,0,0,0,0,0]];
 const track=r=>{if(r<=CYCLE[0][0]||r>=CYCLE[CYCLE.length-1][0])return CYCLE[0];for(let i=1;i<CYCLE.length;i++)if(r<=CYCLE[i][0]){const a=CYCLE[i-1],b=CYCLE[i],u=smooth((r-a[0])/(b[0]-a[0]));return a.map((v,d)=>lerp(v,b[d],u))}};
 const work=(q,aim,c)=>{const[,low,lean,dip,bolt,lift,give]=c,A=lerp(aim,.2,low)+lift,sh=[q.sh[0]+lean,q.sh[1]+give*.7];
   return{q:{...q,sh,hip:[q.hip[0]+lean*.25,q.hip[1]+give*.5],head:[q.head[0]+lean+dip*.6,q.head[1]+give*.7+dip*.7],A,o:[sh[0]+.2,sh[1]+.6+low*1.7]},bolt}};
 const soldier=(q,tone,bolt=0)=>{
   const UNI=['#3b4127','#4a4228','#333a2a'][tone],DK='#15180e',SKIN='#8d6a47',{hip,sh}=q,legs=[[hip,q.kA,q.fA],[hip,q.kB,q.fB]];
   let ux=sh[0]-hip[0],uy=sh[1]-hip[1];const l=Math.hypot(ux,uy)||1;ux/=l;uy/=l;const rx=-uy,ry=ux; // across the body
   const at_=(p,a,b)=>[p[0]+rx*a+ux*b,p[1]+ry*a+uy*b],torso=[at_(hip,-1.3,-.4),at_(sh,-1.7,-.2),at_(sh,.1,.7),at_(sh,1.5,-.5),at_(hip,1.3,-.3)];
   x.lineCap='round';x.lineJoin='round';
   for(const L of legs)limb(L,2.5,DK);x.strokeStyle=DK;x.lineWidth=1.1;x.beginPath();torso.forEach((p,i)=>x[i?'lineTo':'moveTo'](p[0],p[1]));x.closePath();x.stroke();
   legs.forEach((L,i)=>{limb([L[0],L[1]],1.8,i?'#2c311f':UNI);limb([L[1],L[2]],1.25,i?'#3a3320':'#6a5a38');limb([L[2],[L[2][0]+1.1,L[2][1]]],1,DK)});
   poly(torso,UNI);limb([at_(sh,-1.3,-.5),at_(hip,1,.4)],.65,'#8a7a4c');poly([at_(hip,-1.7,2.4),at_(hip,-.2,2),at_(hip,-.4,0),at_(hip,-1.8,.2)],'#5a4a2c');
   const hd=q.head;limb([[sh[0]+ux*.4,sh[1]+uy*.4],hd],1.2,SKIN);x.fillStyle=SKIN;x.beginPath();x.arc(hd[0],hd[1],1.35,0,7);x.fill();
   // palm-leaf helmet, knocked off when he is killed
   x.save();x.translate(-3.6*q.hat,(-.4-hd[1])*q.hat);
   poly([[hd[0]-2.7,hd[1]-.1],[hd[0]-1.5,hd[1]-1.7],[hd[0]+.2,hd[1]-2.3],[hd[0]+1.9,hd[1]-1.6],[hd[0]+2.8,hd[1]-.2]],'#525a32');limb([[hd[0]-1.4,hd[1]-1.5],[hd[0]+.2,hd[1]-2.2],[hd[0]+1.8,hd[1]-1.4]],.5,'#d2b475');x.restore();
   limb([at_(sh,1.3,-.6),at_(hip,1.3,.6)],.45,'#b9975c'); // low sun on the front
   // rifle and arms
   const d=[Math.cos(q.A),-Math.sin(q.A)],o=q.o,pt=k=>[o[0]+d[0]*k,o[1]+d[1]*k],b=pt(-1.6),g=pt(1.4-bolt*1.6),f=pt(4.4),m=pt(8.6);
   limb([b,pt(1.4)],1.7,'#4a2e16');limb([pt(1.4),f],1.15,'#5a3a1c');limb([f,m],.65,'#17140f');
   const front=[lerp(sh[0]+q.fh[0],f[0],q.two),lerp(sh[1]+q.fh[1],f[1],q.two)];
   limb([sh,[(sh[0]+g[0])/2-.8,(sh[1]+g[1])/2+1.4],g],1.25,UNI);limb([sh,[(sh[0]+front[0])/2,(sh[1]+front[1])/2+1.5],front],1.25,UNI);
   for(const p of[g,front]){x.fillStyle=SKIN;x.beginPath();x.arc(p[0],p[1],.65,0,7);x.fill()}};

const lo=Math.min(...HITS.map(h=>h.w)),hi=Math.max(...HITS.map(h=>h.w));
 // ---- the riflemen. Times are in scene units: .1 is 0.3 seconds ----
 const TROOPS=[...Array(8)].map((_,n)=>({n,pose:POSE[n],wx:lo+8+n*(hi-lo+22)/7+jit[n+20]*6,live:n==4||n==7,act:n==4?'help':'fire'}))
  .concat([{n:8,pose:'run',wx:hi+44,live:1,act:'run'},{n:9,pose:'kneel',wx:hi+72,live:1,act:'kneel'},{n:10,pose:'stand',wx:hi+100,live:1,act:'fire'},{n:11,pose:'run',wx:hi+128,live:1,act:'help'}]);
return (ctx, time) => {
 x=ctx; t=time; gs=scroll(t);
 for(const T of TROOPS){const{n,pose,wx,live,act}=T;
   if(T.d0==null){let v=.1;while(v<.9&&PS(v).x<wx-scroll(v)-85)v+=.005;T.d0=v}
   const d0=T.d0,up=d0+.33;   // flat by d0, back on his feet at up
   // ground covered on foot (positive = leftward), with acceleration instead of instant top speed
   const ramp=(a,tau)=>a<=0?0:a-tau*(1-Math.exp(-a/tau));
   const early=v=>pose=='run'?-45*(live?Math.min(v,d0-.1)-ramp(v-(d0-.1),.03)*(v<d0?1:0):v):0;
   const move=v=>{let m=early(Math.min(v,live?d0:v));if(live&&v>up){const a=v-up;if(act=='run')m-=66*ramp(a,.07);if(act=='help')m+=13*smooth(a/.26)}return m};
   const W0=v=>wx-scroll(v)+move(v),gy=v=>surf(W0(v)+scroll(v));
   const h0=HITS.filter(h=>h.w>=wx+move(h.t)).reduce((a,h)=>Math.min(a,h.t),9),hit=live?9:h0+n%3*.012,cx=W0(t),tone=n%3;
   if(T.turn==null){let v=0;while(v<1&&PS(v).x<W0(v))v+=.005;T.turn=live?d0+.17:v}
   // bolt-action rifle: about half a second between shots
   const shot=j=>{const tf=.13+j*.25+jit[(n*7+j)%80]*.07,p=PS(tf),o=[W0(tf),gy(tf)-9],dx=clamp(p.x,-20,430)-o[0],dy=p.y-o[1];let a=Math.atan2(dy,dx)+(jit[(n*11+j*5)%80]-.5)*.62;const wild=jit[(n*3+j*13+40)%80];if(wild>.6)a+=(wild-.8)*3.2;return{tf,o,a:clamp(a,-3.02,-.12),len:Math.max(90,Math.hypot(dx,dy))*1.6}};
   const busy=v=>(live&&((v>d0-LEAD&&v<up+.02)||(v>=up&&act!='fire'&&act!='kneel')||(act=='kneel'&&v>.76)))||(pose=='run'&&(!live||v<d0));
   let kick=0,bolt=0,dip=0;
   for(let j=0;j<6;j++){const S=shot(j);if(S.tf>hit||S.tf>t||S.tf>.93)break;if(busy(S.tf))continue;const u=(t-S.tf)/.1,since=t-S.tf,age=since*LOOP;
     if(age<200)kick=1.2*(1-age/200)*Math.min(1,age/30);
     if(since>.04&&since<.13){const k=Math.sin((since-.04)/.09*Math.PI);bolt=k;dip=.3*k}
     const dir=[Math.cos(S.a),Math.sin(S.a)],s0=[S.o[0]+dir[0]*8,S.o[1]+dir[1]*8],drift=scroll(S.tf)-gs;
     if(u<1.15){const a=clamp(u-.13),c=clamp(u);x.lineCap='round';for(const[w,col]of[[2.2,'rgba(90,220,90,.28)'],[.8,'rgba(215,255,190,.95)']])limb([[s0[0]+dir[0]*S.len*a,s0[1]+dir[1]*S.len*a],[s0[0]+dir[0]*S.len*c,s0[1]+dir[1]*S.len*c]],w,col)}
     if(age<60){x.fillStyle='rgba(255,226,140,.95)';x.beginPath();x.arc(s0[0]+drift,s0[1],1.6*(1-age/60)+.6,0,7);x.fill()}
     if(age<600){const k=age/600;x.globalAlpha=.4*(1-k);x.drawImage(SP.white[j%3],s0[0]+drift-2-k*3,s0[1]-2-k*5,4+k*7,4+k*7);x.globalAlpha=1}}
   if(cx<-16||cx>416)continue;
   const tt=Math.min(t,hit),p=PS(tt),breathe=Math.sin(t*7+n*2.3);
   const aim=clamp(Math.atan2(gy(tt)-9-p.y,Math.abs(clamp(p.x,-20,430)-W0(tt))),0,1.3)-dip+breathe*.025;
   const ph=Math.abs(move(t))/STRIDE*Math.PI*2+n,base=(name,a=aim)=>P[name](a,ph,kick);
   // turning round takes a moment
   const turn=smooth((tt-T.turn)/.09);let face=-1+2*turn;if(pose=='run'&&(!live||t<d0-.1))face=1;
   if(live&&t>up-.05){if(act=='help')face=1-2*smooth((t-up+.05)/.09);else if(act=='run')face=1}
   let q;
   {
     const gait=stepRun(ph),stance=pose=='run'?gait:base(pose);
     // aiming, firing and working the bolt
     let c=CYCLE[0];for(let j=0;j<6;j++){const S=shot(j);if(S.tf>hit||S.tf>.93||busy(S.tf))continue;const r=(t-S.tf)*3;if(r>-.5&&r<.66){c=track(r);break}}
     const armed=(q0)=>{const w=work(q0,aim,c);bolt=w.bolt;return w.q};
     q=pose=='run'&&(!live||t<d0-LEAD)?gait:armed(stance);
     if(live&&t>d0-LEAD){bolt=0;const flinch=P.flinch(),dive=[[d0-.22,q],[d0-.17,flinch],[d0-.125,P.crouch()],[d0-.085,P.brace()],[d0-.045,P.allfours()],[d0,P.prone()],[d0+.03,P.cover()],[d0+.09,P.cover()],[d0+.12,P.prone()],[d0+.16,P.allfours()],[d0+.2,P.brace()],[d0+.25,P.crouch()],[d0+.29,P.crouch()]];
       const a=t-up;
       if(t<d0+.29)q=along(dive,t);
       else{let next;
         if(act=='run'){next=mixP(mixP(P.crouch(),P.brace(),.3),stepRun(ph),smooth((t-(d0+.3))/.07))}
         else if(act=='help'){const walk=stepRun(ph),kneel=base('kneel',-.15),r=P.reach(),shake={...r,sh:[r.sh[0]+Math.sin(t*40)*.35,r.sh[1]],fh:[r.fh[0]+Math.sin(t*40)*.5,r.fh[1]]};
           next=along([[up,walk],[up+.2,walk],[up+.25,P.crouch()],[up+.3,kneel],[up+.36,r],[up+.42,shake],[up+.5,shake],[up+.56,base('kneel',.7)]],t);if(t<up+.2)next=walk}
         else{const s0=base(act=='kneel'?'kneel':'stand');next=armed(s0);
           if(act=='kneel'&&t>.72){const hi_=P.cheer(0,Math.PI/2),lo_=P.cheer(0,-Math.PI/2);next=along([[.72,next],[.75,base('kneel',.2)],[.79,base('stand',.4)],[.83,hi_],[.87,lo_],[.91,hi_],[.95,lo_],[.99,hi_]],t)}}
         q=mixP(P.crouch(),next,smooth((t-(d0+.29))/.06));if(t>d0+.35)q=next}}
   }
   let lift=0,thrown=0,tilt=0;
   if(t>=hit){const a=t-hit,recoil=smooth(a/.06),fall=clamp((a-.05)/.15);
     bolt=0;q=along([[0,q],[.023,P.hit()],[.067,P.buckle()],[.113,P.onknees()],[.16,P.topple()],[.207,P.down()],[.24,P.bounce()],[.29,P.down()]],a);thrown=smooth(a/.2)*(3+n%3*2);lift=Math.sin(clamp(a/.2)*Math.PI)*(1.5+n%3);tilt=slope(cx+gs)*fall}
   x.save();x.translate(cx+thrown,gy(t)+1-lift);x.rotate(tilt);
   x.scale((Math.abs(face)<.72?(face<0?-.72:.72):face)*1.08,1.08+breathe*.01);
   soldier(q,tone,bolt);
   x.restore()}
};
}
