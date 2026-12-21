import { pools } from "./catalog.js?v=45";
import {
  labels,
  cats,
  count,
  esc,
  ico,
  avatar,
  cover,
  mystery,
  art,
  face,
  shapes,
  sheetUrl,
  origins,
} from "./ui.js?v=45";
const $ = (q) => document.querySelector(q),
  all = (q) => [...document.querySelectorAll(q)];
const app = $("#app"),
  modal = $("#modal"),
  nav = $("#nav");
const key = "ket4-v4",
  profileKey = "ket4-profile",
  marksKey = "ket4-cards";
function read(k, store) {
  try {
    return JSON.parse((store || localStorage).getItem(k));
  } catch {
    return null;
  }
}
function save(k, v, store) {
  try {
    store ??= localStorage;
    if (v === null) store.removeItem(k);
    else store.setItem(k, JSON.stringify(v));
  } catch {}
}
let session = read(key),
  profile = read(profileKey) || {};
let avatarId = Number.isInteger(profile.avatar)
    ? profile.avatar
    : Math.floor(Math.random() * 10),
  photo = null;
let s,
  ws,
  code,
  marked = new Set(),
  mode = "",
  pick = "",
  offset = 0,
  attempt = 0,
  toast,
  backY = 0,
  lastTick = -1;
let entrySerial = 0;
let invited = new URLSearchParams(location.search)
  .get("room")
  ?.trim()
  .toUpperCase();
if (!/^[A-Z0-9]{6}$/.test(invited || "")) invited = "";
function notice(message) {
  const box = $("#toast");
  (modal.open ? modal : document.body).append(box);
  box.textContent = message;
  clearTimeout(toast);
  toast = setTimeout(() => {
    box.textContent = "";
    document.body.append(box);
  }, 3200);
}
let audio,
  sound = read("ket4-sound") === true;
function unlock() {
  if (!sound) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume().catch(() => {});
  } catch {}
}
document.addEventListener("pointerdown", unlock);
document.addEventListener("keydown", unlock);
function tone(freq = 550, duration = 0.09, delay = 0) {
  if (!audio || !sound || audio.state !== "running") return;
  const osc = audio.createOscillator(),
    gain = audio.createGain(),
    t = audio.currentTime + delay;
  osc.type = "sine";
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.035, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain);
  gain.connect(audio.destination);
  osc.start(t);
  osc.stop(t + duration);
}
function button(id, icon, label, cls = "") {
  return `<button type="button" class="${cls}" id="${id}" title="${label}" aria-label="${label}">${ico(icon)}${cls.includes("square") ? "" : `<span>${label}</span>`}</button>`;
}
function drawNav(phase) {
  document.body.dataset.phase = phase;
  const game = phase === "turn",
    home = phase === "home";
  nav.innerHTML = `${home ? button("gallery", "cards", "Kartlar", "navlink") : ""}
 ${!game ? button("help", "help", "Nasıl oynanır?", "navlink") : ""}
 ${button("sound", sound ? "sound" : "mute", sound ? "Sesi kapat" : "Sesi aç", "square")}
 ${game && document.fullscreenEnabled ? button("focus", document.fullscreenElement ? "shrink" : "focus", document.fullscreenElement ? "Tam ekrandan çık" : "Tam ekran", "square") : ""}
 ${!home ? button("leave", "exit", "Odadan ayrıl", "square") : ""}`;
  if (!game) $("#matchMeta").replaceChildren();
  if ($("#gallery"))
    $("#gallery").onclick = () => gallery(s?.category || "characters");
  if ($("#help")) $("#help").onclick = how;
  if ($("#leave")) $("#leave").onclick = askLeave;
  if ($("#focus"))
    $("#focus").onclick = async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch {
        notice("Tam ekran açılamadı.");
      }
    };
  $("#sound").onclick = () => {
    sound = !sound;
    save("ket4-sound", sound);
    unlock();
    tone();
    drawNav(phase);
    $("#sound").focus({ preventScroll: true });
  };
}
document.addEventListener("fullscreenchange", () => {
  if (s?.phase === "turn") drawNav("turn");
});
function showDialog(kind, title, html) {
  if (modal.open) modal.close();
  modal.onkeydown = null;
  if (modal.contains($("#toast"))) document.body.append($("#toast"));
  modal.className = kind;
  modal.scrollTop = 0;
  modal.innerHTML = `<div class="dialogHead"><h2 id="modal-title">${title}</h2>${button("dismiss", "close", "Kapat", "square")}</div>${html}`;
  $("#dismiss").onclick = () => modal.close();
  modal.showModal();
}
modal.addEventListener("click", (e) => {
  if (e.target !== modal) return;
  const b = modal.getBoundingClientRect();
  if (
    e.clientX < b.left ||
    e.clientX > b.right ||
    e.clientY < b.top ||
    e.clientY > b.bottom
  )
    modal.close();
});
modal.addEventListener("close", () => {
  if (modal.open) return;
  modal.onkeydown = null;
  if (modal.classList.contains("confirming")) {
    pick = "";
    $(".tile.selected")?.setAttribute("aria-pressed", "false");
    $(".tile.selected")?.classList.remove("selected");
  }
  if (modal.contains($("#toast"))) document.body.append($("#toast"));
  modal.replaceChildren();
});
// The gallery is read-only. Browsing art never changes the current selection.
function bindViewer(category) {
  const panel = $("#portrait");
  const collection = $(".catalog");
  const list = pools[category];
  const title = $("#modal-title");
  const tabs = $(".catTabs");
  let current = 0,
    scrollY = 0,
    origin = null,
    swipe = null;
  const close = () => {
    panel.hidden = true;
    modal.classList.remove("detail");
    title.textContent = "Kart galerisi";
    tabs.inert = collection.inert = false;
    collection.scrollTop = scrollY;
    origin?.focus({ preventScroll: true });
  };
  const display = (index) => {
    current = (index + list.length) % list.length;
    const name = list[current];
    panel.querySelector(".portraitArt").innerHTML = art(name, category);
    panel.querySelector("h3").textContent = name;
    const source = category === "characters" ? origins[name] : "";
    panel.querySelector(".series").textContent =
      source && source !== name ? source : "";
    panel.querySelector("small").textContent =
      current + 1 + " / " + list.length;
  };
  collection.onclick = (event) => {
    const tile = event.target.closest("[data-preview]");
    if (!tile) return;
    origin = tile;
    scrollY = collection.scrollTop;
    title.textContent = labels[category];
    tabs.inert = collection.inert = true;
    panel.hidden = false;
    modal.classList.add("detail");
    panel.innerHTML = `<div class="imageStrip">
      ${button("older", "prev", "Önceki kart", "square")}
      <div class="portraitArt"></div>
      ${button("newer", "next", "Sonraki kart", "square")}</div>
      <div aria-live="polite"><h3></h3><div class="series"></div><small></small></div>
      <button type="button" id="allCards">${ico("back")} Galeriye dön</button>`;
    display(Number(tile.dataset.preview));
    $("#older").onclick = () => display(current - 1);
    $("#newer").onclick = () => display(current + 1);
    $("#allCards").onclick = close;
    $("#newer").focus({ preventScroll: true });
  };
  panel.ontouchstart = (e) => {
    swipe = e.touches.length === 1 ? e.touches[0] : null;
  };
  panel.ontouchend = (e) => {
    if (!swipe) return;
    const dx = e.changedTouches[0].clientX - swipe.clientX;
    const dy = e.changedTouches[0].clientY - swipe.clientY;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5)
      display(current + (dx < 0 ? 1 : -1));
    swipe = null;
  };
  modal.onkeydown = (e) => {
    if (panel.hidden || !panel.isConnected) return;
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      display(current + (e.key === "ArrowLeft" ? -1 : 1));
    }
  };
}

