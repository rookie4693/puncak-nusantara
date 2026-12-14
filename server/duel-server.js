// Puncak Nusantara: server Duel Otak (realtime, dua pemain per ruang, kode undangan).
// Klien yang memilih soal dan menilai jawaban; server mengatur ruang, giliran soal, waktu, dan skor.
"use strict";
const http = require("http");
const crypto = require("crypto");
const { WebSocketServer } = require("ws");

const PORT = +process.env.PORT || 8787;
const HOST = process.env.HOST || "127.0.0.1";
const ORIGINS = (process.env.ALLOWED_ORIGINS || "https://rookie4693.github.io,http://localhost:8771,http://127.0.0.1:8771")
  .split(",").map(s => s.trim()).filter(Boolean);
const Q_MS = +process.env.Q_MS || 20000;       // waktu per soal
const GAP_MS = +process.env.GAP_MS || 4500;    // jeda pembahasan sebelum soal berikutnya
const GRACE_MS = 60000;                        // pemain yang putus boleh kembali selama ini
const IDLE_MS = 30 * 60000;                    // ruang tanpa aktivitas dihapus
const MAX_ROOMS = 1000, MAX_PER_IP = 12, N_Q = 10;
const ALPHA = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

const rooms = new Map();
const perIp = new Map();
const log = (...a) => console.log(new Date().toISOString(), ...a);

function code() {
  for (;;) {
    let c = "";
    const b = crypto.randomBytes(5);
    for (let i = 0; i < 5; i++) c += ALPHA[b[i] % ALPHA.length];
    if (!rooms.has(c)) return c;
  }
}
const clean = (s, n) => String(s || "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, n);
const send = (ws, m) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); };
const pub = r => r.players.map(p => ({ name: p.name, score: p.score, right: p.right, on: !!(p.ws && p.ws.readyState === 1) }));
const all = (r, m) => r.players.forEach(p => send(p.ws, m));

function snapshot(r, idx) {
  const s = { t: "state", code: r.code, you: idx, token: r.players[idx].token, players: pub(r), phase: r.phase, n: r.ids.length, i: r.i };
  if (r.phase !== "lobby") s.ids = r.ids;
  if (r.phase === "ask") { s.left = Math.max(0, r.deadline - Date.now()); s.mine = r.ans[idx] ? r.ans[idx].pick : null; }
  if (r.phase === "reveal" || r.phase === "end") s.res = r.lastRes;
  return s;
}

function touch(r) { r.at = Date.now(); }

function startRound(r) {
  clearTimeout(r.timer);
  r.phase = "ask"; r.ans = [null, null]; r.qAt = Date.now(); r.deadline = r.qAt + Q_MS;
  all(r, { t: "q", i: r.i, left: Q_MS, players: pub(r) });
  r.timer = setTimeout(() => reveal(r), Q_MS + 600);
}

function reveal(r) {
  if (r.phase !== "ask") return;
  clearTimeout(r.timer);
  r.phase = "reveal";
  const res = r.ans.map((a, k) => {
    const p = r.players[k];
    if (!a) return { ok: false, pts: 0, pick: null, ms: null };
    // benar: 100 poin, ditambah bonus kecepatan sampai 100 poin
    const pts = a.ok ? 100 + Math.round(100 * Math.max(0, 1 - a.ms / Q_MS)) : 0;
    if (p) { p.score += pts; if (a.ok) p.right++; }
    return { ok: a.ok, pts, pick: a.pick, ms: a.ms };
  });
  r.lastRes = res;
  const last = r.i >= r.ids.length - 1;
  all(r, { t: "reveal", i: r.i, res, players: pub(r), last, next: last ? 0 : GAP_MS });
  r.timer = setTimeout(() => {
    if (last) { r.phase = "end"; all(r, { t: "end", players: pub(r) }); }
    else { r.i++; startRound(r); }
  }, last ? 2500 : GAP_MS);
}

function leave(r, idx, why) {
  const p = r.players[idx];
  if (!p) return;
  if (why === "quit") {
    r.players[idx] = null;
    r.players = r.players.filter(Boolean);
    clearTimeout(r.timer);
    if (!r.players.length) { rooms.delete(r.code); return; }
    r.phase = "lobby"; r.i = 0; r.ids = [];
    r.players.forEach((q, k) => { q.score = 0; q.right = 0; if (q.ws) q.ws.idx = k; send(q.ws, snapshot(r, k)); });
    all(r, { t: "left", name: p.name, gone: true });
    return;
  }
  // putus sambungan: kursi disimpan sebentar
  p.ws = null; p.goneAt = Date.now();
  all(r, { t: "left", name: p.name, gone: false, players: pub(r) });
}

