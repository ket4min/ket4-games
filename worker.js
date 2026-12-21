import { pools } from "./public/catalog.js";
const cleanName = (v) =>
  String(v || "")
    .trim()
    .replace(/[<>]/g, "")
    .slice(0, 20);
const makeCode = () => {
  const c = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789",
    b = crypto.getRandomValues(new Uint8Array(6));
  return [...b].map((x) => c[x % c.length]).join("");
};
const json = (data, status = 200) => Response.json(data, { status });
export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname === "/api/health")
      return json({ ok: true, service: "ket4-games" });
    if (u.pathname === "/api/create" && req.method === "POST") {
      let b;
      try {
        b = await req.json();
      } catch {
        return json({ error: "Geçersiz istek." }, 400);
      }
      const name = cleanName(b?.name);
      if (!name) return json({ error: "Kullanıcı adı gerekli." }, 400);
      for (let tries = 0; tries < 4; tries++) {
        const code = makeCode(),
          stub = env.ROOMS.get(env.ROOMS.idFromName(code));
        const result = await stub.fetch("https://room.internal/init", {
          method: "POST",
          body: JSON.stringify({ name }),
        });
        if (result.ok) return json({ ok: true, code });
      }
      return json({ error: "Oda açılamadı." }, 503);
    }
    const m = u.pathname.match(/^\/room\/([A-Z0-9]{6})$/);
    if (m) return env.ROOMS.get(env.ROOMS.idFromName(m[1])).fetch(req);
    if (u.pathname.startsWith("/api/"))
      return json({ error: "Bulunamadı." }, 404);
    return env.ASSETS.fetch(req);
  },
};
const TURN = 30000;
// Thumbnails only travel over the lobby connection. Never place a photo in a URL.
function validPhoto(image) {
  return (
    typeof image === "string" &&
    image.length <= 11000 &&
    /^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+={0,2}$/.test(image)
  );
}

