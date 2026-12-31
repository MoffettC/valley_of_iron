exec(open('mkb26.py').read())
B26=page
def cut(src,a,b):
    i=src.index(a); j=src.index(b,i); return src[i:j]
bm=strip(open(V3+'bearcat-model.js').read())
r=strip(open(V3+'riflemen.js').read())
r=sub(r,'const lo=Math.min(','const pending=[];\nconst lo=Math.min(')
r=sub(r,'return (ctx, time) => {',"""for(const T of TROOPS){T.z=2+((jit[(T.n*13+5)%80]*3.7+T.n*.37)%1)*27;T.gib=T.n==1||T.n==3||T.n==6}
TROOPS.push(...[[12,'stand',lo-70,'fire'],[13,'kneel',lo-130,'kneel'],[14,'run',lo-190,'fire']].map(([n,pose,wx,act])=>({n,pose,wx,live:1,act,z:6+(n*7)%22})));
TROOPS.sort((a,b)=>a.z-b.z);
return (ctx, time) => {""")
r=sub(r,'const{n,pose,wx,live,act}=T;','const{n,pose,wx,live,act,z}=T;')
r=sub(r,'gy=v=>surf(W0(v)+scroll(v));','gy=v=>surf(W0(v)+scroll(v))+z;')
r=sub(r,'if(cx<-16||cx>416)continue;','if(cx<-16||cx>730)continue;')
r=r.replace('clamp(p.x,-20,430)','clamp(p.x,-20,750)')
r=sub(r,'*1.08,1.08+breathe*.01);','*1.08*(.84+z/62),(1.08+breathe*.01)*(.84+z/62));')
r=sub(r,'cx=W0(t),','cx=wx-scroll(t)+move(Math.min(t,hit)),')
r=sub(r,'x.save();x.translate(cx+thrown,gy(t)+1-lift);','if(T.gib&&t>=hit){pending.push({x:cx,y:gy(hit),a:t-hit,n,sc:.84+z/62});continue}\n   x.save();x.translate(cx+thrown,gy(Math.min(t,hit))+1-lift);')
r=r.rstrip(); assert r.endswith('}'); r=r[:-1].rstrip(); assert r.endswith('};')
r=r[:-2].rstrip()+'\n for(const p of pending.splice(0))drawPieces(x,p);\n};\n}\n'

s=strip(open(V3+'bearcat.js').read())
s=sub(s,'FLY=.036;','FLY=.048;\nconst LIFT=16, Z=.56, VW=Math.round(400/Z), VH=Math.round(122/Z), UP=VH-122;')
a=s.index('const D2R'); b=s.index('const GUNS=')
s=s[:a]+"""// dive in from high up, level the guns on the line of riflemen, pull out and bank away
const D2R=Math.PI/180,KEYS=[[0,10,3],[.07,13,14],[.16,18,5],[.42,14,4],[.52,0,16],[.66,-19,46],[1,-16,30]];
const key=(t,c)=>{for(let i=1;i<KEYS.length;i++)if(t<=KEYS[i][0]){const a=KEYS[i-1],b=KEYS[i];let u=(t-a[0])/(b[0]-a[0]);u=u*u*(3-2*u);return a[c]+(b[c]-a[c])*u}return KEYS[KEYS.length-1][c]};
const PATH=[];{let y=-92;for(let i=0;i<=220;i++){const t=i*.005;PATH.push(y);y+=830*Math.tan(key(t,1)*D2R)*.005}}
// a little rough air, steadiest while the guns are firing
const rough=t=>1-.75*smooth((t-.08)/.08)*(1-smooth((t-.4)/.1));
const PS=t=>{const i=clamp(t/.005,0,219),k=Math.floor(i);return{x:-70+830*t,y:lerp(PATH[k],PATH[k+1],i-k)+rough(t)*(1.8*Math.sin(t*14+.6)+.5*Math.sin(t*31+2)),p:(key(t,1)+.4*rough(t)*Math.sin(t*19))*D2R,roll:(key(t,2)+rough(t)*(3*Math.sin(t*10.5+1)+Math.sin(t*27)))*D2R}};
"""+s[b:]
# every round lands at its own depth on the ground surface
a=s.index('const aim=(tk,i,k)=>{'); b=s.index('function hitList()')
s=s[:a]+"""const depth=(i,k)=>3+jit[(k*11+i*29)%80]*24;
const aim=(tk,i,k)=>{const st=PS(tk),m=muz(tk,i),ang=nose(st)+(lerp(3,1,clamp((tk-FT0)/(FT1-FT0)))+(jit[(k*4+i)%80]-.5)*2.4)*D2R,z=depth(i,k),g=scroll(tk+FLY);
 let d=10,xx=m[0],yy=m[1];for(;d<900;d+=2){xx=m[0]+Math.cos(ang)*d;yy=m[1]+Math.sin(ang)*d;if(yy>=surf(xx+g)+z)break}return[xx,yy,z]};
"""+s[b:]
s=sub(s,'L.push({t:tk+FLY,w:p[0]+scroll(tk+FLY),y:p[1],i,k})','L.push({t:tk+FLY,w:p[0]+scroll(tk+FLY),y:p[1],z:p[2],i,k})')
s=sub(s,'FT0=.18,FT1=.47','FT0=.16,FT1=.42')
s=sub(s,'lerp(3,1,clamp','lerp(5,0,clamp')
s=sub(s,'ig=Math.min(.3,24/d)','ig=Math.min(.3,30/d)')
s=sub(s,'const L=32/d','const L=58/d')
s=s.replace("w=near?1:.72;","w=near?1.5:1.1;")
# zoomed-out view and the ground with depth
s=sub(s,"const back=backdrop(root),x=back.top,sx=back.under,HITS=hitsOfPass(),troops=riflemen(HITS,PS);","""const back=backdrop(root),HITS=hitsOfPass(),troops=riflemen(HITS,PS);
 const layer=c=>root.querySelector('.'+c);for(const c of['sc-far','sc-mid','sc-ground'])layer(c).style.top=(UP-LIFT)+'px';ground3d(layer('sc-ground'));
 const size=(c,res)=>{const e=layer(c);e.width=VW*res;e.height=VH*res;e.style.width=VW+'px';e.style.height=VH+'px';const g=e.getContext('2d');g.setTransform(res,0,0,res,0,(UP-LIFT)*res);return g};
 const x=size('sc-top',2.4),sx=size('sc-under',1.5);""")
