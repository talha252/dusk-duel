// The compact HUD stays live. The detailed report pauses the simulation.
const trainingStats=['Last','Hits','Combo','DPS','Total'];
const traceColors=['#80e6d2','#ffca7e','#99beff','#ff9b90','#d4acf7','#c2e484','#f4a9ce'];
const sourceColor=s=>traceColors[s.index%traceColors.length];
const damageShare=s=>(100*s.total/trainingRun.total).toFixed(1)+'%';
const leadText=s=>(s>0?'+':s<0?'−':'±')+Math.round(1000*Math.abs(s))+' ms';
const damageSources=()=>[...trainingRun.sources.values()].sort((a,b)=>b.total-a.total);
function trainingMeter(){
 $('theirs').innerHTML='<div class="damageMeter">'+
   trainingStats.map(k=>'<div>'+k+'<strong id="damage'+k+'">0</strong></div>').join('')+
   '<button id="resetDummy" type="button">Reset <kbd>T</kbd></button>'+
   '<button id="traceButton" type="button"><span class="wordy">Damage </span>log <kbd>H</kbd><span id="traceStrip"></span><span id="traceLive"></span></button></div>';
 on('resetDummy',()=>startTraining(trainingRun.instant,trainingRun.habit));
 on('traceButton',openDamageLog)
}
function updateDamageSplit(){
 const strip=$('traceStrip'),run=trainingRun;
 if(strip.dataset.total===String(run.total))return;
 strip.dataset.total=run.total;
 const rows=damageSources();
 strip.innerHTML=rows.map(s=>'<i style="width:'+damageShare(s)+';background:'+sourceColor(s)+'"></i>').join('');
 $('traceLive').innerHTML=rows.map(s=>'<span style="--ink:'+sourceColor(s)+'">'+s.name+'<b>'+damageShare(s)+'</b></span>').join('')
}
function dpsChart(run){
 const data=run.samples,peak=Math.max(0,...data);
 const seconds=Math.max(1,Math.ceil(data.length*STEP));
 const x=i=>500*(1-(data.length-1-i)*STEP/seconds);
 const points=data.map((n,i)=>x(i).toFixed(2)+','+(64-60*n/(peak||1)).toFixed(2)).join(' ');
 return '<div class="traceHead">DPS &middot; Last '+seconds+'s <span>Peak '+peak+'</span></div>'+
   '<svg class="tracePlot" viewBox="0 0 500 66" preserveAspectRatio="none" role="img" aria-label="Rolling DPS over the last 20 seconds">'+
   '<path d="M0 4H500 M0 34H500 M0 64H500" stroke="#ffffff22" stroke-dasharray="4 4"/>'+
   '<polygon points="'+Math.min(500,x(0))+',64 '+points+' 500,64" fill="#80e6d222"/>'+
   '<polyline points="'+points+'" fill="none" stroke="#80e6d2" stroke-width="2"/></svg>'+
   '<div class="traceAxis"><span>−'+seconds+'s</span><span>−'+seconds/2+'s</span><span>Now</span></div>'
}
function openDamageLog(){
 if(playing()){clearControls();localPause=true;stopScore()}
 const run=trainingRun,rows=damageSources();
 const bars=rows.map(s=>'<button class="traceSource" aria-pressed="false" style="--ink:'+sourceColor(s)+'">'+
   '<span>'+s.name+'</span><small>'+s.hits+' hit'+(s.hits===1?'':'s')+(s.lead===undefined?'':' · '+leadText(s.lead))+'</small><b>'+s.total+'</b><strong>'+damageShare(s)+'</strong>'+
   '<i style="width:'+damageShare(s)+'"></i></button>').join('');
 modal('Damage log','<div id="traceReport">'+
   '<div class="traceHead">'+roster[run.g.players[0].hero].name+' &middot; '+run.g.t.toFixed(1)+'s <span>'+run.total+' damage</span></div>'+
   (run.lead===null?'':'<p>After the last contact '+(run.lead?(run.lead>0?'you act first, ':'the dummy acts first, ')+Math.round(1000*Math.abs(run.lead))+' ms ahead':'you both act at the same time')+'.</p>')+
   dpsChart(run)+'<div class="traceColumns"><section><div class="traceHead">Damage share</div>'+
   (bars||'<p>Land a hit to see your damage split.</p>')+
   (bars?'<p>Choose a move to filter the log.</p>':'')+'</section>'+
   '<section><div class="traceHead">Hits <button id="allHits">Show all</button></div>'+
   '<div id="traceHits" tabindex="0"></div><p>Latest 200 impacts &middot; Newest first</p></section></div></div>'+
   action('traceResume','Resume training'),resume);
 const buttons=[...panel.querySelectorAll('.traceSource')];
 function filter(source){
   buttons.forEach((el,i)=>el.setAttribute('aria-pressed',String(rows[i]===source)));
   $('allHits').disabled=!source;
   const hits=run.log.filter(h=>!source||h.source===source).reverse();
   $('traceHits').innerHTML=hits.map(h=>'<div><time>'+h.at.toFixed(2)+'s</time><span style="color:'+sourceColor(h.source)+'">'+h.source.name+
     (h.burn?' · Burn':'')+'</span><b>'+h.amount+'</b></div>').join('')||'<p>No recent hits.</p>';
   $('traceHits').scrollTop=0
 }
 buttons.forEach((el,i)=>el.onclick=()=>filter(el.getAttribute('aria-pressed')==='true'?null:rows[i]));
 on('allHits',()=>filter(null));on('traceResume',resume);filter(null)
}
