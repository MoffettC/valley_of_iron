# release: bombs leave level with the aircraft, small against it, evenly spaced, and nose over gradually
def rel(path):
    s=open(path).read()
    def sub(a,b):
        nonlocal s
        assert a in s,(path,a); s=s.replace(a,b,1)
    sub('t0=DROP(k)+dt,','t0=DROP(k)+dt*.3,')
    sub('vy:(p1.y-st.y)/(.004*SEC)+6,phase:k*2.3','vy:(p1.y-st.y)/(.004*SEC)+6,phase:k*2.3,nose:(([a,b])=>[b[0]-a[0],b[1]-a[1]])([proj(st,[-16,0,0]),proj(st,[20,0,0])])')
    a=s.index("   // its axis follows the way it is really travelling"); b=s.index('u*5+b.phase)',a)+len('u*5+b.phase)')
    s=s[:a]+"""   // it starts lined up with the aircraft that dropped it, then the fins swing the nose slowly into the fall
   const [nx,ny]=b.nose,a0=Math.atan2(ny,Math.abs(nx)),k=Math.pow(fr,1.7),wob=Math.sin(u*17+b.phase)*.11*Math.exp(-u*3.5),
     th=lerp(a0,1.15,k)+wob,dir=nx<0?-1:1,ad=.3*(1-.4*k),ax=Math.cos(th)*dir;
   bomb3(top,q.x,q.y,.84*bs,ax,ad,ad*.45-Math.sin(th),u*5+b.phase)"""+s[b:]
    open(path,'w').write(s)
rel('cmp/both/b26.html')
