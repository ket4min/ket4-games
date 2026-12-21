import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { Room } from "./worker.js";
import { football, celebrities, clubs, animals } from "./public/catalog.js";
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
  assert.equal(football.length, 70);
  for (let i = 1; i <= 7; i++)
    assert.ok(existsSync("public/assets/football/0" + i + ".webp"));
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
  for (let i = 1; i <= 4; i++)
    assert.ok(existsSync("public/assets/clubs/0" + i + ".webp"));
  for (let size = 2; size <= 8; size++) {
    const r = match(size, "clubs");
    const s = r.s;
    assert.equal(s.category, "clubs");
    assert.equal(new Set(s.pool).size, 24);
    assert.ok(s.pool.every((name) => clubs.includes(name)));
    assert.equal(new Set(s.players.map((p) => p.secret)).size, size);
    for (const p of s.players) {
      assert.ok(s.pool.includes(p.secret));
      assert.deepEqual(
        r
          .view(p)
          .players.filter((x) => !x.secret)
          .map((x) => x.id),
        [p.id],
      );
      move(r, "skip");
    }
    assert.equal(s.cycle, 2);
    for (let i = 0; i < size - 1; i++) move(r);
    assert.ok(r.last);
    s.deadline = Date.now() - 1;
    r.expire();
    assert.equal(s.phase, "roundscore");
    assert.equal(s.results.at(-1).points, 0);
    r.act("0", { type: "next", round: 1 });
    assert.equal(s.round, 2);
    assert.equal(r.active.length, size);
    move(r, "guess", true);
    assert.equal(s.results[0].points, -size);
    for (let i = 1; i < size; i++) move(r);
    assert.equal(s.phase, "score");
  }
});

