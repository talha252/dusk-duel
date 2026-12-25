'use strict';
// Run with: python3 test/check05.py skills05.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');
const WS = require('ws');

const port = Number(process.env.DUEL_TEST_PORT);
assert.ok(Number.isInteger(port) && port > 0 && port <= 65535, 'Use python3 test/check05.py');
const origin = process.env.DUEL_TEST_ORIGIN;
const endpoint = 'ws://127.0.0.1:' + port + '/duel';
const html = fs.readFileSync(path.join(__dirname, '../work/v08/index.html'), 'utf8');
// Isolate the client from all artwork, CSS and the bundled Three.js script.
const body = html.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
  .replace(/<script>!\s*\/\*\*[\s\S]*?<\/script>/,'')
  .replace(/src="data:image\/[^"]+"/gi, 'src=""');
const clients = [];
const errors = [];
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
let now = 1000;

function client(name, url) {
  const consoleForTest = new VirtualConsole();
  consoleForTest.on('jsdomError', e => errors.push(e.detail || e));
  consoleForTest.on('error', e => errors.push(e));
  const dom = new JSDOM(body, {url, pretendToBeVisual: true, runScripts: 'outside-only',
    virtualConsole: consoleForTest});
  const w = dom.window;
  const sockets = new Set();
  const frames = new Map();
  let frameId = 0;
  w.requestAnimationFrame = f => { frames.set(++frameId, f); return frameId; };
  w.cancelAnimationFrame = id => frames.delete(id);
  w.performance.now = () => now;
  w.Element.prototype.animate = () => {
    const a = {};
    queueMicrotask(() => a.onfinish?.());
    return a;
  };
  delete w.RTCPeerConnection;
  delete w.webkitRTCPeerConnection;
  Object.assign(w, {TextEncoder, TextDecoder});
  Object.defineProperty(w, 'crypto', {value: require('node:crypto').webcrypto});
  w.WebSocket = class LocalSocket extends WS {
    constructor(url, protocols) {
      const target = new URL(url, w.location.href);
      assert.equal(target.protocol, 'wss:');
      assert.equal(target.host, w.location.host);
      assert.equal(target.pathname, '/duel');
      super(endpoint + target.search, protocols || [], {origin});
      sockets.add(this);
      this.once('close', () => sockets.delete(this));
    }
  };
  const el = id => w.document.getElementById(id);
  const c = {
    name, el, sockets,
    get game() { return w.__testGame(); },
    click(id) {
      const b = el(id);
      b?.closest('.subMenu[hidden]')?.previousElementSibling.click();
      assert.ok(b && !b.disabled && !b.closest('[hidden]'), name + ' cannot click #' + id);
      b.click();
    },
    key(type, code) {
      el('arena').dispatchEvent(new w.KeyboardEvent(type, {
        code, key: code.slice(-1).toLowerCase(), bubbles: true, cancelable: true
      }));
    },
    frame() {
      const current = [...frames.keys()];
      for (const id of current) {
        const cb = frames.get(id);
        frames.delete(id);
        cb?.(now);
      }
    },
    describe() {
      const {mode, state: s} = c.game;
      return [name, mode, s?.stage, s?.round, s?.score, s?.players.map(p => p.hp),
        ...['paneltitle','error','ending','rival'].map(id => el(id)?.textContent)].filter(Boolean).join(' / ');
    },
    close() {
      for (const socket of sockets) {
        socket.onclose=socket.onmessage=socket.onerror=null;
        socket.terminate();
      }
      w.close();
    }
  };
  clients.push(c);
  const script = [...w.document.scripts].filter(s => !s.hasAttribute('src')).at(-1);
  assert.ok(script, 'Missing inline game script');
  w.eval(script.textContent + `
    world = { draw(){}, collision(){}, place(){} };
    window.__testGame = () => ({mode, me, roster, state, localPause, peerPause, localReady, peerReady});
  `);
  return c;
}

