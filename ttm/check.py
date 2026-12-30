import os,re,json,sys,html
D=sys.argv[1]; F=[];T={};Dd={};pages={}
for r,_,fs in os.walk(D):
  for f in fs:
    if f.endswith('.html'): p=os.path.join(r,f); pages['/'+os.path.relpath(p,D).replace('index.html','')]=open(p,encoding='utf8').read()
files=set('/'+os.path.relpath(os.path.join(r,f),D) for r,_,fs in os.walk(D) for f in fs)
disc=re.compile(r'(illustrative photograph\w*|photographie illustrative|not client work|pas de mandats? clients?|not taken at this location|non prise à cet endroit|not a client scan|pas un relevé client|library photograph\w*|concept (visuali[sz]ation|imagery|image)|visualisation conceptuelle|imagerie conceptuelle|(visual|image) reference|référence visuelle|stock (photo|image|footage)\w*|for illustration|à titre d’illustration|photo credit|crédit photo)',re.I)
ban=re.compile(r'\b(small|smaller|smallest|petite?s?|(?!Toronto\b)[A-ZÉ][\w.’-]+ Top Media|1,000\+|lorem|drone|aerial|LiDAR|headquartered|based in)\b',re.I)
for u,h in pages.items():
  t=re.search(r'<title>(.*?)</title>',h).group(1); d=re.search(r'name="description" content="([^"]*)"',h).group(1)
  idx='noindex' not in h
  if idx: T.setdefault(t,[]).append(u); Dd.setdefault(d,[]).append(u)
  if idx and not re.search(r'rel="canonical" href="https://torontotopmedia\.ca'+re.escape(u)+'"',h): F.append(f'{u}: canonical')
  if len(re.findall(r'<h1[ >]',h))!=1: F.append(f'{u}: h1 count')
  if idx and not (25<=len(html.unescape(t))<=70): F.append(f'{u}: title length {len(html.unescape(t))}')
  if idx and not (70<=len(html.unescape(d))<=165): F.append(f'{u}: description length {len(html.unescape(d))}')
  for m in re.findall(r'<script type="application/ld\+json">(.*?)</script>',h,re.S):
    try: json.loads(m)
    except Exception as e: F.append(f'{u}: bad JSON-LD {e}')
  txt=re.sub(r'<[^>]+>',' ',re.sub(r'<script.*?</script>|<style.*?</style>','',h,flags=re.S))
  for m in ban.finditer(txt): F.append(f'{u}: banned "{m.group(0)}"')
  for m in disc.finditer(txt): F.append(f'{u}: disclaimer "{m.group(0)}" (no image labels)')
  for a in re.findall(r'(?:href|src)="(/[^"#?]*)',h):
    if a.endswith('/') and a not in pages: F.append(f'{u}: broken link {a}')
    elif not a.endswith('/') and a not in files: F.append(f'{u}: missing file {a}')
  for s in re.findall(r'srcset="([^"]*)"',h):
    for a in re.findall(r'(/[^ ,]+)',s):
      if a not in files: F.append(f'{u}: missing image {a}')
  for a in re.findall(r'<img [^>]*>',h):
    if 'alt=' not in a: F.append(f'{u}: img without alt')
for k,v in list(T.items())+list(Dd.items()):
  if len(v)>1: F.append(f'duplicate title/description: {v}')
linked=set(a for h in pages.values() for a in re.findall(r'href="(/[^"#?]*)"',h))
for u in pages:
  if u not in linked and u not in('/','/404.html','/thanks/'): F.append(f'orphan: {u}')
sm=open(D+'/sitemap.xml').read(); locs=re.findall(r'<loc>https://torontotopmedia\.ca([^<]*)</loc>',sm)
for u in locs:
  if u not in pages or 'noindex' in pages[u]: F.append(f'sitemap bad: {u}')
# Deployed-files standard: no internal identifiers, other brands or development files anywhere in the deployed folder
# (scripts, styles, data and text files included), and nothing that belongs only in the private repository.
intern=re.compile(r'''(['"])(?!ttm)[a-z]tm[-:]|(?<!toronto)(?<!toronto )(?<![a-z])(?!toronto)[a-z]{4,} ?top ?media(?![a-z])|/home/''',re.I)
for r,_,fs in os.walk(D):
  for f in fs:
    p=os.path.join(r,f); rel='/'+os.path.relpath(p,D)
    if f.endswith(('.md','.mjs','.py','.csv','.map','.env')) or f.startswith('.env') or f in ('package.json','package-lock.json','library.json','library-fr.json','library-excluded.json'): F.append(f'{rel}: development file in the deployed folder'); continue
    if f.endswith(('.html','.js','.css','.json','.txt','.xml','.webmanifest','.svg')) or f in ('_headers','_redirects','CNAME'):
      m=intern.search(open(p,encoding='utf8',errors='ignore').read())
      if m: F.append(f'{rel}: internal reference "{m.group(0)}"')
words=sum(len(re.sub(r'<[^>]+>',' ',re.sub(r'<script.*?</script>','',h,flags=re.S)).split()) for h in pages.values())
print(f'{len(pages)} pages, {len(locs)} in sitemap, {words} words total, {len(F)} faults'); print('\n'.join(F[:80]))
