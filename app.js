'use strict'
const $=id=>document.getElementById(id), esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const paths={
 sliders:'M4 5h8m4 0h4M4 12h2m4 0h10M4 19h10m4 0h2M12 3v4h4V3zM6 10v4h4v-4zM14 17v4h4v-4z',
 trend:'M3 3v17h18M6 14l5-6 4 3 6-7m-5 0h5v5',
 cluster:'M5 4a3 3 0 1 0 .01 0M17 3a2 2 0 1 0 .01 0M14 12a4 4 0 1 0 .01 0M4 16a2 2 0 1 0 .01 0M21 9h.01',
 pulse:'M2 12h5l3-9 4 18 3-9h5',text:'M3 4h18v13H9l-6 4zM7 9h10M7 13h6',
 play:'M9 7l8 5-8 5zM12 2a10 10 0 1 0 .01 0',car:'M3 10l3-6h12l3 6v8H3zM3 10h18M6 14h2m8 0h2M5 18v2m14-2v2',
 curve:'M3 4v16h18M6 16c9 0 3-11 14-11',file:'M5 2h10l5 5v15H5zM14 2v6h6M8 13h9m-9 4h9m-5-4v4',
 home:'M3 11l9-8 9 8v10h-7v-7h-4v7H3z',card:'M2 5h20v14H2zM2 10h20M6 15h4',
 book:'M12 6Q6 3 2 5v14q5-2 10 1 5-3 10-1V5q-4-2-10 1v14',
 moon:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z',save:'M5 3h14v18l-7-5-7 5Z',reset:'M3 4v6h6M3 10a9 9 0 1 1 2 8',
 bars:'M3 4v16h18M7 7h8M7 12h13M7 17h5',model:'M12 2 2 7l10 5 10-5zM2 12l10 5 10-5M2 17l10 5 10-5'}
const icon=k=>'<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[k]+'"/></svg>'
const labs=[
 ['sim','What-if simulator','sliders','Move the sliders to see how each feature changes the prediction.','Choose a task, then move one input at a time. The bars compare the result with an average over reference examples. Contributions describe the model, not cause and effect.'],
 ['forecast','Forecasting','trend','Explore possible futures for a simulated market index.','The recent trend comes from a straight line fitted to 30 observations. The shock and drift sliders change the scenario. The shaded area uses errors from earlier simulated forecasts.'],
 ['cluster','Cluster map','cluster','Find similar neighborhoods and watch them change over time.','UMAP places similar neighborhoods near each other. Colors show K-means groups. Recommendations use all five original features, so the closest dot by eye may differ.'],
 ['anomaly','Anomaly detection','pulse','Catch unusual readings in a simulated live sensor feed.','Each point is checked against the previous 24 readings using the median and median absolute deviation. High sensitivity flags smaller changes.'],
 ['sentiment','Sentiment pulse','text','Explore the language behind customer feedback.','A small English dictionary scores positive and negative words and handles simple negation. It can miss context, irony and unfamiliar expressions. Click a topic to filter.'],
 ['boost','Boosting replay','play','Watch XGBoost refine a house price, one tree at a time.','Each new tree learns from the errors of earlier trees. The curve varies floor area with other inputs fixed. Validation error is averaged over 800 separate homes.'],
 ['category','Category impact','car','Compare used-car prices across four fictional brands.','A CatBoost model learned from 2,000 synthetic listings. Change the brand to compare like-for-like estimates and the distribution across similar cars.'],
 ['shape','Shape curves','curve','Explore the individual effects learned by an explainable boosting machine.','Each curve shows how one input adds to or subtracts from a baseline. This EBM has no interactions, so the four effects add exactly to its estimate.'],
 ['csv','CSV predictor','file','Drop a small table and predict a missing value using similar rows.','The browser uses five nearest neighbors with distance weighting. For numeric features it scales distances by the column range. Remove IDs and unrelated columns for better results.']]
