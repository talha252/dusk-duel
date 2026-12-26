// A guest and a signed-in player have separate save slots, even on a shared phone.
const careerKey='dusk.career.v1',streakKey='dusk.duel.survival.v1';
const localPage=['localhost','127.0.0.1'].includes(location.hostname);
let playerAccount=null,cloudBusy=null,unsaved=false,conflict=null,cloudWarning='',bestRecord=0;
// saveBlocked waits for the player's choice. lastSent recognizes our own save when its answer gets lost.
let saveBlocked=false,saveRetry,lastSent='';
function stored(key){try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
// Progress the server lacks also stays on this device, in case the tab closes before it gets through.
const pendingKey=()=>'dusk.pending.v1.'+playerAccount.name;
function keepPending(data){
 try{
   if(data)localStorage.setItem(pendingKey(),JSON.stringify({revision:playerAccount.revision,sent:lastSent,data}));
   else localStorage.removeItem(pendingKey())
 }catch{}
}
// Lessons this version does not have, from a newer one.
let otherLessons=[];
// A save without anything from the market looks like one from before it.
function profileData(){return {career:readCareer(),lessons:[...completedDrills,...otherLessons],best:bestRecord,...looks.owned.length&&{looks}}}
function restoreProfile(data){
 loadCareer(data?.career);
 completedDrills.clear();
 for(const lesson of drillList)if(data?.lessons?.includes(lesson.id))completedDrills.add(lesson.id);
 otherLessons=(Array.isArray(data?.lessons)?data.lessons:[]).filter(id=>/^[a-z0-9-]{1,60}$/.test(id)&&!completedDrills.has(id)).slice(0,99);
 bestRecord=Number.isSafeInteger(data?.best)?clamp(data.best,0,999999999):0;
 loadLooks(data?.looks);if(mode==='home')dressUp();
 refreshCareer()
}
function guestData(){
 const lessons=stored(lessonRecord);
 return {career:stored(careerKey),lessons:Array.isArray(lessons)?lessons:[],best:stored(streakKey),looks:stored(looksKey)}
}
function accountStatus(){return playerAccount?playerAccount.name+' · '+(saveBlocked?'Check save':unsaved||cloudBusy?'Saving…':typeof pendingReceipts!=='undefined'&&[...pendingReceipts.values()].some(p=>p.name===playerAccount.name)?'XP pending':'Synced'):'Sign in'}
function refreshCareer(){
 label($('careerSummary'),careerSummary());
 label($('accountLabel'),accountStatus());
 $('profile').classList.toggle('warning',!!cloudWarning);
 if($('careerAccount'))label($('careerAccount'),accountStatus())
}
function saveCareer(){
 if(playerAccount){
   unsaved=true;
   flushProfile();keepPending(profileData())
 }else try{
   localStorage.setItem(careerKey,JSON.stringify(readCareer()));
   localStorage.setItem(lessonRecord,JSON.stringify(profileData().lessons));
   localStorage.setItem(streakKey,String(bestRecord));
   localStorage.setItem(looksKey,JSON.stringify(looks))
 }catch{toast('Storage unavailable. Guest progress will last for this tab only.')}
 refreshCareer()
}
function bestWave(value=0){
 if(playerAccount)return Math.max(value,bestRecord); // A verified Survival claim records the account best.
 if(value>bestRecord){bestRecord=value;saveCareer()}
 return bestRecord
}
// The owner gives this role in the admin panel. It hides the tools for development. A changed page could still show them, so they hold no secrets.
const isDeveloper=()=>localPage||playerAccount?.role==='developer';
const canSync=()=>location.protocol==='https:'&&typeof fetch==='function';
async function accountRequest(op,fields={}){
 const signal=new AbortController(),timer=setTimeout(()=>signal.abort(),12000);
 try{
   const r=await fetch('/duel?profile=1'+(op==='claim'?'&receipt=1':''),{method:'POST',keepalive:op==='save',headers:{'Content-Type':'application/json'},credentials:'same-origin',cache:'no-store',signal:signal.signal,body:JSON.stringify({op,...fields})});
   const data=await r.json().catch(()=>({}));
   if(r.ok)return data;
   if(op==='save'&&r.status===409)conflict=data;
   throw Object.assign(Error(({400:op==='password'?'Use at least 10 characters, and not the current passphrase.':'Check your name and passphrase.',401:op==='save'?'Session ended. Sign in again to save.':op==='password'?'Session ended. Sign in again first.':'Name or passphrase did not match.',403:'The current passphrase did not match.',409:op==='save'?'Another device saved changes. Choose which progress to keep.':'Name taken. Try another.',429:'Too many requests. Try again in a minute.',503:'Many players are signing in right now. Try again in a moment.'})[r.status]||'Account service unavailable.'),{status:r.status})
 }catch(e){throw e.name==='Error'?e:Error('Could not reach the account service. Try again.')}
 finally{clearTimeout(timer)}
}
function flushProfile(){
 clearTimeout(saveRetry);
 if(cloudBusy||!playerAccount||!unsaved||saveBlocked)return cloudBusy;
 unsaved=false;
 const data=profileData(),previous=lastSent;
 lastSent=JSON.stringify(data);
 cloudBusy=accountRequest('save',{...playerAccount,data}).then(saved=>{
   playerAccount.revision=saved.revision;cloudWarning='';
   // The server counts XP and coins itself. Its answer holds a save only where the account differs from this one.
   if(saved.data&&!unsaved){
     const xp=earnedXP(),goods=looks.owned.length;
     restoreProfile(saved.data);
     if(earnedXP()<xp||looks.owned.length<goods)toast('The server did not accept all of this progress.')
   }
   keepPending(unsaved&&profileData())
 }).catch(e=>{
   unsaved=true;
   if(conflict&&[previous,lastSent].includes(JSON.stringify(conflict.data))){
     playerAccount.revision=conflict.revision;conflict=null;cloudWarning='';return
   }
   // A lost connection fixes itself. A conflict or an ended session needs the player.
   saveBlocked=e.status===401||e.status===409;
   if(!saveBlocked)saveRetry=setTimeout(flushProfile,15000);
   if(!cloudWarning)toast(saveBlocked?'Progress pending · Open your account before leaving.':'Save delayed · Your progress is kept here and sent again soon.');
   cloudWarning=e.message
 }).finally(()=>{
   cloudBusy=null;if(!cloudWarning)flushProfile();refreshCareer()
 });
 return cloudBusy
}
window.addEventListener('online',()=>{flushProfile();if(typeof flushReceipts==='function')flushReceipts()});
window.addEventListener('beforeunload',event=>{
 if(unsaved||cloudBusy){event.preventDefault();event.returnValue=true}
});
function setAccount(data){
 playerAccount=data?.name?{name:data.name,revision:data.revision,role:data.role}:null;
 cloudWarning='';conflict=null;unsaved=saveBlocked=false;clearTimeout(saveRetry);
 const kept=playerAccount&&stored(pendingKey());
 restoreProfile(kept?.data||data?.data||guestData());
 // The tab closed before this reached the server. If another device saved since, the player still chooses.
 if(kept?.data){
   if(data.data&&typeof updateAward==='function')updateAward(data.data);
   playerAccount.revision=kept.revision;lastSent=kept.sent;unsaved=true;flushProfile()}
 if(typeof restoreReceipts==='function')restoreReceipts()
}
async function bootCareer(){
 setAccount(null);
 if(!canSync())return;
 // A slow connection must not switch profiles in the middle of a game.
 const initial=JSON.stringify(profileData());
 try{
   const data=await accountRequest('state');
   if(!data.name||playerAccount)return;
   if(mode==='home'&&!$('authForm')&&initial===JSON.stringify(profileData())){
     setAccount(data);
     if($('careerView'))openCareer()
   }
   else toast('Playing as guest · Open Sign in to load your cloud save.')
 }catch{}
}
// A signed-in player proves the current passphrase and chooses a new one. Other devices sign in again.
function changePassphrase(back){
 modal('Change passphrase','<form id="authForm"><p class="sub">Your progress stays. Other devices are signed out and need the new passphrase. Keep it safe, since it cannot be reset.</p>'+
  '<input name="username" autocomplete="username" hidden>'+
  '<label>Current passphrase<input id="passphrase" type="password" required minlength="10" maxlength="128" autocomplete="current-password"></label>'+
  '<label>New passphrase<input id="newPassphrase" type="password" required minlength="10" maxlength="128" autocomplete="new-password" placeholder="At least 10 characters"></label>'+
  '<label class="showPass"><input id="showPass" type="checkbox">Show passphrases</label>'+
  '<div id="accountError" class="error" role="alert"></div>'+action('confirmAuth','Change passphrase')+'</form>'+action('accountBack','Back',true),back);
 document.querySelector('#authForm [name=username]').value=playerAccount.name;
 on('accountBack',back);
 $('showPass').onchange=e=>{$('passphrase').type=$('newPassphrase').type=e.target.checked?'text':'password'};
 $('authForm').onsubmit=async e=>{
   e.preventDefault();const btn=$('confirmAuth');if(btn.disabled)return;
   btn.disabled=$('accountBack').disabled=$('closePanel').disabled=true;cancelModal=null;
   try{
     await accountRequest('password',{password:$('passphrase').value,fresh:$('newPassphrase').value});
     back();toast('Passphrase changed')
   }catch(err){
     btn.disabled=$('accountBack').disabled=$('closePanel').disabled=false;cancelModal=back;
     label($('accountError'),err.message)
   }
 }
}
// The link …#signup opens the form for a new account, so one shared link is enough to invite players.
function inviteLink(){return location.origin+location.pathname+'#signup'}
function openAccount(back=hideModal,create=false){
 if(!canSync()){
   modal('Guest profile','<p>Progress stays in this browser. Open the hosted game over HTTPS to sign in on another device.</p>'+action('accountBack','Back'),back);
   on('accountBack',back);return
 }
 const again=()=>openAccount(back,create);
 const exit=()=>{refreshCareer();back()};
 if(playerAccount&&!cloudWarning?.startsWith('Session ended')){
   const pending=typeof pendingReceipts!=='undefined'&&[...pendingReceipts.values()].some(item=>item.name===playerAccount.name);
   const change=conflict?'<p>Choose which equipment and lesson changes to keep. Verified XP and purchases stay with your account.</p>'+action('loadLatest','Load server save')+action('keepLocal','Keep this tab',true):cloudWarning?action('retrySave','Retry save'):'';
   modal('Your account','<p id="accountDetail"></p><p class="sub">Sign in on another device with the same name and passphrase. Signing out returns to this browser’s guest save.</p><div class="error" role="alert" id="accountError"></div>'+change+(pending?action('retryReceipts','Retry pending XP',true):'')+action('accountBack','Back')+action('inviteCopy',icon('copy')+'Copy invite link',true)+action('changePass','Change passphrase',true)+action('signOut','Sign out',true),back);
   label($('accountDetail'),accountStatus());label($('accountError'),cloudWarning);
   if(pending)on('retryReceipts',async()=>{await flushReceipts();if($('accountDetail'))again()});
   on('accountBack',back);
   on('inviteCopy',async()=>{
     const url=inviteLink();
     try{await navigator.clipboard.writeText(url);toast('Invite link copied')}
     catch{window.prompt('Copy this link',url)}
   });
   $('signOut').disabled=$('changePass').disabled=!!cloudWarning;
   on('changePass',()=>changePassphrase(again));
   const retry=async()=>{
     conflict=null;cloudWarning='';saveBlocked=false;await flushProfile();
     if($('accountDetail'))again()
   };
   if(conflict){
     on('loadLatest',()=>{keepPending();setAccount({...playerAccount,...conflict});exit()});
     on('keepLocal',()=>{playerAccount.revision=conflict.revision;retry()})
   }else if(cloudWarning)on('retrySave',retry);
   on('signOut',async()=>{
     const button=$('signOut');button.disabled=true;
     cancelModal=null;$('closePanel').disabled=$('accountBack').disabled=true;
     try{
       while(cloudBusy)await cloudBusy;
       if(unsaved){again();return}
       await accountRequest('logout');setAccount(null);exit()
     }catch(e){cancelModal=back;$('closePanel').disabled=$('accountBack').disabled=false;
       label($('accountError'),e.message);button.disabled=false}
   });
   return
 }
 const renew=playerAccount;
 function form(create){
   modal(create?'Create account':'Sign in','<form id="authForm"><p class="sub">'+(renew?'Your session expired. Sign in to resume saving.':create?'Pick a name and a passphrase. No email needed. Your guest save stays on this device. Account XP comes from verified fights. Keep the passphrase safe, since it cannot be reset.':'Load your career, equipment, lessons and best streak. Your guest save stays on this device.')+'</p>'+
    '<label>Player name<input id="playerName" name="username" autocomplete="username" autocapitalize="off" spellcheck="false" required minlength="3" maxlength="24" pattern="[A-Za-z0-9_\\-]{3,24}" title="3–24 letters, digits, underscores or hyphens">'+(create?'<small>3–24 letters, digits, _ or -</small>':'')+'</label>'+
    '<label>Passphrase<input id="passphrase" type="password" required minlength="10" maxlength="128" autocomplete="'+(create?'new':'current')+'-password" placeholder="At least 10 characters"></label>'+
    '<label class="showPass"><input id="showPass" type="checkbox">Show passphrase</label>'+
    '<div id="accountError" class="error" role="alert"></div>'+action('confirmAuth',create?'Create account':'Sign in')+'</form>'+
    (renew?'':action('switchAuth',create?'I have an account':'Create account',true)),back);
   if(renew){$('playerName').value=renew.name;$('playerName').readOnly=true}
   else on('switchAuth',()=>form(!create));
   $('showPass').onchange=e=>{$('passphrase').type=e.target.checked?'text':'password'};
   $('authForm').onsubmit=async e=>{
     e.preventDefault();const btn=$('confirmAuth');if(btn.disabled)return;
     btn.disabled=true;cancelModal=null;$('closePanel').disabled=true;
     if(!renew)$('switchAuth').disabled=true;
     try{
       const data=await accountRequest(create?'register':'login',{name:$('playerName').value.trim(),password:$('passphrase').value,...create?{data:profileData()}:{}});
       if(renew){cloudWarning='';saveBlocked=false;flushProfile();flushReceipts()}else setAccount(data);
       exit();toast((create?'Welcome, ':'Signed in · ')+data.name)
     }catch(err){
       btn.disabled=false;cancelModal=back;$('closePanel').disabled=false;
       if(!renew)$('switchAuth').disabled=false;
       label($('accountError'),err.message)
     }
   }
 }
 form(create&&!renew)
}
