#!/usr/bin/env python3
"""Local sections for the finished pages: each of the five services seen from this market, and the filming guide.
Reads local_pages.json beside it. Run: python3 local_pages.py <folder>   (safe to run again)"""
import sys,os,re,json,hashlib
from html import escape,unescape
H=os.path.dirname(os.path.abspath(__file__)); C=json.load(open(os.path.join(H,'local_pages.json'),encoding='utf8')); ROOT=sys.argv[1]
e=lambda s:escape(s,quote=True); HOST='https://'+C['host']
rd=lambda p:open(p,encoding='utf8',newline='').read()
def wr(p,s): os.makedirs(os.path.dirname(p),exist_ok=True); open(p,'w',encoding='utf8',newline='').write(s)
f=lambda u:os.path.join(ROOT,u.strip('/'),'index.html')
CSS='''.nrs,.nrg{box-sizing:border-box;color:#0b0b0b;padding:clamp(56px,7vw,120px) clamp(20px,4.4vw,88px)}.nrs *,.nrg *{box-sizing:border-box}
.nrs{background:#0a0a0a;color:#fff}.nrs+*{margin-top:0}.nrs header{display:grid;gap:18px clamp(28px,4vw,64px);align-items:end;margin:0 0 clamp(34px,4.4vw,72px)}
.nrs h2,.nrg h1,.nrg h2{margin:0;font-weight:700;letter-spacing:-.045em;line-height:.98;text-wrap:balance}.nrs h2{font-size:clamp(34px,4.6vw,80px);color:#fff}
.nrs header p{margin:0;color:#dcdcdc;max-width:60ch;font-size:clamp(17px,1.2vw,20px);line-height:1.55}
.nrs ol{list-style:none;margin:0;padding:0;display:grid;gap:34px clamp(24px,3.4vw,56px)}.nrs li{border-top:3px solid #e10600;padding-top:18px}
.nrs h3{margin:0 0 12px;font-size:clamp(22px,1.9vw,32px);line-height:1.1;letter-spacing:-.03em;font-weight:650;color:#fff;text-wrap:balance}.nrs li p{margin:0;color:#cfcfcf;font-size:clamp(16px,1.1vw,18px);line-height:1.56}
.nrs .nr-l{margin:clamp(30px,3.4vw,54px) 0 0}.nrs .nr-l a{color:#fff;font-weight:600;text-decoration:underline;text-underline-offset:5px;text-decoration-thickness:1px;display:inline-block;padding:8px 0}
.nrg{background:#fff;padding-top:clamp(112px,9vw,170px)}.nrg h1{font-size:clamp(44px,7vw,128px);margin:0 0 clamp(20px,2.4vw,40px)}.nrg .nr-le{margin:0;max-width:62ch;font-size:clamp(18px,1.45vw,24px);line-height:1.5}
.nrg h2{font-size:clamp(25px,2.5vw,42px);letter-spacing:-.035em;line-height:1.06}.nrg p,.nrg li,.nrg dd{line-height:1.58}
.nrg dl{margin:clamp(36px,4.6vw,76px) 0 0}.nrg dl>div{display:grid;gap:6px clamp(20px,4vw,64px);border-top:1px solid #0b0b0b;padding:18px 0 22px}.nrg dt{font-weight:500;color:#4a4a4a;margin:0}.nrg dd{margin:0;font-weight:640;font-size:clamp(18px,1.5vw,25px);line-height:1.3;letter-spacing:-.015em}
.nrg article{display:grid;gap:16px clamp(28px,4vw,64px);border-top:1px solid #cfcfcf;padding:clamp(34px,4.2vw,68px) 0}.nrg article p{margin:0;max-width:66ch;font-size:clamp(17px,1.15vw,19px)}.nrg article ul{margin:14px 0 0;padding-left:20px;display:grid;gap:8px}
.nrg .nr-s{margin-top:14px!important;font-size:14px!important;color:#555}.nrg .nr-s a,.nrg sup a{display:inline-block;min-width:26px;padding:2px 7px;margin-left:5px;border:1px solid #777;color:#e10600;font-size:13px;line-height:1.5;text-align:center;text-decoration:none;font-weight:500}.nrg sup{vertical-align:2px;line-height:0}
.nrg .nr-q{border-top:2px solid #0b0b0b;padding-top:clamp(28px,3vw,48px)}.nrg .nr-q h2{margin:0 0 14px}.nrg .nr-q>p{max-width:66ch;margin:0}.nrg .nr-q ol{list-style:decimal}.nrg article ul{list-style:disc}.nrg .nr-q ol{margin:22px 0 0;padding-left:26px;display:grid;gap:12px}.nrg .nr-q li{scroll-margin-top:110px;overflow-wrap:anywhere}.nrg .nr-q a,.nrg .nr-go{color:#0b0b0b;text-decoration:underline;text-underline-offset:4px}.nrg .nr-q li span{color:#555;font-size:14px;white-space:nowrap}
.nrg .nr-go{display:inline-block;margin-top:clamp(28px,3vw,48px);font-weight:650;font-size:20px;padding:8px 0}
.nrs :is(h2,h3,p,a),.nrg :is(h1,h2,p,dt,dd,li,a){font-family:inherit}
@media(min-width:900px){.nrs header{grid-template-columns:minmax(0,7fr) minmax(0,5fr)}.nrs ol{grid-template-columns:repeat(3,minmax(0,1fr))}.nrg dl>div,.nrg article{grid-template-columns:minmax(0,4fr) minmax(0,8fr)}}
'''.replace('#e10600',C.get('red','#e10600'))+C.get('css','')
css='near.'+hashlib.sha256(CSS.encode()).hexdigest()[:8]+'.css'
for n in os.listdir(os.path.join(ROOT,'assets')):
    if re.match(r'near\.[0-9a-f]{8}\.css$',n) and n!=css: os.remove(os.path.join(ROOT,'assets',n))
