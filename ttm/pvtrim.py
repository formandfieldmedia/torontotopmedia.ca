# Trim a relative preview (from relpreview.py) for publishing: one WebP width per image (largest ≤1600),
# delete media no page references, and describe the preview for search inside Claude.
import os,re,sys
D=sys.argv[1]; used=set()
def pick(ss):
  c=[(int(w),u) for u,w in re.findall(r'(\S+) (\d+)w',ss)]
  if not c: return ss
  ok=[x for x in c if x[0]<=1600] or [min(c)]; w,u=max(ok); return f'{u} {w}w'
for r,_,fs in os.walk(D):
  for f in fs:
    if not f.endswith('.html'): continue
    p=os.path.join(r,f); h=open(p,encoding='utf8').read()
    h=re.sub(r'((?:data-)?srcset)="([^"]*)"',lambda m:m.group(1)+'="'+pick(m.group(2))+'"',h)
    # the fallback <img> points at the one width kept for its photograph
    h=re.sub(r'(<source type="image/webp" (?:data-)?srcset="([^" ]+\.webp) \d+w"[^>]*><img (?:data-)?src=")([^"]+)"',lambda m:m.group(1)+m.group(2)+'"',h)
    for u in re.findall(r'(?:srcset|src)="([^" ]+\.webp)',h)+re.findall(r'url\(([^)]+\.webp)\)',h):
      used.add(os.path.normpath(os.path.join(r,u)))
    if os.path.relpath(p,D)=='index.html' and 'claude:search' not in h:
      h=h.replace('</title>','</title>\n<meta name="claude:search" content="Working preview of the Toronto Top Media website, an advertising, commercial and media production company in Toronto, in English and French.">',1)
    open(p,'w',encoding='utf8').write(h)
gone=0
for r,_,fs in os.walk(os.path.join(D,'media')):
  for f in fs:
    p=os.path.normpath(os.path.join(r,f))
    if p not in used: os.remove(p); gone+=1
n=sum(len(fs) for _,_,fs in os.walk(D)); m=sum(len(fs) for _,_,fs in os.walk(os.path.join(D,'media')))
print(f'{D}: {n} files ({m} media), removed {gone}')
