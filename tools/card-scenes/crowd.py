# six men to the hit point, spread over the whole depth of the ground
def crowd(path):
    s=open(path).read()
    def sub(a,b,c=1):
        nonlocal s
        assert a in s,(path,a); s=s.replace(a,b) if c==0 else s.replace(a,b,c)
    sub('s+u.lost*3,0)','s+u.lost*6,0)'); sub('i<u.lost*3;i++,d++,n++','i<u.lost*6;i++,d++,n++'); sub('let i=u.lost*3;i<u.hp*3;i++,n++','let i=u.lost*6;i<u.hp*6;i++,n++')
    sub('off:(i%3-1)*9+(R(n)-.5)*8,z:clamp((h.z??15)+(R(n+2)-.5)*14,2,31)','off:(i%6-2.5)*15+(R(n)-.5)*20,z:((v)=>v>104?v-24-R(n+9)*36:Math.max(6,v))((h.z??50)+(R(n+2)-.5)*60)')
    sub('const kind=u.type,side=(right<=left+3)?1:0,k=side?right++:left++;','const kind=u.type;')
    a=s.index('TROOPS.push({n,kind,man:i,live:1'); b=s.index('\n',a)
    s=s[:a]+"""let wx,z;for(let tries=0;tries<12;tries++){const q=++seat;wx=268+((q*.7548777)%1)*520;z=8+((q*.5698403)%1)*102;if(!IMP.some(h=>Math.abs(h.w-wx)<28&&Math.abs((h.z??50)-z)<14))break}
     TROOPS.push({n,kind,man:i,live:1,act:'fire',pose:kind=='heavy'?'kneel':['stand','kneel','run','stand','kneel'][i%5],wx,z})}});"""+s[b:]
    sub('let n=0,d=0,right=0,left=0;','let n=0,d=0,seat=0;')
    sub("for(const T of TROOPS){if(!T.doomed){T.z=Z0+R(T.n+5)*(Z1-Z0);if(DIR=='rl'&&T.wx<250)T.wx=250+R(T.n)*30}else T.z=clamp(T.z,Z0,Z1)}\n","")
    # only every other man makes for a trench, so the rest stay out on open ground
    sub('&&still&&T.snap!==TERRAIN){','&&still&&n%2==0&&T.snap!==TERRAIN){'); sub('for(let dz=-16;dz<=16;dz+=2)for(let dx=-22','for(let dz=-8;dz<=8;dz+=2)for(let dx=-22')
    sub('.84+z/150','.74+z/125',0)
    sub("kind=='heavy'&&T.man%3==0","kind=='heavy'&&T.man%6==0")
    sub('!fires(T,j))continue;','!fires(T,j)||n%4>1||(n+j*3)%5==0)continue;')
    open(path,'w').write(s)
for p in('cmp/both/bearcat.html','cmp/both/b26.html'):crowd(p)