wr(os.path.join(ROOT,'assets',css),CSS)
def link(s): s=re.sub(r'<link rel="stylesheet" href="/assets/near\.[0-9a-f]+\.css">','',s); return s.replace('</head>','<link rel="stylesheet" href="/assets/%s"></head>'%css,1)
def section(k,i):
    S=C['core'][k]; g=C['url'][i]; t=lambda a,b:b if i else a
    return ('<!--near--><section class="nrs" aria-labelledby="nrs-h"><header><h2 id="nrs-h">%s</h2><p>%s</p></header><ol>%s</ol><p class="nr-l"><a href="%s">%s</a></p></section><!--/near-->'%(
        e(t('Three jobs we can picture here','Trois mandats qu’on imagine ici')),e(S['lead'][i]),''.join('<li><h3>%s</h3><p>%s</p></li>'%(e(p['h'][i]),e(p['p'][i])) for p in S['pts']),g,e(C['guide']['h'][i])))
def put(u,k,i):
    p=f(u); s=rd(p); s=re.sub(r'<!--near-->.*?<!--/near-->','',s,flags=re.S); m=(re.search(r'<div class="sec rv"><div><p class="eye">FAQ',s) or re.search(r'<section class="(?:faq|card cp faq)\b',s)) or re.search(r'<section class="x-sec x-enq',s)
    if not m: raise SystemExit('no place for the local section: '+u)
    q=''.join('<details><summary>%s</summary><p>%s</p></details>'%(e(x['q'][i]),e(x['a'][i])) for x in []) # questions stay with the page's own list
    wr(p,link(s[:m.start()]+section(k,i)+q+s[m.start():]))
def other(s):
    m=re.findall(r'hreflang="(en-CA|fr-CA)" href="([^"]+)"',s); return {a[:2]:b.replace(HOST,'') for a,b in m}
n=0
for k,u in C['services'].items():
    o=other(rd(f(u)))
    for i,l in enumerate(('en','fr')): put(o[l],k,i); n+=1
