export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/health') return Response.json({ ok: true, service: 'ket4-games' });
    if (url.pathname === '/api/create' && request.method === 'POST') {
      let body;
      try { body = await request.json(); } catch { return Response.json({ error: 'Geçersiz istek.' }, { status: 400 }); }
      const name = cleanName(body.name);
      if (!name) return Response.json({ error: 'Kullanıcı adı gerekli.' }, { status: 400 });
      const code = makeCode();
      const id = env.ROOMS.idFromName(code);
      const stub = env.ROOMS.get(id);
      const result = await stub.fetch('https://room.internal/create', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name }) });
      if (!result.ok) return result;
      return Response.json({ ...(await result.json()), code });
    }
    const roomMatch = url.pathname.match(/^\/room\/([A-Z0-9]{6})$/);
    if (roomMatch) {
      const code = roomMatch[1];
      const id = env.ROOMS.idFromName(code);
      return env.ROOMS.get(id).fetch(request);
    }
    if (url.pathname.startsWith('/api/')) return Response.json({ error: 'Bulunamadı.' }, { status: 404 });
    return env.ASSETS.fetch(request);
  }
};

function cleanName(value) {
  return String(value || '').trim().replace(/[<>]/g, '').slice(0, 18);
}
function makeCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return [...bytes].map(b => chars[b % chars.length]).join('');
}

export class Room {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.players = new Map();
    this.hostId = null;
    this.started = false;
    this.created = false;
    this.sockets = new Set();
  }
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/create' && request.method === 'POST') {
      if (this.created || this.hostId) return Response.json({ error: 'Bu oda kodu zaten kullanılıyor.' }, { status: 409 });
      this.created = true;
      return Response.json({ ok: true });
    }
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket bağlantısı gerekli.', { status: 426 });
    if (this.started) return Response.json({ error: 'Oyun başlamış; yeni oyuncu alınmıyor.' }, { status: 409 });
    const name = cleanName(url.searchParams.get('name'));
    if (!name) return Response.json({ error: 'Kullanıcı adı gerekli.' }, { status: 400 });
    if (this.players.size >= 8) return Response.json({ error: 'Oda dolu (en fazla 8 kişi).' }, { status: 409 });
    if ([...this.players.values()].some(p => p.name.toLocaleLowerCase('tr') === name.toLocaleLowerCase('tr'))) return Response.json({ error: 'Bu kullanıcı adı odada zaten kullanılıyor.' }, { status: 409 });
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    const playerId = crypto.randomUUID();
    const player = { id: playerId, name, host: !this.hostId };
    if (!this.hostId) { this.hostId = playerId; player.host = true; }
    this.players.set(playerId, player);
    server.accept();
    this.sockets.add(server);
    server.serializeAttachment({ playerId });
    server.send(JSON.stringify({ type: 'welcome', playerId, players: this.list() }));
    this.broadcast({ type: 'players', players: this.list() });
    server.addEventListener('message', event => this.onMessage(server, event.data));
    server.addEventListener('close', () => this.remove(server));
    server.addEventListener('error', () => this.remove(server));
    return new Response(null, { status: 101, webSocket: client });
  }
  list() { return [...this.players.values()].map(p => ({ id: p.id, name: p.name, host: p.id === this.hostId })); }
  broadcast(data) {
    const message = JSON.stringify(data);
    for (const ws of this.sockets) { try { ws.send(message); } catch {} }
  }
  onMessage(ws, raw) {
    let msg; try { msg = JSON.parse(raw); } catch { return; }
    const info = ws.deserializeAttachment();
    const player = this.players.get(info?.playerId);
    if (!player) return;
    if (msg.type === 'start' && player.id === this.hostId) {
      if (this.players.size < 2) { ws.send(JSON.stringify({ type: 'error', message: 'Başlamak için en az 2 oyuncu gerekli.' })); return; }
      this.started = true;
      this.broadcast({ type: 'started', players: this.list() });
    }
    if (msg.type === 'ping') ws.send(JSON.stringify({ type: 'pong' }));
  }
  remove(ws) {
    const info = ws.deserializeAttachment();
    const id = info?.playerId;
    this.sockets.delete(ws);
    if (!id || !this.players.has(id)) return;
    this.players.delete(id);
    if (id === this.hostId) {
      const next = this.players.keys().next();
      this.hostId = next.done ? null : next.value;
    }
    this.broadcast({ type: 'players', players: this.list() });
  }
}
