import { pools } from "./catalog.js?v=45";
export const labels = {
  football: "Futbolcular",
  celebrities: "Ünlüler",
  clubs: "Futbol Kulüpleri",
  animals: "Hayvanlar",
  characters: "Karakterler",
};
export const cats = Object.keys(labels);
export const count = cats.reduce((n, k) => n + pools[k].length, 0);
export const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const paths = {
  prev: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
  expand: "M10 4H4v6M4 4l7 7M14 20h6v-6m0 6-7-7",
  add: "M12 5v14M5 12h14",
  arrow: "M4 12h15m-6-6 6 6-6 6",
  copy: "M9 10a1 1 0 011-1h10a1 1 0 011 1v10a1 1 0 01-1 1H10a1 1 0 01-1-1zM15 5V4a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1",
  link: "M10 13.8a4.5 4.5 0 006.4 0l3.2-3.2a4.5 4.5 0 00-6.4-6.4l-1.6 1.6M14 10.2a4.5 4.5 0 00-6.4 0l-3.2 3.2a4.5 4.5 0 006.4 6.4l1.6-1.6",
  help: "M22 12a10 10 0 11-20 0 10 10 0 0120 0M9.3 9a2.8 2.8 0 115.3 1.4c-.5.9-2.6 1.3-2.6 3.3M12 17v.2",
  people:
    "M15 20v-1a5 5 0 00-5-5H7a5 5 0 00-5 5v1M12 7.5a3.5 3.5 0 11-7 0 3.5 3.5 0 017 0M16 4.4a3.5 3.5 0 010 6.6M18 14a5 5 0 014 5v1",
  person: "M16 7a4 4 0 11-8 0 4 4 0 018 0M4 21v-1a6 6 0 016-6h4a6 6 0 016 6v1",
  timer: "M20 14a8 8 0 11-16 0 8 8 0 0116 0M10 2h4M12 6V2M18 8l2-2M12 14l3-3",
  cards: "M3 9l-1 10 8 2M8 5L6 17l6 1M13 3h8v13h-8z",
  enter: "M13 4h6a1 1 0 011 1v14a1 1 0 01-1 1h-6M3 12h12m-5-5 5 5-5 5",
  exit: "M10 4H4v16h6M9 12h12m-5-5 5 5-5 5",
  edit: "M4 16L17 3l4 4L8 20l-5 1zM14 6l4 4",
  upload: "M4 15v5h16v-5M12 15V3m-5 5 5-5 5 5",
  headset:
    "M3 13v-1a9 9 0 0118 0v5a2 2 0 01-2 2h-3v-8h5M3 11h5v8H5a2 2 0 01-2-2z",
  check: "M5 12l5 5L20 6",
  close: "M6 6l12 12M6 18L18 6",
  target: "M21 12a9 9 0 11-9-9M16 12a4 4 0 11-4-4M12 12l9-9M21 3l-1 5-4-1-1-4z",
  bolt: "M14 2 4 14h7l-1 8 10-13h-7z",
  crown: "M3 6l5 4 4-7 4 7 5-4-2 11H5zM6 21h12",
  trophy:
    "M6 3h12v5c0 6-4 8-6 8S6 14 6 8zM6 5H2v1c0 4 2 6 5 6M18 5h4v1q0 6-5 6M12 16v5m-5 0h10",
  hash: "M5 8h16M3 16h16M10 3L6 21M18 3l-4 18",
  play: "M6 4l13 8-13 8z",
  skip: "M5 5l11 7-11 7zM19 5v14",
  back: "M20 12H4m6-6-6 6 6 6",
  mute: "M3 9h4l5-4v14l-5-4H3zM16 9l6 6m-6 0 6-6",
  sound: "M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14",
  focus: "M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5",
  shrink: "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5",
  replay: "M3 5v6h6M3 11a9 9 0 119 10q-5 0-7-4",
};
export function ico(k) {
  return `<svg class="icon" viewBox="0 0 24 24" fill="${k === "bolt" || k === "play" ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
}
export const sheetUrl = (file) =>
  "/assets/" +
  file +
  ".webp" +
  (file.startsWith("characters/") || file === "covers" ? "?v=45" : "");
function sprite(file, index, cols, rows, cls = "art") {
  const x = ((index % cols) * 100) / Math.max(1, cols - 1),
    y = (Math.floor(index / cols) * 100) / Math.max(1, rows - 1);
  return `<span aria-hidden="true" class="${cls}"><span class="sprite" style="background-image:url(${sheetUrl(file)});background-size:${cols * 100}% ${rows * 100}%;background-position:${x}% ${y}%"></span></span>`;
}
export function avatar(id, photo) {
  if (photo && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(photo))
    return `<img class="avatar" alt="" src="${photo}">`;
  return sprite(
    "avatars",
    Number.isInteger(id) && id >= 0 && id < 10 ? id : 5,
    5,
    2,
    "avatar",
  );
}
export const cover = (n) => sprite("covers", n, 6, 1, "art cover");
export const mystery =
  '<img class="art" src="/assets/mystery.webp" alt="Gizli kart">';
export const shapes = {
  football: [5, 2],
  celebrities: [5, 2],
  clubs: [5, 4],
  animals: [8, 6],
  characters: [5, 4],
};
export function art(name, category) {
  const i = pools[category]?.indexOf(name) ?? -1;
  if (i < 0) return mystery;
  let [cols, rows] = shapes[category],
    size = cols * rows,
    sheet = Math.floor(i / size) + 1;
  if (category === "celebrities" && sheet === 8) rows = 1;
  return sprite(
    category + "/" + String(sheet).padStart(2, "0"),
    i % size,
    cols,
    rows,
    "art" + (category === "celebrities" ? " star" : ""),
  );
}
export const face = (name, cat) =>
  art(name, cat) + '<span class="caption">' + esc(name) + "</span>";

// Additional context for the gallery, never displayed on the match board.
export const origins = {
  "Polat Alemdar": "Kurtlar Vadisi",
  "Süleyman Çakır": "Kurtlar Vadisi",
  "Ezel Bayraktar": "Ezel",
  "Ramiz Dayı": "Ezel",
  Eyşan: "Ezel",
  "Yamaç Koçovalı": "Çukur",
  "Vartolu Sadettin": "Çukur",
  "Behzat Ç.": "Behzat Ç.",
  "Hürrem Sultan": "Muhteşem Yüzyıl",
  "Recep İvedik": "Recep İvedik",
  "İnek Şaban": "Hababam Sınıfı",
  "Arif Işık": "G.O.R.A.",
  "Iron Man": "Marvel",
  "Spider-Man": "Marvel",
  Batman: "DC",
  Superman: "DC",
  Hulk: "Marvel",
  Thor: "Marvel",
  Joker: "DC",
  Deadpool: "Marvel",
  "Jack Sparrow": "Karayip Korsanları",
  "John Wick": "John Wick",
  "Terminator (T-800)": "Terminatör",
  "Darth Vader": "Star Wars",
  Neo: "Matrix",
  "Dominic Toretto": "Hızlı ve Öfkeli",
  "Mr. Bean": "Mr. Bean",
  "Brian O’Conner": "Hızlı ve Öfkeli",
  Loki: "Marvel",
  "Walter White": "Breaking Bad",
  "Thomas Shelby": "Peaky Blinders",
  "Michael Scofield": "Prison Break",
  Profesör: "La Casa de Papel",
  Berlin: "La Casa de Papel",
  Tokyo: "La Casa de Papel",
  "Dexter Morgan": "Dexter",
  "Ragnar Lothbrok": "Vikings",
  "Jon Snow": "Game of Thrones",
  "Daenerys Targaryen": "Game of Thrones",
  "Scott McCall": "Teen Wolf",
  "Stiles Stilinski": "Teen Wolf",
  "Seong Gi-hun (456)": "Squid Game",
  Kratos: "God of War",
  Steve: "Minecraft",
  Mario: "Super Mario",
  Sonic: "Sonic the Hedgehog",
  Scorpion: "Mortal Kombat",
  "Sub-Zero": "Mortal Kombat",
  "Harry Potter": "Harry Potter",
  "Hermione Granger": "Harry Potter",
  "Lord Voldemort": "Harry Potter",
  "Ron Weasley": "Harry Potter",
  Gandalf: "Yüzüklerin Efendisi",
  "Frodo Baggins": "Yüzüklerin Efendisi",
  Gollum: "Yüzüklerin Efendisi",
  "Sherlock Holmes": "Sherlock",
  "Fil Necati": "Kral Şakir",
  Keloğlan: "Keloğlan Masalları",
  Pepee: "Pepee",
  "Caillou (Kayu)": "Caillou",
  Kamil: "Rafadan Tayfa",
  SüngerBob: "SüngerBob KareŞort",
  Tom: "Tom ve Jerry",
  Jerry: "Tom ve Jerry",
  "Bugs Bunny": "Looney Tunes",
  "Daffy Duck": "Looney Tunes",
  "Mickey Mouse": "Disney",
  "Scooby-Doo": "Scooby-Doo",
  Shaggy: "Scooby-Doo",
  Garfield: "Garfield",
  "Temel Reis": "Popeye",
  "Johnny Bravo": "Johnny Bravo",
  "Ben 10": "Ben 10",
  Gumball: "Gumball",
  Darwin: "Gumball",
  Mordecai: "Sürekli Dizi",
  Rigby: "Sürekli Dizi",
  Finn: "Adventure Time",
  Jake: "Adventure Time",
  "Rick Sanchez": "Rick and Morty",
  "Morty Smith": "Rick and Morty",
  "Red Kit": "Lucky Luke",
  "Şirin Baba": "Şirinler",
  Gargamel: "Şirinler",
  Şirine: "Şirinler",
  Shrek: "Shrek",
  Eşek: "Shrek",
  "Çizmeli Kedi": "Çizmeli Kedi",
  Po: "Kung Fu Panda",
  "Şimşek McQueen": "Arabalar",
  Sid: "Buz Devri",
  Rapunzel: "Karmakarışık",
  Dişsiz: "Ejderhanı Nasıl Eğitirsin",
  Hıçkıdık: "Ejderhanı Nasıl Eğitirsin",
  "Naruto Uzumaki": "Naruto",
  Pikachu: "Pokémon",
  Tsubasa: "Kaptan Tsubasa",
  Wolverine: "X-Men",
  "Pembe Panter": "Pembe Panter",
  "Tyrion Lannister": "Game of Thrones",
};
