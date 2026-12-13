import sys, zlib, struct, json
def load(f):
    d=open(f,'rb').read(); i=8; idat=b''; 
    while i<len(d):
        n,=struct.unpack('>I',d[i:i+4]); t=d[i+4:i+8]; c=d[i+8:i+8+n]
        if t==b'IHDR': w,h,bd,ct=struct.unpack('>IIBB',c[:10])
        if t==b'IDAT': idat+=c
        i+=12+n
    bpp={2:3,6:4}[ct]; raw=zlib.decompress(idat); s=w*bpp; out=bytearray(); prev=bytearray(s); p=0
    for y in range(h):
        f=raw[p]; line=bytearray(raw[p+1:p+1+s]); p+=1+s
        for x in range(s):
            a=line[x-bpp] if x>=bpp else 0; b=prev[x]; c=prev[x-bpp] if x>=bpp else 0
            if f==1: line[x]=(line[x]+a)&255
            elif f==2: line[x]=(line[x]+b)&255
            elif f==3: line[x]=(line[x]+(a+b)//2)&255
            elif f==4:
                pa,pb,pc=abs(b-c),abs(a-c),abs(a+b-2*c); pr=a if pa<=pb and pa<=pc else (b if pb<=pc else c); line[x]=(line[x]+pr)&255
        out+=line; prev=line
    return w,h,bpp,out
def px(img,x,y): w,h,bpp,o=img; i=(y*w+x)*bpp; return o[i:i+3]
A,B=load(sys.argv[1]),load(sys.argv[2]); ra,rb=json.loads(sys.argv[3]),json.loads(sys.argv[4])
W,H=min(ra[2],rb[2]),min(ra[3],rb[3]); tot=0; big=0; n=0
for y in range(0,H,2):
    for x in range(0,W,2):
        a=px(A,ra[0]+x,ra[1]+y); b=px(B,rb[0]+x,rb[1]+y); d=max(abs(a[k]-b[k]) for k in range(3)); tot+=d; big+= d>16; n+=1
print(f'mean channel diff {tot/n:.2f}/255, pixels off by >16: {100*big/n:.2f}%')
# where: cluster the off pixels into a coarse 40px grid
from collections import Counter
cells=Counter()
for y in range(0,H,2):
    for x in range(0,W,2):
        a=px(A,ra[0]+x,ra[1]+y); b=px(B,rb[0]+x,rb[1]+y)
        if max(abs(a[k]-b[k]) for k in range(3))>16: cells[(x//40*40,y//40*40)]+=1
print('cells (x,y within region):', cells.most_common(8))
