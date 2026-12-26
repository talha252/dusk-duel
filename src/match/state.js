// The state that all files after this one share, and small helpers for the page.
const $=id=>document.getElementById(id), on=(id,fn)=>$(id).onclick=fn, icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const home=$('home'), game=$('game'), panel=$('panel'), shade=$('shade');
const reducedMotion=()=>!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
let preference=0, me=0, link=null, world=null, mode='home', sim, state, muted=false,ac, noiseBuf, toastId, cancelModal, focusBack;
let localPause=false, peerPause=false, localReady=false, peerReady=false, nextGame=0, lastFrame=0, acc=0, lastOut=0, lastIn=0, lastFX=0, lastRound=0, frameId, timer, ping=0, pingAt=0;
let upgraded=false,duelBuilds=[null,null],rivalLook={},teamLooks=[],rewards='';
let picks=[0,1], sparring=1, paired=false;
const faceName=i=>roster[picks[i]].name;
for(let j=0;j<15;j++){
 const el=document.createElement('b');
 el.style.cssText='--x:'+(23+Math.random()*94)+'%;--s:'+(5+Math.random()*13)+'px;--c:'+(j%2?'#da3d0bc9':'#a82a189e')+';--t:'+(13+Math.random()*14)+'s;--d:-'+Math.random()*25+'s';
 $('leaves').append(el)
}
// Embers rise behind the leaves. CSS moves them and stops them under reduced motion.
for(let j=0;j<22;j++){
 const el=document.createElement('b');
 el.style.cssText='--x:'+(Math.random()*100)+'%;--s:'+(2+Math.random()*4)+'px;--t:'+(9+Math.random()*12)+'s;--d:-'+Math.random()*21+'s;--w:'+(Math.random()*12-6)+'vw';
 $('embers').append(el)
}
function toast(text){clearTimeout(toastId);$('notice').textContent=text;$('notice').hidden=false;toastId=setTimeout(()=>$('notice').hidden=true,2700)}
