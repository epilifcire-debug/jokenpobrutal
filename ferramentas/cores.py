import sys,numpy as np,colorsys
from PIL import Image
n=sys.argv[1];a=np.asarray(Image.open(f'../maos/{n}_tex.jpg').convert('RGB')).astype(float)/255
r,g,b=a[...,0],a[...,1],a[...,2];mx=a.max(-1);mn=a.min(-1);s=(mx-mn)/np.maximum(mx,1e-6)
sm=lambda x,p,q:np.clip((x-p)/(q-p),0,1)
azul=sm(b-r,.08,.25);pele=sm(r-b,.05,.14)*(1-azul)
from PIL import ImageFilter as IF
pele=np.asarray(Image.fromarray((pele*255).astype("u1")).filter(IF.MedianFilter(13)).filter(IF.GaussianBlur(1.5))).astype(float)/255
lum=(a@[.3,.59,.11])[...,None]
verm=np.clip(lum*np.array([2.35,.42,.38]),0,1);mar=a*np.array([.50,.40,.34])
o=a*(1-azul-pele)[...,None]+verm*azul[...,None]+mar*pele[...,None]
Image.fromarray((np.clip(o,0,1)*255).astype('u1')).save(f'../maos/{n}_escura.jpg',quality=90)
