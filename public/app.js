import { football, celebrities, clubs, animals, pools } from "./catalog.js?v=43";
const $ = (q) => document.querySelector(q),
  app = $("#app");
const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const labels = { football: "Futbolcular", celebrities: "Ünlüler", clubs: "Futbol Kulüpleri", animals: "Hayvanlar" };
const covers = { football: "Cristiano Ronaldo", celebrities: "Cem Yılmaz", clubs: "Real Madrid", animals: "Aslan" };
let s,
  ws,
  code,
  marked = new Set(),
  mode = "",
  pick = "",
  offset = 0,
  toast,
  session,
  attempt = 0;
const invited = new URLSearchParams(location.search).get("room")?.toUpperCase();
try {
  session = JSON.parse(localStorage.getItem("ket4-v4"));
} catch {}
function notice(t) {
  $("#toast").textContent = t;
  clearTimeout(toast);
  toast = setTimeout(() => ($("#toast").textContent = ""), 3300);
}
function send(type, extra = {}) {
  if (ws?.readyState === 1)
    ws.send(JSON.stringify({ type, serial: s?.serial, ...extra }));
  else notice("Bağlantı bekleniyor…");
}
function connect(room, name, token = "") {
  code = room;
  const socket = (ws = new WebSocket(
    (location.protocol === "https:" ? "wss://" : "ws://") +
      location.host +
      "/room/" +
      code +
      "?" +
      new URLSearchParams({ name, token }),
  ));
  let rejected = false;
  $("#status").textContent = "Bağlanıyor…";
  socket.onmessage = (e) => {
    if (socket !== ws) return;
    const m = JSON.parse(e.data);
    if (m.type === "error") {
      rejected = true;
      notice(m.message);
      return;
    }
    if (m.type === "welcome") {
      attempt = 0;
      session = { name, code, token: m.token };
      try {
        localStorage.setItem("ket4-v4", JSON.stringify(session));
      } catch {}
      history.replaceState(null, "", "/?room=" + room);
    }
    if (m.type === "state") {
      if (s?.round !== m.round || s?.phase !== m.phase) marked.clear();
      if (s?.serial !== m.serial || m.phase !== "turn") {
        mode = "";
        pick = "";
        window.scrollTo(0, 0);
      }
      offset = m.now - Date.now();
      s = m;
      $("#status").textContent = "ODA  /  " + code;
      render();
    }
  };
  socket.onclose = (e) => {
    if (ws !== socket) return;
    $("#status").textContent = "Bağlantı kesildi";
    if (
      !rejected &&
      e.code !== 4001 &&
      session?.code === room &&
      attempt++ < 25
    ) {
      $("#status").textContent = "Yeniden bağlanıyor…";
      setTimeout(() => {
        if (ws === socket) connect(room, name, session.token);
      }, 2000);
      return;
    }
    if (!rejected)
      notice(
        e.code === 4001 ? "Oturum başka sekmede açık." : "Odaya bağlanılamadı.",
      );
    if (token && rejected) localStorage.removeItem("ket4-v4");
    s = null;
    home();
  };
}
function art(n, cat = s?.category) {
  if (cat === "animals") {
    const index = animals.indexOf(n);
    const sheet = 1 + Math.floor(index / 48);
    const x = (index % 8) * 100 / 7;
    const y = Math.floor((index % 48) / 8) * 20;
    return `<span class="art animal" role="img" aria-label="${esc(n)}" style="background-image:url(/assets/animals/0${sheet}.webp);background-position:${x}% ${y}%"></span>`;
  }
  if (cat === "clubs") {
    const index = clubs.indexOf(n);
    const sheet = 1 + Math.floor(index / 20);
    const x = (index % 5) * 25;
    const y = Math.floor((index % 20) / 5) * 100 / 3;
    return `<span class="art crest" role="img" aria-label="${esc(n)}" style="background-image:url(/assets/clubs/0${sheet}.webp);background-position:${x}% ${y}%"></span>`;
  }
  const i = celebrities.indexOf(n);
  if (cat === "celebrities") {
    const sheet = Math.floor(i / 10) + 1;
    return `<span class="art star" role="img" aria-label="${esc(n)}" style="background-image:url(/assets/celebrities/0${sheet}.webp);background-position:${(i % 5) * 25}% ${i % 10 >= 5 ? 100 : 0}%;background-size:500% ${sheet === 8 ? 100 : 200}%"></span>`;
  }
  return `<img class="art" src="${football[n]}" alt="${esc(n)}">`;
}
function home() {
  $("#status").textContent = "2–8 OYUNCU";
  app.innerHTML = `<section class="home panel"><div class="intro">
 <small>30 SANİYE &nbsp; / &nbsp; TEK TAHMİN</small>
 <h1>BEN <em>KİMİM?</em></h1>
 <p>Futbolcu, ünlü, kulüp ya da hayvan… Discord’da ipuçlarını topla, kartları ele ve kim olduğunu bul.</p>
 <div class="fan">${art("Lionel Messi", "football")}${art("Barış Manço", "celebrities")}${art("Borussia Dortmund", "clubs")}</div></div>
 <div class="entry"><h2>${invited ? "Davetin var" : "Oyuna katıl"}</h2>
 <label>Oyuncu adın<input id="name" autocomplete="nickname" maxlength="20" placeholder="Takma adın"></label>
 <button class="primary" id="create">Oda oluştur</button>
 <div class="or">veya kodla katıl</div>
 <label>Oda kodu<input id="code" maxlength="6" placeholder="6 haneli kod" autocapitalize="characters"></label>
 <button id="join">Odaya katıl</button></div></section>`;
  $("#name").value = session?.name || "";
  $("#code").value = invited || "";
  const enter = async (create) => {
    const name = $("#name").value.trim();
    if (!name) return notice("Önce oyuncu adını yaz.");
    let room = $("#code").value.trim().toUpperCase();
    if (!create && !/^[A-Z0-9]{6}$/.test(room))
      return notice("6 haneli oda kodunu gir.");
    try {
      if (create) {
        const r = await fetch("/api/create", {
          method: "POST",
          body: JSON.stringify({ name }),
        });
        if (!r.ok) throw Error();
        room = (await r.json()).code;
      }
      connect(room, name);
    } catch {
      notice("Bağlantı kurulamadı. Tekrar dene.");
    }
  };
  $("#create").onclick = () => enter(true);
  $("#join").onclick = () => enter(false);
  $("#code").onkeydown = (e) => {
    if (e.key === "Enter") enter(false);
  };
}
async function copy(t) {
  try {
    await navigator.clipboard.writeText(t);
    notice("Kopyalandı");
  } catch {
    prompt("Kopyala", t);
  }
}
function lobby(me) {
  const can = s.players.length >= 2 && s.players.every((p) => p.connected);
  app.innerHTML = `<section class="panel lobby"><div class="row"><div><small>OYUN LOBİSİ</small><h2>Ben Kimim?</h2></div>
 <div class="buttons"><button id="copy" title="Kodu kopyala">${code} ⧉</button><button id="invite">Davet bağlantısı</button></div></div>
 <div class="columns"><div><h3>Oyuncular <b>${s.players.length} / 8</b></h3>
 ${s.players.map((p) => `<div class="person"><strong>${esc(p.name.slice(0, 1))}</strong><span>${esc(p.name)} ${p.id === s.id ? " · Sen" : ""}</span><small>${!p.connected ? "Çevrimdışı" : p.host ? "★ Oda sahibi" : "Hazır"}</small></div>`).join("")}
 ${s.players.length < 8 ? '<div class="empty">+ &nbsp; Arkadaşlarını davet et</div>' : ""}</div>
 <div><h3>Kategori</h3><div class="choices">${Object.keys(labels)
   .map(
     (k) =>
       `<button data-cat="${k}" aria-pressed="${s.category === k}" ${me.host ? "" : "disabled"}>${art(covers[k], k)}<span>${labels[k]}<small>${pools[k].length} ${k === "clubs" ? "kulüp" : k === "animals" ? "hayvan" : "kişi"}</small></span></button>`,
   )
   .join("")}</div>
 <h3>Tur sayısı</h3><div class="rounds">${[2, 3, 5].map((n) => `<button data-n="${n}" aria-pressed="${n === s.rounds}" ${me.host ? "" : "disabled"}>${n} tur</button>`).join("")}</div>
 <p>Her turda 24 kart ve tek tahmin hakkın var. Son kalan oyuncunun 30 saniyesi var.</p>
 ${me.host ? `<button class="primary" id="start" ${can ? "" : "disabled"}>${can ? "Maçı başlat" : s.players.length < 2 ? "Bir oyuncu daha gerekli" : "Bağlantı bekleniyor"}</button>` : "<small>Oda sahibinin başlatması bekleniyor</small>"}</div></div></section>`;
  $("#copy").onclick = () => copy(code);
  $("#invite").onclick = () => copy(location.origin + "/?room=" + code);
  document
    .querySelectorAll("[data-cat]")
    .forEach(
      (b) => (b.onclick = () => send("settings", { category: b.dataset.cat })),
    );
  document
    .querySelectorAll("[data-n]")
    .forEach(
      (b) => (b.onclick = () => send("settings", { rounds: +b.dataset.n })),
    );
  if ($("#start")) $("#start").onclick = () => send("start");
}
function tick() {
  if (!$("#timer")) return;
  const t = Math.max(
    0,
    Math.min(30, Math.ceil((s.deadline - Date.now() - offset) / 1000)),
  );
  $("#timer").textContent = "00:" + String(t).padStart(2, "0");
  $(".bar").classList.toggle("warn", t <= 7);
  $(".bar").style.setProperty("--time", (t / 30) * 100 + "%");
}
setInterval(tick, 200);
function turn(me) {
  const mine = s.turn === s.id,
    active = s.players.find((p) => p.id === s.turn);
  const cards = s.pool.filter((n) => !mode || !marked.has(n));
  const left = s.pool.length - marked.size;
  app.innerHTML = `<section class="play">
 <div class="row meta"><small>${labels[s.category]} &nbsp; / &nbsp; TUR ${s.round} / ${s.rounds}</small><small>${s.cycle}. Soru döngüsü</small></div>
 <div class="bar ${s.last ? "last" : ""}"><div><small>${s.last ? "Son soru · Süre dolarsa 0 puan" : "Şimdi sıra"}</small><h2>${mine ? "Sende" : esc(active.name)}</h2></div><strong id="timer"></strong>
 ${mine ? `<div class="buttons">${mode ? `<button id="back">Geri</button><button class="primary" id="confirm" ${pick ? "" : "disabled"}>Onayla</button>` : `<button id="skip">${s.last ? "Geç · 0 P" : "Geç"}</button><button class="primary" id="guess" ${left ? "" : "disabled"}>Tahmin et</button>`}</div>` : ""}</div>
 <div class="board"><section>
 <div class="row"><h3>${mode ? (pick ? esc(pick) + " olduğuna emin misin?" : "Tahminini seç") : left ? "Kartların" : "Tahmin için bir kart aç"}</h3><b>${left} / 24</b></div>
 <div class="grid">${cards.map((n) => `<button data-card="${esc(n)}" aria-label="${esc(n)}" aria-pressed="${mode ? n === pick : marked.has(n)}" class="tile ${marked.has(n) ? "closed" : ""} ${pick === n ? "selected" : ""}">${art(n)}<span class="caption">${esc(n)}</span></button>`).join("")}</div>
 </section><aside><h3>Oyuncular</h3><div class="others">${[me, ...s.players.filter((p) => p !== me)].map((p) => `<div class="runner ${s.turn === p.id ? "current" : ""}">${p.secret ? art(p.secret) : "<strong>?</strong>"}<div>${esc(p.name)}${p === me ? " (Sen)" : ""}<span>${esc(p.secret || (s.category === "clubs" ? "Gizli kulüp" : s.category === "animals" ? "Gizli hayvan" : "Gizli karakter"))}</span></div><b>${!p.connected ? "…" : p.done ? "✓ " : ""}${p.score}</b></div>`).join("")}</div></aside></div></section>`;
  tick();
  const redraw = () => {
    window.scrollTo(0, 0);
    turn(me);
  };
  if ($("#guess"))
    $("#guess").onclick = () => {
      mode = "guess";
      redraw();
    };
  if ($("#back"))
    $("#back").onclick = () => {
      mode = pick = "";
      redraw();
    };
  if ($("#confirm"))
    $("#confirm").onclick = () => {
      if (pick) send("guess", { name: pick });
    };
  if ($("#skip")) $("#skip").onclick = () => send("skip");
  document.querySelectorAll("[data-card]").forEach(
    (b) =>
      (b.onclick = () => {
        const n = b.dataset.card;
        if (mode) {
          pick = n;
          redraw();
          return;
        }
        if (marked.has(n)) marked.delete(n);
        else marked.add(n);
        b.classList.toggle("closed", marked.has(n));
        b.setAttribute("aria-pressed", marked.has(n));
        $(".board .row b").textContent = 24 - marked.size + " / 24";
        $(".board h3").textContent =
          marked.size === 24 ? "Tahmin için bir kart aç" : "Kartların";
        if ($("#guess")) $("#guess").disabled = marked.size === 24;
      }),
  );
}
function render() {
  const me = s.players.find((p) => p.id === s.id);
  if (s.phase === "lobby") return lobby(me);
  if (s.phase === "turn") return turn(me);
  const final = s.phase === "score",
    rank = [...s.players].sort((a, b) => b.score - a.score);
  const winners = rank.filter((p) => p.score === rank[0].score);
  app.innerHTML = `<section class="panel results"><small>${s.round}. tur tamamlandı</small>
 <h2>${final ? "⚡ " + winners.map((p) => esc(p.name)).join(" & ") : "Tur sonuçları"}</h2>
 <h3>${final ? "Final sıralaması" : "Genel sıralama"}</h3>
 ${rank.map((p) => `<div class="row line"><span>${1 + rank.findIndex((x) => x.score === p.score)}. &nbsp; ${esc(p.name)}</span><b>${p.score} P</b></div>`).join("")}
 <h3>Bu tur</h3>${s.results.map((r) => `<div class="runner">${art(r.secret)}<div>${esc(r.name)} · ${esc(r.secret)}<span>${r.timeout ? "Son soru süresi doldu" : r.passed ? "Son soruyu geçti" : r.left ? "Ayrıldı" : r.correct ? "Doğru tahmin" : "Yanlış tahmin · " + esc(r.guess)}</span></div><b>${r.points > 0 ? "+" : ""}${r.points} P</b></div>`).join("")}
 ${final ? '<button id="home">Ana sayfa</button>' : me.host ? '<button id="next" class="primary">Sonraki tura geç</button>' : "<p>Oda sahibi sonraki turu başlatacak.</p>"}</section>`;
  if ($("#next")) $("#next").onclick = () => send("next", { round: s.round });
  if ($("#home"))
    $("#home").onclick = () => {
      localStorage.removeItem("ket4-v4");
      location.href = "/";
    };
}
if (session?.token && (!invited || invited === session.code))
  connect(session.code, session.name, session.token);
else home();
