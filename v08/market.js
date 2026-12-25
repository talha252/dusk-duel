// The market: coins, gear, what everyone wears, and the shop.
const slots={weapon:'Weapons',hat:'Helmets',face:'Masks',outfit:'Armor',back:'Back',victory:'Victory'},looksKey='dusk.looks.v1',welcomeGift=300;
// How rare a thing is follows from its price.
const tiers=[['Just for fun',0xd9c6a4],['Common',0xa8b8c8],['Rare',0x45a4ff],['Epic',0xb765ff],['Legendary',0xffa62b]];
const tier=item=>item.fun?0:item.price<300?1:item.price<700?2:item.price<1400?3:4;
// Gear counts a little in matches with full upgrades: weapons and masks for damage, helmets and armor for defense, backs for
// speed. careerBuild() adds it to the equipment of the career, and both together never pass the engine's 8%.
const helps={weapon:0,face:0,hat:1,outfit:1,back:2},stats=['damage','defense','speed'];
const bonusOf=item=>item.slot in helps&&!item.fun?tier(item)>2?2:1:0;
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
function gearBonus(hero){
 const sum=[0,0,0];
 for(const id of Object.values(myLook(hero)))if(bonusOf(ware[id]))sum[helps[ware[id].slot]]+=bonusOf(ware[id]);
 return sum
}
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
const slotIcons={
 weapon:'M4 20l3.5-3.5M5 15l4 4M8 16L19 5l2-2-1 4L10 18',
 hat:'M3 16c0-6 3.5-10 9-10s9 4 9 10zM1.5 16h21v2.5h-21zM9 6C8 4 9 2 12 1c3 1 4 3 3 5',
 face:'M5 5c4 2 10 2 14 0 1 8-1 14-7 17C6 19 4 13 5 5zM8 11l3 1.5M16 11l-3 1.5M9 17c2-1.5 4-1.5 6 0',
 outfit:'M8 3l4 3 4-3 5 3-1.5 5-2.5-1v11H7V10l-2.5 1L3 6zM7 14h10M7 18h10',
 back:'M7 3h10l4 18c-3-2-5 1-9 0-4 1-6-2-9 0zM10 3v17M14 3v17',
 victory:'M7 3h10v6c0 4-2 6-5 6s-5-2-5-6zM7 5H3c0 4 2 6 4 6M17 5h4c0 4-2 6-4 6M12 15v4M8 21h8'
};
const coin='<span class="coin" aria-hidden="true"></span>',purse=()=>coin+coins().toLocaleString('en')+' coins',hexOf=n=>'#'+n.toString(16).padStart(6,'0');
const plus=item=>bonusOf(item)?'+'+bonusOf(item)+'% '+stats[helps[item.slot]]:'';
function openMarket(slot='weapon'){
 if(!ensureWorld())return;
 modal('Market','<div class="bazaar"><div class="fitting"><div id="mirror"></div><div id="purse"></div>'+
   '<button id="mPrev" aria-label="Previous fighter">‹</button><button id="mNext" aria-label="Next fighter">›</button><div id="mWho"></div><div id="mItem" aria-live="polite"></div></div>'+
   '<div class="stall"><div id="mTabs" role="group" aria-label="Goods">'+Object.entries(slots).map(([id,name])=>'<button data-slot="'+id+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+slotIcons[id]+'"/></svg>'+name+'</button>').join('')+'</div>'+
   '<div id="shelf"></div></div><div id="counter"><div id="mSum"></div>'+action('mBuy','')+'</div></div>');
 panel.classList.add('dojo','market');
 const canvas=$('arena'),stage=$('mirror');
 stage.append(canvas);canvas.setAttribute('aria-label','Your fighter. Drag to turn.');
 let hero=preference,pick=null,queue=[];
 const still=reducedMotion(),d=demo={animation:0,last:0,turn:0,time:0,reset:true,leave:()=>dressUp()};
 const wearing=()=>looks.worn[hero]?.[slot]||'',has=id=>!id||looks.owned.includes(id);
 // The fitting room: worn goods, with the chosen one in its slot
 const tryOn=()=>{const look=myLook(hero);delete look[slot];if(pick)look[slot]=pick;world.dress(hero,cleanLook(look));d.time=0;d.reset=true};
 const flash=()=>{stage.classList.remove('flash');void stage.offsetWidth;stage.classList.add('flash')};
 function paint(){
   const item=ware[pick],mine=has(pick),on=wearing()===(pick||'')||!pick&&!has(wearing()),short=item&&!mine?item.price-coins():0,used=slot==='weapon'||slot==='victory',name=roster[hero].name;
   $('purse').innerHTML=purse();label($('mWho'),name);
   $('mirror').parentNode.style.setProperty('--tier',hexOf(tiers[item?tier(item):1][1]));
   for(const b of $('mTabs').children)b.setAttribute('aria-pressed',String(b.dataset.slot===slot));
   for(const b of $('shelf').querySelectorAll('button')){
     const id=b.dataset.good,owned=has(id),worn=id?has(wearing())&&wearing()===id:!has(wearing())||!wearing();
     b.setAttribute('aria-pressed',String(id===(pick||'')));b.classList.toggle('worn',worn);b.classList.toggle('owned',owned);b.classList.toggle('dear',!owned&&ware[id].price>coins());
     b.lastChild.innerHTML=worn?'In use':owned?id?'Yours':'':coin+ware[id].price.toLocaleString('en')
   }
   $('mItem').innerHTML='<small>'+(item?tiers[tier(item)][0]:name+'’s own')+'</small><strong>'+(item?item.name:{hat:'Bare head',outfit:'Own clothes',weapon:ownArm(hero).name,face:'Own face',back:'Free back',victory:roster[hero].victory.name}[slot])+'</strong><span>'+(item?plus(item):'')+'</span>';
   $('mSum').innerHTML='<b>'+(gearBonus(hero).map((n,i)=>n?'+'+n+'% '+stats[i]:'').filter(Boolean).join(' · ')||'No bonus from gear yet')+'</b><span>Counts with Full upgrades. Balanced and ranked stay fair.</span>';
   $('mBuy').innerHTML=!mine?(short>0?short.toLocaleString('en')+' coins short':'<span>Buy for '+coin+item.price.toLocaleString('en')+'</span>'):on?(!pick?'In use':used?'Use my own':'Take off'):used?'Use':'Wear';
   $('mBuy').disabled=short>0||on&&!pick;$('mBuy').classList.toggle('quiet',on)
 }
 function fill(){
   const card=id=>{const item=ware[id],art=item?id:slot==='weapon'?ownArm(hero).id:'';
     return '<button data-good="'+(id||'')+'" style="--tier:'+hexOf(tiers[item?tier(item):1][1])+'">'+(art?'<img alt="" data-art="'+art+'" '+(pictures[art]?'src="'+pictures[art]+'"':'')+'>':'<i class="plain" aria-hidden="true"></i>')+'<b>'+(item?item.name:slot==='weapon'?ownArm(hero).name:{hat:'None',face:'None',back:'None'}[slot]||'Own')+'</b><small></small></button>'},
     goodsHere=goods.filter(g=>g.slot===slot).sort((a,b)=>a.price-b.price),fun=goodsHere.filter(g=>g.fun);
   $('shelf').innerHTML=card()+goodsHere.filter(g=>!g.fun).map(g=>card(g.id)).join('')+(fun.length?'<h4>Just for fun</h4>'+fun.map(g=>card(g.id)).join(''):'');
   queue=[...$('shelf').querySelectorAll('img:not([src])')];$('shelf').scrollTop=0
 }
 function show(next){slot=next;pick=has(wearing())?wearing()||null:null;fill();paint();tryOn()}
 function turnTo(step){world.dress(hero,myLook(hero));hero=(hero+step+roster.length)%roster.length;selectFighter(hero);show(slot)}
 on('mPrev',()=>turnTo(-1));on('mNext',()=>turnTo(1));
 $('mTabs').onclick=e=>{const b=e.target.closest('button');if(b)show(b.dataset.slot)};
 $('shelf').onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   pick=b.dataset.good||null;paint();tryOn();flash()
 };
 on('mBuy',()=>{
   const fresh=!has(pick);
   if(fresh&&!buy(pick))return;
   if(fresh){sound('ironHit');sound('crown');flash()}
   wear(hero,slot,!fresh&&wearing()===pick?null:pick);
   if(!fresh&&!wearing())pick=null;
   saveCareer();paint();if(!pick)tryOn()
 });
 let grip;
 stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);grip=e.clientX};
 stage.onpointermove=e=>{if(stage.hasPointerCapture(e.pointerId)){d.turn-=(e.clientX-grip)*.011;grip=e.clientX}};
 // Where the camera looks for each slot: how far to the side, how far away and how high
 const views={weapon:[.42,2.95,1.16],hat:[.38,1.7,1.8],face:[.3,1.2,1.6],outfit:[.4,2.45,1.1],back:[2.65,3.5,1.3]};
 let view=(views[slot]||views.weapon).slice();
 function render(now){
   if(d!==demo)return;
   d.animation=requestAnimationFrame(render);
   if(!stage.clientWidth||document.hidden)return;
   const dt=d.last?clamp((now-d.last)/1000,0,.1):0;d.last=now;d.time+=still?0:dt;
   // One picture for the shelf per frame keeps the shop responsive.
   const img=queue.shift();
   if(img?.isConnected){const id=img.dataset.art,item=ware[id]||{slot:'weapon',...arms.find(a=>a.id===id)};img.src=pictures[id]??=world.picture(item,hero,tiers[ware[id]?tier(item):1][1]);d.reset=true}
   const goal=views[slot]||views.weapon;view=view.map((v,i)=>v+(goal[i]-v)*(still||d.reset&&d.time<.1?1:1-Math.exp(-6*dt)));
   const actor={hero,i:0,target:0,x:0,y:0,z:0,yaw:Math.PI,hp:roster[hero].life,action:'idle',combo:0,phase:0,moveX:0,moveZ:0,vy:0,hit:0,reactTime:0,counter:0,boost:0},
     scene={players:[actor],stage:'fight',winner:0,score:[0,0],round:1,count:0,t:2+d.time,arrows:[],traps:[],fx:[]};
   if(slot==='victory'){const g=victoryFrame({...scene,players:[actor,{...actor,hero:hero?0:1,i:1}]},still?3:d.time);world.draw(g,0,dt,d.reset,{turn:d.turn},'forge')}
   else world.draw(scene,0,dt,d.reset,{angle:view[0]+d.turn+(still?0:.16*Math.sin(.6*d.time)),distance:view[1],height:view[2]+.1*view[1],target:new THREE.Vector3(0,view[2],0)},'forge');
   d.reset=false
 }
 show(slot);
 if(slot==='weapon'&&!looks.owned.length){pick='hellfire';paint();tryOn()} // Whoever owns nothing yet sees what is worth playing for.
 d.animation=requestAnimationFrame(render)
}
