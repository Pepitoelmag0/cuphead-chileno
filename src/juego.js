"use strict";
/* Chispa contra el Desempleo — juego original en estilo caricatura de los años 30.
   Todo (personajes, dibujos y música) se genera con código: no usa archivos externos. */
const cv = document.getElementById("juego"), g = cv.getContext("2d");
const W = 960, H = 540, SUELO = 462, TAU = Math.PI * 2;
const TINTA = "#1d140e", CREMA = "#f3e6c4", ROJO = "#c4492f", ORO = "#e8b33a", ROSA = "#ff5fa2", AZUL = "#4f8f96";

/* ---------- utilidades ---------- */
const azar = (a, b) => a + Math.random() * (b - a);
const limitar = (v, a, b) => Math.max(a, Math.min(b, v));
const elegir = a => a[Math.floor(Math.random() * a.length)];
const toca = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
function circuloToca(c, r) {
  const dx = c.x - limitar(c.x, r.x, r.x + r.w), dy = c.y - limitar(c.y, r.y, r.y + r.h);
  return dx * dx + dy * dy < c.r * c.r;
}
function guardar(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
function leer(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

/* ---------- sonido ---------- */
let ac = null, mudo = false, salida = null, sigNota = 0, paso = 0;
function iniciarAudio() {
  if (ac) { if (ac.state === "suspended") ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    salida = ac.createGain(); salida.gain.value = 0.5; salida.connect(ac.destination);
    sigNota = ac.currentTime + 0.1;
    cargarCancion();
    setInterval(musica, 60);
  } catch (e) { ac = null; }
}
function tono(f, dur, tipo = "square", vol = 0.1, t = 0, fin = 0) {
  if (!ac || mudo) return;
  const ini = t || ac.currentTime, o = ac.createOscillator(), a = ac.createGain();
  o.type = tipo; o.frequency.setValueAtTime(f, ini);
  if (fin) o.frequency.exponentialRampToValueAtTime(fin, ini + dur);
  a.gain.setValueAtTime(vol, ini); a.gain.exponentialRampToValueAtTime(0.001, ini + dur);
  o.connect(a); a.connect(salida); o.start(ini); o.stop(ini + dur + 0.02);
}
let pista = null, fuente = null, posPista = 0, iniPista = 0;
function cargarCancion() {
  const bin = atob(CANCION), datos = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) datos[i] = bin.charCodeAt(i);
  ac.decodeAudioData(datos.buffer, b => { pista = b; }, () => {});
}
function pararCancion(guardarPos) {
  if (!fuente) return;
  posPista = guardarPos ? (posPista + ac.currentTime - iniPista) % pista.duration : 0;
  fuente.stop(); fuente = null;
}
const enPelea = () => estado === "intro" || estado === "juego" || (estado === "bonus" && !bono.listo);
function controlarCancion() {
  if (!ac || !pista) return;
  if (mudo || !enPelea()) { pararCancion(mudo || estado === "pausa"); return; }
  if (fuente) return;
  fuente = ac.createBufferSource(); fuente.buffer = pista; fuente.loop = true;
  const vol = ac.createGain(); vol.gain.value = 1.25; // más fuerte que los efectos
  const tope = ac.createDynamicsCompressor(); tope.threshold.value = -3; tope.knee.value = 0; tope.ratio.value = 20;
  fuente.connect(vol); vol.connect(tope); tope.connect(ac.destination);
  iniPista = ac.currentTime; fuente.start(0, posPista);
}
const nota = n => 440 * Math.pow(2, (n - 69) / 12);
// Música original tipo ragtime: bajo saltarín + melodía
const ACORDES = [[45, 57, 60, 64], [50, 57, 62, 65], [43, 55, 59, 62], [48, 55, 60, 64], [41, 57, 60, 65], [47, 56, 59, 62], [40, 56, 59, 64], [45, 57, 60, 64]];
const MELODIA = [76,0,72,74, 77,76,74,0, 74,71,0,67, 72,0,76,79, 81,0,77,76, 74,0,71,68, 71,74,76,0, 81,76,72,0];
function musica() {
  controlarCancion();
  if (pista && enPelea()) return; // no mezclar con la música del juego
  if (!ac || mudo || !["juego", "mapa", "bonus"].includes(estado)) { if (ac) sigNota = ac.currentTime + 0.1; return; }
  const dur = estado === "mapa" ? 0.19 : 0.15 - nivel * 0.005;
  while (sigNota < ac.currentTime + 0.2) {
    const acorde = ACORDES[Math.floor(paso / 4) % ACORDES.length], p = paso % 4;
    if (p === 0) tono(nota(acorde[0]), dur * 1.6, "triangle", 0.22, sigNota);
    if (p === 2) acorde.slice(1).forEach(n => tono(nota(n), dur * 0.8, "triangle", 0.06, sigNota));
    const m = MELODIA[paso % MELODIA.length];
    if (m) tono(nota(m + (nivel === 1 ? -2 : 0)), dur * 1.3, "square", 0.028, sigNota);
    sigNota += p % 2 ? dur * 0.75 : dur * 1.25; // swing
    paso++;
  }
}
const sfx = {
  tiro: () => tono(900, 0.05, "square", 0.02, 0, 500),
  salto: () => tono(260, 0.16, "square", 0.07, 0, 620),
  dash: () => tono(500, 0.14, "sawtooth", 0.06, 0, 120),
  dano: () => tono(300, 0.4, "sawtooth", 0.18, 0, 60),
  parry: () => { tono(880, 0.1, "triangle", 0.2); tono(1320, 0.25, "triangle", 0.2); },
  golpe: () => tono(130, 0.25, "sawtooth", 0.14, 0, 45),
  super: () => { tono(200, 0.6, "sawtooth", 0.14, 0, 1400); },
  gana: () => [60, 64, 67, 72, 76].forEach((n, i) => tono(nota(n), 0.3, "square", 0.09, ac ? ac.currentTime + i * 0.12 : 0))
};

/* ---------- entrada ---------- */
const teclas = {}, pulsadas = {};
const MAPA = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "up", KeyW: "up",
  ArrowDown: "down", KeyS: "down", Space: "jump", KeyZ: "jump", KeyX: "shoot", KeyJ: "shoot", KeyC: "dash",
  ShiftLeft: "dash", ShiftRight: "dash", KeyV: "super", KeyK: "super", KeyP: "pause", Escape: "pause", KeyM: "mute", Enter: "ok" };
