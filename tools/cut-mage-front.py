"""마법사 정면(3/4) 스프라이트: assets-src/mage-sheet-src.webp의 Idle·Walk 3장을 잘라 img/c_mag_front·right·left*.png 생성.
저장소 루트에서 실행: python3 tools/cut-mage-front.py"""
from PIL import Image, ImageDraw
from collections import deque
src=Image.open('assets-src/mage-sheet-src.webp').convert('RGB')
def cut(box):
    im=src.crop(box); w,h=im.size; px=im.load()
    bgm=[[False]*w for _ in range(h)]
    def isbg(c): return max(c)-min(c)<14 and 160<c[0]<215
    q=deque()
    for x in range(w):
        for y in (0,h-1): q.append((x,y))
    for y in range(h):
        for x in (0,w-1): q.append((x,y))
    while q:
        x,y=q.popleft()
        if bgm[y][x] or not isbg(px[x,y]): continue
        bgm[y][x]=True
        for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
            nx,ny=x+dx,y+dy
            if 0<=nx<w and 0<=ny<h and not bgm[ny][nx]: q.append((nx,ny))
    out=Image.new('RGBA',(w,h))
    op=out.load()
    for y in range(h):
        for x in range(w):
            c=px[x,y]
            if not bgm[y][x] and not (max(c)-min(c)<22 and 140<c[0]<225): op[x,y]=c+(255,)
    return out.crop(out.getbbox())
TH=43
res=[]
for name,box in [('idle',(30,70,215,360)),('w1',(265,70,450,360)),('w2',(455,70,640,360))]:
    f=cut(box); print(name,f.size)
    res.append((name,f))
H0=res[0][1].size[1]
s=TH/H0
outs={}
for name,f in res:
    w,h=f.size; nw,nh=max(1,round(w*s)),max(1,round(h*s))
    # center sampling
    a=Image.new('RGBA',(nw,nh)); fp=f.load(); ap=a.load()
    for y in range(nh):
        for x in range(nw):
            # majority alpha in cell, color = median-ish via center
            x0,x1=int(x/s),int((x+1)/s); y0,y1=int(y/s),int((y+1)/s)
            cell=[fp[i,j] for i in range(x0,min(x1,w)) for j in range(y0,min(y1,h))]
            op=[c for c in cell if c[3]>0]
            if len(op)*2<len(cell): continue
            cx,cy=min(w-1,int((x+.5)/s)),min(h-1,int((y+.5)/s))
            c=fp[cx,cy]
            if c[3]==0: c=op[len(op)//2]
            ap[x,y]=c
    outs[name]=a; print(name,a.size)
import colorsys
def clean(a):
    w,h=a.size;p=a.load()
    for _ in range(2):
        rm=[]
        for y in range(h):
            for x in range(w):
                c=p[x,y]
                if c[3]==0: continue
                edge=any(not(0<=x+dx<w and 0<=y+dy<h) or p[x+dx,y+dy][3]==0 for dx,dy in((1,0),(-1,0),(0,1),(0,-1)))
                if not edge: continue
                hh,ss,vv=colorsys.rgb_to_hsv(*[v/255 for v in c[:3]])
                if ss<0.22 and vv>0.42: rm.append((x,y))
        for q in rm: p[q]=(0,0,0,0)
    return a
# 게임 마법사 캔버스 92x55, 발 y=49, 몸 중심 x=46
body={'idle':10,'w1':12,'w2':11}
fr={}
for k,a in outs.items():
    a=clean(a); c=Image.new('RGBA',(92,55)); c.paste(a,(46-body[k],49-a.size[1]),a); fr[k]=c
for n,k in {'c_mag_front':'idle','c_mag_front2':'w1','c_mag_right':'idle','c_mag_right_w1':'w1','c_mag_right_w2':'w2'}.items(): fr[k].save('img/'+n+'.png')
for n,k in {'c_mag_left':'idle','c_mag_left_w1':'w1','c_mag_left_w2':'w2'}.items(): fr[k].transpose(Image.FLIP_LEFT_RIGHT).save('img/'+n+'.png')