function onMsg(ws, raw) {
  let m;
  try { m = JSON.parse(raw); } catch (e) { return; }
  if (!m || typeof m.t !== "string") return;
  const now = Date.now();
  ws.bucket = Math.min(20, (ws.bucket || 20) + (now - (ws.lastMsg || now)) / 100); ws.lastMsg = now;
  if ((ws.bucket -= 1) < 0) return send(ws, { t: "err", code: "slow", msg: "Terlalu banyak pesan. Pelan-pelan." });

  if (m.t === "ping") return send(ws, { t: "pong" });

  if (m.t === "create") {
    if (ws.room) return;
    if (rooms.size >= MAX_ROOMS) return send(ws, { t: "err", code: "full", msg: "Server sedang penuh. Coba sebentar lagi." });
    const r = { code: code(), players: [], phase: "lobby", ids: [], i: 0, ans: [null, null], at: now, ver: clean(m.ver, 40) };
    r.players.push({ name: clean(m.name, 16) || "Pemain 1", token: crypto.randomBytes(12).toString("hex"), ws, score: 0, right: 0 });
    rooms.set(r.code, r); ws.room = r; ws.idx = 0;
    log("create", r.code);
    return send(ws, snapshot(r, 0));
  }

  if (m.t === "join") {
    if (ws.room) return;
    const r = rooms.get(clean(m.code, 8).toUpperCase());
    if (!r) return send(ws, { t: "err", code: "nocode", msg: "Kode tidak ditemukan. Periksa lagi, atau minta kode baru." });
    if (r.ver && m.ver && r.ver !== m.ver) return send(ws, { t: "err", code: "ver", msg: "Versi gim kalian berbeda. Muat ulang halaman di kedua HP, lalu coba lagi." });
    if (r.players.length >= 2) return send(ws, { t: "err", code: "taken", msg: "Ruang ini sudah berisi dua pemain." });
    let name = clean(m.name, 16) || "Pemain 2";
    if (name === r.players[0].name) name = (name + " 2").slice(0, 16);
    r.players.push({ name, token: crypto.randomBytes(12).toString("hex"), ws, score: 0, right: 0 });
    ws.room = r; ws.idx = 1; touch(r);
    log("join", r.code);
    r.players.forEach((p, k) => send(p.ws, snapshot(r, k)));
    return;
  }

  if (m.t === "resume") {
    const r = rooms.get(clean(m.code, 8).toUpperCase());
    const k = r ? r.players.findIndex(p => p.token === m.token) : -1;
    if (k < 0) return send(ws, { t: "err", code: "gone", msg: "Ruang duel sudah ditutup." });
    const p = r.players[k];
    if (p.ws && p.ws !== ws) { try { p.ws.close(4000, "replaced"); } catch (e) {} }
    p.ws = ws; p.goneAt = 0; ws.room = r; ws.idx = k; touch(r);
    send(ws, snapshot(r, k));
    r.players.forEach((q, j) => { if (j !== k) send(q.ws, { t: "back", name: p.name, players: pub(r) }); });
    return;
  }

  const r = ws.room;
  if (!r || r.players[ws.idx] === undefined || r.players[ws.idx].ws !== ws) return;
  touch(r);
  const me = ws.idx;

  if (m.t === "start") {
    if (me !== 0 || r.phase === "ask" || r.phase === "reveal") return;
    if (r.players.length < 2) return send(ws, { t: "err", code: "alone", msg: "Tunggu lawanmu masuk dulu." });
    const ids = Array.isArray(m.ids) ? m.ids.slice(0, N_Q).map(x => clean(x, 24)).filter(Boolean) : [];
    if (ids.length < 3) return;
    r.ids = ids; r.i = 0; r.players.forEach(p => { p.score = 0; p.right = 0; });
    all(r, { t: "start", ids, n: ids.length, players: pub(r) });
    r.phase = "ready";
    clearTimeout(r.timer);
    r.timer = setTimeout(() => startRound(r), 3500);
    return;
  }

  if (m.t === "miss") {
    // lawan tidak punya salah satu soal: kembali ke ruang tunggu
    clearTimeout(r.timer); r.phase = "lobby"; r.ids = [];
    all(r, { t: "err", code: "ver", msg: "Versi gim kalian berbeda. Muat ulang halaman di kedua HP, lalu coba lagi." });
    r.players.forEach((p, k) => send(p.ws, snapshot(r, k)));
    return;
  }

  if (m.t === "ans") {
    if (r.phase !== "ask" || m.i !== r.i || r.ans[me]) return;
    const ms = Math.min(Q_MS, Date.now() - r.qAt);
    r.ans[me] = { ok: m.ok === true, pick: Number.isInteger(m.pick) ? m.pick : null, ms };
    r.players.forEach((p, k) => { if (k !== me) send(p.ws, { t: "opp", i: r.i }); });
    if (r.players.every((p, k) => r.ans[k] || !p.ws)) setTimeout(() => reveal(r), 300);
    return;
  }

  if (m.t === "again") {
    if (r.phase !== "end") return;
    r.phase = "lobby"; r.ids = []; r.i = 0;
    r.players.forEach(p => { p.score = 0; p.right = 0; });
    r.players.forEach((p, k) => send(p.ws, snapshot(r, k)));
    return;
  }

  if (m.t === "quit") { ws.room = null; leave(r, me, "quit"); return; }
}