function bajar(k) { if (!teclas[k]) pulsadas[k] = true; teclas[k] = true; }
addEventListener("keydown", e => { const k = MAPA[e.code]; if (!k) return; e.preventDefault(); iniciarAudio(); bajar(k); });
addEventListener("keyup", e => { const k = MAPA[e.code]; if (k) teclas[k] = false; });
addEventListener("blur", () => { for (const k in teclas) teclas[k] = false; if (estado === "juego") estado = "pausa"; });
document.querySelectorAll("#tactil button").forEach(b => {
  const k = b.dataset.k;
  b.addEventListener("pointerdown", e => { e.preventDefault(); iniciarAudio(); bajar(k); b.classList.add("on"); });
  ["pointerup", "pointercancel", "pointerleave"].forEach(ev => b.addEventListener(ev, () => { teclas[k] = false; b.classList.remove("on"); }));
});
let clic = null;
cv.addEventListener("pointerdown", e => {
  iniciarAudio(); cv.focus();
  const r = cv.getBoundingClientRect();
  clic = { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
});

/* ---------- estado ---------- */
let estado = "titulo", nivel = 0, facil = true, t = 0, reloj = 0, temblor = 0, tiempo = 0, golpes = 0, parrys = 0, finT = 0;
let J, jefes, balas, malas, chispas, textos, onda;
const NIVELES = [
  { nombre: "La Libreta de Notas", sub: "«Cuarto medio: el último esfuerzo»", fondo: "colegio" },
  { nombre: "La PAES", sub: "«Marque solo una alternativa»", fondo: "sala" },
  { nombre: "La Universidad", sub: "«Bienvenido, mechón»", fondo: "noche" },
  { nombre: "La Hoja de Vida", sub: "«Se requiere 10 años de experiencia»", fondo: "oficina" },
  { nombre: "Doña Pala", sub: "«¡A trabajar se ha dicho!»", fondo: "obra" },
  { nombre: "El Turno Doble", sub: "Los dos jefes a la vez", fondo: "noche" }
];

function nuevoJugador() {
  const vida = (facil ? 5 : 3) + vidaExtra();
  return { x: 130, y: SUELO, vx: 0, vy: 0, dir: 1, suelo: true, vida, max: vida, inv: 1, dash: 0, espera: 0,
    dashAire: true, cadencia: 0, carga: 0, arriba: false, laser: 0, parry: 0 };
}
function cargarNivel(n) {
  pararCancion(false); posPista = 0;
  nivel = n; J = nuevoJugador(); balas = []; malas = []; chispas = []; textos = []; onda = [];
  tiempo = 0; golpes = 0; parrys = 0; finT = 0; temblor = 0; paso = 0;
  if (n < 3) jefes = [crearExtra(["libreta", "paes", "uni"][n], 790, [200, 240, 280][n])];
  else if (n === 3) jefes = [crearCV(790, 230)];
  else if (n === 4) jefes = [crearPala(790, 260)];
  else jefes = [crearCV(850, 170), crearPala(690, 220)];
  estado = "intro"; reloj = 0;
}
function crearCV(x, vida) {
  return { tipo: "cv", x, y: SUELO, baseX: x, vida, max: vida, espera: 1.8, flash: 0, fase: 1, muerto: 0, atk: 0 };
}
function crearPala(x, vida) {
  return { tipo: "pala", x, y: SUELO, baseX: x, vida, max: vida, espera: nivel === 5 ? 3 : 1.8, flash: 0, fase: 1, muerto: 0,
    modo: "quieta", mt: 0, vx: 0, vy: 0, atk: 0 };
}
const cajaJugador = () => ({ x: J.x - 14, y: J.y - 62, w: 28, h: 58 });
function cajaJefe(j) {
  if (j.tipo !== "pala") return { x: j.x - 70, y: j.y - 275, w: 140, h: 240 };
  if (j.modo === "carga") return { x: j.x - 100, y: j.y - 58, w: 200, h: 58 };
  return { x: j.x - 52, y: j.y - 265, w: 104, h: 265 };
}

/* ---------- proyectiles y efectos ---------- */
function mala(o) { malas.push(Object.assign({ vx: 0, vy: 0, g: 0, r: 16, t: 0, rot: 0, rosa: false, aviso: 0 }, o)); }
function particulas(x, y, color, n = 8, v = 220) {
  for (let i = 0; i < n; i++) chispas.push({ x, y, vx: azar(-v, v), vy: azar(-v, v), t: azar(0.25, 0.6), color, r: azar(2, 6) });
}
function texto(s, x, y, color = CREMA) { textos.push({ s, x, y, t: 0.9, color }); }

/* ---------- ataques de los jefes ---------- */
function atacarCV(j, dt) {
  j.espera -= dt;
  if (j.espera > 0) return;
  const solo = jefes.length === 1, lento = (facil ? 1.25 : 1) * (solo ? 1 : 1.6);
  const tipo = j.atk++ % (j.fase === 2 ? 4 : 3);
  if (tipo === 0) { // avioncitos de papel
    for (let i = 0; i < 3; i++) mala({ tipo: "avion", x: j.x - 70 + i * 90, y: [430, 300, 390][i], vx: -(facil ? 260 : 320), r: 14, rosa: i === 1 });
    j.espera = 2.1 * lento;
  } else if (tipo === 1) { // sellos de RECHAZADO
    const xs = [J.x, limitar(J.x + azar(150, 260), 60, 620), limitar(J.x - azar(150, 260), 60, 620)];
    xs.slice(0, j.fase === 2 ? 3 : 2).forEach((x, i) => mala({ tipo: "sello", x: limitar(x, 50, 700), y: -40, r: 30, aviso: 0.75 + i * 0.3 }));
    j.espera = 2.2 * lento;
  } else if (tipo === 2) { // requisitos rodando
    mala({ tipo: "palabra", s: elegir(["EXPERIENCIA", "INGLÉS C2", "PASANTÍA", "REFERENCIAS"]), x: j.x - 80, y: SUELO - 22, vx: -(facil ? 290 : 360), r: 21 });
    j.espera = 1.8 * lento;
  } else { // lluvia de clips
    for (let i = 0; i < 6; i++) mala({ tipo: "clip", x: j.x - 70, y: j.y - 200, vx: -azar(170, 430), vy: -azar(120, 420), g: 520, r: 11, rosa: i === 2 });
    j.espera = 2.2 * lento;
  }
  tono(220, 0.12, "square", 0.05, 0, 440);
}
function atacarPala(j, dt) {
  const solo = jefes.length === 1, lento = (facil ? 1.25 : 1) * (solo ? 1 : 1.6);
  j.mt += dt;
  if (j.modo === "quieta") {
    j.espera -= dt;
    if (j.espera > 0) return;
    const tipo = j.atk++ % (j.fase === 2 ? 4 : 3);
    if (tipo === 0) { // terrones
      for (let i = 0; i < 4; i++) mala({ tipo: "tierra", x: j.x - 30, y: j.y - 230, vx: -azar(150, 460), vy: -azar(200, 420), g: 640, r: 16, rosa: i === 3 });
      j.espera = 2 * lento; sfx.golpe();
    } else if (tipo === 1) { // salto aplastante
      j.modo = "salto"; j.mt = 0; j.desde = j.x; j.hasta = limitar(J.x, 80, 780);
    } else if (tipo === 2) { // gusano saltarín
      mala({ tipo: "gusano", x: j.x - 60, y: SUELO - 16, vx: -(facil ? 210 : 260), r: 16, rosa: true });
      mala({ tipo: "tierra", x: j.x - 30, y: j.y - 230, vx: -azar(220, 380), vy: -360, g: 640, r: 18 });
      j.espera = 1.9 * lento;
    } else if (solo) { j.modo = "aviso"; j.mt = 0; }
    else j.espera = 0.5;
  } else if (j.modo === "salto") {
    const dur = 1.25, p = Math.min(1, j.mt / dur);
    j.x = j.desde + (j.hasta - j.desde) * Math.min(1, p / 0.75);
    j.y = SUELO - Math.sin(Math.min(1, p) * Math.PI) * 240;
    if (p >= 1) {
      j.y = SUELO; j.modo = "clavada"; j.mt = 0; temblor = 0.35; sfx.golpe();
      for (const s of [-1, 1]) onda.push({ x: j.x + s * 50, vx: s * (facil ? 270 : 340), t: 1.4 });
      particulas(j.x, SUELO, "#7a5332", 18);
    }
  } else if (j.modo === "clavada") {
    if (j.mt > 0.9) { j.modo = "volver"; j.mt = 0; j.desde = j.x; }
  } else if (j.modo === "volver") {
    const p = Math.min(1, j.mt / 0.8);
    j.x = j.desde + (j.baseX - j.desde) * p; j.y = SUELO - Math.sin(p * Math.PI) * 190;
    if (p >= 1) { j.y = SUELO; j.modo = "quieta"; j.espera = 1.1 * lento; }
  } else if (j.modo === "aviso") {
    if (j.mt > 0.8) { j.modo = "carga"; j.mt = 0; sfx.dash(); }
  } else if (j.modo === "carga") { // pala acostada que se desliza: ¡sáltala!
    j.x -= (facil ? 520 : 640) * dt;
    if (j.x < -130) { j.x = W + 130; j.modo = "regreso"; }
  } else if (j.modo === "regreso") {
    j.x -= 420 * dt;
    if (j.x <= j.baseX) { j.x = j.baseX; j.modo = "quieta"; j.espera = 1 * lento; }
  }
}

/* ---------- lógica ---------- */
function danar() {
  if (J.inv > 0 || estado !== "juego") return;
  J.vida--; golpes++; J.inv = 1.6; J.vy = -420; temblor = 0.3; sfx.dano();
  particulas(J.x, J.y - 40, ROJO, 14);
  if (J.vida <= 0) { estado = "perdio"; reloj = 0; J.vy = -300; }
}
function herir(j, d) {
  if (j.muerto) return;
  j.vida -= d; j.flash = 0.06;
  if (j.fase === 1 && j.vida <= j.max / 2) { j.fase = 2; texto("¡SE ENOJÓ!", j.x, 130, ORO); temblor = 0.4; sfx.golpe(); }
  if (j.vida <= 0) { j.vida = 0; j.muerto = 0.001; sfx.gana(); }
}
function actualizar(dt) {
  tiempo += dt;
  const dirX = (teclas.right ? 1 : 0) - (teclas.left ? 1 : 0);
  J.arriba = !!teclas.up;
  if (dirX) J.dir = dirX;
  J.inv -= dt; J.espera -= dt; J.cadencia -= dt; J.laser -= dt; J.parry -= dt;

  if (pulsadas.dash && J.espera <= 0 && (J.suelo || J.dashAire)) {
    J.dash = 0.2; J.espera = 0.45; J.inv = Math.max(J.inv, 0.22); if (!J.suelo) J.dashAire = false; sfx.dash();
  }
  if (pulsadas.jump) {
    if (J.suelo) { J.vy = -780; J.suelo = false; sfx.salto(); }
    else J.parry = 0.2;
  }
  if (J.dash > 0) {
    J.dash -= dt; J.x += J.dir * 720 * dt; J.vy = 0;
    particulas(J.x - J.dir * 20, J.y - 30, CREMA, 1, 40);
  } else {
    J.x += dirX * 300 * dt;
    if (!teclas.jump && J.vy < -260 && J.inv <= 0) J.vy = -260; // salto corto
    J.vy += 2100 * dt; J.y += J.vy * dt;
  }
  if (J.y >= SUELO) { J.y = SUELO; J.vy = 0; J.suelo = true; J.dashAire = true; }
  J.x = limitar(J.x, 28, W - 28);

  if (teclas.shoot && J.cadencia <= 0) {
    J.cadencia = 0.13; sfx.tiro();
    if (J.arriba) balas.push({ x: J.x + J.dir * 6, y: J.y - 84, vx: dirX * 420, vy: -820 });
    else balas.push({ x: J.x + J.dir * 30, y: J.y - 40, vx: J.dir * 900, vy: 0 });
  }
  if (pulsadas.super && J.carga >= 5) {
    J.carga = 0; J.laser = 1.1; J.inv = Math.max(J.inv, 1.1); J.laserDir = J.dir; temblor = 0.5; sfx.super();
  }
  if (J.laser > 0) {
    const r = { x: J.laserDir > 0 ? J.x : 0, y: J.y - 95, w: J.laserDir > 0 ? W - J.x : J.x, h: 110 };
    for (const j of jefes) if (!j.muerto && toca(r, cajaJefe(j))) herir(j, 45 * dt);
    malas = malas.filter(m => m.aviso > 0 || !circuloToca(m, r));
  }

  const caja = cajaJugador();
  for (const b of balas) {
    b.x += b.vx * dt; b.y += b.vy * dt;
    for (const j of jefes) if (!b.fin && !j.muerto && circuloToca({ x: b.x, y: b.y, r: 8 }, cajaJefe(j))) {
      b.fin = true; herir(j, 1); J.carga = Math.min(5, J.carga + 0.07); particulas(b.x, b.y, ORO, 3, 120);
    }
  }
  balas = balas.filter(b => !b.fin && b.x > -20 && b.x < W + 20 && b.y > -20);

  for (const m of malas) {
    if (m.aviso > 0) { m.aviso -= dt; continue; }
    m.t += dt;
    if (m.tipo === "sello") { m.vy = 820; }
    m.vy += m.g * dt; m.x += m.vx * dt; m.y += m.vy * dt; m.rot += dt * (["tierra", "clip", "libro", "tiza"].includes(m.tipo) ? 6 : 0);
    if (m.tipo === "birrete") m.y = m.base + Math.sin(m.t * 3.5) * 115;
    if (m.rebota && m.y > SUELO - 17) { m.y = SUELO - 17; m.vy = -470; }
    if (m.tipo === "gusano") m.y = SUELO - 16 - Math.abs(Math.sin(m.t * 4)) * 90;
    if (m.tipo === "sello" && m.y >= SUELO - 30) { m.fin = true; temblor = 0.15; sfx.golpe(); particulas(m.x, SUELO, ROJO, 10); }
    if (m.y > SUELO + 10 && m.g && !m.rebota) { m.fin = true; particulas(m.x, SUELO, "#8a6a48", 5, 120); }
    if (m.x < -120 || m.x > W + 200) m.fin = true;
    if (m.fin) continue;
    if (m.rosa && J.parry > 0 && circuloToca({ x: m.x, y: m.y, r: m.r + 16 }, caja)) {
      m.fin = true; J.parry = 0; J.vy = -640; J.dashAire = true; J.carga = Math.min(5, J.carga + 1); J.inv = Math.max(J.inv, 0.25);
      parrys++; texto("¡PARRY!", m.x, m.y - 20, ROSA); particulas(m.x, m.y, ROSA, 14); sfx.parry();
    } else if (circuloToca({ x: m.x, y: m.y, r: m.r * 0.8 }, caja)) danar();
  }
  malas = malas.filter(m => !m.fin);

  for (const o of onda) {
    o.x += o.vx * dt; o.t -= dt;
    if (toca({ x: o.x - 14, y: SUELO - 30, w: 28, h: 30 }, caja)) danar();
  }
  onda = onda.filter(o => o.t > 0);

  for (const j of jefes) {
    j.flash -= dt;
    if (j.muerto) { j.muerto += dt; if (j.muerto < 1.4 && Math.random() < 0.4) particulas(j.x + azar(-60, 60), j.y - azar(20, 240), elegir([ORO, CREMA, ROJO]), 6); continue; }
    if (j.tipo === "cv") { atacarCV(j, dt); j.x = j.baseX + Math.sin(tiempo * 1.3) * 22; }
    else if (j.tipo === "pala") atacarPala(j, dt);
    else atacarExtra(j, dt);
    if (toca(cajaJefe(j), caja)) danar();
  }
  if (jefes.every(j => j.muerto)) {
    finT += dt; malas = []; onda = []; J.inv = 9;
    if (finT > 2) { estado = "gano"; reloj = 0; guardarRango(); }
  }
}
function rango() {
  const p = (J.vida / J.max) * 60 + Math.min(parrys, 3) * 8 + (tiempo < 60 ? 20 : tiempo < 90 ? 10 : 0);
  return p >= 85 ? "A+" : p >= 65 ? "A" : p >= 45 ? "B" : "C";
}
function guardarRango() { if (!prog.ganados.includes(nivel)) prog.ganados.push(nivel); salvar(); }

/* ---------- dibujo: ayudas ---------- */
function forma(fill, lw = 4) { g.fillStyle = fill; g.fill(); g.lineWidth = lw; g.strokeStyle = TINTA; g.stroke(); }
function circ(x, y, r, fill, lw) { g.beginPath(); g.arc(x, y, r, 0, TAU); forma(fill, lw); }
function elip(x, y, rx, ry, fill, lw, rot = 0) { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); forma(fill, lw); }
function caj(x, y, w, h, r, fill, lw) { g.beginPath(); g.roundRect(x, y, w, h, r); forma(fill, lw); }
// extremidad de "manguera", típica de los dibujos antiguos
function manguera(x1, y1, cx, cy, x2, y2, ancho = 7) {
  g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(cx, cy, x2, y2);
  g.lineCap = "round"; g.strokeStyle = TINTA; g.lineWidth = ancho; g.stroke();
}
function guante(x, y, r = 9) { circ(x, y, r, "#fffaf0", 3); }
function ojos(x, y, s, enojado, miraX = -2) {
  for (const l of [-1, 1]) {
    elip(x + l * s, y, s * 0.72, s * 1.15, "#fffaf0", 3);
    g.beginPath(); g.ellipse(x + l * s + miraX, y + 3, s * 0.34, s * 0.62, 0, 0, TAU); g.fillStyle = TINTA; g.fill();
    if (enojado) manguera(x + l * s * 1.9, y - s * 1.9, x + l * s, y - s * 1.5, x + l * s * 0.2, y - s * 0.85, 6);
  }
}
function escribir(s, x, y, tam, color = CREMA, borde = true, alin = "center") {
  g.font = `900 ${tam}px Georgia, serif`; g.textAlign = alin; g.textBaseline = "middle";
  if (borde) { g.lineWidth = Math.max(3, tam / 6); g.lineJoin = "round"; g.strokeStyle = TINTA; g.strokeText(s, x, y); }
  g.fillStyle = color; g.fillText(s, x, y);
}

