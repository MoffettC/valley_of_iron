# rifle and machine-gun fire between the two lines, and Viet Minh who climb the hill rather than walk through it
def exchange(path):
    s=open(path).read()
    def sub(a,b):
        nonlocal s
        assert a in s,(path,a); s=s.replace(a,b,1)
    sub('return X<285?0:Math.max(h,','return X<285?(SETUP.style==\'hill\'?Math.max(0,h):0):Math.max(h,')
    sub("x.save();x.translate(fx+thrown,gy(Math.min(t,hit))+1-lift)","") if False else None
    sub('x.translate(fx+thrown,gy(Math.min(t,hit))+1-lift);x.rotate(tilt);','T.mx=fx;T.my=gy(Math.min(t,hit))+1;T.mz=z;x.translate(fx+thrown,gy(Math.min(t,hit))+1-lift);x.rotate(tilt);')
    sub('draw.flush=ctx=>{for(const p of pending.splice(0))drawPieces(ctx,p)};','''const frac=v=>v-Math.floor(v),DUR=.085;
const shoot=(c,from,to,z0,z1,tf,glow,core,w)=>{const u=(t-tf)/DUR;if(u<=0||u>1.3)return;const drift=scroll(tf)-gs;
  tracer3(c,[from[0]+drift,from[1],depthS(z0),z0],[to[0]+drift,to[1],depthS(z1),z1],Math.max(0,u-.14),Math.min(1,u),w,glow,core,gs);
  if(u<.3){c.fillStyle='rgba(255,226,140,.95)';c.beginPath();c.arc(from[0]+drift,from[1],1.8*depthS(z0),0,7);c.fill()}};
const exchangeFire=c=>{const men=TROOPS.filter(T=>T.mx!=null),living=men.filter(T=>!T.doomed);if(!living.length||!DEF.length)return;
  const post=D=>{const sc=.84+D.z/150;return[D.w-gs+10*sc,surf(D.w)+D.z-D.up-8*sc]};
  // French rifles and automatic weapons, out towards the attackers
  DEF.forEach((D,i)=>{for(let j=0;j<2;j++){if((i+j*2)%4==3)continue;const tf=.04+frac(i*.618+j*.47)*.86,T=living[(i*7+j*13)%living.length],m=jit[(i*5+j*11)%80],a=post(D);
    for(let k=0;k<(i%4==0?3:1);k++)shoot(c,a,[T.mx+(m-.5)*44+k*7,T.my-9+(jit[(i+k*3+j)%80]-.5)*16],D.z,T.mz,tf+k*.022,'255,100,35','255,236,200',1.45)}});
  // and the Viet Minh firing back into the French line
  men.forEach((T,i)=>{if(T.kind=='sapper'||i%4)return;for(let j=0;j<2;j++){const tf=.07+frac(i*.381+j*.5)*.84;if(T.doomed&&tf>T.doomed.t-.03)continue;
    const D=DEF[(i*3+j*5)%DEF.length],p=post(D),m=jit[(i*3+j*17)%80];
    shoot(c,[T.mx-9,T.my-9],[p[0]+(m-.5)*30,p[1]+(jit[(i*11+j)%80]-.5)*18],T.mz,D.z,tf,'90,220,90','215,255,190',.95)}})};
draw.flush=ctx=>{for(const p of pending.splice(0))drawPieces(ctx,p);exchangeFire(ctx)};''')
    open(path,'w').write(s)
for p in('cmp/both/bearcat.html','cmp/both/b26.html'):exchange(p)
