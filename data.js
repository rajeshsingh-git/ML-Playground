'use strict'
function sentiment(){
 let topics=['Delivery','Quality','Price','Support','Design','Battery'],samples=Array.from({length:2500},(_,i)=>['The ','I think the ','Our ','This '][i%4]+topics[(i*7+Math.floor(i/13))%6].toLowerCase()+' '+['is excellent','seems great','was disappointing','is fine','was slow','is perfect','is good','was not great','is reliable','was average','is not bad'][i%11]+'.')
 $('content').innerHTML=grid(panel(heading('text','Review source')+'<p>Try 2,500 simulated reviews or paste your own, one per line.</p><label class="field">Review text<textarea maxlength="300000" id="reviews" placeholder="Delivery was fast.&#10;Support was disappointing."></textarea></label>'+btn('sample','Use sample reviews','outline wide')+note('An English word list estimates tone. Negation can reverse a score. Sarcasm and mixed opinions are harder to detect.')),panel(heading('pulse','Sentiment breakdown')+'<div id="sout"></div><h3>Topics</h3><p class="sub">Choose a bubble to filter. Larger bubbles have more mentions.</p><div id="topics" class="topics"></div><div id="reviewsOut" class="screen"></div>'))
 let filter='',data=[]
 function analyze(){
 filter='';let list=$('reviews').value.trim()?$('reviews').value.split(/\r?\n/).filter(t=>t.trim()):samples,words=new Map()
 data=list.map(text=>{let w=text.toLowerCase().match(/[a-z']+/g)||[],score=0
 w.forEach((z,i)=>{let v=/^(good|great|amazing|love|loved|fantastic|excellent|fast|easy|awesome|perfect|reliable|helpful|best|happy|beautiful|recommend)$/.test(z)?1:/^(bad|terrible|slow|poor|awful|hate|broken|worst|expensive|disappointing|unreliable|difficult|useless|horrible|late|disappointed)$/.test(z)?-1:0
 if(/^(not|never|no|isn't|wasn't|don't)$/.test(w[i-1]))v=-v;score+=v
 if(!v&&z.length>3&&!/^(this|that|have|they|very|seems|think|with|from|were|just|really|your|would|about|fine|average|never|what|there|been|could|more|their|it's)$/.test(z))words.set(z,(words.get(z)||0)+1)})
 return {text,w,score:Math.sign(score)}})
 topics=[...words].sort((a,b)=>b[1]-a[1]).slice(0,8)
 $('topics').innerHTML=topics.map(([w,n],i)=>{let size=70+42*Math.sqrt(n/topics[0][1]);return '<button id="topic'+i+'" style="width:'+size+'px;height:'+size+'px" title="'+esc(w)+'">'+esc(w.slice(0,11))+'<small>'+n+'</small></button>'}).join('')||'No topics found'
 topics.forEach(([w],i)=>$('topic'+i).onclick=()=>{filter=filter===w?'':w;draw()});draw()
 }
 function draw(){let a=data.filter(r=>!filter||r.w.includes(filter)),rates=[1,0,-1].map(v=>100*a.filter(r=>r.score===v).length/Math.max(1,a.length))
 $('sout').innerHTML='<div class="metrics">'+metric('Reviews',a.length.toLocaleString())+['Positive','Neutral','Negative'].map((l,i)=>metric(l,Math.round(rates[i])+'%')).join('')+'</div><div class="pulse">'+rates.map((r,i)=>'<i style="width:'+r+'%;background:'+ [green,'#acb5cf',red][i]+'"></i>').join('')+'</div>'
 topics.forEach(([w],i)=>$('topic'+i).classList.toggle('selected',w===filter))
 $('reviewsOut').innerHTML='<h3>Review samples</h3>'+a.slice(0,5).map(r=>'<div class="lineitem"><b style="color:'+(r.score>0?green:r.score<0?red:'var(--muted)')+'">'+['Negative','Neutral','Positive'][r.score+1]+'</b> · '+esc(r.text.slice(0,320))+'</div>').join('')
 }
 $('reviews').oninput=analyze;$('sample').onclick=()=>{$('reviews').value='';analyze()};analyze()
}
function csv(){
 $('content').innerHTML=grid(panel(heading('file','Your dataset')+'<div id="drop" class="drop"><b>Drop a CSV here</b><input aria-label="Choose CSV" id="upload" type="file" accept=".csv,text/csv"><small>2 MB · up to 10,000 rows</small></div><div class="spacer"></div>'+btn('demo','Load sample sales table','outline wide')+'<p id="notice" role="alert"></p><div id="options"></div>'+note('Instant predictions use a local nearest-neighbor model. Data stays in this tab. A separate optional TabICLv2 runner is available in the project.')),panel(heading('model','Predict a value')+'<div id="result" class="screen"></div><div id="inputs"></div><div id="batch" class="screen"></div>'))
 let h,rows,version=0
 function read(text,name){
 try{
 ;({h,rows}=parseCSV(text.replace(/^\uFEFF/,'')))
 $('notice').className='';$('notice').textContent=name+' · '+rows.length+' rows'
 state.target=String(h.length-1);$('options').innerHTML=select('target','Column to predict',h,state.target)+select('kind','Task',{reg:'Predict a number',cls:'Predict a category'},'reg')
 $('target').onchange=()=>configure(true);$('kind').onchange=()=>configure(false);configure(true)
 }catch(e){$('notice').textContent=e.message;$('notice').className='error';$('options').innerHTML=$('inputs').innerHTML=$('batch').innerHTML='';$('result').textContent='Select another CSV.'}
 }
 function configure(auto){
 let j=+$('target').value,blank=rows.filter(r=>!r[j]),query=blank[0]||rows.at(-1)
 if(auto)$('kind').value=rows.every(r=>!r[j]||Number.isFinite(+r[j]))?'reg':'cls'
 $('inputs').innerHTML=h.map((k,i)=>j===i?'':'<label class="field">'+esc(k)+'<input id="col'+i+'" value="'+esc(query[i])+'"></label>').join('')
 let cls=$('kind').value==='cls',train=blank.length?rows:rows.slice(0,-1)
 function score(){
 version++
 if($('foundation'))$('foundation').remove()
 try{let x=h.map((_,i)=>i===j?'':$('col'+i).value),v=neighbors(train,j,x,cls)
 $('result').innerHTML='<div class="metrics">'+metric(esc(h[j]),esc(v))+'</div><p>Weighted nearest neighbors · '+(blank.length?'Start with the first incomplete row.':'The last row is held out. Its original value was '+esc(query[j])+'.')+'</p>'
 if(location.origin==='http://127.0.0.1:8742'){
 let current=version
 $('result').insertAdjacentHTML('beforeend','<div id="foundation" class="callout">'+btn('tabicl','Compare with TabICLv2','primary')+'<p id="reply">Uses local Python. Model weights download on first use.</p></div>')
 $('tabicl').onclick=async()=>{
 if(train.length>2000||x.length>40||train.length<4){$('reply').textContent='Use 4 to 2,000 training rows and up to 40 columns.';return}
 let output=$('reply'),button=$('tabicl')
 button.disabled=true;output.textContent='Running the local model...'
 try{let response=await fetch('/predict',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({rows:train,target:j,x,task:cls?'cls':'reg'})})
 if(!response.ok)throw Error('Check the TabICL installation, first download and table format.')
 let result=await response.json()
 if(current===version)output.textContent='TabICLv2 estimate: '+result
 }catch(e){output.textContent=e.message}finally{button.disabled=false}
 }
 }
 }catch(e){$('result').textContent=e.message}}
 $('inputs').oninput=score;score()
 $('batch').innerHTML=''
 if(blank.length){try{$('batch').innerHTML='<div class="rule"></div><h3>Missing values · first '+Math.min(10,blank.length)+'</h3>'+blank.slice(0,10).map(r=>'<div class="split lineitem">Row '+(rows.indexOf(r)+2)+'<b>'+esc(neighbors(train,j,r,cls))+'</b></div>').join('')}catch(e){$('batch').textContent=e.message}}
 }
 async function upload(file){if(!file)return;if(file.size>2e6||!file.name.toLowerCase().endsWith('.csv')){$('notice').textContent='Choose a CSV smaller than 2 MB.';return}const current=++token;try{let s=await file.text();if(current===token)read(s,file.name)}catch{if(current===token)$('notice').textContent='Unable to read this file.'}}
 $('upload').onchange=e=>upload(e.target.files[0]);$('drop').ondragover=e=>{e.preventDefault();$('drop').classList.add('over')};$('drop').ondragleave=()=>$('drop').classList.remove('over');$('drop').ondrop=e=>{e.preventDefault();$('drop').classList.remove('over');upload(e.dataTransfer.files[0])}
 $('demo').onclick=()=>{token++;$('upload').value='';read('Visits,Ad spend,Channel,Sales\n'+Array.from({length:100},(_,i)=>[200+i*18,50+i%12*20,i%2?'Email':'Search',i>=97?'':Math.round(100+i*9+i%12*25+(i%2)*80)].join(',')).join('\n'),'Sample sales')};$('demo').click()
}
count();window.onhashchange=()=>render();render()