/* ---------- dibujo: héroe (Chispa, un bombillo) ---------- */
function dibujarChispa(x, y, dir, paso2, enAire, dash, arriba, dispara) {
  g.save(); g.translate(x, y); g.scale(dir, 1);
  if (dash) { g.translate(0, -8); g.scale(1.35, 0.75); }
  const c = enAire ? 0.8 : Math.sin(paso2), rebote = enAire ? 0 : Math.abs(Math.cos(paso2)) * 3;
  // piernas y zapatos
  manguera(-6, -24, -14 - c * 6, -14, -10 - c * 12, -6 - (enAire ? 8 : 0));
  manguera(6, -24, 14 + c * 6, -14, 10 + c * 12, -6 - (enAire ? 4 : 0));
  elip(-8 - c * 12, -5 - (enAire ? 8 : 0), 11, 6, ROJO, 3);
  elip(12 + c * 12, -5 - (enAire ? 4 : 0), 11, 6, ROJO, 3);
  g.translate(0, -rebote);
  manguera(-8, -36, -24, -34 + c * 4, -20, -22); guante(-20, -22, 7);
  caj(-12, -42, 24, 22, 8, AZUL, 3);          // overol
  caj(-9, -46, 18, 9, 3, "#9a9a92", 3);       // rosca del bombillo
  elip(0, -64, 22, 23, "#ffd95e", 4);         // cabeza de bombillo
  g.beginPath(); g.arc(-7, -73, 8, 3.4, 4.6); g.strokeStyle = "#fffaf0"; g.lineWidth = 4; g.stroke();
  manguera(-2, -86, 2, -100, 9, -94, 3); circ(10, -93, 3, ORO, 2); // filamento
  ojos(5, -67, 6, false, 2);
  g.beginPath(); g.arc(6, -55, 7, 0.2, 2.9); g.strokeStyle = TINTA; g.lineWidth = 3; g.stroke();
  // brazo que dispara
  if (arriba) { manguera(8, -36, 30, -55, 18, -84); guante(18, -86, 8); }
  else { manguera(8, -36, 18, -30, 28, -40); guante(29, -40, 8); }
  if (dispara) circ(arriba ? 18 : 40, arriba ? -98 : -40, 6 + Math.random() * 3, CREMA, 2);
  g.restore();
}