async function waitFor(desc, test, ms = 4000) {
  const start = Date.now();
  while (!test()) {
    if (errors.length) throw errors[0];
    if (Date.now() - start > ms) throw Error('Timed out waiting for ' + desc);
    await delay(5);
  }
}
// Advance both RAF queues on the same 30 Hz clock. Yield for real relay IO.
async function frame() {
  now += 1000 / 30;
  for (const c of clients) c.frame();
  // The real relay limits each socket to 150 messages per wall-clock second.
  await delay(10);
  if (errors.length) throw errors[0];
}
async function advance(desc, test, max = 160) {
  for (let i = 0; i < max; i++) {
    if (test()) return;
    await frame();
  }
  assert.ok(test(), 'Never reached ' + desc);
}
const both = predicate => clients.every(c => predicate(c.game, c));
const fighting = round => both(g => g.mode === 'match' && g.state.round === round && g.state.stage === 'fight');
async function ready(first, second) {
  first.click('ready');
  await waitFor('rival ready', () => second.game.peerReady);
  assert.notEqual(first.game.mode, 'match', 'One player started the duel alone');
  second.click('ready');
  await waitFor('match', () => both(g => g.mode === 'match'));
  assert.ok(both(g => g.state.stage === 'ready' && g.state.score.join() === '0,0'));
  await advance('fight countdown', () => fighting(1));
}
const tap = (client,key) => {client.key('keydown',key);client.key('keyup',key)};
const same = (seat, predicate) => both(g => predicate(g.state.players[seat]));
const idle = () => advance('action recovery',()=>both(g=>g.state.players.every(p=>p.action==='idle')),100);
function checkReset(){
  assert.ok(both(g=>g.state.players.map(p=>p.hero).join()==='0,2'));
  assert.ok(both(g=>g.state.players.every(p=>p.hp===g.roster[p.hero].life)));
  assert.ok(both(g=>g.state.players.every(p=>p.sp===100&&p.cool.join()==='0,0,0'&&p.skill===-1)));
}
async function checkCast(client,index,name,cooldown){
  const seat=client.game.me;
  await advance(name+' mirrored by both clients',()=>same(seat,p=>p.action==='skill'&&p.skill===index&&p.cool[index]>cooldown-.5),12);
  await advance(name+' cooldown in HUD',()=>client.el('cast'+index).classList.contains('casting'),5);
  const button=client.el('cast'+index);
  assert.equal(button.getAttribute('aria-label'),name);
  assert.equal(button.querySelector('b').textContent,cooldown+'s');
  assert.ok(client.el('status').textContent.includes(name));
  const cool=clients.map(c=>c.game.state.players[seat].cool[index]);
  assert.ok(Math.abs(cool[0]-cool[1])<.12);
}
async function approach(client,metres){
  client.key('keydown','KeyW');
  await advance('close the distance',()=>both(g=>{
    const [a,b]=g.state.players;
    return Math.hypot(a.x-b.x,a.z-b.z)<metres;
  }),130);
  client.key('keyup','KeyW');
  for(let i=0;i<4;i++)await frame();
}
async function finishRound(host){
  await idle();
  await approach(host,2.3);
  const hp=host.game.state.players[1].hp;
  tap(host,'KeyJ');
  await advance('first swing',()=>same(0,p=>p.combo===1&&p.phase>.33),18);
  tap(host,'KeyJ');
  await advance('queue follow up',()=>same(0,p=>p.queued),6);
  await advance('second swing',()=>same(0,p=>p.combo===2&&p.phase>.3),22);
  tap(host,'KeyJ');
  if(hp>38){
    await advance('third swing',()=>same(0,p=>p.combo===3),24);
    await advance('Solar Rift damage',()=>same(1,p=>p.hp===hp-65),22);
    await idle();
    await finishRound(host);
  }else{
    await advance('second swing KO',()=>same(1,p=>p.hp===0),12)
  }
}
async function main() {
  const host=client('host',origin+'/');
  host.click('host');
  host.click('pick0');
  assert.match(host.el('quick').textContent,/Mirror Edge/);
  host.click('duelPrivate');host.click('makeInvite');
  await waitFor('match invitation',()=>host.el('code')?.value);
  const url=new URL(host.el('code').value);
  assert.equal(url.origin,origin);
  const guest=client('guest',url.href);
  await waitFor('invite',()=>guest.el('acceptInvite'));
  guest.click('acceptInvite');
  await waitFor('guest character selection',()=>guest.el('pick0'));
  assert.ok(guest.el('pick0').disabled);
  guest.click('pick2');
  assert.match(guest.el('quick').textContent,/Twin Fangs/);
  await waitFor('Kaien and Ren in the lobby',()=>host.el('pairNames')?.textContent.includes('Kaien against Ren'));
  assert.match(guest.el('pairNames').textContent,/Ren against Kaien/);
  assert.equal(host.game.me,0);
  assert.equal(guest.game.me,1);
  await ready(host,guest);
  checkReset();
  assert.equal(host.el('mine').querySelector('b').textContent,'Kaien');
  assert.equal(guest.el('mine').querySelector('b').textContent,'Ren');
  console.log('PASS Kaien host, guest locked out of duplicate pick, Ren selected, ready, correct HUD');

  tap(host,'KeyQ');
  guest.click('cast1');
  await checkCast(host,0,'Mirror Edge',6);
  await checkCast(guest,1,'Veil Step',5);
  await idle();
  assert.ok(same(1,p=>Math.abs(p.x)>4));
  const coolBefore=host.game.state.players[1].cool[1];
  tap(guest,'KeyE');
  for(let i=0;i<7;i++)await frame();
  assert.ok(same(1,p=>p.action==='idle'&&p.cool[1]<coolBefore));
  console.log('PASS simultaneous keyboard and cast button inputs, mirrored cooldowns and repeat rejection');

  await approach(host,6.1);
  const ren=host.game.roster[2].life;
  host.click('cast1');
  await checkCast(host,1,'Flash Cut',5);
  await advance('Flash Cut damage mirrored',()=>same(1,p=>p.hp===ren-25),35);
  await idle();
  await approach(guest,2.3);
  const kaien=host.game.roster[0].life;
  tap(guest,'Digit1');
  await checkCast(guest,0,'Twin Fangs',4);
  await advance('first cut',()=>same(0,p=>p.hp===kaien-13),20);
  await advance('second cut',()=>same(0,p=>p.hp===kaien-26),20);
  await idle();
  guest.click('cast2');
  await checkCast(guest,2,'Blade Dance',8);
  await advance('three hits from Blade Dance',()=>same(0,p=>p.hp===kaien-59),40);
  await idle();
  await approach(host,2.3);
  tap(host,'KeyR');
  await checkCast(host,2,'Mountain Cleave',8);

  await advance('Mountain Cleave',()=>same(1,p=>p.hp===ren-25-34),25);
  console.log('PASS six skills, both seats, keyboard and button casts, damage windows');

  await finishRound(host);
  assert.ok(both(g=>g.state.score.join()==='1,0'));
  await advance('next round',()=>fighting(2),235);
  checkReset();
  await finishRound(host);
  await advance('match over',()=>both(g=>g.mode==='over'));
  assert.ok(both(g=>g.state.score.join()==='2,0'&&g.state.winner===0));
  assert.equal(host.el('paneltitle').textContent,'Victory');
  assert.equal(guest.el('paneltitle').textContent,'Defeat');
  await ready(guest,host);
  checkReset();
  tap(guest,'KeyE');
  await checkCast(guest,1,'Veil Step',5);
  console.log('PASS both round resets, 2–0 score, rematch, retained picks, fresh cooldown and guest input');
  guest.click('pauseGame');
  await waitFor('host sees guest pause',()=>host.game.peerPause);
  guest.click('quit');
  await waitFor('clean room shutdown',()=>both((g,c)=>g.mode==='home'&&c.sockets.size===0));
  assert.ok(host.el('ending')?.textContent);
  if (errors.length) throw errors[0];
  console.log('PASS guest leaves, both clients exit the duel and close the connection');
  await guests();
  await sea();
  await fire();
  await newcomers();
}
// Invite, accept and pick, up to the first fight.
async function meet(first,second) {
  for(const c of clients.splice(0))c.close();
  const a=client('host '+first,origin+'/');
  a.click('host');a.click('pick'+first);a.click('duelPrivate');a.click('makeInvite');
  await waitFor('invitation',()=>a.el('code')?.value);
  const b=client('guest '+second,new URL(a.el('code').value).href);
  await waitFor('invite',()=>b.el('acceptInvite'));b.click('acceptInvite');
  await waitFor('selection',()=>b.el('pick'+second));b.click('pick'+second);
  const name=k=>a.game.roster[k].name;
  await waitFor('both names in the lobby',()=>a.el('pairNames')?.textContent.includes(name(first)+' against '+name(second)));
  await ready(a,b);return [a,b]
}
// Fighters whose skills carry extra state: the crown, a delayed mark and an undo.
async function guests() {
  const [merve,talha]=await meet(3,4);
  const life=talha.game.roster[4].life;
  tap(merve,'KeyE');await checkCast(merve,1,'Promotion',16);
  await advance('the crown on both screens',()=>same(0,p=>p.boost>3),30);await idle();
  await approach(merve,8);
  tap(merve,'KeyR');await checkCast(merve,2,'Deadline',10);
  await advance('the mark on both screens',()=>both(g=>g.state.traps.length===1&&g.state.traps[0].late===true),30);
  await advance('Deadline damage and root mirrored',()=>same(1,p=>p.hp<life&&p.rooted>0),50);
  const hurt=merve.game.state.players[1].hp;assert.ok(hurt===life-16||hurt===life-19);
  await advance('the root wears off',()=>same(1,p=>p.action==='idle'&&p.rooted===0),45);
  tap(talha,'KeyE');await checkCast(talha,1,'Rollback',10);
  await advance('health restored on both screens',()=>same(1,p=>p.hp===life),20);
  if (errors.length) throw errors[0];
  console.log('PASS Merve and Talha online: crown, Deadline and Rollback mirrored');
}
// The sea: a rolling wave, a current that drags and three seconds afloat.
async function sea() {
  const [hakan,yura]=await meet(7,1),life=yura.game.roster[1].life;
  const gap=()=>{const [p,q]=yura.game.state.players;return Math.hypot(p.x-q.x,p.z-q.z)};
  tap(hakan,'KeyE');await checkCast(hakan,1,'Unsinkable',16);
  await advance('afloat on both screens',()=>same(0,p=>p.afloat>2),20);await idle();
  await approach(hakan,7);
  tap(hakan,'KeyQ');await checkCast(hakan,0,'Rogue Wave',7);
  await advance('the wave on both screens',()=>both(g=>g.state.traps.length===1&&g.state.traps[0].wave===true),20);
  await advance('the wave breaks for both',()=>same(1,p=>p.hp===life-20)&&both(g=>g.state.traps.length===0),40);
  await idle();await approach(hakan,6);const before=gap();
  tap(hakan,'KeyR');await checkCast(hakan,2,'Riptide',9);
  await advance('the drag on both screens',()=>same(1,p=>p.hp===life-32)&&gap()<before-3,30);
  if (errors.length) throw errors[0];
  console.log('PASS Ahmet Hakan online: Rogue Wave, Unsinkable and Riptide mirrored');
}
// Fire: ground that burns, a campfire that heals and a rope to swing in on.
async function fire() {
  const [ferit,ren]=await meet(6,2),{life}=ren.game.roster[6],foe=ren.game.roster[2].life;
  await approach(ferit,7);
  tap(ferit,'KeyQ');await checkCast(ferit,0,'Firestarter',7);
  await advance('burning ground on both screens',()=>both(g=>g.state.traps.some(t=>t.fire===true)),40);
  await advance('two bites for both',()=>same(1,p=>p.hp===foe-20),50);await idle();
  tap(ferit,'KeyR');await checkCast(ferit,2,'Zip Line',8);
  await advance('the kick on both screens',()=>same(1,p=>p.hp<=foe-40),30);await idle();
  await approach(ren,2.3);tap(ren,'KeyJ');
  await advance('Ferit takes a hit',()=>same(0,p=>p.hp<life),20);await idle();
  const hurt=ferit.game.state.players[0].hp;
  tap(ferit,'KeyE');await checkCast(ferit,1,'Campfire',16);
  await advance('warmth on both screens',()=>same(0,p=>p.hp>hurt)&&both(g=>g.state.traps.some(t=>t.camp===true)),60);
  if (errors.length) throw errors[0];
  console.log('PASS Ferit online: Firestarter, Zip Line and Campfire mirrored');
}
// The newcomers: a nap, a sauce that sticks and a skill played twice.
async function newcomers() {
  const [haluk,ren]=await meet(8,2),{life}=ren.game.roster[8],foe=ren.game.roster[2].life;
  await approach(ren,2.3);tap(ren,'KeyJ');
  await advance('Haluk takes a hit',()=>same(0,p=>p.hp<life),20);await idle();
  const hurt=haluk.game.state.players[0].hp;
  tap(haluk,'KeyE');await checkCast(haluk,1,'Power Nap',18);
  await advance('a nap on both screens',()=>same(0,p=>p.hp===Math.min(life,hurt+16)&&p.action!=='skill'),140);await idle();
  tap(haluk,'KeyR');await checkCast(haluk,2,'Secret Sauce',9);
  await advance('stuck on both screens',()=>same(1,p=>p.rooted>0&&p.hp===foe-24)&&both(g=>g.state.fx.some(f=>f.type==='stuck')),50);
  if (errors.length) throw errors[0];
  console.log('PASS Haluk online: Power Nap and Secret Sauce mirrored');
  const [arda,kaien]=await meet(9,0),hp=kaien.game.roster[0].life;
  await approach(arda,2.4);
  tap(arda,'KeyQ');await checkCast(arda,0,'Crescendo',5);
  await advance('rising cuts for both',()=>same(1,p=>p.hp<hp-7)&&same(0,p=>p.action!=='skill'),70);await idle();
  const left=arda.game.state.players[1].hp;
  tap(arda,'KeyR');
  await advance('an encore on both screens',()=>same(0,p=>p.action==='skill'&&p.skill===0&&p.cool[2]>9)&&both(g=>g.state.fx.some(f=>f.type==='encore')),12);
  await advance('the repeat ends for both',()=>same(0,p=>p.action!=='skill'),70);await idle();
  await approach(arda,3.2);const before=arda.game.state.players[1].hp;assert.ok(before<=left);
  kaien.key('keydown','KeyF');
  tap(arda,'KeyE');await checkCast(arda,1,'False Note',7);
  await advance('past the held guard for both',()=>same(1,p=>p.hp===before-24),50);
  kaien.key('keyup','KeyF');
  if (errors.length) throw errors[0];
  console.log('PASS Arda online: Crescendo, Encore and False Note mirrored');
}
main().catch(error => {
  console.error(error.stack || error);
  for (const c of clients) {
    try { console.error(c.describe()); } catch {}
  }
  process.exitCode = 1;
}).finally(() => {
  for (const c of clients) c.close();
});
