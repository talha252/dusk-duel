// The market: coins, what everyone wears, and the shop. Everything in it is for looks only.
const slots={hat:'Hats',outfit:'Clothes',weapon:'Weapons',face:'Faces',back:'Backs',victory:'Dances'},looksKey='dusk.looks.v1',welcomeGift=300;
// owned holds ids, worn one {slot: id} per fighter. Ids from a newer version stay in both, so an old tab loses nothing.
let looks={owned:[],worn:[]};
function loadLooks(data){
 const id=x=>typeof x==='string'&&/^[a-z0-9-]{1,30}$/.test(x),list=x=>Array.isArray(x)?x:[];
 looks={owned:[...new Set(list(data?.owned).filter(id))].slice(0,512),
   worn:list(data?.worn).slice(0,99).map(one=>Object.fromEntries(Object.entries(one||{}).filter(([slot,item])=>id(slot)&&id(item)).slice(0,12)))}
}
// Only goods this version knows, each in its own slot. Looks from other players pass through here too.
const cleanLook=look=>Object.fromEntries(Object.keys(slots).filter(slot=>ware[look?.[slot]]?.slot===slot).map(slot=>[slot,look[slot]]));
const myLook=hero=>cleanLook(Object.fromEntries(Object.entries(looks.worn[hero]||{}).filter(([,item])=>looks.owned.includes(item))));
// Coins are not saved. They follow from all XP ever earned and the price of what is owned, so no two saves can disagree.
const coins=()=>Math.max(0,welcomeGift+earnedXP()-looks.owned.reduce((sum,id)=>sum+(ware[id]?.price||0),0));
function buy(id){
 if(looks.owned.includes(id)||!ware[id]||ware[id].price>coins())return false;
 looks.owned.push(id);return true
}
function wear(hero,slot,id){
 for(let i=looks.worn.length;i<=hero;i++)looks.worn.push({});
 if(id)looks.worn[hero][slot]=id;else delete looks.worn[hero][slot]
}
// Everyone in the arena puts on their look, and the small portraits follow.
const portrayed=[]; // the look in each portrait
function dressUp(looksOf=roster.map((_,hero)=>myLook(hero))){
 looksOf.forEach((look,hero)=>{
   if(!look||!world?.dress)return;
   const key=JSON.stringify(look);world.dress(hero,look);
   if((portrayed[hero]??'{}')===key)return;
   portrayed[hero]=key;faces[hero]=world.portraits(240,hero,false)[0];cardArt[hero]=null
 })
}
function buildWorld(){
 const own=roster.map((_,hero)=>myLook(hero));
 world=makeWorld($('arena'),own);faces=world.portraits?.()||[];own.forEach((look,hero)=>portrayed[hero]=JSON.stringify(look))
}
const ownArm=hero=>arms[whoseMoves(hero)];
const pictures={}; // Drawn once per visit, when the shelf first shows them
const purse=()=>'<span class="coin" aria-hidden="true"></span>'+coins().toLocaleString('en')+' coins';
function openMarket(slot='hat'){
 if(!ensureWorld())return;
 modal('Market','<div class="bazaar"><div class="fitting"><div id="mirror"></div><div id="purse"></div>'+
   '<button id="mPrev" aria-label="Previous fighter">‹</button><button id="mNext" aria-label="Next fighter">›</button><div id="mWho"></div></div>'+
   '<div class="stall"><div id="mTabs" role="group" aria-label="Goods">'+Object.entries(slots).map(([id,name])=>'<button data-slot="'+id+'">'+name+'</button>').join('')+'</div>'+
   '<div id="shelf"></div></div><div id="counter"><div id="mItem" aria-live="polite"></div>'+action('mBuy','')+'</div></div>');
 panel.classList.add('dojo','market');
 const canvas=$('arena'),stage=$('mirror');
 stage.append(canvas);canvas.setAttribute('aria-label','Your fighter. Drag to turn.');
 let hero=preference,pick=null,queue=[];
 const still=reducedMotion(),d=demo={animation:0,last:0,turn:0,time:0,reset:true,leave:()=>dressUp()};
 const wearing=()=>looks.worn[hero]?.[slot]||'',has=id=>!id||looks.owned.includes(id);
 // The fitting room: worn goods, with the chosen one in its slot
 const tryOn=()=>{const look=myLook(hero);delete look[slot];if(pick)look[slot]=pick;world.dress(hero,cleanLook(look));d.time=0;d.reset=true};
 function paint(){
   const item=ware[pick],mine=has(pick),on=wearing()===(pick||'')||!pick&&!has(wearing()),short=item&&!mine?item.price-coins():0;
   $('purse').innerHTML=purse();label($('mWho'),roster[hero].name);
   for(const b of $('mTabs').children)b.setAttribute('aria-pressed',String(b.dataset.slot===slot));
   for(const b of $('shelf').children){
     const id=b.dataset.good,owned=has(id),worn=id?has(wearing())&&wearing()===id:!has(wearing())||!wearing();
     b.setAttribute('aria-pressed',String(id===(pick||'')));b.classList.toggle('worn',worn);b.classList.toggle('owned',owned);b.classList.toggle('dear',!owned&&ware[id].price>coins());
     b.lastChild.innerHTML=worn?slot==='weapon'||slot==='victory'?'In use':'Wearing':owned?id?'Yours':'':'<span class="coin" aria-hidden="true"></span>'+ware[id].price
   }
   const thing=slot==='weapon'||slot==='victory'; // used, not worn
   $('mItem').innerHTML='<strong>'+(item?item.name:{hat:'No hat',outfit:'Own clothes',weapon:ownArm(hero).name,face:'Bare face',back:'Free back',victory:roster[hero].victory.name}[slot])+'</strong><span>'+
     (!item?'What '+roster[hero].name+' came with':short>0?'Every match earns coins':mine?'Yours, for every fighter':'Buy once, for every fighter')+'</span>';
   $('mBuy').innerHTML=!mine?(short>0?short+' coins short':'<span>Buy for <span class="coin" aria-hidden="true"></span>'+item.price+'</span>'):on?(!pick?thing?'In use':'Wearing':thing?'Use my own':'Take off'):thing?'Use':'Wear';
   $('mBuy').disabled=short>0||on&&!pick;$('mBuy').classList.toggle('quiet',on)
 }
 function fill(){
   $('shelf').innerHTML=['',...goods.filter(g=>g.slot===slot&&g.id!==ownArm(hero).id).sort((a,b)=>a.price-b.price).map(g=>g.id)].map(id=>
     '<button data-good="'+id+'">'+(id?'<img alt="" '+(pictures[id]?'src="'+pictures[id]+'"':'')+'>':'<i class="plain" aria-hidden="true"></i>')+'<b>'+(id?ware[id].name:{hat:'None',face:'None',back:'None'}[slot]||'Own')+'</b><small></small></button>').join('');
   queue=[...$('shelf').querySelectorAll('img:not([src])')];$('shelf').scrollTop=0
 }
 function show(next){slot=next;pick=has(wearing())?wearing()||null:null;fill();paint();tryOn()}
 function turnTo(step){world.dress(hero,myLook(hero));hero=(hero+step+roster.length)%roster.length;selectFighter(hero);show(slot)}
 on('mPrev',()=>turnTo(-1));on('mNext',()=>turnTo(1));
 $('mTabs').onclick=e=>{const b=e.target.closest('button');if(b)show(b.dataset.slot)};
 $('shelf').onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   pick=b.dataset.good||null;paint();tryOn()
 };
 on('mBuy',()=>{
   const fresh=!has(pick);
   if(fresh&&!buy(pick))return;
   if(fresh)sound('crown');
   wear(hero,slot,!fresh&&wearing()===pick?null:pick);
   if(!fresh&&!wearing())pick=null;
   saveCareer();paint();if(!pick)tryOn()
 });
 let grip;
 stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);grip=e.clientX};
 stage.onpointermove=e=>{if(stage.hasPointerCapture(e.pointerId)){d.turn-=(e.clientX-grip)*.011;grip=e.clientX}};
 // Where the camera looks for each slot: how far to the side, how far away and how high
 const views={hat:[.35,1.3,1.74],face:[.25,1,1.6],outfit:[.35,2.5,1.2],weapon:[.45,3.7,1.05],back:[2.6,3.2,1.3],victory:[.2,4.2,1.15]};
 let view=views[slot].slice();
 function render(now){
   if(d!==demo)return;
   d.animation=requestAnimationFrame(render);
   if(!stage.clientWidth||document.hidden)return;
   const dt=d.last?clamp((now-d.last)/1000,0,.1):0;d.last=now;d.time+=still?0:dt;
   // One picture for the shelf per frame keeps the shop responsive.
   const img=queue.shift();
   if(img?.isConnected){const id=img.parentNode.dataset.good;img.src=pictures[id]??=world.picture(ware[id],hero);d.reset=true}
   view=view.map((v,i)=>v+(views[slot][i]-v)*(still||d.reset&&d.time<.1?1:1-Math.exp(-6*dt)));
   const actor={hero,i:0,target:0,x:0,y:0,z:0,yaw:Math.PI,hp:roster[hero].life,action:'idle',combo:0,phase:0,moveX:0,moveZ:0,vy:0,hit:0,reactTime:0,counter:0,boost:0},
     scene={players:[actor],stage:'fight',winner:0,score:[0,0],round:1,count:0,t:2+d.time,arrows:[],traps:[],fx:[]};
   if(slot==='victory'){const g=victoryFrame({...scene,players:[actor,{...actor,hero:hero?0:1,i:1}]},still?3:d.time);world.draw(g,0,dt,d.reset,{turn:d.turn},homeArena)}
   else world.draw(scene,0,dt,d.reset,{angle:view[0]+d.turn,distance:view[1],height:view[2]+.12*view[1],target:new THREE.Vector3(0,view[2],0)},homeArena);
   d.reset=false
 }
 show(slot);d.animation=requestAnimationFrame(render)
}
