# length of fight: hook the setting and the fire/smoke layer into both pages
for _p,_u in [('cmp/both/bearcat.html','sx'),('cmp/both/b26.html','under')]:
    s=open(_p).read()
    def sub(a,b,n=1):
        global s
        assert s.count(a)>=1,(_p,a)
        s=s.replace(a,b,n)
    sub('SET.tw,SET.zz)','SET.tw,SET.zz,SET.ft)')
    sub('fl:1},draw;','fl:1,ft:2},draw;')
    sub('fl:m.fl??SETUP.fl};build()','fl:m.fl??SETUP.fl,ft:m.ft??SETUP.ft};build()')
    sub('back.move(t);','back.move(t);drawFight(%s,SET.ft,gs);'%_u)
    open(_p,'w').write(s)
h=open('cmp/both/index.html').read()
if 'id="ft"' not in h:
    def si(a,b):
        global h
        assert a in h,a
        h=h.replace(a,b,1)
    si('<div class="row" id="siege">','<div class="row" id="ft"><b>Length of fight (never drops in a game)</b></div>\n<div class="row" id="siege">')
    si("zz=2,fl=1;","zz=2,fl=1,ft=2;")
    si("zz,fl},'*')","zz,fl,ft},'*')")
    si("tw,zz,fl}[","tw,zz,fl,ft}[")
    si("else if(id=='fl')fl=v;","else if(id=='fl')fl=v;else if(id=='ft')ft=v;")
    si("frames.forEach((f,i)=>f.addEventListener","[[0,'0 first contact'],[1,'1'],[2,'2'],[3,'3'],[4,'4'],[5,'5 long battle']].forEach(([v,l])=>add('ft',v,l));\nframes.forEach((f,i)=>f.addEventListener")
    si("the flight path,","the flight path, how long the fight has gone on,")
    open('cmp/both/index.html','w').write(h)
