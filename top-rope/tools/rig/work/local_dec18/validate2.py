exec(open('fit.py').read().split('X={};Y={}')[0])
import importlib.util,sys
sp=importlib.util.spec_from_file_location('k','/home/user/bg/top-rope/tools/rig/k26_to_universal.py');K=importlib.util.module_from_spec(sp);sp.loader.exec_module(K);convert=K.convert;slerp=K.slerp
def sample(tt,key,f,dim):
    t=tt['t']; v=np.array(tt[key],float).reshape(-1,dim)
    import bisect; i=bisect.bisect_right(t,f)-1
    if i>=len(t)-1: return v[-1]
    a,b=t[i],t[i+1]; u=(f-a)/(b-a)
    return slerp(v[i]/np.linalg.norm(v[i]),v[i+1]/np.linalg.norm(v[i+1]),u) if dim==4 else v[i]+u*(v[i+1]-v[i])
QE=[];PE=[];miss=set()
for k in pairs:
    r=loadraw(raws[k]); o=loadret(k); c=convert(r,'x')
    A=o['performers'][0]; B=c['performers'][0]; n=r['frames']
    for m,tt in A['tracks'].items():
        if m not in B['tracks']: miss.add(m); continue
        for f in range(n):
            if 'q' in tt: QE.append(np.degrees(2*np.arccos(min(1,abs(np.dot(sample(tt,'q',f,4),sample(B['tracks'][m],'q',f,4)))))))
            if 'p' in tt and 'p' in B['tracks'][m]: PE.append(np.linalg.norm(sample(tt,'p',f,3)-sample(B['tracks'][m],'p',f,3))/10000)
    for kk in ['_root','_hipsLocal']:
        for f in range(n): PE.append(np.linalg.norm(sample(A[kk],'p',f,3)-sample(B[kk],'p',f,3))/10000)
QE=np.array(QE);PE=np.array(PE)
print('rot deg: median %.2f p95 %.2f p99 %.2f max %.2f'%(np.median(QE),np.percentile(QE,95),np.percentile(QE,99),QE.max()))
print('pos mm: median %.2f p95 %.2f max %.2f'%(np.median(PE)*1000,np.percentile(PE,95)*1000,PE.max()*1000))
print('tracks in Savi clips but not produced:',miss)
