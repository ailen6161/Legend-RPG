# 고블린 보스 시트를 잘라 img/gb_atlas.webp 와 GBF 좌표(json)를 만든다.
# 사용: python3 tools/slice-goblin-boss.py assets-src/goblin-boss-sheet.webp /tmp/gb_atlas.png /tmp/gbf.json
# (pip install pillow numpy scipy) 결과 png를 webp(lossless)로 저장하고 json을 boss-goblin.js의 GBF에 붙여 넣는다.
import sys, json
from PIL import Image
import numpy as np
from scipy import ndimage
src, out_png, out_json = sys.argv[1:4]
im = Image.open(src).convert('RGBA'); A = np.array(im)
a = A[:, :, 3] > 30
# 글자 라벨 지우기: 라벨 영역 안에 완전히 들어가는 연결 성분만 제거
LAB = [(0,0,1408,27),(0,27,70,56),(0,170,75,198),(0,320,92,347),(700,320,892,347),(0,472,80,496),(0,613,226,641)]
lab, n = ndimage.label(a, structure=np.ones((3,3)))
for i, sl in enumerate(ndimage.find_objects(lab)):
    y0,y1,x0,x1 = sl[0].start, sl[0].stop, sl[1].start, sl[1].stop
    for (lx0,ly0,lx1,ly1) in LAB:
        if x0>=lx0 and x1<=lx1 and y0>=ly0 and y1<=ly1:
            A[sl][lab[sl]==i+1] = 0
a = A[:, :, 3] > 30
A[~a] = 0
BANDS = {'idle':(28,176,8),'walk':(176,321,8),'atk':(321,478,4),'hurt':(321,478,4),'death':(478,623,8),'roar':(623,768,6)}
EDG = [0,180,352,525,700,875,1048,1220,1408]
frames = {}
for name,(y0,y1,cnt) in BANDS.items():
    cols = range(4,8) if name=='hurt' else range(cnt)
    for k,c in enumerate(cols):
        x0,x1 = EDG[c],EDG[c+1]
        cell = a[y0:y1, x0:x1].copy()
        if name=='death':
            lu, nu = ndimage.label(cell, structure=np.ones((3,3)))
            for j,sl in enumerate(ndimage.find_objects(lu)):
                if sl[0].start+y0>=608: cell[sl][lu[sl]==j+1]=False
        # 가장 큰 성분과 그 주변(40px 이내)만 남김
        l2, n2 = ndimage.label(ndimage.binary_dilation(cell, iterations=2))
        if n2==0: continue
        sizes = ndimage.sum(cell, l2, range(1,n2+1))
        keep = np.zeros_like(cell)
        big = np.argmax(sizes)+1
        bsl = ndimage.find_objects(l2)[big-1]
        for j,s in enumerate(sizes):
            sl = ndimage.find_objects(l2)[j]
            near = not (sl[0].start>bsl[0].stop+8 or sl[0].stop<bsl[0].start-8 or sl[1].start>bsl[1].stop+8 or sl[1].stop<bsl[1].start-8)
            if name=='death' and sl[0].start+y0>=608 and j+1!=big: near=False
            if s>=40 and near: keep |= (l2==j+1)
        keep &= cell
        ys,xs = np.nonzero(keep)
        bx0,bx1,by0,by1 = xs.min(),xs.max()+1,ys.min(),ys.max()+1
        # 발 위치: 아래쪽 14줄의 x 중심
        fy = by1
        foot = keep[max(0,by1-14):by1]
        fx = np.nonzero(foot)[1].mean()
        frames[f'{name}{k}'] = dict(x=x0+bx0, y=y0+by0, w=bx1-bx0, h=by1-by0, fx=float(x0+fx), fy=int(y0+fy), col=c, keep=(keep[by0:by1,bx0:bx1]))
# 기준점: 열(grid)마다 idle 프레임의 발 위치를 기준으로 사용 (넘어지는 프레임이 흔들리지 않게)
colfx = {f['col']: f['fx'] for k,f in frames.items() if k.startswith('idle')}
out = {}
# 아틀라스로 다시 담기 (선반 배치)
items = sorted(frames.items(), key=lambda kv: -kv[1]['h'])
W = 1024; x=y=sh=0; pos={}
for k,f in items:
    if x+f['w']+2>W: x=0; y+=sh+2; sh=0
    pos[k]=(x,y); x+=f['w']+2; sh=max(sh,f['h'])
H = y+sh
atlas = np.zeros((H,W,4),np.uint8)
for k,f in frames.items():
    px,py = pos[k]
    sub = A[f['y']:f['y']+f['h'], f['x']:f['x']+f['w']].copy()
    sub[~f['keep']] = 0
    atlas[py:py+f['h'], px:px+f['w']] = sub
    # 기준점: 같은 열 idle 발 x, 그 줄 바닥 y
    base = f['fy'] if not k.startswith('death') else max(ff['fy'] for kk,ff in frames.items() if kk.startswith('death'))
    if k.startswith(('idle','walk','roar','death')):
        ax = colfx[f['col']] - f['x']
    else:
        ax = colfx[f['col']] - f['x']
    rowbase = max(ff['fy'] for kk,ff in frames.items() if kk[:-1]==k[:-1] or kk.rstrip('0123456789')==k.rstrip('0123456789'))
    out[k] = [int(px),int(py),int(f['w']),int(f['h']),int(round(ax)),int(rowbase-f['y'])]
Image.fromarray(atlas).save(out_png, lossless=True) if out_png.endswith('.webp') else Image.fromarray(atlas).save(out_png)
json.dump(out, open(out_json,'w'), separators=(',',':'))
print(len(out), W, H)
for k,v in out.items(): print(k, v, 'footx', round(frames[k]['fx']-frames[k]['x']), 'col', frames[k]['col'])