test("Only selected animals, two sheets and correct scores through both rounds", () => {
  assert.equal(animals.length, 96);
  assert.equal(new Set(animals).size, 96);
  assert.ok(!animals.includes("Kunduz"));
  assert.equal(animals[0], "Aslan");
  assert.equal(animals[95], "Tırtıl");
  for (const image of ["01", "02"])
    assert.ok(existsSync("public/assets/animals/" + image + ".webp"));
  for (let size = 2; size <= 8; size++) {
    const r = match(size, "animals"),
      s = r.s;
    for (let round = 1; round <= 2; round++) {
      assert.equal(s.round, round);
      assert.equal(s.category, "animals");
      assert.equal(s.pool.length, 24);
      assert.equal(new Set(s.pool).size, 24);
      assert.ok(s.pool.every((n) => animals.includes(n)));
      assert.equal(new Set(s.players.map((p) => p.secret)).size, size);
      for (const player of s.players) {
        assert.ok(s.pool.includes(player.secret));
        const players = r.view(player).players;
        assert.equal(players.find((p) => p.id === player.id).secret, null);
        assert.equal(players.filter((p) => p.secret).length, size - 1);
        move(r, "skip");
      }
      assert.equal(s.cycle, 2);
      for (let i = 0; i < size - 1; i++) move(r);
      assert.ok(r.last);
      if (round === 1) {
        s.deadline = Date.now() - 1;
        r.expire();
        assert.equal(s.results.at(-1).points, 0);
        assert.equal(s.phase, "roundscore");
        r.act("0", { type: "next", round: 1 });
      } else {
        move(r, "guess", true);
        assert.equal(s.results.at(-1).points, -size);
        assert.equal(s.phase, "score");
      }
    }
  }
});
import { characters, pools } from "./public/catalog.js";
import { art, origins, shapes } from "./public/ui.js";
test("100 character portraits are backed by five sheets of 384 px squares", () => {
  const [cols, rows] = shapes.characters;
  assert.deepEqual(Object.keys(origins), characters);
  assert.ok(Object.values(origins).every(Boolean));
  assert.equal(5 * cols * rows, characters.length);
  for (let sheet = 1; sheet <= 5; sheet++) {
    const b = readFileSync("public/assets/characters/0" + sheet + ".webp");
    assert.equal(b.toString("ascii", 8, 16), "WEBPVP8 ");
    assert.equal(b.readUInt32LE(4) + 8, b.length);
    assert.equal(b.readUInt16LE(26) & 0x3fff, cols * 384);
    assert.equal(b.readUInt16LE(28) & 0x3fff, rows * 384);
  }
});
test("Match length, a new board per round, and scores across every category", () => {
  for (const category of Object.keys(pools)) {
    for (const rounds of [2, 3, 5]) {
      const r = new Room({ blockConcurrencyWhile() {} });
      const s = r.s;
      s.host = "a";
      s.players = [
        { id: "a", name: "A", score: 0 },
        { id: "b", name: "B", score: 0 },
      ];
      assert.ok(r.act("a", { type: "settings", category, rounds }));
      assert.ok(r.act("a", { type: "start" }));
      const keys = new Set();
      for (let i = 1; i <= rounds; i++) {
        assert.equal(s.round, i);
        assert.equal(s.rounds, rounds);
        assert.equal(s.cycle, 1);
        assert.equal(s.results.length, 0);
        assert.ok(s.pool.every((name) => pools[category].includes(name)));
        assert.ok(s.roundKey && !keys.has(s.roundKey));
        keys.add(s.roundKey);
        for (let j = 0; j < 4; j++) move(r, "skip");
        move(r);
        move(r, "guess", true);
        assert.deepEqual(
          s.players.map((p) => p.score),
          [4 * i, -2 * i],
        );
        if (i < rounds) {
          assert.equal(s.phase, "roundscore");
          assert.ok(!r.act("b", { type: "next", round: i }));
          assert.ok(r.act("a", { type: "next", round: i }));
        }
      }
      assert.equal(s.phase, "score");
      assert.deepEqual(
        s.finalScores.map((p) => p.score),
        [4 * rounds, -2 * rounds],
      );
    }
  }
});
test("Every name has a unique, local, square sprite cell", () => {
  const total = Object.values(pools).flat().length;
  assert.equal(total, 421);
  for (const [category, list] of Object.entries(pools)) {
    assert.equal(new Set(list).size, list.length);
    const tiles = new Set();
    for (const name of list) {
      const markup = art(name, category);
      const path = markup.match(/url\(([^)]+)\)/)?.[1];
      assert.ok(path?.startsWith("/assets/" + category + "/"));
      assert.ok(existsSync("public" + path.split("?")[0]));
      assert.ok(!tiles.has(markup));
      tiles.add(markup);
    }
  }
  assert.equal(characters.length, 100);
  assert.deepEqual(characters.slice(97), [
    "Wolverine",
    "Pembe Panter",
    "Tyrion Lannister",
  ]);
  for (let i = 0; i < 100; i++) {
    const markup = art(characters[i], "characters");
    assert.ok(markup.includes(`characters/0${1 + Math.floor(i / 20)}.webp`));
    assert.ok(markup.includes("500% 400%"));
    assert.ok(
      markup.includes(
        `position:${(i % 5) * 25}% ${(Math.floor((i % 20) / 5) * 100) / 3}%`,
      ),
    );
  }
});
test("Character boards, hidden choices, tied rounds, and replay for 2–8 seats", () => {
  for (let n = 2; n <= 8; n++) {
    const r = match(n, "characters"),
      s = r.s;
    const first = s.roundKey;
    assert.equal(s.pool.length, 24);
    assert.equal(s.category, "characters");
    assert.equal(new Set(s.pool).size, 24);
    assert.ok(s.pool.every((name) => characters.includes(name)));
    assert.equal(new Set(s.players.map((p) => p.secret)).size, n);
    for (const p of s.players) {
      const view = r.view(p);
      assert.equal(view.players.filter((x) => x.secret).length, n - 1);
      assert.equal(view.players.find((x) => x.id === p.id).secret, null);
      const before = JSON.stringify(s.pool);
      move(r, "skip");
      assert.equal(JSON.stringify(s.pool), before);
    }
    assert.equal(s.cycle, 2);
    assert.equal(s.roundKey, first);
    const stale = s.serial;
    assert.equal(
      r.act(s.turn, { type: "guess", name: "invalid", serial: stale }),
      false,
    );
    move(r);
    assert.equal(
      r.act("0", { type: "guess", name: s.pool[0], serial: stale }),
      false,
    );
    while (!r.last) move(r);
    assert.ok(s.deadline > Date.now() + 29000);
    s.deadline = Date.now() - 1;
    r.expire();
    assert.deepEqual(
      s.players.map((p) => p.score),
      [...Array(n - 1).fill(2 * n), 0],
    );
    r.act("0", { type: "next", round: 1 });
    assert.notEqual(s.roundKey, first);
    assert.equal(s.cycle, 1);
    move(r, "guess", true);
    assert.equal(s.results[0].points, -n);
    assert.equal(r.view(s.players[0]).players[0].secret, s.players[0].secret);
    while (s.phase === "turn") move(r);
    const final = r.view(s.players[0]).finalScores;
    assert.equal(final.length, n);
    r.act(String(n - 1), { type: "leave" });
    assert.equal(r.view(s.players[0]).finalScores.length, n);
    assert.ok(r.act("0", { type: "replay" }));
    assert.ok(s.players.every((p) => !p.secret && p.score === 0 && !p.result));
    assert.equal(s.phase, "lobby");
    assert.equal(s.results.length, 0);
  }
});
test("Lobby photos stop at the match boundary, and a guest cannot change the room", () => {
  const r = new Room({ blockConcurrencyWhile() {} }),
    s = r.s;
  s.host = "a";
  s.players = [
    { id: "a", name: "A", score: 0 },
    { id: "b", name: "B", score: 0 },
  ];
  const upload = (photo, avatar = 4) =>
    r.act("b", { type: "avatar", avatar, photo });
  const picture = "data:image/jpeg;base64,/9j/AAAA";
  assert.equal(upload("data:text/plain;base64,AAAA"), false);
  assert.equal(upload(picture + "a".repeat(11000)), false);
  assert.equal(upload(picture, 99), false);
  assert.ok(upload(picture));
  assert.equal(r.view(s.players[0]).players[1].photo, picture);
  assert.equal(r.act("b", { type: "start" }), false);
  assert.equal(r.act("b", { type: "settings", category: "characters" }), false);
  r.act("a", { type: "start" });
  assert.ok(!JSON.stringify(s).includes(picture));
  assert.ok(!("avatar" in r.view(s.players[0]).players[1]));
  assert.equal(upload(picture), false);
});
test("Last player after a departure, host transfer and expiring grace period", () => {
  const r = match(3, "characters"),
    s = r.s;
  r.act("0", { type: "leave" });
  assert.equal(s.host, "1");
  assert.equal(s.turn, "1");
  s.players[1].until = Date.now() + 59999;
  r.expire();
  assert.equal(s.players.length, 2);
  s.players[1].until = Date.now() - 1;
  r.expire();
  assert.equal(s.turn, "1");
  assert.equal(r.last, true);
  assert.equal(s.players.length, 1);
  s.deadline = Date.now() - 1;
  r.expire();
  assert.equal(s.phase, "score");
  assert.equal(s.results.at(-1).points, 0);
});
