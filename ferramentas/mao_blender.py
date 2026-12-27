"""Corrige a deformação da mão no Blender: pesos por calor + formas corretivas por dedo dobrado.
Entrada: d_*.{f32,u32,u8} e d.json (dump.mjs). Saída: b_*.npy lidos por monta.mjs."""
import bpy,json,numpy as np
from mathutils import Matrix
from math import pi
P=np.fromfile('d_pos.f32','f4').reshape(-1,3).astype(float);F=np.fromfile('d_idx.u32','u4').reshape(-1,3);D=json.load(open('d.json'))
nomes,pais=D['nomes'],D['pais'];B=len(nomes);R=np.zeros((B,3))
for i in range(B):R[i]=np.array(D['pos'][i])+(R[pais[i]] if pais[i]>=0 else 0)
tips={k:np.array(v) for k,v in D['tips'].items()};ix={n:i for i,n in enumerate(nomes)}
# solda as emendas de textura para o Blender ver uma pele só
_,ini,volta=np.unique(np.round(P,5),axis=0,return_index=True,return_inverse=True);volta=volta.ravel();S=P[ini];FS=volta[F];FS=FS[(FS[:,0]!=FS[:,1])&(FS[:,1]!=FS[:,2])&(FS[:,0]!=FS[:,2])]
# ---- mesmas rotações do mao3d.js ----
DED=['index','middle','ring','pinky'];X=np.array([1.,0,0]);Y=np.array([0,1.,0])
def rot(a,g):
    g*=pi/180;a=a/np.linalg.norm(a);K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]);return np.eye(3)+np.sin(g)*K+(1-np.cos(g))*K@K
eixo={}
for d in DED+['thumb']:
    J=[R[ix[d+str(j)]] for j in(1,2,3)]+[tips[d]]
    for j in range(3):eixo[d+str(j+1)]=np.cross(J[j+1]-J[j],X)
PAPEL=dict(index=[-8,2,2,-4],middle=[-8,2,2,0],ring=[-8,2,2,3],pinky=[-8,2,2,5],thumb=[8,-8,0,0])
def ossos(p):
    L=[np.eye(3) for _ in range(B)]
    for d in DED:
        for j in range(3):L[ix[d+str(j+1)]]=rot(X,p[d][3] if j==0 else 0)@rot(eixo[d+str(j+1)],p[d][j])
    c,f,b,k=p['thumb'];L[ix['thumb1']]=rot(Y,c)@rot(X,f);L[ix['thumb2']]=rot(Y,b);L[ix['thumb3']]=rot(Y,k)
    M=[None]*B
    for i in range(B):
        T=np.eye(4);T[:3,:3]=L[i];T[:3,3]=R[i]-(R[pais[i]] if pais[i]>=0 else 0);M[i]=T if pais[i]<0 else M[pais[i]]@T
    return M
def tira(M):
    o=[]
    for i,m in enumerate(M):
        q=np.eye(4);q[:3,3]=-R[i];o.append(m@q)
    return np.array(o)
# ---- Blender ----
bpy.ops.wm.read_factory_settings(use_empty=True);C=bpy.context
me=bpy.data.meshes.new('mao');me.from_pydata(S.tolist(),[],FS.tolist());me.update();ob=bpy.data.objects.new('mao',me);C.scene.collection.objects.link(ob)
ar=bpy.data.armatures.new('esq');ao=bpy.data.objects.new('esq',ar);C.scene.collection.objects.link(ao);C.view_layer.objects.active=ao;bpy.ops.object.mode_set(mode='EDIT')
for i,n in enumerate(nomes):
    b=ar.edit_bones.new(n);b.head=R[i];f=n[:-1]
    b.tail=(R[i]+[0,.26,0]) if n=='palm' else (tips[f]-(tips[f]-R[i])*.12 if n[-1]=='3' else R[i+1])
    if pais[i]>=0:b.parent=ar.edit_bones[nomes[pais[i]]]
