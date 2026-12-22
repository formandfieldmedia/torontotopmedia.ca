# Turn a root-absolute build into a relative, WebP-only, noindex preview that opens from any folder.
import os,re,sys,shutil
S,D=sys.argv[1],sys.argv[2]
shutil.rmtree(D,ignore_errors=True); shutil.copytree(S,D)
for r,_,fs in os.walk(D):
  for f in fs:
    p=os.path.join(r,f)
    if f.endswith('.avif') or f in('CNAME','_headers'): os.remove(p); continue
    if not f.endswith('.html'): continue
    rel=os.path.relpath(p,D); depth=rel.count('/'); up='../'*depth or './'
    h=open(p,encoding='utf8').read()
    h=re.sub(r'<source type="image/avif"[^>]*>','',h); h=re.sub(r'<link rel="preload" as="image" type="image/avif"[^>]*>','',h)
    h=re.sub(r'<link rel="canonical"[^>]*><meta name="robots" content="[^"]*">','<meta name="robots" content="noindex">',h)
    def fix(m):
      a,u=m.group(1),m.group(2)
      if u.startswith('//'): return m.group(0)
      path,_,frag=u.partition('#'); path=path[1:]
      if path=='' or path.endswith('/'): path+= 'index.html'
      return f'{a}="{up}{path}{"#"+frag if frag else ""}"'
    h=re.sub(r'(href|src|data-src|data-module|data-idx|data-fb)="(/[^"]*)"',fix,h)
    h=re.sub(r'((?:data-)?srcset|imagesrcset)="([^"]*)"',lambda m:m.group(1)+'="'+re.sub(r'(^|, )/',lambda k:k.group(1)+up,m.group(2))+'"',h)
    h=h.replace('data-base="/"',f'data-base="{up}" data-pv')
    h=re.sub(r'url\((/assets/[^)]*)\)',lambda m:'url('+up+m.group(1)[1:]+')',h)
    # a url() inside a custom property resolves against the stylesheet that reads it (assets/), not the page
    h=re.sub(r'(--[\w-]+:)url\((/media/[^)]*)\)',lambda m:m.group(1)+'url(..'+m.group(2)+')',h)
    h=re.sub(r'url\((/media/[^)]*)\)',lambda m:'url('+up+m.group(1)[1:]+')',h)
    open(p,'w',encoding='utf8').write(h)
# stylesheet font URLs are relative to the css file
for f in os.listdir(D+'/assets'):
  if f.endswith('.css'):
    p=D+'/assets/'+f; c=open(p).read().replace('url(/assets/','url(./'); open(p,'w').write(c)
n=sum(len(fs) for _,_,fs in os.walk(D)); print(D,n,'files')
m=D+'/site.webmanifest'; t=open(m).read(); open(m,'w').write(t.replace('"/icon-','"icon-').replace('"start_url":"/"','"start_url":"./"'))
