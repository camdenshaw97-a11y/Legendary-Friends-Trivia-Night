'use strict';
/* The admin panel, pausing, the captain's settings and the recap, over real connections. Part of `npm test`. */
process.env.ADMIN_PIN = '2468';
const assert = require('assert');
const WebSocket = require('ws');
const { server, rooms, packRoom, restoreRoom } = require('../server');
let checks = 0;
const ok = (v, what) => { checks++; assert.ok(v, what); };
const wait = ms => new Promise(r => setTimeout(r, ms));
function client(port, first) {
  return new Promise(res => {
    const ws = new WebSocket('ws://localhost:' + port + '/ws'), c = { ws, all: [], s: null, last: t => c.all.filter(m => m.t === t).pop() };
    c.send = async m => { ws.send(JSON.stringify(m)); await wait(40); };
    ws.on('message', d => { const m = JSON.parse(d); c.all.push(m); if (m.t === 'state') c.s = m.s; });
    ws.on('open', async () => { await c.send(first); res(c); });
  });
}
(async () => {
  await new Promise(r => server.listen(0, r));
  const port = server.address().port;
  const tv = await client(port, { t: 'create' }), code = tv.last('created').code, room = rooms.get(code);
  const a = await client(port, { t: 'join', code, name: 'ANN' }), b = await client(port, { t: 'join', code, name: 'BOB' }), c = await client(port, { t: 'join', code, name: 'CAT' });
  const id = x => x.s.me.id, todo = () => c.s.adm.controls.map(x => x.a), act = x => c.send({ t: 'a_do', a: x });

  // the lobby: the captain's phone sets up the run, nobody else's does
  await b.send({ t: 'h', a: 'settings', settings: { fights: 4 } }); ok(room.settings.fights !== 4, 'only the captain sets the run');
  await a.send({ t: 'h', a: 'settings', settings: { fights: 4, qSecs: 30 } }); ok(tv.s.settings.fights === 4 && tv.s.settings.qSecs === 30, 'the captain can');
  await a.send({ t: 'h', a: 'addBot' }); const bot = a.s.players.find(p => p.bot); ok(bot, 'and add a bot');
  await a.send({ t: 'h', a: 'botLevel', id: bot.id, level: 5 }); ok(a.s.players.find(p => p.bot).level === 5, 'and set how good it is');
  await a.send({ t: 'h', a: 'removeBot', id: bot.id }); ok(!a.s.players.some(p => p.bot), 'and send it home');

  // locked until the PIN is right
  await b.send({ t: 'a_kick', id: id(a) }); ok(room.players.has(id(a)) && !b.s.adm.on, 'no PIN, no powers');
  await c.send({ t: 'adminPin', pin: '1111' }); ok(c.last('adminNo') && !c.s.adm.on, 'wrong PIN');
  await c.send({ t: 'adminPin', pin: '2468' }); ok(c.last('adminOk') && c.s.adm.on, 'the right PIN unlocks');
  ok(!JSON.stringify(tv.s).includes('2468') && !('adm' in tv.s) && !b.s.adm.on, 'and nobody else');
  await c.send({ t: 'a_host', id: id(b) }); ok(b.s.me.isCaptain && !a.s.me.isCaptain, 'hand the captaincy over');

  // pause: the clock stands still, taps do nothing, resume carries on
  await act('start'); ok(c.s.phase === 'intro', 'start');
  await act('skip'); ok(c.s.phase === 'fork', 'skip the intro');
  await a.send({ t: 'pause', on: true }); ok(!a.s.paused, 'players can’t pause');
  await b.send({ t: 'pause', on: true }); const left = a.s.game.clock.left;
  ok(a.s.paused && tv.s.paused && left > 20000 && !room.timer, 'the captain can');
  await wait(250); await a.send({ t: 'vote', i: 0 }); await b.send({ t: 'h', a: 'lockPath', i: 0 });
  ok(room.game.phase === 'fork' && !Object.keys(room.game.fork.votes).length, 'taps wait while paused');
  await a.send({ t: 'chat', to: id(b), text: 'brb' }); ok(Math.abs(a.s.game.clock.left - left) < 2, 'the clock holds');
  { // a paused game comes back paused
    const blob = packRoom(room), token = room.adminToken; rooms.delete(code);
    const back = restoreRoom(blob, code, token, 0); ok(back && back.paused && back.players.get(id(c)).admin && back.leader === id(b), 'a restart keeps it paused');
    clearTimeout(back.tidyTimer); rooms.set(code, room);
  }
  await b.send({ t: 'pause', on: false }); ok(!a.s.paused && a.s.game.clock.left > left - 300 && room.timer, 'and it picks up where it was');

  // a fight
  await a.send({ t: 'vote', i: 0 }); await act('skip'); await act('skip');
  if (!room.game.fight) { room.game.node = null; }
  ok(room.game.fight && c.s.phase === 'enter', 'the first path is always a fight');
  await act('skip'); ok(c.s.phase === 'question', 'to the question');
  await act('skip'); ok(c.s.phase === 'result', 'time’s up');

  // purses and health
  await c.send({ t: 'a_score', id: id(a) + ':gold', d: 100 }); ok(a.s.me.coins === 100, 'add gold');
  await c.send({ t: 'a_score', id: id(a) + ':gold', d: 7 }); ok(a.s.me.coins === 100, 'only the steps on the panel');
  const me = room.game.players[id(a)]; me.hp = 30; await c.send({ t: 'a_score', id: id(a) + ':hp', d: -100 }); ok(me.hp === 1 && !me.down, 'health never hits zero by hand');
  me.down = true; me.hp = 0; await c.send({ t: 'a_score', id: id(a) + ':hp', d: 100 }); ok(!me.down && me.hp === 100, 'and it gets you up');
  for (const p of Object.values(room.game.players)) { p.down = true; p.hp = 0; }
  await act('heal'); ok(Object.values(room.game.players).every(p => !p.down && p.hp === p.maxHp), 'heal everyone');
  ok(!('scores' in b.s.adm), 'players don’t see the panel');

  // win it, and the recap has it
  await act('win'); ok(c.s.phase === 'victory' && c.s.game.trail.length === 1 && c.s.game.trail[0].won && c.s.game.trail[0].asked === 1, 'win the fight, and it’s in the recap');
  await act('win'); ok(c.s.game.fightsWon === 1, 'once');

  // rename, kick, block, let back in
  await c.send({ t: 'a_rename', id: id(a), name: 'annie' }); ok(a.s.me.name === 'ANNIE', 'rename');
  await c.send({ t: 'a_rename', id: id(a), name: 'bob' }); ok(a.s.me.name === 'ANNIE' && c.last('adminSay'), 'not to a name in use');
  const key = a.last('joined').token;
  await c.send({ t: 'a_kick', id: id(a), block: true }); ok(a.last('left').kicked && c.s.adm.blocked.length === 1 && !c.s.adm.players.some(p => p.name === 'ANNIE'), 'kick and block');
  const again = await client(port, { t: 'rejoin', code, token: key }); ok(!again.s, 'the old phone can’t walk back in');
  await again.send({ t: 'join', code, name: 'Annie' }); ok(!again.s, 'or join by name');
  await c.send({ t: 'a_unblock', name: 'annie' }); await again.send({ t: 'join', code, name: 'Annie' }); ok(again.s && again.s.me.playing, 'until they’re let back in');

  // stop here
  await b.send({ t: 'pause', on: true }); await act('finish'); ok(c.s.phase === 'gameOver' && !c.s.paused && c.s.game.why === 'early', 'call it, even while paused');
  ok(!todo().includes('pause') && c.s.adm.scores === null, 'nothing to pause at the end');
  await act('end'); ok(c.s.phase === 'lobby', 'back to the lobby');
  await c.send({ t: 'adminOff' }); ok(!c.s.adm.on, 'lock it again');
  console.log(checks + ' admin checks passed');
  process.exit(0);
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