bpy.ops.object.mode_set(mode='OBJECT')
ob.select_set(True);ao.select_set(True);C.view_layer.objects.active=ao;bpy.ops.object.parent_set(type='ARMATURE_AUTO')
W=np.zeros((len(S),B));g2i={g.index:ix[g.name] for g in ob.vertex_groups}
for v in me.vertices:
    for g in v.groups:W[v.index,g2i[g.group]]=g.weight
print('sem peso',(W.sum(1)<1e-4).sum())
np.save('b_calor.npy',W)
# pesos antigos separam bem um dedo do outro; os de calor levam a base do polegar e os nós dos dedos junto
JO=np.fromfile('d_j.u8','u1').reshape(-1,4)[ini];WO=np.fromfile('d_w.f32','f4').reshape(-1,4)[ini];V=np.zeros_like(W)
for k in range(4):np.add.at(V,(np.arange(len(S)),JO[:,k]),WO[:,k])
W/=np.maximum(W.sum(1,keepdims=True),1e-9)
import sys
MODO=sys.argv[1] if len(sys.argv)>1 else 'mix'
if MODO=='velho':W=V
elif MODO=='mix':
    t=[ix['thumb'+c] for c in'123'];pol=np.clip((W[:,t].sum(1)+V[:,t].sum(1))*1.2,0,1)[:,None];W=V*(1-pol)+(.5*V+.5*W)*pol
o=np.argsort(-W,1)[:,:4];Q=np.zeros_like(W);np.put_along_axis(Q,o,np.take_along_axis(W,o,1),1);W=Q/Q.sum(1,keepdims=True)
for g in ob.vertex_groups:g.remove(range(len(S)))
for v,b in zip(*np.nonzero(W>0)):ob.vertex_groups[nomes[b]].add([int(v)],float(W[v,b]),'REPLACE')
mod=next(m for m in ob.modifiers if m.type=='ARMATURE');mod.use_deform_preserve_volume=True
cs=ob.modifiers.new('cs','CORRECTIVE_SMOOTH');cs.factor=.5;cs.iterations=12;cs.smooth_type='LENGTH_WEIGHTED';cs.use_pin_boundary=True
def normais(v):
    n=np.zeros_like(v);f=np.cross(v[FS[:,1]]-v[FS[:,0]],v[FS[:,2]]-v[FS[:,0]])
    for k in range(3):np.add.at(n,FS[:,k],f)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
N0=normais(S)
E=np.unique(np.sort(np.vstack([FS[:,[0,1]],FS[:,[1,2]],FS[:,[2,0]]]),1),axis=0);l0=np.linalg.norm(S[E[:,0]]-S[E[:,1]],axis=1);gr=np.bincount(E.ravel(),minlength=len(S)).astype(float)
def media(x):
    x=np.asarray(x,float);s=np.zeros_like(x);np.add.at(s,E[:,0],x[E[:,1]]);np.add.at(s,E[:,1],x[E[:,0]]);return s/(gr[:,None] if x.ndim>1 else gr)
def aperto(v):
    c=np.linalg.norm(v[E[:,0]]-v[E[:,1]],axis=1)/l0;lo=np.ones(len(S));hi=np.ones(len(S))
    for k in(0,1):np.minimum.at(lo,E[:,k],c);np.maximum.at(hi,E[:,k],c)
    return lo,hi
def alisa(v):
    # Taubin (alisa sem murchar) só onde a pele esticou ou comprimiu demais
    lo,hi=aperto(v);m=np.clip(np.maximum((.8-lo)/.3,(hi-1.3)/.5),0,1)
    for _ in range(6):m=np.maximum(m,media(m))
    m=np.clip(m*1.6,0,1)[:,None]
    for _ in range(ALISA):
        v=v+.6*m*(media(v)-v);v=v-.615*m*(media(v)-v)
    return v,m
import sys
ALISA=int(sys.argv[2]) if len(sys.argv)>2 else 40
def alvo(p):
    M=ossos(p)
    for i,n in enumerate(nomes):
        rest=np.array(ar.bones[n].matrix_local);q=np.eye(4);q[:3,3]=-R[i];ao.pose.bones[n].matrix=Matrix((M[i]@q@rest).tolist());C.view_layer.update()
    e=ob.evaluated_get(C.evaluated_depsgraph_get()).data;v=np.zeros(len(S)*3,'f4');e.vertices.foreach_get('co',v);return v.reshape(-1,3).astype(float),tira(M)