/* ---------- dibujo: jefes ---------- */
function dibujarCV(j) {
  const enojo = j.fase === 2, b = Math.sin(t * 5) * 6;
  g.save(); g.translate(j.x, j.y);
  if (j.muerto) { g.rotate(Math.min(1.45, j.muerto) * 0.9); g.globalAlpha = Math.max(0, 2 - j.muerto); }
  manguera(-35, -50, -55, -25, -40, -6, 10); manguera(35, -50, 55, -25, 40, -6, 10);
  elip(-48, -6, 22, 10, "#5a3826"); elip(48, -6, 22, 10, "#5a3826");
  manguera(-70, -160, -125, -150 + b * 4, -112, -100 + b * 3, 9); guante(-112, -100 + b * 3, 15);
  manguera(70, -160, 118, -200 - b * 3, 100, -225 - b * 3, 9); guante(100, -225 - b * 3, 15);
  g.translate(0, b); g.rotate(Math.sin(t * 2.5) * 0.03);
  g.beginPath(); g.moveTo(-78, -285); g.lineTo(48, -285); g.lineTo(78, -255); g.lineTo(74, -45);
  g.quadraticCurveTo(0, -30, -74, -45); g.closePath();
  forma(j.flash > 0 ? "#fff" : enojo ? "#f2c3ae" : "#fbf3dc", 5);
  g.beginPath(); g.moveTo(48, -285); g.lineTo(46, -253); g.lineTo(78, -255); g.closePath(); forma("#d9c99c", 4);
  escribir("CURRÍCULUM", -10, -266, 19, TINTA, false);
  caj(-64, -250, 38, 44, 4, AZUL, 3); circ(-45, -233, 9, "#e9b98f", 2); elip(-45, -214, 13, 8, ROJO, 2);
  g.strokeStyle = "#8d8069"; g.lineWidth = 4;
  for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-16, -242 + i * 15); g.lineTo(58 - i * 9, -242 + i * 15); g.stroke(); }
  ojos(0, -175, 17, enojo);
  g.beginPath(); g.moveTo(-34, -135); g.quadraticCurveTo(0, enojo ? -155 : -95, 34, -135);
  g.quadraticCurveTo(0, enojo ? -125 : -130, -34, -135); forma("#6e1f16", 4);
  escribir("EXPERIENCIA: 0 años", 0, -84, 13, TINTA, false);
  escribir("Disponibilidad: ¡YA!", 0, -64, 13, TINTA, false);
  g.strokeStyle = "#7d8589"; g.lineWidth = 5; g.beginPath(); g.roundRect(18, -302, 14, 46, 7); g.stroke();
  g.restore();
}
function dibujarPala(j) {
  const enojo = j.fase === 2, b = Math.sin(t * 6) * 5;
  g.save(); g.translate(j.x, j.y);
  if (j.muerto) { g.rotate(-Math.min(1.45, j.muerto) * 0.9); g.globalAlpha = Math.max(0, 2 - j.muerto); }
  if (j.modo === "carga") { g.translate(100, -30); g.rotate(-Math.PI / 2); g.scale(0.76, 0.76); }
  else if (j.modo === "aviso") g.translate(azar(-4, 4), 0);
  const metal = j.flash > 0 ? "#fff" : enojo ? "#c98a7c" : "#aab4b8", madera = j.flash > 0 ? "#fff" : "#b9773f";
  // mango y agarradera
  caj(-13, -255, 26, 150, 8, madera, 5);
  g.beginPath(); g.roundRect(-36, -295, 72, 48, 18); g.roundRect(-18, -281, 36, 20, 9);
  g.fillStyle = madera; g.fill("evenodd"); g.lineWidth = 5; g.strokeStyle = TINTA; g.stroke();
  manguera(-12, -170, -70, -190 + b * 4, -68, -225 + b * 3, 9); guante(-68, -225 + b * 3, 14);
  manguera(12, -170, 65, -150 - b * 3, 58, -110 - b * 3, 9); guante(58, -110 - b * 3, 14);
  // hoja de la pala
  g.beginPath(); g.moveTo(-58, -135); g.quadraticCurveTo(0, -155, 58, -135); g.lineTo(52, -60);
  g.quadraticCurveTo(40, -10, 0, 0); g.quadraticCurveTo(-40, -10, -52, -60); g.closePath(); forma(metal, 5);
  caj(-18, -158, 36, 26, 5, "#6d777c", 4);
  g.beginPath(); g.moveTo(-40, -120); g.quadraticCurveTo(-46, -60, -20, -28); g.strokeStyle = "#e8eef0"; g.lineWidth = 6; g.stroke();
  ojos(4, -100, 15, true);
  if (enojo) { caj(-24, -66, 52, 28, 8, "#6e1f16"); for (let i = 0; i < 4; i++) caj(-20 + i * 12, -64, 9, 9, 1, "#fffaf0", 2); }
  else { g.beginPath(); g.arc(3, -60, 24, 0.2, 2.94); g.closePath(); forma("#6e1f16"); }
  elip(0, -200, 6, 3, "#8a5a30", 2);
  g.restore();
  if (j.modo === "aviso") escribir("¡SALTA!", W / 2, 150, 44, ORO);
}

