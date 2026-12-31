# the page takes a position and builds it
for path in('cmp/both/bearcat.html','cmp/both/b26.html'):
    s=open(path).read()
    for a,b in [("const build=()=>{root.innerHTML='';","const build=()=>{SITE=SITES[SETUP.pos]||null;root.innerHTML='';"),
                ("SETUP={units:m.units,","SETUP={pos:m.pos??SETUP.pos,units:m.units,"),
                ("style:m.style??SETUP.style,","style:SITES[m.pos]?.style??m.style??SETUP.style,")]:
        assert a in s,(path,a); s=s.replace(a,b,1)
    open(path,'w').write(s)
