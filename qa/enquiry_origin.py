#!/usr/bin/env python3
"""Every email link and form of this website says which company site and city the enquiry comes from.
Run on the finished pages: python3 enquiry_origin.py <folder>   (safe to run again)"""
import sys,os,re,json
from urllib.parse import quote,unquote
from html import unescape
CONF=json.loads(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'enquiry_origin.json'),encoding='utf8').read())
def page(s):
    fr=bool(re.search(r'<html[^>]*\blang="fr',s)); i=int(fr); S='\u00a0: ' if fr else ': '; b=CONF['brand']
    w=lambda a,c: c if fr else a
    foot='\n\n\n--\n'+w('Company','Entreprise')+S+b+'\n'+CONF['label'][i]+S+CONF['place'][i]+'\n'+w('Website','Site Web')+S+CONF['host']
    def link(m):
        P={}
        for v in filter(None,unescape(m[2] or '').split('&')):
            k,_,x=v.partition('='); P[k]=unquote(x)
        sub=re.sub(r'^\[[^\]]*\]\s*','',P.get('subject') or w('Enquiry','Demande')); q=lambda t:quote(t,safe="!~*'()")
        return 'href="mailto:%s?subject=%s&amp;body=%s"'%(m[1],q('[%s] %s'%(b,sub)),q(re.sub(r'\r?\n','\r\n',P.get('body') or foot)))
    s=re.sub(r'href="mailto:([^"?]+@[^"?]+)(?:\?([^"]*))?"',link,s)
    s=re.sub(r'data-origin="([^"]*)"',lambda m:m[0] if re.match('Company|Entreprise',m[1]) else 'data-origin="'+w('Company','Entreprise')+S+b+'\n'+re.sub('^'+re.escape(b)+'\n','',m[1])+'"',s)
    return re.sub(r'data-subj="\[[^\]]*\]','data-subj="['+b+']',s)
if __name__=='__main__':
    n=c=0
    for r,ds,fs in os.walk(sys.argv[1]):
        ds[:]=[d for d in ds if d not in('.git','node_modules')]
        for f in fs:
            if not f.endswith('.html'): continue
            p=os.path.join(r,f); t=open(p,encoding='utf8',newline='').read(); z=page(t); n+=1
            if z!=t: open(p,'w',encoding='utf8',newline='').write(z); c+=1
    print('enquiry origin:',n,'pages,',c,'changed')
