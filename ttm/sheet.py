import sys,os,glob
from PIL import Image,ImageDraw
out=sys.argv[1]; files=sys.argv[2:]
W=6; T=260; rows=(len(files)+W-1)//W
im=Image.new('RGB',(W*T,rows*(T+18)),'white'); d=ImageDraw.Draw(im)
for i,f in enumerate(files):
    try:
        x=Image.open(f); x.draft('RGB',(T*2,T*2)); x=x.convert('L').convert('RGB'); x.thumbnail((T-6,T-6))
    except Exception as e: continue
    c,r=i%W,i//W; im.paste(x,(c*T+3,r*(T+18)+3)); d.text((c*T+3,r*(T+18)+T),str(i),fill='red')
im.save(out,quality=80)