const names=['Floor area','Bedrooms','Home age','Commute time'],fields=[['Floor area',600,4500,50,' sq ft'],['Bedrooms',1,6,1,''],['Home age',0,60,1,' yrs'],['Commute time',5,90,5,' min']],loan=[['Annual income',20,200,5,'k'],['Down payment',0,50,1,'%'],['Debt-to-income',0,80,1,'%'],['Loan amount',10,200,5,'k']]
let state={},lab,clock,token=0,red='var(--red)',green='var(--green)',purple='var(--violet)',colors=[purple,'#12ae91','#ed9950','#4b9eee']
const money=n=>'$'+Math.round(n).toLocaleString('en-US'), fmt=(v,u)=>u==='k'?money(v*1000):v.toLocaleString('en-US')+u
const get=(k,d)=>state[k]??(state[k]=d), btn=(key,text,cls='outline')=>'<button class="'+cls+'" id="'+key+'">'+text+'</button>',heading=(ic,t)=>'<h2>'+icon(ic)+t+'</h2>', panel=s=>'<div class="panel">'+s+'</div>', grid=(a,b,c='')=>'<div class="grid '+c+'">'+a+'<div class="stack">'+b+'</div></div>',note=s=>'<div class="callout">'+s+'</div>',metric=(k,v)=>'<div><small>'+k+'</small><div class="metric">'+v+'</div></div>',row=s=>'<div class="row">'+s+'</div>'
function range(k,[label,min,max,step,u],d){let v=get(k,d);return '<div class="range"><label for="'+k+'">'+label+'<output id="o'+k+'">'+fmt(v,u)+'</output></label><input type="range" id="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'" data-unit="'+u+'" style="--pct:'+100*(v-min)/(max-min)+'%"><small><span>'+fmt(min,u)+'</span><span>'+fmt(max,u)+'</span></small></div>'}
function select(k,label,opts,d){return '<label class="field">'+label+'<select id="'+k+'">'+Object.entries(opts).map(([v,t])=>'<option value="'+esc(v)+'" '+(get(k,d)==v?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>'}
function listen(update){document.querySelectorAll('#content input[type=range],#content select').forEach(el=>el.oninput=()=>{state[el.id]=el.type==='range'?+el.value:el.value;if(el.type==='range')sync(el.id);update(el.id)});update()}
function sync(k){let el=$(k);el.value=state[k];el.style.setProperty('--pct',100*(state[k]-el.min)/(el.max-el.min)+'%');$('o'+k).textContent=fmt(+el.value,el.dataset.unit)}
function dialog(html){document.querySelector('article').innerHTML=html;document.querySelector('dialog').showModal()}
function stop(){clearInterval(clock);clock=null;token++}
function play(k,max,ms,update,step=1){let b=$('start');b.onclick=()=>{if(clock){stop();b.textContent='▶ Play';return}if(state[k]>=max)state[k]=0;b.textContent='Ⅱ Pause';clock=setInterval(()=>{state[k]=Math.min(max,state[k]+step);sync(k);update();if(state[k]>=max){stop();b.textContent='▶ Replay'}},ms)}}
function loadSaved(){try{return JSON.parse(localStorage.getItem('gym.runs')||'[]')}catch{return []}}
let runs=loadSaved()
function count(){$('saved').innerHTML=icon('save')+'Saved experiments <b>'+runs.length+'</b>'}
function persist(){count();try{localStorage.setItem('gym.runs',JSON.stringify(runs))}catch{dialog('<h2>Saved for this session</h2><p>Browser storage is unavailable.</p>')}}
$('saved').onclick=()=>{dialog('<h2>Saved experiments</h2><p>Stored in this browser only.</p>'+(runs.length?runs.map((r,i)=>'<div class="savedrow"><b>'+esc(r.title)+'</b><p>'+esc(r.info)+'</p>'+row(btn('r'+i,'Open')+btn('d'+i,'Remove','minor'))+'</div>').join(''):note('Save a setup to compare it later.')));runs.forEach((r,i)=>{$('r'+i).onclick=()=>{document.querySelector('dialog').close();history.replaceState(null,'','#'+r.id);render({...r.state})};$('d'+i).onclick=()=>{runs.splice(i,1);persist();$('saved').click()}})}
$('guide').innerHTML=icon('book')+'Quick guide';$('theme').innerHTML=icon('moon');$('theme').onclick=()=>document.body.classList.toggle('dark')
$('guide').onclick=()=>dialog(heading('book',lab[1])+'<p>'+lab[4]+'</p><p>Try one change, predict the direction, then compare your guess with the result. Use Reset to start over.</p>'+note('Examples are simulated. The CSV lab and pasted reviews use your own inputs.'))
document.querySelector('.close').onclick=()=>document.querySelector('dialog').close()
$('menu').onclick=()=>document.body.classList.toggle('open')
document.addEventListener('click',e=>{if(!e.target.closest('aside,#menu'))document.body.classList.remove('open')})
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.remove('open')})
function render(s={}){
 stop();state=s;lab=labs.find(a=>a[0]===location.hash.slice(1))||labs[0];document.title=lab[1]+' | ML Playground'
 document.body.classList.remove('open')
 document.querySelector('nav').innerHTML=labs.map(([id,name,ic],i)=>(i===0?'<small>Explore</small>':i===5?'<small>Model labs</small>':'')+btn('go'+id,icon(ic)+name,id===lab[0]?'active':'')).join('')
 labs.forEach(([id])=>$('go'+id).onclick=()=>{if(id===lab[0])document.body.classList.remove('open');else location.hash=id})
 $('title').innerHTML='<div><h1>'+lab[1]+'</h1><p>'+lab[3]+'</p></div>'+row(btn('reset',icon('reset')+'Reset')+(['csv','sentiment','anomaly'].includes(lab[0])?'':btn('save',icon('save')+'Save experiment','primary')))
 $('reset').onclick=()=>render()
 if($('save'))$('save').onclick=()=>{runs.unshift({title:lab[1],id:lab[0],state:{...state},info:document.querySelector('.big,.metric')?.textContent+' · '+new Date().toLocaleString()});persist();$('save').textContent='✓ Saved';$('save').disabled=true}
 $('content').oninput=()=>{if($('save')){$('save').disabled=false;$('save').innerHTML=icon('save')+'Save experiment'}}
 ;({sim,forecast,cluster,anomaly,sentiment,boost,category,shape,csv})[lab[0]]();window.scrollTo(0,0)
}
const homeDefaults=[2400,3,12,25],loanDefaults=[90,20,30,100]
function inputs(f=fields,d=homeDefaults,p='x'){return f.map((a,i)=>range(p+i,a,d[i])).join('')}
const values=(p='x')=>fields.map((_,i)=>state[p+i])
function sim(){
 let cls=get('task','home')==='loan',f=cls?loan:fields
 $('content').innerHTML='<div class="tabs">'+btn('home',icon('home')+'House price',cls?'':'selected')+btn('loan',icon('card')+'Loan approval',cls?'selected':'')+btn('cars',icon('car')+'Car value','')+'</div>'+
 grid(panel(heading('sliders','Input features')+inputs(f,cls?loanDefaults:homeDefaults)+(cls?note('This fictional lending model is for exploring probability only.'):'<div class="rule"></div>'+select('model','Prediction model',{light:'LightGBM',xgb:'XGBoost',ebm:'Explainable boosting machine'},'light'))),
 '<div class="hero">'+(cls?'':'<img alt="" src="house.svg">')+'<div><span class="tag"><i></i> Live prediction</span><h3>'+(cls?'Approval probability':'Estimated house price')+'</h3><div class="big" id="value"></div><div class="delta" id="diff"></div></div></div>'+
 panel('<div class="split">'+heading('bars','What drives the prediction?')+'<span class="tag">SHAP</span></div><p class="sub">Each bar shows how much one input shifts the estimate.</p><div id="bars" class="bars"></div><div class="split"><div class="legend"><span>Increases</span><span style="--c:var(--red)">Decreases</span></div>'+btn('why','How it works ↗','minor')+'</div>')+
 panel(heading('curve',cls?'Income and approval odds':'Prediction interval')+(cls?'<div id="odds"></div>':'<div class="split"><strong class="metric" id="bounds"></strong><span class="tag">Split conformal</span></div><div class="band"><i id="interval"></i></div>'+range('confidence',['Target coverage',80,95,5,'%'],90)+'<p class="sub">Calibrated on 800 unseen examples. Coverage applies across similar homes, not to any individual home.</p>')),'sim')
 $('why').onclick=$('guide').onclick;$('cars').onclick=()=>location.hash='category';$('loan').onclick=()=>render({task:'loan'});$('home').onclick=()=>render()
 listen(()=>{
 let x=values(),id=cls?'logit':state.model,p=predict(x,id),[base,contrib]=explain(x,id),show=v=>cls?v.toFixed(1)+'%':money(v)
 $('value').textContent=show(p);$('diff').className='delta '+(p<base?'neg':'');$('diff').textContent=(p>=base?'↗ +':'↘ −')+(cls?Math.abs(p-base).toFixed(1)+' pp':show(Math.abs(p-base)))+' vs. baseline'
 let prev=Array.from($('bars').querySelectorAll('.bar')).map(el=>[el.firstChild.textContent,el.querySelector('i').style.cssText])
 let scale=Math.max(1,...contrib.map(Math.abs))
 $('bars').innerHTML=contrib.map((n,i)=>[n,f[i][0]]).sort((a,b)=>Math.abs(b[0])-Math.abs(a[0])).map(([v,name])=>{let w=Math.abs(v)/scale*48,c=v>=0?green:red;return '<div class="bar"><span>'+name+'</span><div class="track"><i style="left:'+(v>=0?50:50-w)+'%;width:'+w+'%;background:'+c+'"></i></div><strong style="color:'+c+'">'+(v>=0?'+':'−')+(cls?Math.abs(v).toFixed(1)+' pp':money(Math.abs(v)))+'</strong></div>'}).join('')
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)for(let el of $('bars').children){
 let old=prev.find(a=>a[0]===el.firstChild.textContent)
 if(old){let bar=el.querySelector('i'),next=bar.style.cssText;bar.style.cssText=old[1];void bar.offsetWidth;bar.style.cssText=next}
 }
 if(cls)$('odds').innerHTML=chart([Array.from({length:37},(_,i)=>predict([20+i*5,...x.slice(1)],id))],['$20k','$110k','$200k'],{dot:(x[0]-20)/5,unit:'%'})
 else {let q=quantile(M.errors[id],state.confidence);$('interval').style.width=100*q/quantile(M.errors[id],95)+'%';$('bounds').textContent=money(p-q)+' – '+money(p+q)}
 })
}
