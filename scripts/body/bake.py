"""Makes src/assets/body.bin, the 3D body in the exercise figure.

    pip install numpy scipy fast_simplification
    python3 scripts/body/bake.py male_anatomy_mobile.glb src/assets/body.bin

The .glb comes from the npm package ecorche-body (models/). See README.md.
"""
import gzip, json, struct, sys
import numpy as np
from scipy.sparse import coo_matrix, diags
from scipy.spatial import cKDTree
import fast_simplification as fs

# ---- read the glb ----
b=open(sys.argv[1],'rb').read()
n=struct.unpack('<I',b[12:16])[0];g=json.loads(b[20:20+n]);bin=b[20+n+8:]
T={5126:'<f4',5121:'u1',5125:'<u4'};C={'SCALAR':1,'VEC3':3,'VEC4':4,'MAT4':16}
def acc(i):
    a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];k=C[a['type']]
    return np.frombuffer(bin,T[a['componentType']],a['count']*k,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,k)
P,N,COL,J,W,M,I,IB=[acc(i) for i in range(8)]
M=M.astype(int).ravel();I=I.reshape(-1,3)

# ---- muscle areas, smoothing, decimation ----
P=P.astype(float)
REG=['chest','frontDelts','sideDelts','rearDelts','traps','lats','upperBack','lowerBack','biceps','triceps','forearms','abs','obliques','glutes','abductors','adductors','quads','hamstrings','calves']
def rng(*a): return list(a)
MAP={'chest':[225,226,227,228,229,230],'frontDelts':[280,283],'sideDelts':[279,282],'rearDelts':[281,284],'traps':[203,206,205,208],
'upperBack':[204,207,287,288,291,292,293,294],'lats':[216,222],'lowerBack':[163,166,169,170],'biceps':[295,296,297,298,299,301],'triceps':[304,305,307,308],
'forearms':[313,315,319,320,321,322,331,332,334,336,337,338,339,342,343,344],'abs':[252,253],'obliques':[256,257,238,245],'glutes':[406,410],'abductors':[405,408,409,412],
'adductors':[436,437,438,441,443,444,445,448],'quads':[426,427,428,430,431,432,434,435],'hamstrings':[450,452,454,455,456,457],'calves':[472,473,475,476,478,479]}
n=len(P);F=np.zeros((n,20));
for k,r in enumerate(REG):F[np.isin(M,MAP[r]),k]=1
F[:,19]=1-F[:,:19].sum(1)
print({r:int(F[:,k].sum()) for k,r in enumerate(REG+['none'])})
# Fill in by shape where the source map is patchy, then grow regions into small gaps.
x=np.abs(P[:,0]);y=P[:,1];z=P[:,2]
g=(y>.80)&(y<.99)&(N[:,2]<-.15)&(x<.165)&(z<-.02);F[g]=0;F[g,REG.index('glutes')]=1
g=(y>1.0)&(y<1.285)&(N[:,2]>.35)&(x<.066);F[g]=0;F[g,REG.index('abs')]=1
lab=F.argmax(1);none=lab==19
ok=none&(y>.13)&(y<1.50)&(np.abs(P[:,0])<.50)&~((y>.47)&(y<.56)&(x<.25))
dd,nn_=cKDTree(P[~none]).query(P[ok]);src=np.where(~none)[0][nn_]
take=(dd<.03)&((N[ok]*N[src]).sum(1)>.4);ii=np.where(ok)[0][take];F[ii]=F[src[take]]
print({r:int(F[:,k].sum()) for k,r in enumerate(REG+['none'])})
e=np.vstack([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]);e=np.vstack([e,e[:,::-1]])
A=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(n,n)).tocsr();A.data[:]=1
L=diags(1/np.maximum(A.sum(1).A1 if hasattr(A.sum(1),'A1') else np.asarray(A.sum(1)).ravel(),1))@A
# mirror-average so both sides match
t=cKDTree(P);dist,mi=t.query(P*[-1,1,1]);print('mirror err',dist.mean(),dist.max())
F=(F+F[mi])/2
for _ in range(11):F=.4*F+.6*(L@F)
F/=F.sum(1,keepdims=True)
# geometry: ease the very fine surface noise a little
Q=P.copy()
head=P[:,1]>1.52
for _ in range(3):Q=np.where(head[:,None],Q,.6*Q+.4*(L@Q))
# decimate
v,f=fs.simplify(Q.astype(np.float32),I.astype(np.int32),target_count=30000,agg=3)
_,near=cKDTree(Q).query(v)
print('decimated',v.shape,f.shape)
# smooth normals from the dense eased mesh
fn=np.cross(Q[I[:,1]]-Q[I[:,0]],Q[I[:,2]]-Q[I[:,0]]);NN=np.zeros_like(Q)
for k in range(3):np.add.at(NN,I[:,k],fn)
NN/=np.linalg.norm(NN,axis=1,keepdims=True)+1e-9
if (NN*N).sum(1).mean()<0:NN=-NN
# curvature-ish occlusion: height of neighbours average along the normal, several scales
def cav(k):
    X=Q.copy()
    for _ in range(k):X=.5*X+.5*(L@X)
    return ((X-Q)*NN).sum(1)
