#!/usr/bin/env python3
"""Last pass over the finished pages: no sentence shown twice, each page shares its own photograph, step lists and idea
lists move with the reader. Run: python3 finish_pages.py <folder>   (safe to run again)"""
import sys,os,re,hashlib
from html import unescape,escape
ROOT=sys.argv[1]; SKIP={'next','src','node_modules','library','v','qa','.git'}
tx=lambda s:re.sub(r'\s+',' ',unescape(re.sub(r'<[^>]+>','',s))).strip()
CSS='''@media(prefers-reduced-motion:no-preference){@supports(animation-timeline:view()){@media screen{
.agr-l>li,.gd-l>li,.stp>li,.nrs li{position:relative}
.agr-l>li::after,.gd-l>li::after,.stp>li::after{content:"";position:absolute;left:0;right:0;top:-1px;height:2px;background:#e10600;transform-origin:0 50%;pointer-events:none;animation:fp-r linear both;animation-timeline:view();animation-range:entry 30% cover 46%}
@keyframes fp-r{0%{transform:scaleX(0)}60%{transform:scaleX(1)}100%{transform:scaleX(.14)}}
.gd-l>li::after{animation-name:fp-f}@keyframes fp-f{from{transform:scaleX(0)}to{transform:none}}
.gd-l>li :is(.num,.mono):first-child,.stp>li>:is(.num,.mono):first-child,.agr-l>li>.num{transform-origin:0 50%;animation:fp-n linear both;animation-timeline:view();animation-range:entry 20% cover 38%}@keyframes fp-n{0%{transform:scale(.7)}70%{transform:scale(1.7)}100%{transform:none}}
.agr-l>li>h3,.gd-l>li h3,.stp>li>h3,.nrs li>*{animation:fp-x linear both;animation-timeline:view();animation-range:entry 0% cover 24%}@keyframes fp-x{from{transform:translateX(var(--fp,26px))}to{transform:none}}
.nrs li:nth-child(2){--fp:52px}.nrs li:nth-child(3){--fp:78px}.nrs{overflow-x:clip}
.nrg dl dd{animation:fp-x linear both;animation-timeline:view();animation-range:entry 0% cover 24%;--fp:min(72px,14vw)}.nrg{overflow-x:clip}
.card.step{position:relative;animation:fp-s linear both;animation-timeline:view();animation-range:entry 0% cover 26%}@keyframes fp-s{from{transform:translateY(var(--st,18px))}to{transform:none}}.card.step:nth-child(2){--st:36px}.card.step:nth-child(3){--st:54px}.card.step:nth-child(4){--st:72px}
.card.step::after{content:"";position:absolute;left:-1px;right:-1px;top:-1px;height:3px;background:#e10600;transform-origin:0 50%;animation:fp-f linear both;animation-timeline:view();animation-range:cover var(--sa,10%) cover var(--sb,22%)}.card.step:nth-child(2){--sa:18%;--sb:30%}.card.step:nth-child(3){--sa:26%;--sb:38%}.card.step:nth-child(4){--sa:34%;--sb:46%}
}}}
'''
name='finish.'+hashlib.sha256(CSS.encode()).hexdigest()[:8]+'.css'; A=os.path.join(ROOT,'assets')
for n in os.listdir(A):
    if re.match(r'finish\.[0-9a-f]{8}\.css$',n) and n!=name: os.remove(os.path.join(A,n))
open(os.path.join(A,name),'w',encoding='utf8',newline='').write(CSS)
LINK='<link rel="stylesheet" href="/assets/%s">'%name
g=lambda t,k:(re.search(r'\s%s="([^"]*)"'%k,t) or [None,''])[1]
def shot(s):
    m=s[s.find('<main'):]
    for p in re.finditer(r'<picture\b.*?</picture>|<img\b[^>]*>',m,re.S):
        p=p[0]; i=re.search(r'<img\b[^>]*>',p); i=i and i[0]
        if not i: continue
        w,h=g(i,'width'),g(i,'height')
        if not(w.isdigit() and h.isdigit()) or int(h)>int(w) or int(h)==0: continue
        c=[]
        for q in re.findall(r'srcset="([^"]*)"',p): c+=[(int(b),a) for a,b in re.findall(r'(/[^\s,]+\.(?:webp|jpe?g))\s+(\d+)w',q)]
        u=g(i,'src')
        if re.match(r'/.*\.(webp|jpe?g)$',u):
            k=re.search(r'-(\d{3,4})\.',u); c.append((int(k[1]) if k and int(k[1])<=int(w) else int(w),u))
        c=sorted(x for x in c if x[0]>=1200 and os.path.exists(os.path.join(ROOT,x[1].lstrip('/'))))
        if c: return c[0][1],c[0][0],round(c[0][0]*int(h)/int(w)),g(i,'alt')
