const M=globalThis.MODELS
function predict(x,id='light',count=100){
 if(id==='logit')return 100/(1+Math.exp(-x.reduce((a,v,i)=>a+M.logit[i+1]*v/[200,50,80,200][i],M.logit[0])))
 if(id==='ebm')return M.ebm[1].reduce((s,[cuts,ys],i)=>s+ys[cuts.filter(c=>x[i]>=c).length],M.ebm[0])
 let total=id==='xgb'?M.base:0, trees=M[id]
 for(let i=0;i<Math.min(count,trees.length);i++){
  let n=trees[i]
  while(Array.isArray(n))n=n[(id==='light'?x[n[0]]<=n[1]:x[n[0]]<n[1])?2:3]
  total+=n
 }
 return total
}
// Exact interventional Shapley values for four features and a finite reference set.
function explain(x,id){
 let ref=id==='logit'?[[80,15,35,95],[120,20,40,120],[60,10,60,75],[90,25,20,100]]:M.background
 let v=Array.from({length:16},(_,m)=>ref.reduce((a,r)=>a+predict(x.map((f,i)=>m&(1<<i)?f:r[i]),id),0)/ref.length)
 return [v[0],x.map((_,i)=>v.reduce((a,z,m)=>m&(1<<i)?a:a+(v[m|(1<<i)]-z)*[.25,1/12,1/12,.25][m.toString(2).split('1').length-1],0))]
}
function quantile(a,c){return a[Math.min(a.length-1,Math.ceil((a.length+1)*c/100)-1)]}
function parseCSV(text){
 let rows=[],row=[],s='',q=false
 for(let i=0;i<text.length;i++){
  let ch=text[i]
  if(ch==='"'){if(q&&text[i+1]==='"'){s+='"';i++}else q=!q}
  else if(!q&&ch===','){row.push(s.trim());s=''}
  else if(!q&&/[\r\n]/.test(ch)){row.push(s.trim());if(row.some(Boolean))rows.push(row);row=[];s=''}
  else s+=ch
  if(rows.length>10000||row.length>=60)throw Error('Use up to 10,000 rows and 60 columns.')
 }
 if(q)throw Error('Unclosed quote in CSV.')
 row.push(s.trim());if(row.some(Boolean))rows.push(row)
 let h=rows.shift()||[]
 if(h.length<2||h.some(z=>!z)||new Set(h).size!==h.length||rows.length<4||rows.some(r=>r.length!==h.length))throw Error('Include unique headers, at least two columns and four complete, equally sized rows.')
 return {h,rows}
}
function neighbors(rows,j,x,cls){
 const train=rows.filter(r=>r[j]!==''&& (cls||Number.isFinite(+r[j])))
 if(train.length<3)throw Error('Provide three or more known target values.')
 const scales=x.map((_,i)=>{let vals=train.map(r=>r[i]).filter(Boolean).map(Number);return vals.length&&vals.every(Number.isFinite)?Math.max(1e-9,Math.max(...vals)-Math.min(...vals)):0})
 let near=train.map(r=>{let n=0,d=0;x.forEach((v,i)=>{if(i!==j&&v.trim()&&r[i]){n++;d+=scales[i]&&Number.isFinite(+v)?Math.min(1,Math.abs(v-r[i])/scales[i]):+(v!==r[i])}})
 return [n?d/n:Infinity,r[j]]}).filter(r=>Number.isFinite(r[0])).sort((a,b)=>a[0]-b[0]).slice(0,5)
 if(!near.length)throw Error('Enter at least one matching feature.')
 let votes=new Map(),sum=0,w=0
 for(let [d,t] of near){let k=1/(.001+d);w+=k;sum+=k*Number(t);votes.set(t,(votes.get(t)||0)+k)}
 return cls?[...votes].sort((a,b)=>b[1]-a[1])[0][0]:+(sum/w).toFixed(3)
}
if(typeof module!=='undefined')module.exports={predict,explain,quantile,neighbors,parseCSV}

