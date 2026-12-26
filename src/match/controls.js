// Keys, mouse and touch buttons of the player on this device.
// aim turns the shot while Bow is held. aimStart is where that finger or mouse went down.
let aim=0,aimStart=null,skillDrag=null;
const touchOwners=new Map();
let held={}, pulses={}, stickX=0,stickZ=0,remote=STILL(),buffer=null,previous=null,blend=0,stableDelta=.05;
const mapKeys={KeyQ:'s0',KeyE:'s1',KeyR:'s2',Digit1:'s0',Digit2:'s1',Digit3:'s2',KeyW:'up',KeyA:'left',KeyS:'down',KeyD:'right',ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyJ:'atk',KeyK:'bow',KeyL:'guard',KeyF:'guard',ShiftLeft:'dash',ShiftRight:'dash',Space:'jump'};
function playing(){return !recovering&&mode==='match'&&!localPause&&!peerPause&&shade.hidden}
function clearControls(){
 if(skillDrag){delete skillDrag.button.dataset.turn;skillDrag=null}
 touchOwners.clear();stickID=null;held={};pulses={};stickX=stickZ=0;setAim(0);aimStart=null;remote=STILL();$('stick').firstChild.style.transform='';document.querySelectorAll('#touch button').forEach(el=>el.classList.remove('active'));
}
function setAim(n){aim=n;$('touch').style.setProperty('--aim',n+'rad')}
// span is the drag for the widest shot. Its first fifth does nothing, so a shaky thumb keeps the simple shot.
function startAim(e,span){setAim(0);aimStart={id:e.pointerId,x:e.clientX,span}}
function dragAngle(drag){return Math.sign(drag)*maxAim*clamp((Math.abs(drag)-.2)/.8,0,1)}
document.addEventListener('pointermove',e=>{
 if(e.pointerId!==aimStart?.id||!held.bow)return;
 setAim(dragAngle((e.clientX-aimStart.x)/aimStart.span))
});
// Only the Training dummy offers this experiment. A tap still aims straight.
function trainingVolley(button,j){
 button.title='Drag sideways, then release to aim all four arrows. Tap to aim automatically.';
 button.onpointerdown=e=>{
   e.preventDefault();if(!playing()||skillDrag)return;
   button.setPointerCapture(e.pointerId);
   skillDrag={button,id:e.pointerId,x:e.clientX};button.dataset.turn='Auto'
 };
 const angle=e=>dragAngle((e.clientX-skillDrag.x)/90);
 button.onpointermove=e=>{
   if(e.pointerId!==skillDrag?.id)return;
   const degrees=Math.round(angle(e)*180/Math.PI);
   button.dataset.turn=degrees?(degrees<0?'← ':'→ ')+Math.abs(degrees)+'°':'Auto'
 };
 button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>{
   if(e.pointerId!==skillDrag?.id)return;
   if(e.type==='pointerup'&&playing()){pulses['s'+j]=true;pulses.skillAim=angle(e)}
   delete button.dataset.turn;skillDrag=null
 }
}
function button(id,on){
 if(on&&playing()){
   if(!held[id]){
     pulses[id]=true;countPress(id);
     // Capture the overlap, even if both inputs are released before the next network tick.
     if((id==='guard'&&held.dash)||(id==='dash'&&held.guard)){
       pulses.breaker=true;countPress('breaker');
       const p=state.players[me];
       if((link&&!decides(link)||teamMatch&&!teamMatch.host)&&canBreak(p)&&p.stunId)pulses.hitToken=p.stunId
     }
   }
   held[id]=true
 }
 else held[id]=false
}
// The host's time in the last picture this guest was shown. Nobody else needs it.
let shown;
function localInput(){
 const heldOr=(k)=>!!(held[k]||pulses[k]);
 const escape=!!pulses.breaker&&(state.players[me].action==='stun'||!!pulses.hitToken);
 const a={x:clamp(+heldOr('right')-heldOr('left')+stickX,-1,1),z:clamp(+heldOr('up')-heldOr('down')+stickZ,-1,1),
 swap:!!pulses.swap,aimAt:pulses.aimAt,skill:pulses.s0?0:pulses.s1?1:pulses.s2?2:-1,atk:!!pulses.atk,jump:!!pulses.jump,dash:!!pulses.dash&&!escape,breaker:!!pulses.breaker,hitToken:pulses.hitToken||0,bow:heldOr('bow'),guard:heldOr('guard'),guardTap:!!pulses.guard,aim,seen:shown};
 if(trainingRun&&pulses.skillAim)a.skillAim=pulses.skillAim;
 pulses={};return a
}
document.addEventListener('keydown',e=>{
 if(recovering)return;
 if(!shade.hidden&&e.key==='Tab'){
   const q=Array.from(panel.querySelectorAll('button:not(:disabled), textarea,select,input:not(:disabled)'));if(!q.length)return;
   let ix=q.indexOf(document.activeElement);if(e.shiftKey&&ix<=0){q.at(-1).focus();e.preventDefault()}else if(!e.shiftKey&&ix===q.length-1){q[0].focus();e.preventDefault()}return
 }
 if(e.key==='Escape'&&!e.repeat){if(!shade.hidden)cancelModal?.();else if(playing())pause();return}
 if(!playing()||e.altKey||e.ctrlKey||e.metaKey)return;
 if(replayRun){replayKey(e);return}
 if(trainingRun&&e.code==='KeyH'&&!e.repeat){openDamageLog();return}
 if(trainingRun&&e.code==='KeyT'&&!e.repeat){startTraining(trainingRun.instant,trainingRun.habit);return}
 if(teamMatch&&['KeyT','Tab'].includes(e.code)){e.preventDefault();if(!e.repeat)switchTarget();return}
 if(e.code==='KeyM'&&!e.repeat)toggleSound();
 if(mapKeys[e.code]){e.preventDefault();if(!e.repeat){if(e.code==='KeyK'&&!held.bow)setAim(0);button(mapKeys[e.code],true)}}
});
document.addEventListener('keyup',e=>{if(mapKeys[e.code])button(mapKeys[e.code],false)});
window.addEventListener('blur',clearControls);
// Back, refresh or a swipe from the screen edge would end the match for everyone.
window.addEventListener('beforeunload',event=>{if(mode==='match'&&!coach&&!replayRun){event.preventDefault();event.returnValue=true}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearControls();if(playing())pause()}});
game.oncontextmenu=e=>e.preventDefault();
const mouse=['atk','guard','bow'];
$('arena').addEventListener('pointerdown',e=>{if(playing()&&e.pointerType==='mouse'&&mouse[e.button]){e.preventDefault();if(mouse[e.button]==='bow')startAim(e,180);button(mouse[e.button],true)}});
window.addEventListener('pointerup',e=>{if(e.pointerType==='mouse'&&mouse[e.button])button(mouse[e.button],false)});
const dodgeMeter='<div class="dodgeMeter" role="meter" aria-label="Dodge charges" aria-valuemin="0" aria-valuemax="'+DODGE.max+'">'+'<u></u>'.repeat(DODGE.max)+'</div>';
function paintDodge(meter,p){
 const n=p.dodgeCharges;
 meter.hidden=n===undefined;
 if(meter.hidden)return;
 if(meter.getAttribute('aria-valuenow')!==String(n)){
   meter.setAttribute('aria-valuenow',n);
   for(let i=0;i<DODGE.max;i++){
     meter.children[i].className=i<n?'stocked':i===n?'filling':''
   }
 }
 if(meter.dataset.ticks!==String(p.dodgeRecharge)){
   meter.dataset.ticks=p.dodgeRecharge;
   meter.parentElement.style.setProperty('--refill',(1-p.dodgeRecharge/DODGE.recharge)*100+'%')
 }
}
for(const [id,sym,txt] of [['atk','sword','Strike'],['bow','bow','Bow'],['guard','guard','Guard'],['dash','dash','Dodge'],['jump','jump','Jump']]){
 const b=document.createElement('button');b.innerHTML=icon(sym)+txt;
 if(id==='dash'){
   b.id='dodgeButton';
   b.insertAdjacentHTML('beforeend',dodgeMeter)
 }
 // A cancelled finger or a late release from practice cannot release a new input.
 b.onpointerdown=e=>{
   e.preventDefault();if(!playing()||touchOwners.has(id))return;
   b.setPointerCapture(e.pointerId);touchOwners.set(id,e.pointerId);
   if(id==='bow')startAim(e,90);
   button(id,true);b.classList.add('active')
 };
 b.onlostpointercapture=b.onpointerup=b.onpointercancel=e=>{
   if(touchOwners.get(id)!==e.pointerId)return;
   touchOwners.delete(id);button(id,false);b.classList.remove('active');
   if(id==='bow')aimStart=null
 };
 document.querySelector('.touchkeys').append(b)
}
const stick=$('stick');let stickID=null;
// These controls act on pointerdown. Cancel only their synthetic touch taps
// so rapid strikes neither zoom the page nor click through to the results.
game.addEventListener('touchstart',e=>{
 if(playing()&&e.target.closest('#touch,#specials,#arena'))e.preventDefault()
},{passive:false});
game.addEventListener('dblclick',e=>e.preventDefault());
game.addEventListener('gesturestart',e=>e.preventDefault(),{passive:false});
function stickMove(e){
 if(e.pointerId!==stickID)return;const r=stick.getBoundingClientRect();
 let a=(e.clientX-r.x-r.width/2)/(r.width*.36),b=(r.y+r.height/2-e.clientY)/(r.height*.36),l=Math.max(1,len(a,b));
 // Two digits keep a match record short and still name every direction to within a degree.
 stickX=Math.round(100*a/l)/100;stickZ=Math.round(100*b/l)/100;stick.firstChild.style.transform='translate('+stickX*80+'%,'+(-stickZ*80)+'%)'
}
stick.onpointerdown=e=>{if(!playing()||stickID!==null)return;stickID=e.pointerId;stick.setPointerCapture(stickID);stickMove(e)};
stick.onpointermove=stickMove;
stick.onlostpointercapture=stick.onpointerup=stick.onpointercancel=e=>{
 if(stickID!==e.pointerId)return;
 stickX=stickZ=0;stickID=null;stick.firstChild.style.transform=''
};