s=sub(s,"x.clearRect(0,0,W,H);sx.clearRect(0,0,W,H);","x.clearRect(0,-200,VW,400);sx.clearRect(0,-200,VW,400);")
s=sub(s,"clamp(.1+(st.y-20)/110,0,.45)","clamp(.1+(st.y+50)/260,0,.45)")
s=s.replace("surf(cx+d+gs)+3-th","surf(cx+d+gs)+14-th").replace("surf(cx+d+gs)+3+th","surf(cx+d+gs)+14+th")
s=sub(s,"if(cx<-8||cx>408)continue;x.save();x.translate(cx,surf(h.w)+1.5);","if(cx<-8||cx>722)continue;x.save();x.translate(cx,surf(h.w)+h.z+1);x.scale(.7+h.z/40,.7+h.z/40);")
s=sub(s,"if(m[1]+20*dt+170*dt*dt>surf(m[0]+25*dt+gs))","if(m[1]+20*dt+170*dt*dt>surf(m[0]+25*dt+gs)+14)")
s=sub(s,"low=clamp((ps.y-36)/28,0,1)","low=clamp((ps.y-10)/34,0,1)")
s=sub(s,"if(cx<-20||cx>420)continue;","if(cx<-20||cx>734)continue;")
s=sub(s,"cx-rad,GY-rad*.9-age*6","cx-rad,surf(cx+gs)+14-rad*.9-age*6")
s=sub(s,"dirtBurst(x,floor,e,p[0],p[1],k*4+i,.8)","dirtBurst(x,xx=>floor(xx)+p[2],e,p[0],p[1],k*4+i,1.15)")

# the fighter a little larger, and bullet strikes that read at the smaller scale
s=s.replace("createRadialGradient(p[0]-GS*e,p[1],0,p[0]-GS*e,p[1],7)","createRadialGradient(p[0]-GS*e,p[1],0,p[0]-GS*e,p[1],12)").replace("x.arc(p[0]-GS*e,p[1],7,0,7)","x.arc(p[0]-GS*e,p[1],12,0,7)")
s=sub(s,"e,p[0],p[1],k*4+i,1.15)","e,p[0],p[1],k*4+i,1.9)")
r_bc=r
p=B26.replace(rif,r).replace(model,bm).replace(boomjs,'').replace(scene,s)
assert p!=B26 and bm in p and s in p
open('cmp/bearcat.html','w').write(p)