/* ---------- dibujo: proyectiles ---------- */
function dibujarMala(m) {
  if (m.aviso > 0) {
    if (Math.floor(t * 12) % 2) { elip(m.x, SUELO + 4, 40, 9, "rgba(196,73,47,.6)", 2); escribir("!", m.x, 80, 46, ROJO); }
    return;
  }
  const rosa = m.rosa;
  g.save(); g.translate(m.x, m.y); g.rotate(m.rot);
  if (m.tipo === "avion") {
    g.beginPath(); g.moveTo(-24, 0); g.lineTo(20, -16); g.lineTo(8, 0); g.lineTo(20, 14); g.closePath(); forma(rosa ? ROSA : "#fbf3dc", 3);
    manguera(-24, 0, -5, 0, 8, 0, 2);
  } else if (m.tipo === "sello") {
    caj(-10, -52, 20, 30, 8, "#8a5a30"); circ(0, -56, 14, "#8a5a30"); caj(-42, -24, 84, 44, 6, ROJO);
    escribir(m.s || "RECHAZADO", 0, -1, m.s === "1,0" ? 26 : 12, CREMA, false);
  } else if (m.tipo === "palabra") {
    g.font = "900 14px Georgia"; const w = g.measureText(m.s).width + 18;
    caj(-w / 2, -18, w, 34, 9, CREMA); escribir(m.s, 0, 0, 14, ROJO, false);
    for (const x of [-w / 3, w / 3]) elip(x + Math.sin(t * 18 + x) * 5, 19, 8, 4, TINTA, 2);
  } else if (m.tipo === "clip") {
    g.strokeStyle = TINTA; g.lineWidth = 8; g.beginPath(); g.roundRect(-7, -15, 14, 30, 7); g.stroke();
    g.strokeStyle = rosa ? ROSA : "#c3ccd0"; g.lineWidth = 4; g.stroke();
  } else if (m.tipo === "tierra") {
    g.beginPath(); for (let i = 0; i < 8; i++) { const r = m.r * (i % 2 ? 0.8 : 1.15); g.lineTo(Math.cos(i * TAU / 8) * r, Math.sin(i * TAU / 8) * r); }
    g.closePath(); forma(rosa ? ROSA : "#7a5332", 3); circ(-4, -4, 3, rosa ? "#ffc1da" : "#9a7048", 1);
  } else if (m.tipo === "tiza") {
    caj(-16, -7, 32, 14, 6, rosa ? ROSA : "#fbf3dc", 3);
  } else if (m.tipo === "burbuja") {
    circ(0, 0, m.r, rosa ? ROSA : "#fbf3dc", 4); escribir(m.s, 0, 1, 18, TINTA, false);
  } else if (m.tipo === "lapiz") {
    caj(-14, -9, 56, 18, 3, ORO, 3); g.beginPath(); g.moveTo(-14, -9); g.lineTo(-34, 0); g.lineTo(-14, 9); g.closePath(); forma("#e9b98f", 3);
  } else if (m.tipo === "libro") {
    caj(-17, -21, 34, 42, 4, rosa ? ROSA : "#2c3f6b", 3); caj(-10, -13, 22, 8, 1, CREMA, 2);
  } else if (m.tipo === "birrete") {
    g.beginPath(); g.moveTo(-26, 0); g.lineTo(0, -13); g.lineTo(26, 0); g.lineTo(0, 13); g.closePath(); forma(rosa ? ROSA : "#2a2433", 3); manguera(0, 0, 18, 4, 18, 18, 3);
  } else if (m.tipo === "gusano") {
    for (let i = 3; i > 0; i--) circ(i * 13, Math.sin(t * 12 + i) * 4, 10, ROSA, 3);
    circ(0, 0, 15, ROSA); ojos(-2, -4, 5, false);
  }
  g.restore();
}

