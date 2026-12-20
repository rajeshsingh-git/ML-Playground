require('./models.js')
const {predict,explain,parseCSV,neighbors,quantile}=require('./engine.js'),assert=require('node:assert/strict')
for(let id of ['light','xgb','ebm']){
 let err=Math.max(...MODELS.check.inputs.map((x,i)=>Math.abs(predict(x,id)-MODELS.check[id][i])))
 console.log(id,'max prediction difference in dollars',err);assert(err<1)
 for(let x of MODELS.check.inputs){let [b,v]=explain(x,id);assert(Math.abs(b+v.reduce((s,n)=>s+n)-predict(x,id))<.001)}
 let a=MODELS.errors[id];assert(quantile(a,95)>quantile(a,80))
}
let {rows}=parseCSV('x,name,target\n1,"a,b",low\n2,a,low\n8,c,high\n9,d,high')
assert.equal(rows[0][1],'a,b');assert.equal(neighbors(rows,2,['9','d',''],true),'high')
assert.throws(()=>parseCSV('bad,"csv'))
console.log('Checks passed')
