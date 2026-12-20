'use strict'
function chart(series,labels,opt={}){
 let all=[...series.flat(),...(opt.band||[]).flat()].filter(Number.isFinite),min=Math.min(...all),max=Math.max(...all),n=series[0].length
 let pad=(max-min||1)*.12;min-=pad;max+=pad
 let X=i=>59+i*511/(n-1),Y=v=>205-185*(v-min)/(max-min),point=(v,i)=>X(i)+','+Y(v)
 let svg='<svg viewBox="0 0 590 244" class="chart" role="img" aria-label="'+esc(opt.label||lab[1])+'">'
 for(let i=0;i<5;i++){let y=20+i*46.25,v=max-(max-min)*i/4;svg+='<path d="M59 '+y+'h511" stroke="var(--line)" stroke-dasharray="4 4"/><text x="51" y="'+(y+4)+'" text-anchor="end">'+(opt.cash?'$'+Math.round(v/1000)+'k':Math.round(v)+(opt.unit||''))+'</text>'}
 if(opt.band)svg+='<polygon points="'+opt.band[0].map(point).concat(opt.band[1].map(point).reverse()).join(' ')+'" fill="'+purple+'" opacity=".14"/>'
 series.forEach((a,j)=>{let d=a.map((v,i)=>v==null?'':(i&&a[i-1]!=null?'L':'M')+point(v,i)).join('');svg+='<path d="'+d+'" fill="none" stroke="'+(opt.colors||colors)[j]+'" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" '+(j?'stroke-dasharray="6 5"':'')+'/>'})
 if(opt.split)svg+='<path d="M'+X(opt.split)+' 15v190" stroke="currentColor" stroke-dasharray="3 4"/>'
 for(let i of opt.marks||[opt.dot])if(Number.isInteger(i)&&series[0][i]!=null)svg+='<circle cx="'+X(i)+'" cy="'+Y(series[0][i])+'" r="6" fill="'+(opt.marks?red:purple)+'" stroke="var(--paper)" stroke-width="2"><title>'+series[0][i].toFixed(2)+'</title></circle>'
 return svg+labels.map((s,i)=>'<text x="'+(59+511*i/(labels.length-1))+'" y="232" text-anchor="'+(i===0?'start':i===labels.length-1?'end':'middle')+'">'+s+'</text>').join('')+'</svg>'
}
function forecast(){
 $('content').innerHTML=grid(panel(heading('trend','Scenario settings')+range('horizon',['Forecast horizon',5,30,5,' days'],20)+range('drift',['Daily drift',-.6,.6,.05,'%'],.1)+range('shock',['Day-one shock',-40,20,1,'%'],-8)+range('level',['Band percentile',80,95,5,'%'],90)+btn('start','▶ Play forecast','primary wide')),panel(heading('trend','Market index · simulation')+'<div id="fout"></div><div class="legend"><span style="--c:#12ae91">History</span><span style="--c:var(--violet)">Scenario</span></div>'+note('The shaded range uses past forecast errors. Large shocks can fall outside this range. No live market data is used.')))
 let seed=271,history=[1000]
 for(let i=1;i<361;i++){seed=seed*16807%2147483647;history.push(history.at(-1)*(1.0006+.031*(seed/2147483647-.5)))}
 const slope=i=>history.slice(i-29,i+1).reduce((s,y,k)=>s+(k-14.5)*y,0)/2247.5
 const past=history.slice(-81),last=past.at(-1)
 function draw(frame=state.horizon){
 let future=[last],w=Array(81).fill(0)
 for(let k=1;k<=state.horizon;k++){
 let err=[];for(let t=30;t+k<280;t++)err.push(Math.abs(history[t+k]-history[t]-slope(t)*k))
 future.push((last+k*slope(360))*(1+state.shock/100)*(1+state.drift/100)**k);w.push(quantile(err.sort((a,b)=>a-b),state.level))
 }
 let full=past.concat(future.slice(1)),shown=Array(80).fill(null).concat(future.map((v,i)=>i<=frame?v:null))
 $('fout').innerHTML='<div class="metrics">'+metric('Latest index',last.toFixed(1))+metric('Day '+frame,future[frame].toFixed(1))+metric('Change',((future[frame]/last-1)*100).toFixed(1)+'%')+'</div>'+chart([past.concat(Array(state.horizon).fill(null)),shown],['80 days ago','Day +'+state.horizon],{colors:['#12ae91',purple],band:[full.map((v,i)=>v-w[i]),full.map((v,i)=>v+w[i])],split:80})
 }
 listen(()=>{stop();$('start').textContent='▶ Play forecast';draw()})
 $('start').onclick=()=>{if(clock){stop();$('start').textContent='▶ Replay';return}let i=0;draw(0);$('start').textContent='Ⅱ Stop';clock=setInterval(()=>{draw(++i);if(i===state.horizon){stop();$('start').textContent='▶ Replay'}},135)}
}
function boost(){
 $('content').innerHTML=grid(panel(heading('play','Training steps')+range('trees',['Trees',1,100,1,''],1)+btn('start','▶ Play','primary wide')+'<div class="spacer"></div>'+inputs()),panel(heading('curve','Price by floor area')+'<div id="curve"></div><div class="legend"><span style="--c:var(--violet)">Current model</span><span style="--c:#12ae91">100 trees</span></div>'+note('The dot follows your house. Mean absolute error is the average size of the mistakes on 800 unseen homes. It can rise as well as fall.')))
 function draw(){let x=values(),n=state.trees,series=k=>Array.from({length:79},(_,i)=>predict([600+50*i,...x.slice(1)],'xgb',k))
 $('curve').innerHTML='<div class="metrics">'+metric('Prediction',money(predict(x,'xgb',n)))+metric('Mean absolute error',money(M.mae[n-1]))+'</div>'+chart([series(n),series(100)],['600 sq ft','2,550','4,500 sq ft'],{cash:true,dot:(x[0]-600)/50})}
 listen(draw);play('trees',100,95,draw)
}
function shape(){
 $('content').innerHTML=grid(panel(heading('sliders','House details')+inputs()),panel(heading('curve','EBM feature effects')+'<div id="effects"></div>'))
 const draw=()=>{let x=values();$('effects').innerHTML='<div class="metrics">'+metric('Base price',money(M.ebm[0]))+metric('Predicted price',money(predict(x,'ebm')))+'</div>'+fields.map(([name,min,max,step,u],i)=>{let [cut,y]=M.ebm[1][i],effect=v=>y[cut.filter(c=>v>=c).length],a=Array.from({length:1+(max-min)/step},(_,k)=>effect(min+step*k));return '<div class="split"><b>'+name+'</b><span class="tag">'+(effect(x[i])>=0?'+':'−')+money(Math.abs(effect(x[i])))+'</span></div>'+chart([a],[min+u,max+u],{cash:true,dot:(x[i]-min)/step})}).join('')}
 listen(draw)
}
function category(){
 let brands=['Aster','Beacon','Cobalt','Drift']
 $('content').innerHTML=grid(panel(heading('car','Vehicle details')+select('brand','Car brand',brands,'1')+range('age',['Car age',0,12,1,' yrs'],4)+range('miles',['Mileage',0,160,5,'k mi'],60)),panel(heading('car','CatBoost resale estimate')+'<div id="cat"></div>'+note('The chart compares fictional brands at the same mileage and age. The range below spans cars up to one year and 10,000 miles either side of your selection.')))
 function draw(){let a=state.age,m=state.miles/5,p=M.cars.map(b=>b[a][m]),sample=M.cars[state.brand].slice(Math.max(0,a-1),a+2).flatMap(b=>b.slice(Math.max(0,m-2),m+3)).sort((x,y)=>x-y)
 $('cat').innerHTML='<div class="big">'+money(p[state.brand])+'</div>'+brands.map((b,i)=>'<div class="bar"><b>'+b+'</b><div style="background:var(--bg);border-radius:5px"><div id="b'+i+'" style="height:24px;border-radius:5px;background:'+(i==state.brand?purple:'#b8b3e8')+';width:'+100*p[i]/Math.max(...p)+'%;transition:width .35s"></div></div><b>'+money(p[i])+'</b></div>').join('')+'<div class="rule"></div><h3>Similar '+brands[state.brand]+' listings</h3>'+chart([sample],['Lowest price','Median','Highest price'],{cash:true})+'<b>'+money(sample[0])+' to '+money(sample.at(-1))+'</b>'}
 listen(draw)
}
function cluster(){
 let labels=['Transit','Quiet','Green space','Nightlife','Affordability'],name=i=>['Elm','Pine','Cedar','Maple','Willow','River','Birch','Oak'][i%8]+' '+['Hill','Park','Grove','Square','Harbor','Valley','Heights','Side','Creek','Bay','Point','Fields'][Math.floor(i/8)]
 get('picked',14)
 $('content').innerHTML=grid(panel(heading('cluster','Neighborhoods')+range('month',['Month',1,7,1,''],1)+btn('start','▶ Play','primary wide')+'<div id="details"></div>'),panel(heading('cluster','Similarity map · UMAP')+'<p>Pick a dot to see its three nearest neighbors.</p><svg class="chart" viewBox="0 0 590 390" id="map" aria-label="Neighborhoods by similarity"></svg><div id="near"></div>'+note('Each color represents a K-means group. The map uses five features. Neither axis has a physical unit.')))
 let svg=$('map')
 svg.innerHTML=Array.from({length:96},(_,i)=>'<circle tabindex="0" role="button" aria-label="'+name(i)+'" id="dot'+i+'"><title>'+name(i)+'</title></circle>').join('')
 const pick=i=>{state.picked=i;draw()}
 Array.from(svg.children).forEach((e,i)=>{e.onclick=()=>pick(i);e.onkeydown=k=>{if(['Enter',' '].includes(k.key)){k.preventDefault();pick(i)}}})
 function draw(){
 let pts=M.map[state.month-1],idx=state.picked,x=pts[idx],near=pts.map((p,i)=>[p.slice(3).reduce((s,v,j)=>s+(v-x[j+3])**2,0),i]).filter(r=>r[1]!==idx).sort((a,b)=>a[0]-b[0]).slice(0,3).map(r=>r[1])
 pts.forEach(([a,b,g],i)=>{let e=$('dot'+i);for(let [k,v] of Object.entries({cx:22+a*546,cy:20+b*350,fill:colors[g],r:idx===i?11:near.includes(i)?8:6,stroke:idx===i?'var(--ink)':near.includes(i)?'var(--ink)':'var(--paper)','stroke-width':idx===i?3:1.4}))e.setAttribute(k,v)})
 svg.append($('dot'+idx))
 $('details').innerHTML='<div class="rule"></div><h2>'+name(idx)+'</h2>'+labels.map((l,i)=>'<div class="split lineitem">'+l+'<b>'+Math.round(x[i+3]*100)+'/100</b></div>').join('')
 $('near').innerHTML='<h3>Try these nearby matches</h3><div class="maplist spacer">'+near.map(i=>btn('nn'+i,name(i),'')).join('')+'</div>';near.forEach(i=>$('nn'+i).onclick=()=>pick(i))
 }
 listen(draw);play('month',7,850,draw)
}
function anomaly(){
 $('content').innerHTML=grid(panel(heading('sliders','Sensor controls')+range('sense',['Sensitivity',1,10,1,''],6)+btn('stream','Ⅱ Pause stream','primary wide')+'<div class="spacer"></div>'+btn('spike','Inject a spike','outline wide')+note('This simulated server sends one latency reading per second. Inject a spike to test the detector.')),panel(heading('pulse','Live response time')+'<div id="signal"></div><h3>Recent alerts</h3><div id="alerts"></div>'))
 let points=[],n=0,median=a=>a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)]
 function add(extra=0){n++;points.push(65+Math.sin(n*.6)*4+Math.random()*10+extra+(n%37===0?23:0));if(points.length>84)points.shift()}
 while(points.length<84)add()
 function draw(){
 let ys=points.slice(24),threshold=6-.45*state.sense,marks=[]
 ys.forEach((v,i)=>{let ref=points.slice(i,i+24),m=median(ref),dev=Math.max(1,median(ref.map(y=>Math.abs(y-m)))*1.4826);if(Math.abs(v-m)>threshold*dev)marks.push(i)})
 $('signal').innerHTML='<div class="metrics">'+metric('Latest',Math.round(ys.at(-1))+' ms')+metric('Alerts',marks.length)+metric('Threshold',threshold.toFixed(2)+'×')+'</div>'+chart([ys],['59 samples ago','Now'],{marks})
 $('alerts').innerHTML=marks.reverse().slice(0,4).map(i=>'<div class="split lineitem"><span>Sample '+(n-59+i)+'</span><b class="error">'+ys[i].toFixed(1)+' ms</b></div>').join('')||'<p>No unusual readings in this window.</p>'
 }
 function start(){clock=setInterval(()=>{add();draw()},1000)}
 listen(draw);start();$('stream').onclick=()=>{if(clock){stop();$('stream').textContent='▶ Resume stream'}else{start();$('stream').textContent='Ⅱ Pause stream'}};$('spike').onclick=()=>{add(55);draw()}
}
