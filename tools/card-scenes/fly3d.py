import re
JS = r"""// 3D flight: the plane moves in depth as well as along the ground. z is depth (0 back of the ground, 120 front),
// s is size with distance, yaw turns the nose along the ground track. Keys: [time, z, size, extra screen height]
const FLIGHTS=[null,
 [[0,-30,.5,-12],[.12,0,.66,-9],[.25,26,.85,-4],[.45,52,1.02,0],[.65,82,1.22,0],[.85,118,1.45,-8],[1,145,1.62,-18]],
 [[0,150,1.65,-6],[.12,122,1.48,-4],[.28,80,1.2,0],[.45,50,1.0,0],[.68,22,.76,-7],[1,-14,.52,-18]]];
function flySpline(K,t,c){let i=0;while(i<K.length-2&&t>K[i+1][0])i++;const a=K[i],b=K[i+1],h=b[0]-a[0],u=Math.min(1,Math.max(0,(t-a[0])/h)),
  m=j=>{const p=K[Math.max(0,j-1)],q=K[Math.min(K.length-1,j+1)];return(q[c]-p[c])/(q[0]-p[0])},u2=u*u,u3=u2*u;
  return(2*u3-3*u2+1)*a[c]+(u3-2*u2+u)*h*m(i)+(-2*u3+3*u2)*b[c]+(u3-u2)*h*m(i+1)}
function PS(t){const st=PS0(t),K=FLIGHTS[SETUP.fl];if(!K)return{...st,z:40,s:1,yaw:0};
  const z=flySpline(K,t,1),vz=(flySpline(K,t+.02,1)-flySpline(K,t-.02,1))/.04,yaw=-Math.atan(vz*2.3/830);
  return{...st,y:st.y+flySpline(K,t,3),z,s:flySpline(K,t,2),yaw,roll:st.roll+Math.abs(yaw)*.18}}
"""
def patch(path, bc):
    s=open(path).read()
    def sub(a,b,n=None):
        nonlocal s
        c=s.count(a); assert c>=1 and (n is None or c==n),(path,a,c)
        s=s.replace(a,b)
    sub('const PS=t=>',JS+'const PS0=t=>',1)
    sub('view(v,st.p,st.roll)','view(v,st.p,st.roll,st.yaw)')
    if bc: sub('view([1,0,0],st.p,st.roll)','view([1,0,0],st.p,st.roll,st.yaw)')
    sub('function view(v,p,roll){','function view(v,p,roll,yw=0){',1)
    sub('c=Math.cos(YAW);s_=Math.sin(YAW)','c=Math.cos(YAW+yw);s_=Math.sin(YAW+yw)',1)
    sub('return[st.x+q[0]*MS,st.y-q[1]*MS]};','const m=MS*(st.s||1);return[st.x+q[0]*m,st.y-q[1]*m]};',1)
    # cached body frames, on a coarser grid now that heading changes too
    a=s.index('function frame(p,roll)'); b=s.index('function drawPlane(c,st,T)')
    if bc:
        a=s.rindex('const STEP_P=',0,a)
        s=s[:a]+"""const STEP_P=Math.PI/180,STEP_R=Math.PI/90,STEP_Y=Math.PI/60,cache=new Map();
function frame(p,roll,yaw=0){const i=Math.round(p/STEP_P),j=Math.round(roll/STEP_R),h=Math.round(yaw/STEP_Y),key=i+','+j+','+h;let f=cache.get(key);
 if(!f){raster({x:52,y:40,p:i*STEP_P,roll:j*STEP_R,yaw:h*STEP_Y});f=document.createElement('canvas');f.width=312;f.height=240;const g=f.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(off,0,0,312,240);cache.set(key,f)}return f}
"""+s[b:]
        sub('c.drawImage(frame(st.p,st.roll),st.x-52,st.y-40,104,80);','const Sc=st.s||1;c.drawImage(frame(st.p,st.roll,st.yaw),st.x-52*Sc,st.y-40*Sc,104*Sc,80*Sc);',1)
        # shadow on the ground under the plane, following its depth
        sub('const th=2.2*Math.sqrt(Math.max(0,1-(d/18)**2));','const th=2.2*st.s*Math.sqrt(Math.max(0,1-(d/18)**2));')
        sub('(cx+d,surf(cx+d+gs)+14-th)','(cx+d*st.s,surf(cx+d*st.s+gs)+Math.min(125,Math.max(3,st.z))-th)',1)
        sub('(cx+d,surf(cx+d+gs)+14+th)','(cx+d*st.s,surf(cx+d*st.s+gs)+Math.min(125,Math.max(3,st.z))+th)',1)
    else:
        s=s[:a]+"""function frame(p,roll,yaw=0){const i=Math.round(p*180/Math.PI),j=Math.round(roll*90/Math.PI),h=Math.round(yaw*60/Math.PI),key=i+','+j+','+h;let f=cache.get(key);
 if(!f){raster({x:CW/2,y:CH/2,p:i*Math.PI/180,roll:j*Math.PI/90,yaw:h*Math.PI/60});f=document.createElement('canvas');f.width=OW;f.height=OH;f.getContext('2d').drawImage(off,0,0);cache.set(key,f)}return f}
"""+s[b:]
        sub('c.drawImage(frame(st.p,st.roll),st.x-CW/2,st.y-CH/2,CW,CH);','const Sc=st.s||1;c.drawImage(frame(st.p,st.roll,st.yaw),st.x-CW*Sc/2,st.y-CH*Sc/2,CW*Sc,CH*Sc);',1)
        sub('const th=3*Math.sqrt(Math.max(0,1-(d/34)**2));','const th=3*st.s*Math.sqrt(Math.max(0,1-(d/34)**2));')
        sub('(st.x+d,surf(st.x+d+gs)+15-th)','(st.x+d*st.s,surf(st.x+d*st.s+gs)+Math.min(125,Math.max(3,st.z))-th)',1)
        sub('(st.x+d,surf(st.x+d+gs)+15+th)','(st.x+d*st.s,surf(st.x+d*st.s+gs)+Math.min(125,Math.max(3,st.z))+th)',1)
        # each bomb travels in depth from the bay to its mark, with its shadow on the ground below the whole way
        i=s.index('// its shadow closes in on the spot'); j=s.index('top.save();top.translate(q.x,q.y)',i)
        s=s[:i]+"""// its shadow runs along the ground under it and meets it at the burst
   const fr=clamp((t-b.t0)/(b.t-b.t0)),p0=PS(b.t0),zb=lerp(p0.z,b.z,fr),bs=lerp(p0.s,.72+b.z/120,fr);
   under.fillStyle=`rgba(8,10,4,${.14+.3*fr*fr})`;under.beginPath();under.ellipse(q.x,surf(q.x+scroll(t))+zb,(2+fr*3)*bs,(.8+fr*.9)*bs,0,0,7);under.fill();
   """+s[j:]
        sub('top.rotate(a);top.scale(1.3,1.3);','top.rotate(a);top.scale(1.3*bs,1.3*bs);',1)
    sub("peak:0,tw:2,zz:2},draw;","peak:0,tw:2,zz:2,fl:1},draw;",1)
    sub("zz:m.zz??SETUP.zz};build()","zz:m.zz??SETUP.zz,fl:m.fl??SETUP.fl};build()",1)
    open(path,'w').write(s)
