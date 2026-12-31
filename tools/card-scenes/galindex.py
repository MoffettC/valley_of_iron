# a position picker and a gallery of all fifteen
import re,json,html
src=open('sites.js').read()
ids=re.findall(r"^ (\w+):\{name:'([^']*)',note:'([^']*)'",src,re.M)
assert len(ids)==15,len(ids)
p='cmp/both/index.html';s=open(p).read()
done='id="pos"' in s
def sub(a,b):
    global s
    if done: return
    assert a in s,a; s=s.replace(a,b,1)
sub('<div class="row" id="mix">','<div class="row" id="pos"><b>Position</b></div>\n<div class="row" id="mix">')
sub('</style>','.gal{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,250px),1fr));gap:10px;margin-top:8px;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}\n.gal button{display:block;padding:0 0 8px;text-align:left;overflow:hidden;font-weight:400}.gal img{display:block;width:100%}.gal strong,.gal span{display:block;padding:4px 8px 0}.gal button[aria-pressed=true]{outline:2px solid #e8b84a;background:#2a3020;color:#ece4cb}\nh2{font-size:14px;margin:14px 0 0;padding-left:max(16px,env(safe-area-inset-left,0px))}\n</style>')
cards=''.join(f'<button data-pos="{i}" aria-pressed="false"><img src="gal_{i}.jpg" alt="{html.escape(n,True)}" loading="lazy"><strong>{n}</strong><span>{t}</span></button>\n' for i,n,t in ids)
sub('<script>',f'<h2>All fifteen positions</h2>\n<div class="gal">\n{cards}</div>\n<script>')
sub("ft=2;\n","ft=2,pos='';\n")
sub("zz,fl,ft},'*')","zz,fl,ft,pos:pos||null},'*')")
sub("siege,peak,tw,zz,fl,ft}[b.parentNode.id]","siege,peak,tw,zz,fl,ft,pos}[b.parentNode.id]")
sub("if(id=='mix')mix=v;","if(id=='pos')pos=v;else if(id=='mix')mix=v;")
sub("else if(id=='style')style=v;","else if(id=='style'){style=v;pos=''}")
sub("Object.keys(MIXES).forEach(k=>add('mix',k,k));","Object.keys(MIXES).forEach(k=>add('mix',k,k));\n"+f"[['','None (use French look)'],{','.join(json.dumps([i,n],ensure_ascii=False) for i,n,t in ids)}].forEach(([v,l])=>add('pos',v,l));\n"+"document.querySelectorAll('.gal button').forEach(b=>b.onclick=()=>{pos=b.dataset.pos;update();scrollTo({top:0,behavior:'smooth'})});")
sub("const update=()=>{send(0);send(1);","const update=()=>{send(0);send(1);document.querySelectorAll('.gal button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pos==pos));")
sub("siege,peak,tw,zz,fl,ft,pos}[b.parentNode.id]","siege,peak,tw,zz,fl,ft,pos,style:pos?'-':style}[b.parentNode.id]")
open(p,'w').write(s)
# null means no position
for f in('cmp/both/bearcat.html','cmp/both/b26.html'):
    t=open(f).read();a="pos:m.pos??SETUP.pos,";assert a in t;open(f,'w').write(t.replace(a,"pos:m.pos===undefined?SETUP.pos:m.pos,",1))