# the guide, in the shell of an ordinary page of this site
G=C['guide']; day=lambda d,i:(lambda y,m,dd:('%d %s %s'%(dd,'janvier février mars avril mai juin juillet août septembre octobre novembre décembre'.split()[m-1],y) if i else '%s %d, %s'%('January February March April May June July August September October November December'.split()[m-1],dd,y)))(d[:4],int(d[5:7]),int(d[8:]))
ol=other(rd(f(C['shell'])))
for i,l in enumerate(('en','fr')):
    t=lambda a,b:b if i else a; s=rd(f(ol[l])); s=re.sub(r'<!--near-->.*?<!--/near-->','',s,flags=re.S); U=C['url']; T,D=C['meta']['t'][i],C['meta']['d'][i]; full=T+' | '+C['brand'] if len(T+C['brand'])<=62 else T
    mk=lambda q:''.join(' <a href="#src-%d" aria-label="Source %d">%d</a>'%(x+1,x+1,x+1) for x in (q or []))
    main='<section class="nrg" aria-labelledby="nrg-h"><h1 id="nrg-h">%s</h1><p class="nr-le">%s</p><dl>%s</dl>%s<div class="nr-q"><h2>%s</h2><p>%s</p><ol>%s</ol></div><a class="nr-go" href="%s">%s</a></section>'%(
        e(G['h'][i]),e(G['lead'][i]),''.join('<div><dt>%s</dt><dd>%s<sup>%s</sup></dd></div>'%(e(x['k'][i]),e(x['v'][i]),mk(x['s'])) for x in G['facts']),
        ''.join('<article><h2>%s</h2><div>%s%s%s</div></article>'%(e(p['h'][i]),''.join('<p>%s</p>'%e(x[i]) for x in p['p']),'<ul>%s</ul>'%''.join('<li>%s</li>'%e(x[i]) for x in p['li']) if p.get('li') else '','<p class="nr-s">%s%s</p>'%(t('Official pages','Pages officielles'),mk(p['s'])) if p.get('s') else '') for p in G['parts']),
        t('Official pages','Pages officielles'),t('Rules change. Read the page again before you count on it, and ask the office when your shoot is not described there.','Les règles changent. Relisez la page avant de vous y fier, et posez la question au bureau si votre tournage n’y est pas décrit.'),
        ''.join('<li id="src-%d"><a href="%s" rel="noopener">%s</a> <span>%s %s</span></li>'%(a+1,e(x['url']),e(x['n'][i]),t('read','lue le'),day(x['read'],i)) for a,x in enumerate(G['sources'])),C['contact'][i],t('Plan a shoot with us','Planifier un tournage avec nous'))
    a=s.index('<main'); a=s.index('>',a)+1; b=s.index('</main>'); head,tail=s[:a],s[b:]
    oldt=re.search(r'<title>(.*?)</title>',head)[1]; oldd=re.search(r'<meta name="description" content="([^"]*)"',head)[1]
    head=head.replace(oldt,e(full)).replace(oldd,e(D))
    # links between the two languages, the canonical address and the page's own data
    def sw(z):
        for j,q in enumerate(('en','fr')): z=z.replace(HOST+ol[q]+'"',HOST+U[j]+'"')
        return z
    head=sw(head); head=re.sub(r'og/(?:privacy|confidentialite)[\w-]*\.png',C.get('og','og.png'),head)
    ld={'@context':'https://schema.org','@type':'Article','headline':G['h'][i],'description':D,'inLanguage':l+'-CA','mainEntityOfPage':HOST+U[i],'datePublished':C['checked'],'dateModified':C['checked'],'author':{'@type':'Organization','name':C['brand'],'url':HOST+'/'},'publisher':{'@type':'Organization','name':C['brand'],'url':HOST+'/'},'citation':[{'@type':'WebPage','name':x['n'][i],'url':x['url']} for x in G['sources']]}
    blocks=re.findall(r'<script type="application/ld\+json">.*?</script>',head,flags=re.S)
    for x in blocks:
        if re.search(r'BreadcrumbList|WebPage"|PrivacyPolicy',x) and '@graph' not in x and '#org' not in x: head=head.replace(x,'')
    head=head.replace('</head>','<script type="application/ld+json">%s</script></head>'%json.dumps(ld,ensure_ascii=False).replace('<','\\u003c'),1)
    for z in ('head','tail'):
        v=locals()[z]
        for j,q in enumerate(('en','fr')): v=re.sub(r'href="%s"(?=[^>]*(?:hreflang|lang)=)'%re.escape(ol[q]),'href="%s"'%U[j],v)
        v=v.replace(' aria-current="page"','')
        v=re.sub(r'(<nav class="crumbs".*?<span>)[^<]*(</span></nav>)',lambda m:m[1]+e(G['h'][i])+m[2],v,flags=re.S)
        if z=='head': head=v
        else: tail=v
    out=link(head+main+tail); assert out.count('<h1')==1; wr(f(U[i]),out); n+=1
# one link in the foot of every page, beside the page it follows, and the address in the sitemap
c=0
for r,ds,fs in os.walk(ROOT):
    ds[:]=[d for d in ds if d not in('.git','node_modules','assets','media')]
    for x in fs:
        if x!='index.html' and x!='404.html': continue
        p=os.path.join(r,x); s=rd(p); i=int(bool(re.search(r'<html[^>]*\blang="fr',s))); g=C['url'][i]; a=s.rfind('<footer')
        if a<0: continue
        ft=re.sub(r'<li data-near>.*?</li>','',s[a:]); m=re.search(r'<li[^>]*>\s*<a href="%s"[^>]*>.*?</a>\s*</li>'%re.escape(C['after'][i]),ft,flags=re.S)
        if m: ft=ft[:m.end()]+'<li data-near><a href="%s">%s</a></li>'%(g,t('Filming guide','Guide de tournage') if 0 else ('Guide de tournage' if i else 'Filming guide'))+ft[m.end():]
        z=s[:a]+ft
        if z!=s: wr(p,z); c+=1
sm=os.path.join(ROOT,'sitemap.xml')
if os.path.exists(sm):
    s=rd(sm)
    if '<sitemapindex' in s: sm=os.path.join(ROOT,C['sitemap']); s=rd(sm)
    for u in C['url']: s=re.sub(r'\s*<url>\s*<loc>%s</loc>.*?</url>'%re.escape(HOST+u),'',s,flags=re.S)
    alt=''.join('<xhtml:link rel="alternate" hreflang="%s" href="%s"/>'%(h,HOST+u) for h,u in zip(('en-CA','fr-CA'),C['url'])) if 'xmlns:xhtml' in s else ''
    s=s.replace('</urlset>',''.join('<url><loc>%s</loc>%s<lastmod>%s</lastmod></url>\n'%(HOST+u,alt if 'xhtml:link' in alt else '',C['checked']) for u in C['url'])+'</urlset>'); wr(sm,s)
print('local pages:',n,'written;',c,'pages link to the guide')
