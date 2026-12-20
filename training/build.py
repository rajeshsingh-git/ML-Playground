"""Offline demonstration models. Only the exported JS is needed for serving."""
from pathlib import Path
import json, os
os.environ["NUMBA_NUM_THREADS"]="1"
import numpy as np
import xgboost as xgb
import lightgbm as lgb
from interpret.glassbox import ExplainableBoostingRegressor
from catboost import CatBoostRegressor
from sklearn.cluster import KMeans
from sklearn.linear_model import LogisticRegression

rng=np.random.default_rng(42)
X=rng.integers([6,1,0,5],[46,7,61,91],(3200,4))*[100,1,1,1]
area,beds,age,trip=X.T
y=105000+area*185+beds*16200-55000*np.log1p(age/8)-trip*1050+np.maximum(0,area-3000)*46+rng.normal(0,32500,len(X))
train=X[:2400]; target=y[:2400]; val=X[2400:]
def xt(n):
    if 'leaf' in n:return round(n['leaf'],4)
    child={c['nodeid']:c for c in n['children']}
    return [int(n['split'][1:]),n['split_condition'],xt(child[n['yes']]),xt(child[n['no']])]
def lt(n):
    if 'leaf_value' in n:return round(n['leaf_value'],4)
    return [n['split_feature'],n['threshold'],lt(n['left_child']),lt(n['right_child'])]
base=float(target.mean())
boost=xgb.XGBRegressor(n_estimators=100,max_depth=3,learning_rate=.078,base_score=base,n_jobs=2).fit(train,target)
light=lgb.LGBMRegressor(n_estimators=85,num_leaves=10,verbosity=-1,n_jobs=2).fit(train,target)
ebm=ExplainableBoostingRegressor(interactions=0,outer_bags=3,max_bins=64,n_jobs=1,random_state=17).fit(train,target)
models={'base':base,'background':train[:16].tolist(),
 'xgb':[xt(json.loads(t)) for t in boost.get_booster().get_dump(dump_format='json')],
 'light':[lt(t['tree_structure']) for t in light.booster_.dump_model()['tree_info']],
 'ebm':[float(ebm.intercept_),[[b[0].tolist(),v[1:-1].tolist()] for b,v in zip(ebm.bins_,ebm.term_scores_)]],
 'errors':{},'check':{},'mae':[]}
for name,m in [('xgb',boost),('light',light),('ebm',ebm)]:
    pred=m.predict(val)
    models['errors'][name]=sorted(np.ceil(abs(y[2400:]-pred)).astype(int).tolist())
    models['check'][name]=m.predict(val[:10]).tolist()
models['check']['inputs']=val[:10].tolist()
for i in range(1,101):
    models['mae'].append(round(float(np.mean(abs(y[2400:]-boost.predict(val,iteration_range=(0,i)))))))
# Conditional used-car price distributions from one fitted categorical model
brands=['Aster','Beacon','Cobalt','Drift']
cars=[[brands[i%4],i%13,int(rng.integers(0,161))] for i in range(2000)]
prices=[max(1500, [28000,36000,32000,44000][brands.index(b)]-a*1420-m*77+rng.normal(0,1400)) for b,a,m in cars]
cat=CatBoostRegressor(iterations=90,depth=5,verbose=False,allow_writing_files=False,thread_count=2).fit(cars,prices,cat_features=[0])
models['cars']=np.round(cat.predict([[b,a,m] for b in brands for a in range(13) for m in range(0,161,5)])).astype(int).reshape(4,13,-1).tolist()
Z=rng.uniform(0,1,(4000,4))
labels=rng.random(len(Z))<1/(1+np.exp(-(-.9+2.5*Z[:,0]+2*Z[:,1]-3*Z[:,2]-1.4*Z[:,3])))
logit=LogisticRegression().fit(Z,labels)
models['logit']=[float(logit.intercept_[0]),*logit.coef_[0].tolist()]
print('Models trained',flush=True)
from umap import UMAP
centers=np.array([[.22,.75,.33,.75,.45],[.8,.5,.8,.25,.77],[.6,.22,.42,.8,.18],[.3,.45,.9,.28,.4]])
start=centers[np.arange(96)%4]+rng.normal(0,.13,(96,5))
end=start+rng.normal(0,.09,start.shape)
end[::5]=np.roll(start,1,axis=0)[::5]
frames=np.clip(np.array([start+(end-start)*t for t in np.linspace(0,1,7)]),0,1)
flat=frames.reshape(-1,5)
projection=UMAP(n_neighbors=14,min_dist=.38,random_state=18,n_jobs=1).fit_transform(flat)
coords=(projection-projection.min(axis=0))/np.ptp(projection,axis=0)
groups=KMeans(4,n_init=8,random_state=21).fit_predict(flat)
models['map']=np.round(np.column_stack([coords,groups,flat]).reshape(7,96,-1),4).tolist()
Path(__file__).resolve().parents[1].joinpath('models.js').write_text('globalThis.MODELS='+json.dumps(models,separators=(',',':'))+';\n')
print('Exported dashboard data')
