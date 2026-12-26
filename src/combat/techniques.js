// What each skill does to its fighter while it plays, besides the contacts that roster.js lists.
// Called once per step with the fighter and the moment: k the skill, was and u the phase before and now, h the step,
// o the rival and d the distance. cross(f) is true in the step that passes phase f, glide(from,to,metres) is the speed
// for a smooth way between two phases. Returns the speed straight ahead, if any, or null if the skill ended early.
const techniques={
 flash(p,{k,cross,glide,fx}){
   if(cross(.14))fx('rush',p);
   return glide(.14,k.impact,4.35)
 },
 cleave:(p,{glide})=>glide(.32,.62,.48),
 recoil(p,{k,was,glide,leap}){leap(p,k.arc,was);return glide(k.arc.begin,k.arc.end,-3.6)},
 fangs:(p,{glide})=>glide(.08,.65,.7),
 veil(p,{cross,glide,fx}){
   const speed=glide(.04,.93,4.35);p.moveX=p.dx*speed;p.moveZ=p.dz*speed;
   if(cross(.91))fx('smoke',p)
 },
 dance:(p,{glide})=>glide(.08,.78,.6),
 promotion(p,{k,cross,fx}){
   if(cross(.5)){p.boost=k.amount;p.sp=Math.min(100,p.sp+20);fx('crown',p)}
 },
 drift(p,{was,u,h,cross,ramp,o,d}){
   // An arc around the rival that tightens to sword range. The cut commits at the end.
   const a=Math.atan2(p.x-o.x,p.z-o.z)+p.dx*2.4*Math.min(1,4/d)*(ramp(u,.06,.6)-ramp(was,.06,.6)),
     r=p.dz+(d-p.dz)*(1-ramp(u,.06,.6))/Math.max(1e-6,1-ramp(was,.06,.6));
   if(was<.6){p.moveX=(o.x+r*Math.sin(a)-p.x)/h;p.moveZ=(o.z+r*Math.cos(a)-p.z)/h}
   if(cross(.6))p.attackYaw=p.yaw
 },
 rollback(p,{k,cross,fx,past}){
   if(!cross(.4))return;
   const [x,z,hp]=past[0]||[p.x,p.z,p.hp],back=clamp(hp-p.hp,0,k.amount);
   fx('undo',p);p.x=x;p.z=z;p.hp+=back;p.rooted=p.kx=p.kz=0;fx('undo',p,back)
 },
 bass(p,{k,was,glide,leap}){leap(p,k.arc,was);return glide(k.arc.begin,k.arc.end,.9)},
 ahead(p,{cross,o,d,fx,arena}){
   if(cross(.36)){
     const s=(d>7.5?5:d+1.9)/d;fx('smoke',p);p.inv=.12;
     p.x+=(o.x-p.x)*s;p.z+=(o.z-p.z)*s;arena(p);fx('smoke',p)
   }
   if(cross(.5))p.attackYaw=p.yaw
 },
 ideas(p,{glide}){
   for(const [from,to,turn] of [[.04,.2,.95],[.3,.46,-.95],[.56,.72,.3]]){
     const v=glide(from,to,1.25),yaw=p.yaw+turn*p.dx;p.moveX-=v*Math.sin(yaw);p.moveZ-=v*Math.cos(yaw)
   }
 },
 zip(p,{k,was,cross,glide,leap,d,fx}){
   // The hook bites, the rope goes tight and carries him over traps and low waves.
   if(cross(k.arc.begin)){p.attackYaw=p.yaw;p.dz=clamp(d-1.75,0,5.7);fx('rush',p)}
   leap(p,k.arc,was);return glide(k.arc.begin,k.impact,p.dz)
 },
 afloat(p,{k,cross,fx}){if(cross(k.impact)){p.afloat=k.amount;fx('afloat',p)}},
 // Four slow breaths. Anything that staggers him ends the nap.
 nap(p,{k,cross,fx,life}){
   for(const f of [.3,.5,.7,.9]){
     const n=Math.min(k.amount/4,life-p.hp);
     if(cross(f)&&n>0){p.hp+=n;fx('warm',p,n)}
   }
 },
 sauce:(p,{glide})=>glide(.24,.6,1.7),
 crescendo:(p,{glide})=>glide(.08,.7,.9),
 note(p,{k,cross,glide,fx}){
   // The first step is the lie. The cut comes late.
   if(cross(.2)){fx('feint',p);p.inv=.3}
   return glide(.34,k.impact,1.9)
 },
 horon:(p,{glide})=>glide(.06,.78,2.7),
 proper(p,{cross,glide,fx,set}){
   // Done right the first time, he stops. Otherwise he takes aim and does it over.
   if(cross(.52)){
     if(p.finishLanded){set(p,'idle');return null}
     p.attackYaw=p.yaw;fx('redo',p)
   }
   return glide(.12,.38,.9)+glide(.54,.8,1.3)
 }
};
