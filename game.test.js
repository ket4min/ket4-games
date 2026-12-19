import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { Room } from "./worker.js";
import { football, celebrities, clubs } from "./public/catalog.js";
function match(n = 4, category = "celebrities") {
  const r = new Room({ blockConcurrencyWhile() {} });
  const s = r.s;
  s.host = "0";
  s.players = Array.from({ length: n }, (_, i) => ({
    id: String(i),
    name: "Player" + i,
    score: 0,
  }));
  assert.equal(
    r.act("1", { type: "settings", category: "celebrities" }),
    false,
  );
  r.act("0", { type: "settings", category, rounds: 2 });
  r.act("0", { type: "start" });
  return r;
}
function move(r, type = "guess", wrong = false) {
  const s = r.s;
  const secret = s.players.find((p) => p.id === s.turn).secret;
  assert.ok(
    r.act(s.turn, {
      type,
      serial: s.serial,
      name: wrong ? s.pool.find((n) => n !== secret) : secret,
    }),
  );
}
test("Both local decks", () => {
  assert.equal(new Set(celebrities).size, 75);
  assert.equal(Object.keys(football).length, 70);
  for (const file of Object.values(football))
    assert.ok(existsSync("public" + file));
  for (let i = 1; i <= 8; i++)
    assert.ok(existsSync("public/assets/celebrities/0" + i + ".webp"));
});
test("Passes, tied scores, final timeout and reset", () => {
  const r = match(),
    s = r.s;
  for (let i = 0; i < 8; i++) move(r, "skip");
  assert.equal(s.round, 1);
  assert.equal(s.cycle, 3);
  move(r);
  move(r);
  move(r, "skip");
  move(r, "skip");
  move(r);
  assert.equal(r.last, true);
  assert.ok(s.deadline - Date.now() > 29000);
  s.deadline = Date.now() - 1;
  assert.equal(
    r.act(s.turn, {
      type: "guess",
      name: s.players[3].secret,
      serial: s.serial,
    }),
    false,
  );
  r.expire();
  r.expire();
  assert.deepEqual(
    s.players.map((p) => p.score),
    [8, 8, 4, 0],
  );
  assert.equal(s.phase, "roundscore");
  assert.ok(s.results[3].timeout);
  r.act("0", { type: "next", round: 1 });
  assert.equal(s.round, 2);
  assert.equal(s.results.length, 0);
  assert.equal(r.active.length, 4);
  move(r, "guess", true);
  move(r);
  move(r);
  move(r, "skip");
  assert.deepEqual(
    s.players.map((p) => p.score),
    [4, 16, 12, 0],
  );
  assert.equal(s.phase, "score");
});
test("2 to 8 seats, unique secrets and one final chance", () => {
  for (let n = 2; n <= 8; n++) {
    const r = match(n),
      s = r.s;
    assert.equal(new Set(s.pool).size, 24);
    assert.ok(s.pool.every((x) => celebrities.includes(x)));
    assert.equal(new Set(s.players.map((p) => p.secret)).size, n);
    for (const p of s.players)
      assert.deepEqual(
        r
          .view(p)
          .players.filter((x) => !x.secret)
          .map((x) => x.id),
        [p.id],
      );
    s.deadline = Date.now() - 1;
    r.expire();
    assert.equal(s.turn, "1");
    for (let i = 0; i < n - 1; i++) move(r);
    assert.ok(r.last);
    move(r);
    assert.equal(s.phase, "roundscore");
    assert.equal(s.results.length, n);
  }
});
test("Disconnect cannot overwrite a sooner turn alarm", async () => {
  const r = match(3),
    s = r.s;
  let alarm;
  r.ctx = {
    getWebSockets: () => [],
    storage: {
      put() {},
      setAlarm(t) {
        alarm = t;
      },
    },
  };
  s.players[1].until = Date.now() + 60000;
  await r.commit();
  assert.equal(alarm, s.deadline);
  move(r);
  s.players[1].until = Date.now() - 1;
  r.expire();
  assert.ok(r.last);
  assert.equal(s.turn, "2");
});

test("Club assets and player assignments", () => {
  assert.equal(clubs.length, 80);
  assert.equal(new Set(clubs).size, 80);
  for (let i=1;i<=4;i++) assert.ok(existsSync("public/assets/clubs/0"+i+".webp"));
  for (let size=2;size<=8;size++) {
    const r=match(size, "clubs");
    const s=r.s;
    assert.equal(s.category, "clubs");
    assert.equal(new Set(s.pool).size, 24);
    assert.ok(s.pool.every(name=>clubs.includes(name)));
    assert.equal(new Set(s.players.map(p=>p.secret)).size,size);
    for(const p of s.players) {
      assert.ok(s.pool.includes(p.secret));
      assert.deepEqual(r.view(p).players.filter(x=>!x.secret).map(x=>x.id),[p.id]);
      move(r,"skip");
    }
    assert.equal(s.cycle,2);
    for(let i=0;i<size-1;i++)move(r);
    assert.ok(r.last);
    s.deadline=Date.now()-1;
    r.expire();
    assert.equal(s.phase,"roundscore");
    assert.equal(s.results.at(-1).points,0);
    r.act("0",{type:"next",round:1});
    assert.equal(s.round,2);
    assert.equal(r.active.length,size);
    move(r,"guess",true);
    assert.equal(s.results[0].points,-size);
    for(let i=1;i<size;i++)move(r);
    assert.equal(s.phase,"score");
  }
});
