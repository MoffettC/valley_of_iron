# draw rounds and bombs with depth in both pages
def patch(path,bc):
    s=open(path).read()
    def sub(a,b):
        nonlocal s
        assert a in s,(path,a); s=s.replace(a,b,1)
    # ground fire: from the man's depth up to the aircraft's depth
    a=s.index('if(u<1.15){const a=clamp(u-.13)'); b=s.index('\n',a)
    s=s[:a]+"""if(u<1.15){const pl=PS(S.tf),A=[s0[0]+drift,s0[1],depthS(z),z],B=[s0[0]+drift+dir[0]*S.len*.8,s0[1]+dir[1]*S.len*.8,depthS(pl.z),pl.z];
       tracer3(x,A,B,clamp(u-.08),clamp(u),1.25,'90,220,90','215,255,190',gs)}"""+s[b:]
    if bc:
        a=s.index('function streak(c,m,p,u,near){'); b=s.index('function flash(c,m,p,age,near)')
        s=s[:a]+"""function streak(c,m,p,u,near,pl,gs){const A=[m[0],m[1],pl.s,pl.z+(near?6:-6)],B=[p[0],p[1],depthS(p[2]),p[2]],end=Math.min(1,u),from=Math.max(.04,u-.2);
 const age=u*FLY*LOOP/1000;if(u>.1&&age<.45){const q=along3(A,B,.06),r=along3(A,B,end);c.strokeStyle=`rgba(214,208,196,${.13*(1-age/.45)})`;c.lineWidth=(.5+age*2.4)*r.s;c.beginPath();c.moveTo(q.x,q.y);c.lineTo(r.x,r.y);c.stroke()}
 tracer3(c,A,B,from,end,near?2.1:1.6,'255,120,40','255,240,200',gs)}
"""+s[b:]
        sub('streak(c,m,p,(t-tk)/FLY,G.near)','streak(c,m,p,(t-tk)/FLY,G.near,PS(tk),gs)')
        sub('dirtBurst(x,xx=>floor(xx)+p[2],e,p[0],p[1],k*4+i,1.9)','dirtBurst(x,xx=>floor(xx)+p[2],e,p[0],p[1],k*4+i,1.7*depthS(p[2]))')
    else:
        a=s.index('top.save();top.translate(q.x,q.y);top.rotate(a);'); b=s.index("top.fillStyle='#d9b84a';top.fillRect(2.4,-1.8,.8,3.6);top.restore()",a); b=s.index('top.restore()',b)+len('top.restore()')
        s=s[:a]+"""// its axis follows the way it is really travelling: along, towards us and down
   const T=(b.t-b.t0)*SEC,vd=(b.z-p0.z)/T*2.2,vh=(b.z-p0.z)/T-q.vy,w=Math.sin(u*24+b.phase)*.3*Math.exp(-u*4.5);
   bomb3(top,q.x,q.y,1.45*bs,q.vx+GS,vd,vh+w*Math.hypot(q.vx+GS,q.vy),u*5+b.phase)"""+s[b:]
    open(path,'w').write(s)
patch('cmp/both/bearcat.html',True); patch('cmp/both/b26.html',False)