function gallery(k) {
  showDialog(
    "gallery",
    "Kart galerisi",
    `<div class="catTabs">${cats.map((cat) => `<button data-deck="${cat}" aria-pressed="${cat === k}">${labels[cat]} <span>${pools[cat].length}</span></button>`).join("")}</div>
 <div class="catalog"></div><section id="portrait" hidden></section>`,
  );
  const select = (category) => {
    all("[data-deck]").forEach((b) =>
      b.setAttribute("aria-pressed", category === b.dataset.deck),
    );
    $(".catalog").innerHTML = pools[category]
      .map(
        (n, i) =>
          `<button type="button" class="tile" data-preview="${i}" aria-label="${esc(n)} kartını büyüt">${face(n, category)}</button>`,
      )
      .join("");
    $(".catalog").scrollTop = 0;
    bindViewer(category);
  };
  all("[data-deck]").forEach((b) => (b.onclick = () => select(b.dataset.deck)));
  select(k);
}
function how() {
  showDialog(
    "help",
    "Nasıl oynanır?",
    `<div class="steps">${[
      [
        "people",
        "Arkadaşlarını davet et",
        "Oda kodunu veya bağlantıyı paylaş. 2–8 kişiyle oynayabilirsiniz. Oda sahibi kategoriyi ve tur sayısını seçer.",
      ],
      [
        "cards",
        "Gizli kartını bul",
        "Herkesin kartı farklı. Sen kendi kartın dışında herkesinkini görürsün. 24 kart arasından kendininkini bulmaya çalış.",
      ],
      [
        "headset",
        "Sorunu sesli sor",
        "Sıran geldiğinde Discord’da herkese tek bir soru sor. 30 saniyen var. Elenen kartları istediğin zaman kapatıp açabilirsin.",
      ],
      [
        "target",
        "Tek tahmin hakkın var",
        "Geç ile sıranı devret. Eminsen Tahmin et’e bas, açık kartlardan birini seç ve onayla. Tek kişi kaldığında son 30 saniye başlar. Süre dolar veya son kişi geçerse 0 puan alır.",
      ],
      [
        "trophy",
        "En çok puanı topla",
        "İlk doğru tahmin, oyuncu sayısının iki katı puan kazandırır. Aynı döngüde bilenler eşit puan alır. Önceki döngülerde bilen her kişi için ödül 2 puan azalır. Yanlış tahminde oyuncu sayısı kadar puan kaybedersin.",
      ],
    ]
      .map(
        ([icon, title, text]) =>
          `<div>${ico(icon)}<div><strong>${title}</strong><p>${text}</p></div></div>`,
      )
      .join("")}</div><button id="ok" class="primary wide">Anladım</button>`,
  );
  $("#ok").onclick = () => modal.close();
}
function profilePic() {
  showDialog(
    "profile",
    "Avatar seç",
    `<div class="avatars">${Array.from({ length: 10 }, (_, i) => `<button data-avatar="${i}" aria-label="Avatar ${i + 1}" aria-pressed="${avatarId === i && !photo}">${avatar(i)}</button>`).join("")}</div>
 <input hidden type="file" id="photoFile" accept="image/jpeg,image/png,image/webp,image/heic">
 <button class="wide" id="upload">${ico("upload")} Fotoğraf yükle</button>
 <p class="note">Profil görselini diğer oyuncular sadece lobide görür.</p>`,
  );
  function choose(i, custom = null) {
    avatarId = i;
    photo = custom;
    profile.avatar = avatarId;
    save(profileKey, profile);
    if (s?.phase === "lobby") send("avatar", { avatar: avatarId, photo });
    else if ($("#profile")) $("#profile").innerHTML = profileHtml();
    modal.close();
  }
  all("[data-avatar]").forEach(
    (b) => (b.onclick = () => choose(Number(b.dataset.avatar))),
  );
  $("#upload").onclick = () => $("#photoFile").click();
  $("#photoFile").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024)
      return notice("15 MB veya daha küçük bir fotoğraf seç.");
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      if (!modal.open || !e.target.isConnected) return;
      const cv = document.createElement("canvas"),
        side = Math.min(img.naturalWidth, img.naturalHeight);
      cv.width = cv.height = 112;
      const ctx = cv.getContext("2d");
      ctx.fillStyle = "#180d28";
      ctx.fillRect(0, 0, 112, 112);
      ctx.drawImage(
        img,
        (img.naturalWidth - side) / 2,
        (img.naturalHeight - side) / 2,
        side,
        side,
        0,
        0,
        112,
        112,
      );
      for (const q of [0.81, 0.66, 0.5, 0.38]) {
        const url = cv.toDataURL("image/jpeg", q);
        if (url.length <= 11000) {
          choose(avatarId, url);
          return;
        }
      }
      throw Error();
    } catch {
      notice("Fotoğraf açılamadı. JPG veya PNG dene.");
    } finally {
      URL.revokeObjectURL(url);
    }
  };
}
function profileHtml() {
  return `${avatar(avatarId, photo)}<i>${ico("edit")}</i>`;
}
function resumable() {
  return session?.token && session.homeUntil > Date.now();
}
function resume() {
  if (!resumable()) return notice("Geri dönüş süren doldu.");
  all(".entry button").forEach((b) => (b.disabled = true));
  $("#resume").textContent = "Bağlanıyor…";
  connect(session.code, session.name, session.token);
}
function home(keep = {}) {
  const serial = ++entrySerial;
  drawNav("home");
  const invite = invited || keep.room;
  app.innerHTML = `<section class="home">
  <div class="intro">
   <div class="fan" aria-hidden="true">${cover(0)}${mystery}${cover(5)}</div>
   <h1>BEN <em>KİMİM?</em></h1>
   <p>${ico("headset")} Discord’da sor, kartları ele ve kim olduğunu bul!</p>
   <div class="facts"><span>${ico("people")}2–8 oyuncu</span><span>${ico("timer")}30 saniye</span><span>${ico("cards")}${count} kart</span></div>
  </div>
  <form class="panel entry" autocomplete="off">
    <h2>${ico("bolt")}${invite ? "Odaya katıl" : "Oyuna gir"}</h2>
    ${resumable() ? `<button id="resume" class="wide" type="button">${ico("replay")} Odaya dön · ${esc(session.code)} <time></time></button>` : ""}
    <div class="identity">
     <button id="profile" type="button" aria-label="Avatar seç veya fotoğraf yükle" title="Avatar değiştir">${profileHtml()}</button>
     <label>Oyuncu adın<input id="name" autocomplete="nickname" maxlength="20" placeholder="Takma adın" enterkeyhint="go"></label>
    </div>
    ${!invite ? `<button class="primary wide" type="button" id="create">${ico("add")} Oda oluştur</button><div class="or">veya</div>` : ""}
    <div class="joinRow"><label for="code">Oda kodu</label>
    <div class="codebox">${ico("hash")}<input id="code" maxlength="6" placeholder="6 haneli kod" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go"></div>
    <button class="${invite ? "primary" : "secondary"}" id="join" type="submit">${ico("enter")} Katıl</button></div>
    ${invite ? `<button class="plain wide" type="button" id="return">${ico("back")} Ana sayfa</button>` : ""}
  </form>
  ${invite ? "" : `<div class="shelf" aria-label="Kartları incele">${cats.map((k, i) => `<button type="button" data-collection="${k}" aria-label="${labels[k]} kartlarını incele">${cover(i)}<span>${labels[k]}<small>${pools[k].length} kart</small></span>${ico("next")}</button>`).join("")}</div>`}
 </section>`;
  all("[data-collection]").forEach(
    (b) => (b.onclick = () => gallery(b.dataset.collection)),
  );
  $("#name").value = keep.name ?? profile.name ?? session?.name ?? "";
  $("#code").value = invite || "";
  $("#profile").onclick = profilePic;
  if ($("#resume")) {
    $("#resume").onclick = resume;
    tick();
  }
  $("#code").onpaste = (e) => {
    const content = e.clipboardData?.getData("text") || "";
    const code = content.match(/[?&]room=([a-z0-9]{6})(?:&|#|$)/i)?.[1];
    if (code) {
      e.preventDefault();
      e.target.value = code.toUpperCase();
    }
  };
  $("#code").oninput = (e) => {
    e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
  };
  if ($("#return"))
    $("#return").onclick = () => {
      invited = "";
      history.replaceState(null, "", "/");
      home({ name: $("#name").value });
    };
  const enter = async (create) => {
    const name = $("#name").value.replace(/[<>]/g, "").trim();
    let room = $("#code").value.trim().toUpperCase();
    if (!name) {
      $("#name").focus();
      return notice("Oyuncu adını yaz.");
    }
    if (!create && !/^[A-Z0-9]{6}$/.test(room)) {
      $("#code").focus();
      return notice("6 haneli oda kodunu gir.");
    }
    if ($("#join").disabled) return;
    if (!create && resumable() && room === session.code) return resume();
    all(".entry button").forEach((b) => (b.disabled = true));
    $(create ? "#create" : "#join").textContent = "Bağlanıyor…";
    try {
      if (create) {
        const res = await fetch("/api/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name }),
        });
        if (!res.ok) throw Error();
        room = (await res.json()).code;
      }
      if (serial === entrySerial) connect(room, name);
    } catch {
      if (serial !== entrySerial) return;
      home({ name, room: create ? "" : room });
      notice("Bağlantı kurulamadı. Tekrar dene.");
    }
  };
  if ($("#create")) $("#create").onclick = () => enter(true);
  $(".entry").onsubmit = (e) => {
    e.preventDefault();
    enter(
      !invite && !$("#code").value && document.activeElement?.id === "name",
    );
  };
}

function send(type, extra = {}) {
  if (ws?.readyState !== 1) {
    notice("Bağlantı bekleniyor…");
    return false;
  }
  ws.send(JSON.stringify({ type, serial: s?.serial, ...extra }));
  return true;
}
// Leaving via the logo behaves like closing the tab. The server keeps the seat
// for the normal 60 s reconnection window. Explicit leave releases it immediately.
$("#brand").onclick = (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
  e.preventDefault();
  const savedName = $("#name")?.value;
  if (modal.open) modal.close();
  if (ws && session?.code === code && s) {
    session.homeUntil = Date.now() + 60000;
    save(key, session);
    if (s.phase === "turn") saveCards();
  }
  const previous = ws;
  ws = null;
  s = null;
  attempt = 0;
  marked.clear();
  pick = mode = invited = "";
  previous?.close(1000, "home");
  history.replaceState(null, "", "/");
  $("#toast").textContent = "";
  home({ name: savedName });
  window.scrollTo(0, 0);
};
function exitRoom() {
  if (modal.open) modal.close();
  const previous = ws;
  ws = null;
  s = null;
  attempt = 0;
  marked.clear();
  pick = mode = invited = "";
  session = null;
  save(key, null);
  save(marksKey, null, sessionStorage);
  previous?.close(1000, "left");
  history.replaceState(null, "", "/");
  home();
  window.scrollTo(0, 0);
}
function askLeave() {
  showDialog(
    "leaving",
    "Odadan ayrıl?",
    `<p>${s.phase === "turn" ? "Bu maça tekrar katılamazsın." : "Bu odadaki yerin boşalacak."}</p><div class="duo"><button id="stay">Kal</button><button class="danger" id="exit">Ayrıl</button></div>`,
  );
  $("#stay").onclick = () => modal.close();
  $("#exit").onclick = () => {
    if (ws?.readyState === 1) send("leave");
    exitRoom();
  };
}
function saveCards() {
  save(
    marksKey,
    { key: s.roundKey, player: s.id, items: [...marked] },
    sessionStorage,
  );
}
function connect(room, name, token = "") {
  code = room;
  const query = new URLSearchParams({ name, token, avatar: avatarId });
  const socket = (ws = new WebSocket(
    `${location.protocol === "https:" ? "wss:" : "ws:"}//${location.host}/room/${room}?${query}`,
  ));
  let rejected = "",
    welcomed = false;
  const timer = setTimeout(() => {
    if (!welcomed && socket === ws) socket.close();
  }, 12000);
  socket.onmessage = (e) => {
    if (socket !== ws) return;
    const m = JSON.parse(e.data);
    if (m.type === "error") {
      rejected = m.message;
      return;
    }
    if (m.type === "welcome") {
      clearTimeout(timer);
      welcomed = true;
      attempt = 0;
      session = { name, code: room, token: m.token };
      profile = { avatar: avatarId, name };
      save(key, session);
      save(profileKey, profile);
      history.replaceState(null, "", "/?room=" + room);
      if (photo && !token) send("avatar", { avatar: avatarId, photo });
    }
    if (m.type === "state") {
      const prev = s,
        change =
          prev?.phase !== m.phase ||
          prev?.serial !== m.serial ||
          prev?.roundKey !== m.roundKey;
      if (prev?.phase !== m.phase) $("#toast").textContent = "";
      if (change) {
        if (modal.open) modal.close();
        mode = pick = "";
        backY = 0;
      }
      if (m.phase !== "turn") marked.clear();
      else if (prev?.roundKey !== m.roundKey) {
        const v = read(marksKey, sessionStorage);
        marked = new Set(
          v?.key === m.roundKey && v.player === m.id && Array.isArray(v.items)
            ? v.items.filter((n) => m.pool.includes(n))
            : [],
        );
      }
      offset = m.now - Date.now();
      s = m;
      if (m.phase === "turn") photo = null;
      if (m.phase === "lobby") {
        const self = m.players.find((p) => p.id === m.id);
        if (self?.photo) photo = self.photo;
      }
      if (prev?.phase !== m.phase) drawNav(s.phase);
      render();
      if (change) {
        if (
          prev?.phase !== m.phase ||
          prev?.roundKey !== m.roundKey ||
          s.turn === s.id
        )
          window.scrollTo(0, 0);
        if (s.phase === "turn" && s.turn === s.id) {
          tone(660);
          tone(880, 0.2, 0.08);
        }
        if (s.phase === "score" || s.phase === "roundscore")
          [392, 494, 587, 784].forEach((hz, i) => tone(hz, 0.3, i * 0.1));
      }
      const answer = m.results.find(
        (r) => r.name === m.players.find((x) => x.id === m.id)?.name,
      );
      if (
        answer &&
        prev?.phase === "turn" &&
        !prev.players.find((p) => p.id === m.id)?.done &&
        s.phase === "turn"
      ) {
        notice(
          `${answer.correct ? "Doğru!" : "Yanlış."} ${answer.secret} · ${signed(answer.points)} puan`,
        );
      }
    }
  };
  socket.onclose = (e) => {
    clearTimeout(timer);
    if (ws !== socket) return;
    if (
      !rejected &&
      e.code !== 4001 &&
      session?.code === room &&
      attempt++ < 29
    ) {
      if (s) notice("Odaya yeniden bağlanılıyor…");
      else app.innerHTML = '<p class="loading">Odaya yeniden bağlanılıyor…</p>';
      setTimeout(() => {
        if (ws === socket) connect(room, name, session.token);
      }, 2000);
      return;
    }
    if (modal.open) modal.close();
    const priorRoom = invited;
    if (token && rejected) {
      save(key, null);
      session = null;
    }
    s = null;
    ws = null;
    attempt = 0;
    if (e.code === 4001) {
      invited = "";
      history.replaceState(null, "", "/");
    }
    home({ name, room: !welcomed && !token ? priorRoom || room : priorRoom });
    notice(
      rejected ||
        (e.code === 4001
          ? "Oturum başka bir sekmede açık."
          : "Odaya bağlanılamadı."),
    );
  };
}
async function copy(value) {
  try {
    await navigator.clipboard.writeText(value);
    notice(
      value === code ? "Oda kodu kopyalandı" : "Davet bağlantısı kopyalandı",
    );
  } catch {
    prompt("Kopyala", value);
  }
}
// Warm only the selected deck. The lobby itself uses the smaller cover strip.
let preloadCategory,
  loadTimer,
  cached = [];
function warmCategory(cat) {
  if (preloadCategory === cat || navigator.connection?.saveData) return;
  preloadCategory = cat;
  clearTimeout(loadTimer);
  loadTimer = setTimeout(() => {
    if (s?.phase !== "lobby") {
      preloadCategory = null;
      return;
    }
    const [cols, rows] = shapes[cat];
    cached = Array.from(
      { length: Math.ceil(pools[cat].length / (cols * rows)) },
      (_, i) => {
        const image = new Image();
        image.fetchPriority = "low";
        image.src = sheetUrl(cat + "/" + String(i + 1).padStart(2, "0"));
        image.decode().catch(() => {});
        return image;
      },
    );
  }, 450);
}
function lobby(me) {
  warmCategory(s.category);
  const can = s.players.length >= 2 && s.players.every((p) => p.connected);
  const invites = location.origin + "/?room=" + code;
  const disabled = me.host ? "" : "disabled";
  app.innerHTML = `<section class="lobby">
  <div class="roomTop"><h1>Oyun lobisi</h1>
   <div class="roomActions"><button id="copy" aria-label="Oda kodunu kopyala"><span>${code}</span>${ico("copy")}</button>
   <button id="invite" class="secondary">${ico("link")} Davet bağlantısı</button></div>
  </div>
  <div class="columns">
   <div class="panel seats">
    <h2>${ico("people")} Oyuncular <small>${s.players.length} / 8</small></h2>
    <div class="guests">${s.players
      .map(
        (p) => `<div class="person">
     ${p.id === me.id ? `<button id="editAvatar" aria-label="Avatarı değiştir">${avatar(p.avatar, p.photo)}<i>${ico("edit")}</i></button>` : avatar(p.avatar, p.photo)}
     <div><strong>${esc(p.name)}</strong>${p.id === me.id ? " <small>Sen</small>" : ""}
     <span>${!p.connected ? `Bağlantı koptu · <time data-until="${p.until}"></time>` : p.host ? "Oda sahibi" : "Hazır"}</span></div>
     ${!p.connected ? ico("timer") : p.host ? ico("crown") : ico("check")}</div>`,
      )
      .join("")}</div>
    ${s.players.length < 8 ? `<button id="share" class="empty wide">${ico("add")} Arkadaşını davet et</button>` : ""}
   </div>
   <div class="panel settings">
    <h2>${ico("cards")} Kategori <button class="peek" id="seeDeck">Kartları gör ${ico("expand")}</button></h2>
    <div class="choices">${cats
      .map(
        (
          k,
          i,
        ) => `<button class="category" data-cat="${k}" aria-pressed="${s.category === k}" ${disabled}>${cover(i)}
      <span>${labels[k]}<small>${pools[k].length} kart</small></span>${s.category === k ? `<i>${ico("check")}</i>` : ""}</button>`,
      )
      .join("")}</div>
    <h3>Tur sayısı</h3>
    <div class="rounds">${[2, 3, 5].map((n) => `<button data-n="${n}" aria-pressed="${s.rounds === n}" ${disabled}>${n} tur</button>`).join("")}</div>
    <p class="note">${ico("timer")} Her turda 24 kart, her sırada 30 saniye.</p>
    ${me.host ? `<button id="start" class="primary wide" ${can ? "" : "disabled"}>${can ? ico("play") + " Maçı başlat" : s.players.length < 2 ? "Bir oyuncu daha gerekli" : "Bağlantı bekleniyor…"}</button>` : `<div class="waiting">${ico("timer")} Oda sahibinin başlatması bekleniyor</div>`}
   </div>
  </div>
 </section>`;
  $("#editAvatar").onclick = profilePic;
  $("#seeDeck").onclick = () => gallery(s.category);
  $("#copy").onclick = () => copy(code);
  $("#invite").onclick = () => copy(invites);
  if ($("#share"))
    $("#share").onclick = async () => {
      if (!navigator.share) return copy(invites);
      try {
        await navigator.share({
          title: "Ben Kimim? · ket4 Games",
          text: "Ben Kimim? oynayalım!",
          url: invites,
        });
      } catch (e) {
        if (e.name !== "AbortError") copy(invites);
      }
    };
  all("[data-cat]").forEach(
    (b) => (b.onclick = () => send("settings", { category: b.dataset.cat })),
  );
  all("[data-n]").forEach(
    (b) =>
      (b.onclick = () => send("settings", { rounds: Number(b.dataset.n) })),
  );
  if ($("#start")) $("#start").onclick = () => send("start");
  tick();
}

const signed = (n) => (n > 0 ? "+" + n : String(n));
function tick() {
  if (!s) {
    const el = $("#resume time");
    if (el) {
      if (!resumable()) {
        $("#resume").remove();
        if (read(key)?.token === session?.token) save(key, null);
        session = null;
        save(marksKey, null, sessionStorage);
      } else
        el.textContent =
          Math.ceil((session.homeUntil - Date.now()) / 1000) + " sn";
    }
    return;
  }
  if (s?.phase === "lobby") {
    all("[data-until]").forEach(
      (t) =>
        (t.textContent =
          Math.max(
            0,
            Math.ceil((Number(t.dataset.until) - Date.now() - offset) / 1000),
          ) + " sn"),
    );
    return;
  }
  if (!s || s.phase !== "turn" || !$("#timer")) return;
  const ms = Math.max(0, Math.min(30000, s.deadline - Date.now() - offset)),
    t = Math.ceil(ms / 1000);
  const txt = "00:" + String(t).padStart(2, "0");
  $("#timer").textContent = txt;
  if ($("#timeCopy")) $("#timeCopy").textContent = txt;
  $(".bar").classList.toggle("warn", t <= 7);
  $(".bar").style.setProperty("--time", (ms / 30000) * 100 + "%");
  if (lastTick !== t && t <= 5 && t > 0 && s.turn === s.id) tone(440, 0.07);
  lastTick = t;
}
setInterval(tick, 200);
function seat(p, me) {
  const hide = { clubs: "Gizli kulüp", animals: "Gizli hayvan" };
  const r = p.done ? s.results.find((x) => x.name === p.name) : null;
  return `<div class="runner ${s.turn === p.id ? "current" : ""} ${!p.connected ? "offline" : ""}">
    ${p.secret ? art(p.secret, s.category) : mystery}
    <div><strong>${esc(p.name)}${me === p ? " <small>Sen</small>" : ""}</strong>
    <span>${esc(p.secret || hide[s.category] || "Gizli karakter")}</span></div>
    <b class="${r ? (r.correct ? "positive" : r.points < 0 ? "negative" : "") : ""}">${!p.connected ? ico("timer") : r ? ico(r.correct ? "check" : r.points < 0 ? "close" : "skip") : ""}${p.score}</b>
  </div>`;
}
function confirmChoice(n) {
  const prior = $(".tile.selected");
  if (prior) {
    prior.classList.remove("selected");
    prior.setAttribute("aria-pressed", "false");
  }
  const next = all("[data-card]").find((b) => b.dataset.card === n);
  if (next) {
    next.classList.add("selected");
    next.setAttribute("aria-pressed", "true");
  }
  pick = n;
  const serial = s.serial;
  showDialog(
    "confirming",
    "Tahminin bu mu?",
    `<div class="preview">${art(n, s.category)}</div><h3>${esc(n)}</h3><div class="confirmInfo">Tek tahmin hakkın var.<b id="timeCopy"></b></div>
 <div class="duo"><button id="review">Geri</button><button class="primary" id="confirm">${ico("check")} Onayla</button></div>`,
  );
  tick();
  $("#review").onclick = () => modal.close();
  $("#confirm").onclick = () => {
    if (s.serial === serial && pick === n && send("guess", { name: n }))
      $("#confirm").disabled = true;
  };
}
function turn(me) {
  const mine = s.turn === s.id,
    active = s.players.find((p) => p.id === s.turn);
  const cards = s.pool.filter((n) => !mode || !marked.has(n)),
    left = s.pool.length - marked.size;
  const oldTrack = $(".others");
  const previousX = oldTrack?.scrollLeft || 0,
    previousY = oldTrack?.scrollTop || 0;
  $("#matchMeta").innerHTML =
    `<span>${ico("cards")}${labels[s.category]}</span><span>Tur ${s.round}/${s.rounds} <i></i> ${s.cycle}. döngü</span>`;
  app.innerHTML = `<section class="play ${mode ? "picking" : ""}">
  <div class="bar ${mine ? "mine" : ""} ${s.last ? "last" : ""}">
   <div class="active">${ico("bolt")}<div><small>${s.last ? "Süre dolarsa 0 puan" : mine ? esc(me.name) : "Şimdi sıra"}</small><h2>${mode ? "Tahminini seç" : mine ? (s.last ? "Son şansın" : "Sıra sende") : esc(active?.name)}</h2></div></div>
   <strong id="timer" role="timer"></strong>
   ${mine ? `<div class="buttons">${mode ? `<button id="back">${ico("back")} Geri</button>` : `<button id="skip">${ico("skip")} ${s.last ? "Geç · 0 P" : "Geç"}</button><button class="primary" id="guess" ${left ? "" : "disabled"}>${ico("target")} Tahmin et</button>`}</div>` : `<div class="waitTag">${me.done ? "Tahminini yaptın" : s.last ? "Son soru" : "Sıranı bekliyorsun"}</div>`}
  </div>
  <div class="board">
   <div class="cardsArea">
    <div class="boardTitle"><h3>${mode ? "Açık kartlar" : left ? "Kartların" : "Tahmin için bir kart aç"}</h3><b>${left} / ${s.pool.length} açık</b></div>
    <div class="grid" data-size="${Math.min(5, cards.length)}">${cards.map((n) => `<button data-card="${esc(n)}" aria-label="${esc(n)}" aria-pressed="${mode ? n === pick : marked.has(n)}" class="tile ${marked.has(n) ? "closed" : ""} ${pick === n ? "selected" : ""}">${face(n, s.category)}</button>`).join("")}</div>
    ${!cards.length ? '<p class="note">Geri dönüp bir kart aç.</p>' : ""}
   </div>
   <aside>
    <h3>${ico("people")} Oyuncular <small>${s.players.length}</small></h3>
    <div class="others">${[me, ...s.players.filter((p) => p !== me)].map((p) => seat(p, me)).join("")}</div>
   </aside>
  </div>
 </section>`;
  const track = $(".others");
  track.scrollLeft = previousX;
  track.scrollTop = previousY;
  if (
    track.scrollWidth > track.clientWidth ||
    track.scrollHeight > track.clientHeight
  ) {
    const activeRow = track.querySelector(".current");
    if (activeRow) {
      const row = activeRow.getBoundingClientRect(),
        box = track.getBoundingClientRect();
      if (row.left < box.left - 1 || row.right > box.right + 1)
        track.scrollLeft += row.left - box.left;
      if (row.top < box.top - 1) track.scrollTop += row.top - box.top;
      if (row.bottom > box.bottom + 1)
        track.scrollTop += row.bottom - box.bottom;
    }
  }
  tick();
  if ($("#guess"))
    $("#guess").onclick = () => {
      backY = window.scrollY;
      mode = "guess";
      turn(me);
      window.scrollTo(0, 0);
    };
  if ($("#back"))
    $("#back").onclick = () => {
      mode = pick = "";
      turn(me);
      window.scrollTo(0, backY);
    };
  if ($("#skip"))
    $("#skip").onclick = () => {
      if (send("skip")) $("#skip").disabled = true;
    };
  all("[data-card]").forEach(
    (b) =>
      (b.onclick = () => {
        const n = b.dataset.card;
        if (mode) {
          confirmChoice(n);
          return;
        }
        if (marked.has(n)) marked.delete(n);
        else marked.add(n);
        saveCards();
        b.classList.toggle("closed", marked.has(n));
        b.setAttribute("aria-pressed", String(marked.has(n)));
        tone(marked.has(n) ? 350 : 540, 0.055);
        const open = s.pool.length - marked.size;
        $(".boardTitle b").textContent = `${open} / ${s.pool.length} açık`;
        $(".boardTitle h3").textContent = open
          ? "Kartların"
          : "Tahmin için bir kart aç";
        if ($("#guess")) $("#guess").disabled = !open;
      }),
  );
}
function render() {
  const me = s.players.find((p) => p.id === s.id);
  if (!me) return;
  if (s.phase === "lobby") return lobby(me);
  if (s.phase === "turn") return turn(me);
  const final = s.phase === "score",
    rank = [...(s.finalScores ?? s.players)].sort((a, b) => b.score - a.score);
  const winners = rank.filter((p) => p.score === rank[0].score);
  const mine = s.results.find((r) => r.name === me.name);
  const top = final
    ? winners.map((p) => esc(p.name)).join(" & ")
    : "Tur sonuçları";
  app.innerHTML = `<section class="results">
   <div class="celebrate">${ico(final ? "trophy" : "bolt")}
   <small>${final ? (winners.length === 1 ? "Maçın kazananı" : "Beraberlik") : `${s.round}. tur tamamlandı`}</small>
   <h1>${top}</h1>
   ${mine ? `<p>${mine.correct ? "Doğru bildin!" : mine.points < 0 ? "Yanlış tahmin." : "Tur bitti."} Kartın <strong>${esc(mine.secret)}</strong> · ${signed(mine.points)} puan</p>` : ""}</div>
   <div class="columns">
    <div class="panel standings"><h2>${ico("trophy")} ${final ? "Final sıralaması" : "Genel sıralama"}</h2>
      ${rank.map((p) => `<div class="line ${winners.includes(p) ? "leader" : ""}"><b>${1 + rank.findIndex((x) => x.score === p.score)}</b><span>${esc(p.name)}${p.id === me.id ? " <small>Sen</small>" : ""}</span><strong>${p.score} P</strong></div>`).join("")}
    </div>
    <div class="panel recap"><h2>${ico("cards")} ${s.round}. tur</h2>${s.results
      .map(
        (r) => `<div class="runner">${art(r.secret, s.category)}
      <div><strong>${esc(r.name)} · ${esc(r.secret)}</strong><span>${r.timeout ? "Son soru süresi doldu" : r.passed ? "Son soruyu geçti" : r.left ? "Ayrıldı" : r.correct ? "Doğru tahmin" : "Yanlış tahmin · " + esc(r.guess)}</span></div>
      <b class="${r.points > 0 ? "positive" : r.points < 0 ? "negative" : ""}">${signed(r.points)} P</b></div>`,
      )
      .join("")}
    </div>
   </div>
   <div class="resultActions">
   ${final ? `${button("home", "exit", "Ana sayfa", "")}${me.host ? button("replay", "replay", "Lobiye dön", "primary") : "<p>Oda sahibi yeniden maç başlatabilir.</p>"}` : me.host ? `<button id="next" class="primary">Sonraki tura geç ${ico("arrow")}</button>` : "<p>Oda sahibi sonraki turu başlatacak.</p>"}
   </div>
 </section>`;
  if ($("#next")) $("#next").onclick = () => send("next", { round: s.round });
  if ($("#replay")) $("#replay").onclick = () => send("replay");
  if ($("#home"))
    $("#home").onclick = () => {
      send("leave");
      exitRoom();
    };
}
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !modal.open && mode) $("#back")?.click();
});
if (session?.homeUntil && !resumable()) {
  session = null;
  save(key, null);
}
if (
  session?.token &&
  (!invited || invited === session.code) &&
  (!session.homeUntil || invited === session.code)
)
  connect(session.code, session.name, session.token);
else home();