c=cav(10)*260+cav(40)*110;print('cav',np.percentile(c,[1,10,50,90,99]))

# ---- pack ----
# reorder verts by first use in triangle order sorted spatially (helps gzip)
cen=v[f].mean(1);key=np.lexsort((cen[:,0].round(2),cen[:,2].round(2),cen[:,1].round(2)));f=f[key]
order=np.unique(f.ravel(),return_index=True);o=order[0][np.argsort(order[1])];inv=np.zeros(len(v),int);inv[o]=np.arange(len(o));f=inv[f];v=v[o];near=near[o]
n=len(v);lo=v.min(0);hi=v.max(0);q=np.round((v-lo)/(hi-lo)*65535).astype(np.uint16)
nn=NN[near];nq=np.clip(np.round(nn*127),-127,127).astype(np.int8)
Fv=F[near];top=np.argsort(-Fv,1)[:,:3];tw=np.round(np.take_along_axis(Fv,top,1)*255).astype(np.uint8)
Jv=J[near].astype(np.uint8);Wv=np.round(W[near]*255).astype(np.uint8);oo=np.argsort(-Wv.astype(int),1)[:,:3];Jv=np.take_along_axis(Jv,oo,1);Wv=np.take_along_axis(Wv,oo,1);Jv[Wv==0]=0
ao=np.clip(np.round((c[near]*-1+3)/6*255),0,255).astype(np.uint8)   # 128=flat, low=crease
def d16(a):
    x=np.diff(a.astype(np.int32),prepend=0);x=((x+32768)&0xffff)-32768;x=((x<<1)^(x>>31))&0xffff;x=x.astype(np.uint16);return (x&255).astype(np.uint8).tobytes()+(x>>8).astype(np.uint8).tobytes()
blob=b''.join(d16(q[:,k]) for k in range(3))
blob+=b''.join(nq[:,k].tobytes() for k in range(3))+ao.tobytes()
blob+=b''.join(top[:,k].astype(np.uint8).tobytes() for k in range(3))+b''.join(tw[:,k].tobytes() for k in range(3))
blob+=b''.join(Jv[:,k].tobytes() for k in range(3))+b''.join(Wv[:,k].tobytes() for k in range(3))
# indices: high-water delta
idx=f.ravel().astype(np.int32);blob+=d16(idx)
rest=np.linalg.inv(IB.reshape(-1,4,4).transpose(0,2,1))[:,:3,3]
head=json.dumps({'n':n,'i':len(idx),'lo':[round(float(x),5) for x in lo],'hi':[round(float(x),5) for x in hi],'rest':[[round(float(y),4) for y in x] for x in rest]},separators=(',',':')).encode()
raw=struct.pack('<I',len(head))+head+blob
z=gzip.compress(raw,9,mtime=0);open(sys.argv[2],'wb').write(z);print(n,len(idx)//3,len(raw),len(z))