n=dict(pages=0,share=0,caption=0,row=0,closing=0)
for d,D,F in os.walk(ROOT):
    D[:]=[x for x in D if x not in SKIP and not x.startswith('.')]
    if 'index.html' not in F: continue
    p=os.path.join(d,'index.html'); s0=s=open(p,encoding='utf8',newline='').read()
    if '<main' not in s: continue
    n['pages']+=1; rel=os.path.relpath(d,ROOT); M=s.find('<main'); body=tx(s[M:])
    desc=re.search(r'name="description" content="([^"]*)"',s); desc=unescape(desc[1]) if desc else ''
    m=re.search(r'<p class="tg-q[^"]*">(.*?)</p>',s,re.S)
    if m and desc and body.count(tx(m[1]))>1 and desc not in body: s=s[:m.start(1)]+escape(desc,quote=False)+s[m.end(1):]; n['caption']+=1
    l=re.search(r'<p class="[^"]*\blede\b[^"]*"[^>]*>(.*?)</p>',s,re.S)
    if l:
        for r in re.finditer(r'<div[^>]*><dt>[^<]*</dt><dd>(.*?)</dd></div>',s,re.S):
            if tx(r[1])==tx(l[1]): s=s[:r.start()]+s[r.end():]; n['row']+=1; break
    m=re.search(r'\s*<p class="cl-n">(.*?)</p>',s,re.S)
    if m and tx(s[M:]).count(tx(m[1]))>1: s=s[:m.start()]+s[m.end():]; n['closing']+=1
    o=re.search(r'(<meta property="og:image" content=")(https://[^/"]+)/og\.(?:jpg|png)"',s)
    if o and rel not in('.','fr','en'):
        t=shot(s)
        if t:
            s=s[:o.start()]+o[1]+o[2]+t[0]+'"'+s[o.end():]; n['share']+=1
            for k,v in(('width',t[1]),('height',t[2])): s=re.sub(r'(og:image:%s" content=")\d+'%k,lambda z:z[1]+str(v),s,count=1)
            if t[3]: s=re.sub(r'((?:og|twitter):image:alt" content=")[^"]*',lambda z:z[1]+t[3],s)
            s=re.sub(r'(og:image:type" content=")[^"]*',lambda z:z[1]+('image/webp' if t[0].endswith('webp') else 'image/jpeg'),s)
            s=re.sub(r'(name="twitter:image" content=")[^"]*',lambda z:z[1]+o[2]+t[0],s)
    s=re.sub(r'<link rel="stylesheet" href="/assets/finish\.[0-9a-f]+\.css">','',s).replace('</head>',LINK+'</head>',1)
    s=re.sub(r'<figcaption>\s*</figcaption>|<p class="fr-cl">\s*</p>','',s)
    if s!=s0: open(p,'w',encoding='utf8',newline='').write(s)
if not os.path.exists(os.path.join(ROOT,'llms.txt')):  # a plain summary of the site for readers that do not open every page
    L={0:[],1:[]}; host=''; h=open(os.path.join(ROOT,'index.html'),encoding='utf8').read(); brand=unescape((re.search(r'og:site_name" content="([^"]*)"',h) or re.search(r'<title>([^<]*)',h))[1])
    for d,D,F in os.walk(ROOT):
        D[:]=[x for x in D if x not in SKIP and not x.startswith('.')]; rel=os.path.relpath(d,ROOT); fr=rel.split('/')[0]=='fr'
        if 'index.html' not in F or len(rel.split('/'))>(3 if fr else 2): continue
        s=open(os.path.join(d,'index.html'),encoding='utf8').read(); c=re.search(r'rel="canonical" href="([^"]*)"',s); t=re.search(r'<title>([^<]*)',s); q=re.search(r'name="description" content="([^"]*)"',s)
        if c and t and q and 'content="noindex' not in s: L[fr].append((c[1],re.sub(r' [|·–—] [^|·–—]*$','',unescape(t[1])),unescape(q[1])))
    o='\n'.join('## %s\n\n%s\n'%(k,'\n'.join('- [%s](%s): %s'%(t,u,q) for u,t,q in sorted(v,key=lambda x:(x[0].count('/'),x[0]))[:120])) for k,v in(('Pages in English',L[0]),('Pages en français',L[1])))
    open(os.path.join(ROOT,'llms.txt'),'w',encoding='utf8').write('# %s\n\n%s'%(brand,o)); n['summary']=len(L[0])+len(L[1])
print(name,n)