def corretiva(p,nos=()):
    v,T=alvo(p);v,m=alisa(v);A=np.einsum('vb,bij->vij',W,T);lbs=np.einsum('vij,vj->vi',A[:,:3,:3],S)+A[:,:3,3]
    print('erro no Blender x JS',np.abs(v-lbs).max().round(3))
    inv=np.linalg.inv(A[:,:3,:3]+1e-3*np.eye(3));d=np.einsum('vij,vj->vi',inv,v-lbs)
    # nós dos dedos: volume no lado de fora da junta dobrada
    for n,am,sg in nos:
        r=S-R[ix[n]];d+=(am*np.exp(-(r**2).sum(1)/sg**2)*np.clip(-N0[:,0],0,1))[:,None]*N0
    L=np.linalg.norm(d,axis=1);d*=np.minimum(1,.07/np.maximum(L,1e-9))[:,None]
    n=normais(np.einsum('vij,vj->vi',A[:,:3,:3],S+d)+A[:,:3,3])
    for _ in range(8):n=n*(1-.6*m)+.6*m*media(n)
    n=np.einsum('vji,vj->vi',A[:,:3,:3],n);n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9);dn=n-N0
    mexe=np.ones(len(S));mexe[(np.abs(W@np.ones(B)-1)<1)&(np.linalg.norm(d,axis=1)<8e-4)&(np.linalg.norm(dn,axis=1)<.08)]=0
    return d*mexe[:,None],dn*mexe[:,None],v
POS=json.load(open('poses.json'));out=[];post={}
for d in DED:
    q=dict(PAPEL);q[d]=POS['pedra'][d];x=corretiva(q,[(d+'1',.02,.055),(d+'2',.022,.045),(d+'3',.008,.03)]);out.append(x)
for k in('pedra','tesoura'):
    q=dict(PAPEL);q['thumb']=POS[k]['thumb'];out.append(corretiva(q,[]))
# onde a pele comprime muito, o contorno preto do avesso vira rabisco: afina ali
dob=np.array([np.clip((aperto(v)[0]-.35)/.4,0,1) for _,_,v in out]);dedo=dob[:4].argmin(0);dobra=dob[:4].min(0);pol=dob[4:].min(0);i1=np.linalg.norm(S-R[ix['index1']],axis=1);perto=(i1<.17)&(N0[:,0]>-.2)&(S[:,1]<R[ix['index1']][1]+.05);pol=np.where(perto,np.minimum(pol,np.minimum(dobra,np.clip((i1-.09)/.06,0,1))),pol);fino=np.ones(len(S))
# sulcos do modelo (linhas da palma e das juntas): o contorno saía por eles em pedaços
cava=S
for _ in range(3):cava=media(cava)
sulco=((cava-S)*N0).sum(1);print('sulco',np.percentile(sulco,[50,90,97,99]).round(4));fino=np.minimum(fino,np.clip(1-(sulco-.0007)/.0008,0,1))
for _ in range(3):fino=.4*fino+.6*media(fino)
for _ in range(3):dobra=.4*dobra+.6*media(dobra);pol=.4*pol+.6*media(pol)
fino=1.7*fino-.7;dobra=1.7*dobra-.7;pol=1.7*pol-.7 # negativo recolhe o contorno para dentro da pele: em zero ele brigaria com ela
np.save('b_morfo.npy',np.array([[d[volta],n[volta]] for d,n,_ in out],'f4'))
o=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,o,1);o[w<=0]=0;(o[volta].astype('u1')).tofile('b_j.u8');(w[volta]/w[volta].sum(1,keepdims=True)).astype('f4').tofile('b_w.f32');np.stack([fino,dobra,dedo,pol],1)[volta].astype('f4').tofile('b_fino.f32') # contorno: sempre, com o dedo dobrado, qual dedo, com o polegar fechado
np.load('b_morfo.npy').tofile('b_morfo.f32');print('ok',(fino<.5).mean())