patch('cmp/both/bearcat.html',True); patch('cmp/both/b26.html',False)
h=open('cmp/both/index.html').read()
if "id=\"fl\"" not in h:
    def si(a,b):
        global h
        assert a in h,a
        h=h.replace(a,b,1)
    si('<div class="row" id="siege">','<div class="row" id="fl"><b>Flight path</b></div>\n<div class="row" id="siege">')
    si("tw=2,zz=2;","tw=2,zz=2,fl=1;")
    si("peak,tw,zz},'*')","peak,tw,zz,fl},'*')")
    si("siege,peak,tw,zz}[","siege,peak,tw,zz,fl}[")
    si("else if(id=='zz')zz=v;","else if(id=='zz')zz=v;else if(id=='fl')fl=v;")
    si("frames.forEach((f,i)=>f.addEventListener","[[1,'A: sweeps toward you'],[2,'B: pulls away'],[0,'flat (before)']].forEach(([v,l])=>add('fl',v,l));\nframes.forEach((f,i)=>f.addEventListener")
    si("the French trench shape,","the French trench shape, the flight path,")
    open('cmp/both/index.html','w').write(h)

# draw the plane's attitudes ahead of time, in idle moments, so the first pass doesn't stutter
for _p in ['cmp/both/bearcat.html','cmp/both/b26.html']:
    s=open(_p).read()
    k="const build=()=>{root.innerHTML='';root.removeAttribute('style');draw=mount(root);acc=0};"
    assert k in s
    s=s.replace(k,"""let warmId=0;
const warmPlane=()=>{const id=++warmId;let i=0;const step=()=>{if(id!==warmId)return;const t0=performance.now();do{const st=PS(i/200);frame(st.p,st.roll,st.yaw);i++}while(i<=200&&performance.now()-t0<12);if(i<=200)setTimeout(step,0);else window.warmed=id};step()};
const build=()=>{root.innerHTML='';root.removeAttribute('style');draw=mount(root);acc=0;warmPlane()};""")
    open(_p,'w').write(s)
