'use strict';
// A shared link ending in #signup opens the form for a new account. Run after rebuilding the client.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {JSDOM, VirtualConsole} = require('jsdom');

const html = fs.readFileSync(path.join(__dirname, '../work/v08/index.html'), 'utf8')
  .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
  .replace(/<script>!\s*\/\*\*[\s\S]*?<\/script>/, '')
  .replace(/src="data:image\/[^"]+"/gi, 'src=""');
const settle = async () => { for (let i = 0; i < 30; i++) await new Promise(setImmediate); };

// Each call opens the game from a link. The fake account service keeps one list of players.
const players = new Map();
async function open(hash, session = null) {
  const log = new VirtualConsole(), errors = [], sent = [], copied = [];
  log.on('jsdomError', e => errors.push(e.detail || e));
  const {window: w} = new JSDOM(html, {
    url: 'https://duel.invalid/' + hash, runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: log
  });
  w.requestAnimationFrame = () => 0;
  w.cancelAnimationFrame = () => {};
  w.Element.prototype.animate = () => ({});
  w.WebSocket = class { constructor() { errors.push(Error('Unexpected network access')); } };
  Object.defineProperty(w.navigator, 'clipboard', {value: {writeText: async text => { copied.push(text); }}});
  w.fetch = async (url, {body}) => {
    const msg = JSON.parse(body);
    sent.push(msg);
    let status = 200, reply = {name: null};
    if (msg.op === 'state' && session) reply = {name: session, revision: 1, data: players.get(session)};
    if (msg.op === 'register') {
      if (players.has(msg.name)) status = 409;
      else { players.set(msg.name, msg.data); session = msg.name; reply = {name: msg.name, revision: 1, data: msg.data}; }
    }
    if (msg.op === 'password') { if (msg.password !== 'a long passphrase') status = 403; else reply = {name: session}; }
    if (msg.op === 'login') {
      if (!players.has(msg.name)) status = 401;
      else reply = {name: msg.name, revision: 1, data: players.get(msg.name)};
    }
    return {ok: status === 200, status, json: async () => JSON.parse(JSON.stringify(reply))};
  };
  const script = [...w.document.scripts].filter(s => !s.hasAttribute('src')).at(-1);
  w.eval(script.textContent + '\nworld={collision(){},place(){return true},panorama(){},draw(){},portraits:()=>[]};');
  await settle();
  if (errors.length) throw errors[0];
  const el = id => w.document.getElementById(id);
  const type = (id, text) => { el(id).value = text; };
  const submit = async () => {
    el('authForm').dispatchEvent(new w.Event('submit', {bubbles: true, cancelable: true}));
    await settle();
    if (errors.length) throw errors[0];
  };
  return {w, el, type, submit, sent, copied, title: () => el('paneltitle')?.textContent};
}

(async () => {
  // The link opens the form for a new account, and the address is tidied.
  let page = await open('#signup');
  assert.equal(page.title(), 'Create account');
  assert.equal(page.w.location.hash, '');
  assert.equal(page.el('confirmAuth').textContent, 'Create account');
  assert.equal(page.el('passphrase').autocomplete, 'new-password');
  assert.equal(page.el('passphrase').type, 'password');
  page.el('showPass').checked = true;
  page.el('showPass').dispatchEvent(new page.w.Event('change'));
  assert.equal(page.el('passphrase').type, 'text');

  page.type('playerName', ' Friend_1 ');
  page.type('passphrase', 'a long passphrase');
  await page.submit();
  const sent = page.sent.find(msg => msg.op === 'register');
  assert.equal(sent.name, 'Friend_1');
  assert.equal(sent.data.career.fighters.length >= 8, true);
  assert.equal(page.el('authForm'), null, 'The form closes after the account is made');
  assert.match(page.el('notice').textContent, /^Welcome, Friend_1/);
  assert.match(page.el('accountLabel').textContent, /^Friend_1/);

  // A taken name keeps the form open with a clear reason.
  page = await open('#signup');
  page.type('playerName', 'Friend_1');
  page.type('passphrase', 'another passphrase');
  await page.submit();
  assert.equal(page.title(), 'Create account');
  assert.equal(page.el('accountError').textContent, 'Name taken. Try another.');
  assert.equal(page.el('confirmAuth').disabled, false);
  // One tap leads to signing in, and back.
  page.el('switchAuth').click();
  assert.equal(page.title(), 'Sign in');
  assert.equal(page.el('passphrase').autocomplete, 'current-password');

  // The older link still opens Sign in.
  page = await open('#account');
  assert.equal(page.title(), 'Sign in');

  // A signed-in player sees their account and can copy the same invite link.
  page = await open('#signup', 'Friend_1');
  assert.equal(page.title(), 'Your account');
  page.el('inviteCopy').click();
  await settle();
  assert.deepEqual(page.copied, ['https://duel.invalid/#signup']);
  assert.equal(page.sent.some(msg => msg.op === 'register'), false);

  // They can change their passphrase there. A wrong current one is explained, a right one closes the form.
  page.el('changePass').click();
  assert.equal(page.title(), 'Change passphrase');
  assert.equal(page.el('passphrase').autocomplete, 'current-password');
  assert.equal(page.el('newPassphrase').autocomplete, 'new-password');
  page.type('passphrase', 'a wrong passphrase');
  page.type('newPassphrase', 'my new passphrase');
  await page.submit();
  assert.equal(page.el('accountError').textContent, 'The current passphrase did not match.');
  assert.equal(page.el('confirmAuth').disabled, false);
  page.type('passphrase', 'a long passphrase');
  await page.submit();
  assert.deepEqual(page.sent.at(-1), {op: 'password', password: 'a long passphrase', fresh: 'my new passphrase'});
  assert.equal(page.title(), 'Your account');
  assert.equal(page.el('notice').textContent, 'Passphrase changed');
  console.log('PASS: the #signup link creates an account, reports a taken name and can be copied');
  console.log('PASS: a signed-in player changes their passphrase');
})().catch(e => { console.error(e); process.exit(1); });