export class Room {
  constructor(ctx) {
    this.ctx = ctx;
    this.s = {
      phase: "lobby",
      players: [],
      round: 1,
      rounds: 3,
      category: "football",
      pool: [],
      results: [],
      deadline: null,
      serial: 0,
    };
    ctx.blockConcurrencyWhile(async () => {
      this.s = (await ctx.storage.get("v4")) || this.s;
    });
  }
  get active() {
    return this.s.players.filter((p) => !p.result);
  }
  get last() {
    return this.s.phase === "turn" && this.active.length === 1;
  }
  async commit() {
    const s = this.s;
    const next = Math.min(
      s.deadline ?? Infinity,
      ...s.players.map((p) => p.until ?? Infinity),
    );
    const store = this.ctx.storage;
    await Promise.all([
      store.put("v4", s),
      Number.isFinite(next) ? store.setAlarm(next) : store.deleteAlarm(),
    ]);
    for (const ws of this.ctx.getWebSockets()) {
      const p = s.players.find((p) => p.id === ws.deserializeAttachment().id);
      if (p)
        try {
          ws.send(JSON.stringify(this.view(p)));
        } catch {}
    }
  }
  view(me) {
    const s = this.s;
    return {
      type: "state",
      now: Date.now(),
      id: me.id,
      category: s.category,
      phase: s.phase,
      round: s.round,
      rounds: s.rounds,
      cycle: s.cycle,
      roundKey: s.roundKey,
      serial: s.serial,
      deadline: s.deadline,
      turn: s.turn,
      last: this.last,
      pool: s.pool,
      results: s.results,
      finalScores: s.phase === "score" ? s.finalScores : undefined,
      players: s.players.map((p) => ({
        id: p.id,
        name: p.name,
        score: p.score,
        host: p.id === s.host,
        connected: !p.until,
        until: p.until || null,
        ...(s.phase === "lobby"
          ? { avatar: p.avatar ?? p.seat ?? 5, photo: p.photo }
          : {}),
        done: !!p.result,
        secret: p === me && !p.result ? null : p.secret,
      })),
    };
  }
  async fetch(req) {
    const u = new URL(req.url);
    if (u.pathname === "/init") {
      if (this.s.exists) return json({ error: "Oda kullanımda." }, 409);
      this.s.exists = true;
      await this.commit();
      return json({ ok: true });
    }
    if (req.headers.get("Upgrade")?.toLowerCase() !== "websocket")
      return new Response("WebSocket gerekli", { status: 426 });
    const s = this.s,
      name = cleanName(u.searchParams.get("name")),
      token = u.searchParams.get("token");
    const [client, ws] = Object.values(new WebSocketPair());
    const response = new Response(null, { status: 101, webSocket: client });
    function fail(message) {
      ws.accept();
      ws.send(JSON.stringify({ type: "error", message }));
      ws.close(1000, "closed");
      return response;
    }
    if (!s.exists || !name) return fail("Oda bulunamadı. Kodu kontrol et.");
    if (this.expire()) await this.commit();
    if (!s.exists) return fail("Oda kapandı.");
    let p = s.players.find((p) => p.token === token);
    if (token && !p) return fail("Geri dönüş süren doldu.");
    if (p) {
      for (const old of this.ctx.getWebSockets(p.id))
        old.close(4001, "replaced");
      delete p.until;
    } else {
      if (s.phase !== "lobby") return fail("Bu odada maç başladı.");
      if (s.players.length >= 8) return fail("Oda dolu.");
      if (
        s.players.some(
          (x) =>
            x.name.toLocaleLowerCase("tr") === name.toLocaleLowerCase("tr"),
        )
      )
        return fail("Bu isim kullanılıyor.");
      p = {
        name,
        id: crypto.randomUUID(),
        token: crypto.randomUUID(),
        score: 0,
        avatar: /^[0-9]$/.test(u.searchParams.get("avatar"))
          ? Number(u.searchParams.get("avatar"))
          : (s.players.length + 5) % 10,
      };
      s.players.push(p);
      s.host ??= p.id;
    }
    p.connection = crypto.randomUUID();
    this.ctx.acceptWebSocket(ws, [p.id]);
    ws.serializeAttachment({ id: p.id, connection: p.connection });
    ws.send(JSON.stringify({ type: "welcome", token: p.token }));
    await this.commit();
    return response;
  }
  async webSocketMessage(ws, data) {
    if (this.expire()) await this.commit();
    const { id, connection } = ws.deserializeAttachment();
    if (typeof data !== "string" || data.length > 11200) return;
    let m;
    try {
      m = JSON.parse(data);
    } catch {
      return;
    }
    if (
      m &&
      this.s.players.some((p) => p.connection === connection) &&
      this.act(id, m)
    )
      await this.commit();
  }
  async webSocketClose(ws, code) {
    const { connection } = ws.deserializeAttachment();
    try {
      ws.close(1000, "bye");
    } catch {}
    const p = this.s.players.find((p) => p.connection === connection);
    if (!p || p.until) return;
    p.until = Date.now() + 60000;
    await this.commit();
  }
  webSocketError(ws) {
    return this.webSocketClose(ws);
  }
  act(id, m) {
    const s = this.s,
      p = s.players.find((p) => p.id === id);
    if (!p) return false;
    if (m.type === "leave") {
      p.until = Date.now();
      this.expire();
      return true;
    }
    if (s.phase === "lobby" && m.type === "avatar") {
      if (!Number.isInteger(m.avatar) || m.avatar < 0 || m.avatar > 9)
        return false;
      if (m.photo && !validPhoto(m.photo)) return false;
      p.avatar = m.avatar;
      p.photo = m.photo || null;
      return true;
    }
    if (id === s.host) {
      if (s.phase === "score" && m.type === "replay") {
        s.phase = "lobby";
        delete s.finalScores;
        s.round = 1;
        s.results = [];
        s.pool = [];
        s.roundKey = null;
        s.serial++;
        s.turn = s.deadline = null;
        for (const player of s.players) {
          player.result = player.secret = null;
          player.score = 0;
        }
        return true;
      }
      if (s.phase === "lobby" && m.type === "settings") {
        if (Object.hasOwn(pools, m.category)) s.category = m.category;
        if ([2, 3, 5].includes(m.rounds)) s.rounds = m.rounds;
        return true;
      }
      if (
        s.phase === "lobby" &&
        m.type === "start" &&
        s.players.length >= 2 &&
        s.players.every((p) => !p.until)
      ) {
        this.newRound();
        return true;
      }
      if (
        s.phase === "roundscore" &&
        m.type === "next" &&
        m.round === s.round &&
        s.players.length >= 2
      ) {
        s.round++;
        this.newRound();
        return true;
      }
    }
    if (
      s.phase !== "turn" ||
      s.turn !== id ||
      p.result ||
      m.serial !== s.serial ||
      Date.now() >= s.deadline
    )
      return false;
    if (m.type === "guess" && s.pool.includes(m.name)) {
      const correct = m.name === p.secret;
      // Only correct guesses from earlier cycles lower this cycle's award.
      const earlier = s.results.filter(
        (r) => r.correct && r.cycle < s.cycle,
      ).length;
      this.finishPlayer(p, correct ? 2 * (s.size - earlier) : -s.size, {
        correct,
        guess: m.name,
      });
    } else if (m.type === "skip") {
      if (this.last) this.finishPlayer(p, 0, { passed: true });
    } else return false;
    this.advance();
    return true;
  }
  shuffle(list) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  newRound() {
    const s = this.s;
    s.roundKey = crypto.randomUUID();
    s.pool = this.shuffle(pools[s.category]).slice(0, 24);
    const picks = this.shuffle(s.pool);
    s.results = [];
    s.cycle = 1;
    s.size = s.players.length;
    s.phase = "turn";
    s.players.forEach((p, i) => {
      delete p.photo;
      p.secret = picks[i];
      p.result = null;
      p.seat = i;
    });
    this.begin(s.players[0]);
  }
  begin(p) {
    const s = this.s;
    s.turn = p.id;
    s.seat = p.seat;
    s.serial++;
    s.deadline = Date.now() + TURN;
  }
  finishPlayer(p, points, info) {
    p.score += points;
    p.result = {
      name: p.name,
      secret: p.secret,
      cycle: this.s.cycle,
      points,
      ...info,
    };
    this.s.results.push(p.result);
  }
  snapshotScores() {
    this.s.finalScores = this.s.players.map(({ id, name, score }) => ({
      id,
      name,
      score,
    }));
  }
  advance() {
    const s = this.s,
      a = this.active;
    if (!a.length) {
      s.phase =
        s.round < s.rounds && s.players.length > 1 ? "roundscore" : "score";
      if (s.phase === "score") this.snapshotScores();
      s.turn = null;
      s.deadline = null;
      return;
    }
    const next = a.find((p) => p.seat > s.seat);
    if (!next) s.cycle++;
    this.begin(next || a[0]);
  }
  expire() {
    const now = Date.now(),
      s = this.s,
      wasLast = this.last;
    let changed = false;
    for (const p of [...s.players]) {
      if (!p.until || p.until > now) continue;
      if (s.phase === "turn" && !p.result)
        this.finishPlayer(p, 0, { left: true });
      s.players.splice(s.players.indexOf(p), 1);
      changed = true;
    }
    if (changed) {
      if (!s.players.some((p) => p.id === s.host))
        s.host = (s.players.find((p) => !p.until) || s.players[0])?.id;
      if (!s.players.length) {
        s.phase = "lobby";
        s.deadline = null;
        s.turn = null;
        s.round = 1;
        s.results = [];
        s.pool = [];
        s.exists = false;
        return true;
      }
      if (s.phase === "roundscore" && s.players.length < 2) {
        s.phase = "score";
        this.snapshotScores();
      }
    }
    if (s.phase === "turn") {
      const current = this.active.find((p) => p.id === s.turn);
      if (!current) this.advance();
      else if (!wasLast && this.last) this.begin(current);
      else if (now >= s.deadline) {
        if (this.last) this.finishPlayer(current, 0, { timeout: true });
        this.advance();
        return true;
      }
    }
    return changed;
  }
  async alarm() {
    this.expire();
    await this.commit();
  }
}