/* ---------- dibujo: escenarios ---------- */
function fondo(tipo) {
  const col = { colegio: ["#c9d3a8", "#a9a878"], sala: ["#b9a9cf", "#d8c3a5"], oficina: ["#d9b77c", "#b98e5c"], obra: ["#9fbfb4", "#e7cf9b"], noche: ["#232845", "#6a4a63"] }[tipo];
  const gr = g.createLinearGradient(0, 0, 0, SUELO); gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]);
  g.fillStyle = gr; g.fillRect(-20, -20, W + 40, H + 40);
  if (tipo === "colegio" || tipo === "sala") {
    caj(190, 80, 470, 230, 8, "#b9773f", 5); caj(204, 94, 442, 202, 4, tipo === "colegio" ? "#2f5a47" : "#f7f3ea", 4);
    const tz = tipo === "colegio" ? "rgba(255,250,230,.75)" : "rgba(80,50,110,.7)";
    escribir(tipo === "colegio" ? "Hoy: PRUEBA" : "SILENCIO", 425, 140, 34, tz, false);
    escribir(tipo === "colegio" ? "x² + y² = no dormí" : "Inicio 09:00 · Término: nunca", 425, 205, 26, tz, false);
    for (let x = 40; x < W; x += 190) { caj(x, 385, 110, 18, 4, "#b9773f", 4); manguera(x + 14, 403, x + 14, 430, x + 14, SUELO, 6); manguera(x + 96, 403, x + 96, 430, x + 96, SUELO, 6); }
  } else if (tipo === "oficina") {
    g.fillStyle = "rgba(255,240,200,.16)";
    for (let x = 0; x < W; x += 80) g.fillRect(x, 0, 36, SUELO);
    for (const x of [90, 430]) {
      caj(x, 70, 180, 150, 80, "#a8c9c4", 7); manguera(x + 90, 72, x + 90, 140, x + 90, 218, 6); manguera(x + 4, 148, x + 90, 148, x + 176, 148, 6);
    }
    for (const x of [30, 300, 640]) {
      caj(x, 300, 90, 162, 6, "#7d6a52");
      for (let i = 0; i < 3; i++) { caj(x + 8, 310 + i * 50, 74, 42, 4, "#937e62", 3); caj(x + 32, 325 + i * 50, 26, 8, 3, CREMA, 2); }
    }
    circ(355, 110, 36, CREMA, 6); manguera(355, 110, 355, 100, 355, 86, 4); manguera(355, 110, 365, 112, 374, 116, 4);
  } else if (tipo === "obra") {
    circ(140, 110, 52, "#f6d77a", 5); ojos(140, 105, 9, false, 0);
    for (let i = 0; i < 4; i++) {
      const x = ((i * 290 - t * 14) % 1160 + 1160) % 1160 - 100, y = 70 + (i % 2) * 60;
      for (const [dx, r] of [[0, 28], [34, 38], [72, 26]]) { g.beginPath(); g.arc(x + dx, y, r, 0, TAU); g.fillStyle = "#f7eed6"; g.fill(); }
    }
    for (let i = 0; i < 3; i++) elip(150 + i * 370, SUELO + 20, 240, 110 - i % 2 * 40, "#b48a55", 4);
    g.strokeStyle = "#8a6a32"; g.lineWidth = 12; g.beginPath(); g.moveTo(560, SUELO); g.lineTo(560, 110); g.lineTo(380, 110); g.stroke();
    manguera(400, 112, 400, 150, 400, 180, 3); caj(380, 180, 40, 30, 3, ORO);
  } else {
    circ(150, 95, 46, "#f2e6bd", 5); ojos(146, 90, 8, false, 0);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,240,200,${0.4 + 0.4 * Math.sin(t * 2 + i)})`; g.fillRect((i * 137) % W, (i * 71) % 220, 3, 3); }
    for (let i = 0; i < 11; i++) {
      const x = i * 92 - 10, h = 130 + (i * 53) % 150;
      caj(x, SUELO - h, 78, h, 3, "#2f2a3d");
      for (let f = 0; f < h - 30; f += 30) for (let c = 0; c < 3; c++) { g.fillStyle = (i + f / 30 + c) % 4 ? "#1d1a29" : ORO; g.fillRect(x + 12 + c * 22, SUELO - h + 14 + f, 10, 14); }
    }
  }
  g.fillStyle = tipo === "noche" ? "#3b2d30" : "#6d4a30"; g.fillRect(-20, SUELO, W + 40, H - SUELO + 20);
  manguera(-20, SUELO, W / 2, SUELO, W + 20, SUELO, 6);
  for (let x = 0; x < W; x += 120) manguera(x, SUELO + 4, x - 20, SUELO + 40, x - 40, H, 3);
}
// efecto de película antigua
const grano = document.createElement("canvas"); grano.width = grano.height = 256;
{ const c = grano.getContext("2d"); for (let i = 0; i < 2600; i++) { c.fillStyle = Math.random() < 0.5 ? "rgba(0,0,0,.22)" : "rgba(255,245,215,.2)"; c.fillRect(azar(0, 256), azar(0, 256), 1.5, 1.5); } }
function pelicula() {
  const ox = -Math.floor(azar(0, 256)), oy = -Math.floor(azar(0, 256));
  for (let x = ox; x < W; x += 256) for (let y = oy; y < H; y += 256) g.drawImage(grano, x, y);
  const v = g.createRadialGradient(W / 2, H / 2, 250, W / 2, H / 2, 620);
  v.addColorStop(0, "rgba(40,20,5,0)"); v.addColorStop(1, "rgba(30,12,0,.55)"); g.fillStyle = v; g.fillRect(0, 0, W, H);
  if (Math.random() < 0.08) { g.fillStyle = "rgba(255,245,220,.35)"; g.fillRect(azar(0, W), 0, 1.5, H); }
}

/* ---------- pantallas ---------- */
let botones = [], sel = 0;
function boton(s, x, y, w, accion) {
  const i = botones.length, activo = i === sel;
  caj(x - w / 2, y - 24, w, 48, 24, activo ? ROJO : "#4a3626", 4);
  escribir(s, x, y + 1, 20, activo ? "#fff6dc" : CREMA);
  botones.push({ x: x - w / 2, y: y - 24, w, h: 48, accion });
}
function manejarBotones2() { if (reloj > 0.8) manejarBotones(); }
function manejarBotones() {
  if (clic) {
    const b = botones.find(b => clic.x >= b.x && clic.x <= b.x + b.w && clic.y >= b.y && clic.y <= b.y + b.h);
    if (b) b.accion();
  } else if (botones.length) {
    if (pulsadas.left || pulsadas.up) sel = (sel + botones.length - 1) % botones.length;
    if (pulsadas.right || pulsadas.down) sel = (sel + 1) % botones.length;
    if ((pulsadas.ok || pulsadas.jump) && reloj > 0.5) botones[sel % botones.length].accion();
  }
}
const ir = e => { estado = e; reloj = 0; sel = 0; };
const jugar = n => { sel = 0; cargarNivel(n); };

function dibujarJuego() {
  fondo(NIVELES[nivel].fondo);
  for (const j of jefes) (j.tipo === "cv" ? dibujarCV : j.tipo === "pala" ? dibujarPala : dibujarExtra)(j);
  if (J.laser > 0) {
    const x = J.x + J.laserDir * 30, fin = J.laserDir > 0 ? W + 20 : -20, y = J.y - 40;
    manguera(x, y, x, y, fin, y, 70 + Math.sin(t * 60) * 10);
    g.strokeStyle = ORO; g.lineWidth = 56 + Math.sin(t * 60) * 10; g.stroke(); g.strokeStyle = "#fff8d8"; g.lineWidth = 24; g.stroke();
  }
  if (J.inv <= 0 || J.inv > 8 || J.laser > 0 || Math.floor(t * 14) % 2)
    dibujarChispa(J.x, J.y, J.dir, J.x / 16, !J.suelo, J.dash > 0, J.arriba, teclas.shoot);
  if (J.parry > 0) { g.beginPath(); g.arc(J.x, J.y - 40, 46, 0, TAU); g.strokeStyle = ROSA; g.lineWidth = 3; g.stroke(); }
  for (const b of balas) { elip(b.x, b.y, b.vy ? 6 : 13, b.vy ? 13 : 6, ORO, 3); }
  for (const m of malas) dibujarMala(m);
  for (const o of onda) {
    g.beginPath(); g.moveTo(o.x - 22, SUELO); g.lineTo(o.x - 8, SUELO - 22); g.lineTo(o.x, SUELO - 8); g.lineTo(o.x + 10, SUELO - 34); g.lineTo(o.x + 22, SUELO); g.closePath(); forma("#8a5f38", 3);
  }
  for (const p of chispas) circ(p.x, p.y, p.r, p.color, 1);
  for (const x of textos) escribir(x.s, x.x, x.y, 30, x.color);
  // interfaz
  caj(16, H - 58, 112, 40, 10, J.vida === 1 ? ROJO : "#fbf3dc");
  escribir("VIDA " + J.vida, 72, H - 37, 20, J.vida === 1 ? CREMA : TINTA, false);
  for (let i = 0; i < 5; i++) {
    const x = 140 + i * 30, lleno = limitar(J.carga - i, 0, 1);
    caj(x, H - 58, 24, 40, 4, "#4a3626", 3);
    if (lleno > 0) { g.fillStyle = lleno >= 1 ? ROSA : "#d8c9a4"; g.fillRect(x + 3, H - 21 - 34 * lleno, 18, 34 * lleno); }
  }
  if (J.carga >= 5) escribir("¡SÚPER listo! (V)", 300, H - 38, 18, ORO, true, "left");
  const vida = jefes.reduce((s, j) => s + j.vida, 0), max = jefes.reduce((s, j) => s + j.max, 0);
  caj(W / 2 - 200, 16, 400, 18, 9, "#4a3626", 4);
  if (vida > 0) { g.fillStyle = ROJO; g.fillRect(W / 2 - 195, 20, 390 * vida / max, 10); }
  escribir(NIVELES[nivel].nombre.toUpperCase(), W / 2, 52, 17);
}
function velo(a) { g.fillStyle = `rgba(25,14,6,${a})`; g.fillRect(0, 0, W, H); }

function cuadro(dt) {
  t += dt; reloj += dt;
  if (pulsadas.mute) mudo = !mudo;
  const interactiva = ["titulo", "pausa", "perdio", "gano", "final"].includes(estado);
  if (interactiva) manejarBotones();
  else if (estado === "bonus" && bono.listo) manejarBotones2();
  botones = [];

  if (estado === "mapa") actualizarMapa(dt);
  else if (estado === "bonus") actualizarBonus(dt);
  else if (estado === "intro") {
    if (reloj > 2.4 || (reloj > 0.6 && (pulsadas.ok || clic))) ir("juego");
  } else if (estado === "juego") {
    if (pulsadas.pause) ir("pausa"); else actualizar(dt);
  } else if (estado === "pausa" && pulsadas.pause) estado = "juego";
  if (estado === "juego" || estado === "perdio" || estado === "gano") {
    for (const p of chispas) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; p.t -= dt; }
    for (const x of textos) { x.y -= 40 * dt; x.t -= dt; }
    chispas = chispas.filter(p => p.t > 0); textos = textos.filter(x => x.t > 0);
  }
  temblor -= dt;

  g.save();
  if (temblor > 0 && estado === "juego") g.translate(azar(-6, 6), azar(-6, 6));

  if (estado === "mapa") dibujarMapa();
  else if (estado === "bonus") dibujarBonus();
  else if (estado === "titulo" || estado === "final") {
    fondo(estado === "final" ? "obra" : "oficina");
    dibujarCV({ x: 850, y: SUELO, flash: 0, fase: 1, muerto: 0 });
    dibujarPala({ x: 710, y: SUELO, flash: 0, fase: 1, muerto: 0, modo: "quieta" });
    g.save(); g.translate(85, SUELO); g.scale(1.6, 1.6); dibujarChispa(0, 0, 1, t * 5, false, false, false, false); g.restore();
    if (estado === "titulo") {
      escribir("CHISPA", 390, 90, 88, ORO); escribir("contra el Desempleo", 390, 158, 40);
      boton(prog.ganados.length || monedas() ? "Continuar" : "Jugar", 390, 248, 240, irMapa);
      boton("Modo: " + (facil ? "Fácil (5 vidas)" : "Normal (3 vidas)"), 390, 308, 280, () => { facil = !facil; });
      boton("Empezar de cero", 390, 368, 240, () => { prog = { ganados: [], secretos: [], pagos: {}, rec: {} }; salvar(); heroe.x = INICIO.x; heroe.y = INICIO.y; irMapa(); });
      escribir("Salta otra vez sobre lo ROSADO para hacer parry y cargar el SÚPER", W / 2, 505, 18);
    } else {
      escribir("¡CONTRATADO!", W / 2 - 80, 110, 76, ORO);
      escribir("Del 4° medio a la pega: ¡lo lograste!", W / 2 - 80, 185, 26);
      escribir("FIN", W / 2 - 80, 245, 48);
      boton("Volver al mapa", 390, 340, 260, irMapa);
    }
  } else if (estado === "intro") {
    dibujarJuego(); velo(0.7);
    escribir("NIVEL " + (nivel + 1), W / 2, 150, 34, ORO);
    escribir(NIVELES[nivel].nombre, W / 2, 220, 64);
    escribir(NIVELES[nivel].sub, W / 2, 285, 24);
    if (reloj > 1.4) escribir(reloj > 1.9 ? "¡DALE!" : "¿Listo?", W / 2, 380, 52, ROJO);
  } else {
    dibujarJuego();
    if (estado === "pausa") {
      velo(0.65); escribir("PAUSA", W / 2, 170, 64, ORO);
      boton("Seguir", W / 2, 270, 240, () => { estado = "juego"; });
      boton("Reiniciar", W / 2, 330, 240, () => jugar(nivel));
      boton("Salir al mapa", W / 2, 390, 240, irMapa);
    } else if (estado === "perdio") {
      velo(0.7); escribir("¡NO QUEDASTE!", W / 2, 120, 60, ROJO);
      escribir("«Gracias por participar, te llamaremos»", W / 2, 185, 24);
      const vida = jefes.reduce((s, j) => s + j.vida, 0), max = jefes.reduce((s, j) => s + j.max, 0), p = 1 - vida / max;
      escribir("Avanzaste " + Math.round(p * 100) + "%", W / 2, 245, 24, ORO);
      manguera(280, 285, 480, 285, 680, 285, 8); circ(280 + 400 * p, 285, 14, "#ffd95e");
      boton("Reintentar", W / 2 - 130, 370, 220, () => jugar(nivel));
      boton("Mapa", W / 2 + 130, 370, 220, irMapa);
    } else if (estado === "gano") {
      velo(0.65); escribir("¡NOCAUT!", W / 2, 110, 76, ORO);
      escribir(`Tiempo ${Math.floor(tiempo)} s · Golpes ${golpes} · Parrys ${parrys}`, W / 2, 200, 24);
      escribir("Rango " + rango(), W / 2, 275, 52, ROSA);
      boton(nivel < 5 ? "Volver al mapa" : "Ver final", W / 2, 375, 240, () => nivel < 5 ? irMapa() : ir("final"));
    }
  }
  g.restore();
  pelicula();
  if (mudo) escribir("sin sonido (M)", W - 16, H - 20, 14, CREMA, true, "right");
  for (const k in pulsadas) delete pulsadas[k];
  clic = null;
}
if (!g.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };
let antes = 0;
function bucle(ms) {
  const dt = Math.min(0.033, (ms - antes) / 1000 || 0.016); antes = ms;
  cuadro(dt); requestAnimationFrame(bucle);
}