const srv = http.createServer((req, res) => {
  if (req.url === "/health" || req.url === "/duel/health") {
    res.writeHead(200, { "content-type": "application/json", "access-control-allow-origin": "*" });
    return res.end(JSON.stringify({ ok: true, rooms: rooms.size }));
  }
  res.writeHead(404, { "content-type": "text/plain" }); res.end("Puncak Nusantara duel server\n");
});

const wss = new WebSocketServer({
  server: srv, maxPayload: 4096,
  verifyClient: (info, cb) => {
    const o = info.origin || info.req.headers.origin || "";
    if (ORIGINS.length && !ORIGINS.includes(o)) return cb(false, 403, "origin");
    const ip = clientIp(info.req);
    if ((perIp.get(ip) || 0) >= MAX_PER_IP) return cb(false, 429, "busy");
    cb(true);
  }
});
function clientIp(req) {
  const xf = (req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  return xf || req.socket.remoteAddress || "?";
}

wss.on("connection", (ws, req) => {
  const ip = clientIp(req);
  perIp.set(ip, (perIp.get(ip) || 0) + 1);
  ws.alive = true;
  ws.on("pong", () => { ws.alive = true; });
  ws.on("message", d => { try { onMsg(ws, d.toString()); } catch (e) { log("error", e.message); } });
  ws.on("close", () => {
    const n = (perIp.get(ip) || 1) - 1; n ? perIp.set(ip, n) : perIp.delete(ip);
    const r = ws.room;
    if (r && r.players[ws.idx] && r.players[ws.idx].ws === ws) {
      leave(r, ws.idx, "drop");
      if (r.phase === "ask" && r.players.every((p, k) => r.ans[k] || !p.ws)) reveal(r);
    }
  });
});

setInterval(() => {
  wss.clients.forEach(ws => { if (!ws.alive) return ws.terminate(); ws.alive = false; ws.ping(); });
  const now = Date.now();
  rooms.forEach((r, c) => {
    r.players.forEach((p, k) => {
      if (!p.ws && p.goneAt && now - p.goneAt > GRACE_MS) {
        r.players.forEach((q, j) => { if (j !== k) send(q.ws, { t: "left", name: p.name, gone: true }); });
        p.expired = true;
      }
    });
    if (r.players.some(p => p.expired)) {
      clearTimeout(r.timer);
      r.players = r.players.filter(p => !p.expired);
      if (r.players.length) { r.phase = "lobby"; r.ids = []; r.i = 0; r.players.forEach((p, k) => { p.score = 0; p.right = 0; if (p.ws) p.ws.idx = k; send(p.ws, snapshot(r, k)); }); }
    }
    if (!r.players.length || now - r.at > IDLE_MS) { clearTimeout(r.timer); r.players.forEach(p => p.ws && p.ws.close(4001, "idle")); rooms.delete(c); }
  });
}, 20000);

srv.listen(PORT, HOST, () => log(`duel server di ${HOST}:${PORT}, origin: ${ORIGINS.join(" ") || "semua"}`));
