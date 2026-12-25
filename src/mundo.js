"use strict";
/* Mapa explorable, trabajos bonus, progreso y arranque del juego */
const MW = 2200, MH = 1500;
const LUGARES = [
  { id: "medio", nombre: "4° Medio", x: 430, y: 800, nivel: 0, color: "#3f7a5a" },
  { id: "paes", nombre: "La PAES", x: 700, y: 400, nivel: 1, color: "#6a3f8f" },
  { id: "uni", nombre: "Universidad", x: 1500, y: 420, nivel: 2, color: "#2c3f6b" },
  { id: "cv", nombre: "Oficina de Empleo", x: 1480, y: 1130, nivel: 3, color: "#8a6a48" },
  { id: "pala", nombre: "La Obra", x: 1960, y: 850, nivel: 4, color: "#b9773f" },
  { id: "doble", nombre: "Turno Doble", x: 1940, y: 300, nivel: 5, color: "#3b2d40" },
  { id: "mc", nombre: "McDonald's (bonus)", x: 640, y: 1150, bonus: "mc", color: "#4f8f96" },
  { id: "isa", nombre: "Santa Isabel (bonus)", x: 920, y: 830, bonus: "isa", color: "#7a4f86" }
];
const INICIO = { x: 270, y: 1180 };
const CAMINOS = [[INICIO, [640, 1210]], [INICIO, [430, 860]], [[430, 860], [700, 460]], [[430, 860], [920, 890]],
  [[640, 1210], [920, 890]], [[920, 890], [1000, 645]], [[700, 460], [1000, 645]], [[1000, 645], [1330, 645]],
  [[1330, 645], [1500, 480]], [[1330, 645], [1480, 1190]], [[920, 890], [1000, 1095]], [[1000, 1095], [1330, 1095]],
  [[1330, 1095], [1480, 1190]], [[1480, 1190], [1960, 910]], [[1960, 910], [1940, 360]], [[1500, 480], [1940, 360]]]
  .map(c => c.map(p => Array.isArray(p) ? { x: p[0], y: p[1] } : p));
const AGUA = [{ x: 1130, y: 0, w: 90, h: 600 }, { x: 1130, y: 690, w: 90, h: 360 }, { x: 1130, y: 1140, w: 90, h: 360 }, { x: 180, y: 300, w: 230, h: 130 }];
const PUENTES = [{ x: 1112, y: 600, w: 126, h: 90 }, { x: 1112, y: 1050, w: 126, h: 90 }];
const SECRETOS = [{ x: 150, y: 720 }, { x: 480, y: 170 }, { x: 1040, y: 1350 }, { x: 1700, y: 760 }, { x: 1390, y: 180 }, { x: 2070, y: 1360 }];

let prog = { ganados: [], secretos: [], pagos: {}, rec: {} };
try { prog = Object.assign(prog, JSON.parse(leer("chispa-progreso") || "{}")); } catch (e) {}
const salvar = () => guardar("chispa-progreso", JSON.stringify(prog));
const monedas = () => prog.secretos.length + Object.values(prog.pagos).reduce((a, b) => a + b, 0);
const vidaExtra = () => Math.min(3, Math.floor(monedas() / 3));
const abierto = l => l.id !== "doble" || [0, 1, 2, 3, 4].every(n => prog.ganados.includes(n));

/* árboles repartidos siempre lejos de caminos, edificios y secretos */
function distSeg(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, k = limitar(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy), 0, 1);
  return Math.hypot(p.x - a.x - k * dx, p.y - a.y - k * dy);
}
const ARBOLES = [];
{
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1500 && ARBOLES.length < 150; i++) {
    const p = { x: 60 + r() * (MW - 120), y: 90 + r() * (MH - 130), e: 0.8 + r() * 0.5 };
    if (CAMINOS.some(c => distSeg(p, c[0], c[1]) < 85)) continue;
    if (LUGARES.some(l => Math.abs(p.x - l.x) < 160 && p.y > l.y - 190 && p.y < l.y + 130)) continue;
    if (AGUA.some(a => p.x > a.x - 60 && p.x < a.x + a.w + 60 && p.y > a.y - 30 && p.y < a.y + a.h + 80)) continue;
    if (SECRETOS.some(c => Math.hypot(p.x - c.x, p.y - c.y) < 75)) continue;
    if (ARBOLES.some(a => Math.hypot(p.x - a.x, p.y - a.y) < 70)) continue;
    ARBOLES.push(p);
  }
}
function libre(x, y) {
  if (x < 30 || x > MW - 30 || y < 60 || y > MH - 30) return false;
  const dentro = a => x > a.x - 10 && x < a.x + a.w + 10 && y > a.y - 4 && y < a.y + a.h + 8;
  if (AGUA.some(dentro) && !PUENTES.some(p => x > p.x && x < p.x + p.w && y > p.y + 8 && y < p.y + p.h - 4)) return false;
  if (LUGARES.some(l => Math.abs(x - l.x) < 92 && y > l.y - 90 && y < l.y + 8)) return false;
  return !ARBOLES.some(a => Math.hypot(x - a.x, (y - a.y) * 1.6) < 26 * a.e);
}

const heroe = { x: INICIO.x, y: INICIO.y, dir: 1, paso: 0, anda: false };
let cerca = null, aviso = "", avisoT = 0;
function irMapa() { estado = "mapa"; reloj = 0; sel = 0; for (const k in teclas) teclas[k] = false; for (const k in pulsadas) delete pulsadas[k]; clic = null; }
function mensaje(s) { aviso = s; avisoT = 3.5; }
function actualizarMapa(dt) {
  let dx = (teclas.right ? 1 : 0) - (teclas.left ? 1 : 0), dy = (teclas.down ? 1 : 0) - (teclas.up ? 1 : 0);
  const largo = Math.hypot(dx, dy) || 1, v = (teclas.dash ? 390 : 240) * dt;
  dx = dx / largo * v; dy = dy / largo * v;
  heroe.anda = !!(dx || dy);
  if (dx) heroe.dir = dx > 0 ? 1 : -1;
  if (heroe.anda) heroe.paso += dt * 13;
  if (libre(heroe.x + dx, heroe.y)) heroe.x += dx;
  if (libre(heroe.x, heroe.y + dy)) heroe.y += dy;
  avisoT -= dt;
  cerca = null;
  for (const l of LUGARES) if (Math.hypot(heroe.x - l.x, heroe.y - (l.y + 40)) < 85) cerca = l;
  for (let i = 0; i < SECRETOS.length; i++) if (!prog.secretos.includes(i) && Math.hypot(heroe.x - SECRETOS[i].x, heroe.y - SECRETOS[i].y) < 50) cerca = { secreto: i };
  if (pulsadas.pause) { ir("titulo"); return; }
  if ((pulsadas.jump || pulsadas.ok || clic) && cerca) {
    if (cerca.secreto !== undefined) {
      const antes = vidaExtra(); prog.secretos.push(cerca.secreto); salvar(); sfx.parry();
      mensaje(vidaExtra() > antes ? "¡Moneda secreta! Ganaste +1 de vida" : "¡Encontraste una moneda secreta!");
    } else if (cerca.bonus) empezarBonus(cerca.bonus);
    else if (!abierto(cerca)) { mensaje("Cerrado: vence a los otros 5 jefes primero"); sfx.dano(); }
    else jugar(cerca.nivel);
  }
}

/* suelo del mapa dibujado una sola vez */
const suelo = document.createElement("canvas"); suelo.width = MW; suelo.height = MH;
{
  const c = suelo.getContext("2d"); c.fillStyle = "#9db06a"; c.fillRect(0, 0, MW, MH);
  let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2600; i++) { c.fillStyle = r() < 0.5 ? "rgba(70,100,45,.18)" : "rgba(235,230,160,.16)"; c.beginPath(); c.ellipse(r() * MW, r() * MH, 5 + r() * 26, 3 + r() * 10, 0, 0, TAU); c.fill(); }
  c.lineCap = "round";
  for (const [ancho, col] of [[66, "#8a7440"], [56, "#dcc389"]]) {
    c.strokeStyle = col; c.lineWidth = ancho;
    for (const [a, b] of CAMINOS) { c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
  }
  for (const a of AGUA) {
    c.fillStyle = "#6fa9b4"; c.strokeStyle = TINTA; c.lineWidth = 5; c.beginPath(); c.roundRect(a.x, a.y, a.w, a.h, 26); c.fill(); c.stroke();
    c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 3;
    for (let y = a.y + 30; y < a.y + a.h - 15; y += 46) { c.beginPath(); c.moveTo(a.x + 18, y); c.quadraticCurveTo(a.x + 34, y - 9, a.x + 52, y); c.stroke(); }
  }
  for (const p of PUENTES) {
    c.fillStyle = "#b9773f"; c.strokeStyle = TINTA; c.lineWidth = 4;
    for (let x = p.x; x < p.x + p.w - 5; x += 18) { c.fillRect(x, p.y + 6, 18, p.h - 12); c.strokeRect(x, p.y + 6, 18, p.h - 12); }
  }
  for (let i = 0; i < 260; i++) {
    const x = r() * MW, y = r() * MH, col = elegirFijo(["#fbf3dc", "#e8b33a", "#d96a50"], i);
    c.fillStyle = col; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + Math.cos(k * TAU / 5) * 4, y + Math.sin(k * TAU / 5) * 4, 2.5, 0, TAU); c.fill(); }
  }
}
function elegirFijo(a, i) { return a[i % a.length]; }

function arbol(a) {
  g.save(); g.translate(a.x, a.y); g.scale(a.e, a.e);
  elip(0, 4, 34, 11, "rgba(40,50,20,.3)", 0.1);
  caj(-8, -30, 16, 34, 4, "#7a5332", 3);
  circ(-24, -44, 24, "#5f8445", 3); circ(24, -46, 24, "#5f8445", 3); circ(0, -68, 31, "#6f9750", 3); circ(2, -40, 24, "#6f9750", 3);
  g.beginPath(); g.arc(-8, -76, 14, 3.3, 4.8); g.strokeStyle = "#a9c47a"; g.lineWidth = 5; g.stroke();
  g.restore();
}
function edificio(l) {
  const ok = abierto(l);
  g.save(); g.translate(l.x, l.y);
  elip(0, 4, 112, 22, "rgba(40,50,20,.3)", 0.1);
  caj(-90, -95, 180, 100, 5, CREMA, 5);
  g.beginPath(); g.moveTo(-108, -92); g.lineTo(-60, -158); g.lineTo(60, -158); g.lineTo(108, -92); g.closePath(); forma(l.color, 5);
  caj(-20, -55, 40, 60, 18, ok ? "#5a3826" : "#777", 4); circ(10, -24, 3, ORO, 1);
  for (const x of [-68, 38]) { caj(x, -66, 30, 32, 10, "#a8c9c4", 3); manguera(x + 15, -66, x + 15, -50, x + 15, -34, 2); }
  if (!ok) { caj(-13, -40, 26, 22, 4, ORO, 3); g.beginPath(); g.arc(0, -40, 9, Math.PI, 0); g.lineWidth = 4; g.strokeStyle = TINTA; g.stroke(); }
  if (cerca !== l) escribir(l.nombre, 0, -118, l.nombre.length > 14 ? 16 : 21, "#fff6dc");
  if (l.nivel !== undefined && prog.ganados.includes(l.nivel)) {
    manguera(70, -140, 70, -180, 70, -212, 5);
    g.beginPath(); g.moveTo(72, -212); g.lineTo(122, -198 + Math.sin(t * 6) * 4); g.lineTo(72, -182); g.closePath(); forma(ROJO, 3);
    escribir("✓", 88, -197, 18, CREMA, false);
  }
  g.restore();
}
function dibujarMapa() {
  const cx = limitar(heroe.x - W / 2, 0, MW - W), cy = limitar(heroe.y - H / 2 - 30, 0, MH - H);
  g.save(); g.translate(-Math.round(cx), -Math.round(cy));
  g.drawImage(suelo, 0, 0);
  const cosas = [
    ...ARBOLES.map(a => ({ y: a.y, x: a.x, d: () => arbol(a) })),
    ...LUGARES.map(l => ({ y: l.y, x: l.x, d: () => edificio(l) })),
    { y: heroe.y, x: heroe.x, d: () => {
      elip(heroe.x, heroe.y, 18, 6, "rgba(40,50,20,.35)", 0.1);
      g.save(); g.translate(heroe.x, heroe.y); g.scale(0.75, 0.75);
      dibujarChispa(0, 0, heroe.dir, heroe.anda ? heroe.paso : Math.PI / 2, false, false, false, false); g.restore();
    } }
  ].filter(c => c.x > cx - 180 && c.x < cx + W + 180 && c.y > cy - 60 && c.y < cy + H + 260).sort((a, b) => a.y - b.y);
  cosas.forEach(c => c.d());
  if (cerca) {
    const y = heroe.y - 108 + Math.sin(t * 6) * 3;
    caj(heroe.x - 17, y - 17, 34, 34, 7, TINTA, 3); escribir("Z", heroe.x, y + 1, 22, CREMA, false);
    const s = cerca.secreto !== undefined ? "¿Qué brilla aquí?" : (cerca.bonus ? "Trabajar en " + cerca.nombre.replace(" (bonus)", "") : cerca.nombre);
    escribir(s, heroe.x, y - 34, 20);
  }
  g.restore();
  caj(12, 12, 330, 44, 12, "#3a2b1f", 4);
  circ(38, 34, 13, ORO, 3);
  escribir(`${monedas()}   ·   Vida +${vidaExtra()}   ·   Jefes ${prog.ganados.length}/6`, 62, 35, 19, CREMA, false, "left");
  escribir("Camina con las flechas · Z para entrar · Shift corre · P menú", W / 2, H - 20, 16);
  if (avisoT > 0) { caj(W / 2 - 250, 72, 500, 44, 14, "#3a2b1f", 4); escribir(aviso, W / 2, 95, 20, ORO, false); }
}

/* ---------- trabajos bonus ---------- */
const ING = [
  { n: "Carne", tecla: "left", flecha: "←", color: "#7a4128" }, { n: "Queso", tecla: "up", flecha: "↑", color: "#f2c33b" },
  { n: "Lechuga", tecla: "right", flecha: "→", color: "#7fae4a" }, { n: "Tomate", tecla: "down", flecha: "↓", color: "#d1452f" }
];
let bono = null;
function nuevoPedido() { bono.pedido = Array.from({ length: 3 + Math.floor(Math.random() * 3) }, () => Math.floor(Math.random() * 4)); bono.hecho = 0; }
function empezarBonus(tipo) {
  pararCancion(false); posPista = 0;
  bono = { tipo, tiempo: 35, puntos: 0, meta: tipo === "mc" ? 6 : 18, x: W / 2, cosas: [], sig: 0, error: 0, listo: false };
  if (tipo === "mc") nuevoPedido();
  estado = "bonus"; reloj = 0; sel = 0;
}
function terminarBonus() {
  const b = bono; b.listo = true; reloj = 0; sel = 0;
  b.premio = b.puntos >= b.meta ? 2 : b.puntos >= b.meta / 2 ? 1 : 0;
  b.antes = vidaExtra();
  prog.pagos[b.tipo] = Math.max(prog.pagos[b.tipo] || 0, b.premio);
  prog.rec[b.tipo] = Math.max(prog.rec[b.tipo] || 0, b.puntos); salvar(); sfx.gana();
}
const BOT_ING = i => ({ x: 120 + i * 190, y: 440, w: 160, h: 70 });
function actualizarBonus(dt) {
  const b = bono;
  if (b.listo) return;
  if (pulsadas.pause) { irMapa(); return; }
  if (reloj < 1.5) return;
  b.tiempo -= dt; b.error -= dt;
  if (b.tipo === "mc") {
    let k = ING.findIndex(i => pulsadas[i.tecla]);
    if (clic) k = ING.findIndex((_, i) => { const r = BOT_ING(i); return clic.x > r.x && clic.x < r.x + r.w && clic.y > r.y && clic.y < r.y + r.h; });
    if (k >= 0 && b.error <= 0) {
      if (k === b.pedido[b.hecho]) { b.hecho++; sfx.salto(); if (b.hecho === b.pedido.length) { b.puntos++; sfx.parry(); nuevoPedido(); } }
      else { b.error = 0.6; b.hecho = 0; sfx.dano(); }
    }
  } else {
    b.x = limitar(b.x + ((teclas.right ? 1 : 0) - (teclas.left ? 1 : 0)) * 520 * dt, 90, W - 90);
    b.sig -= dt;
    if (b.sig <= 0) { b.sig = 0.6; b.cosas.push({ x: limitar(b.x + azar(-330, 330), 90, W - 90), y: 70, v: azar(230, 320), malo: Math.random() < 0.25, t: Math.floor(azar(0, 3)) }); }
    for (const c of b.cosas) {
      c.y += c.v * dt;
      if (!c.fin && c.y > 400 && c.y < 450 && Math.abs(c.x - b.x) < 75) {
        c.fin = true;
        if (c.malo) { b.puntos = Math.max(0, b.puntos - 2); b.error = 0.5; sfx.dano(); } else { b.puntos++; sfx.parry(); }
      }
    }
    b.cosas = b.cosas.filter(c => !c.fin && c.y < H);
  }
  if (b.tiempo <= 0) { b.tiempo = 0; terminarBonus(); }
}
function ingrediente(k, x, y, w) { caj(x - w / 2, y - 12, w, 22, 10, ING[k].color, 3); }
function dibujarBonus() {
  const b = bono, mc = b.tipo === "mc";
  g.fillStyle = mc ? "#8fbcb8" : "#c8b4d0"; g.fillRect(0, 0, W, H);
  g.fillStyle = "rgba(255,255,255,.18)"; for (let x = 0; x < W; x += 90) g.fillRect(x, 0, 45, H);
  escribir(mc ? "Turno en McDonald's" : "Turno en Santa Isabel", W / 2, 34, 30, ORO);
  escribir(`Tiempo ${Math.ceil(b.tiempo)}`, 30, 34, 22, CREMA, true, "left");
  escribir(`${mc ? "Pedidos" : "Productos"} ${b.puntos}/${b.meta}`, W - 30, 34, 22, CREMA, true, "right");
  if (mc) {
    caj(0, 390, W, 160, 0, "#8a6a48", 4);
    caj(60, 80, 250, 300, 14, CREMA); escribir("PEDIDO (de abajo arriba)", 185, 108, 17, TINTA, false);
    b.pedido.forEach((k, i) => {
      const y = 340 - i * 42; ingrediente(k, 170, y, 150);
      escribir(ING[k].flecha, 270, y, 26, i < b.hecho ? "#3f7a5a" : TINTA, false);
      if (i < b.hecho) escribir("✓", 80, y, 24, "#3f7a5a", false);
    });
    elip(620, 370, 170, 22, "#fbf3dc");
    caj(500, 335, 240, 32, 14, "#d9a05b");
    for (let i = 0; i < b.hecho; i++) ingrediente(b.pedido[i], 620, 322 - i * 24, 250);
    if (b.error > 0) escribir("¡Ese no era!", 620, 130, 40, ROJO);
    ING.forEach((n, i) => { const r = BOT_ING(i); caj(r.x, r.y, r.w, r.h, 16, n.color, 4); escribir(`${n.flecha} ${n.n}`, r.x + r.w / 2, r.y + 36, 24, "#fff6dc"); });
  } else {
    caj(0, 475, W, 70, 0, "#8a7a8f", 4);
    for (const c of b.cosas) {
      if (c.malo) { elip(c.x, c.y, 18, 23, "#8f9a3c", 3); ojos(c.x, c.y - 5, 5, true, 0); }
      else if (c.t === 0) { caj(c.x - 16, c.y - 24, 32, 46, 4, "#fbf3dc", 3); escribir("LECHE", c.x, c.y, 9, TINTA, false); }
      else if (c.t === 1) { elip(c.x, c.y, 26, 16, "#d9a05b", 3); manguera(c.x - 8, c.y - 8, c.x, c.y, c.x + 8, c.y + 8, 2); }
      else { circ(c.x, c.y, 19, "#d1452f", 3); manguera(c.x, c.y - 19, c.x + 2, c.y - 26, c.x + 8, c.y - 28, 4); }
    }
    g.save(); g.translate(b.x, 475); dibujarChispa(0, 0, 1, (teclas.left || teclas.right) ? t * 14 : Math.PI / 2, false, false, true, false); g.restore();
    g.beginPath(); g.moveTo(b.x - 75, 372); g.lineTo(b.x + 85, 372); g.lineTo(b.x + 60, 410); g.lineTo(b.x - 50, 410); g.closePath(); forma("rgba(195,204,208,.92)", 4);
    escribir("Atrapa con ← → . ¡No lo podrido!", W / 2, 515, 20);
    if (b.error > 0) escribir("¡Puaj! −2", b.x, 320, 30, ROJO);
  }
  if (reloj < 1.5 && !b.listo) escribir(mc ? "¡Arma las hamburguesas!" : "¡Llena el carro!", W / 2, 230, 48, ROJO);
  if (b.listo) {
    velo(0.75); escribir("¡Fin del turno!", W / 2, 130, 54, ORO);
    escribir(`Hiciste ${b.puntos} de ${b.meta}`, W / 2, 205, 26);
    escribir(b.premio ? `Pago: ${b.premio} moneda${b.premio > 1 ? "s" : ""}` : "Esta vez no hubo pago", W / 2, 260, 34, ROSA);
    escribir(vidaExtra() > b.antes ? "¡Ganaste +1 de vida!" : "Cada 3 monedas dan +1 de vida", W / 2, 310, 20);
    boton("Volver al mapa", W / 2 - 130, 390, 230, irMapa);
    boton("Otro turno", W / 2 + 130, 390, 200, () => empezarBonus(b.tipo));
  }
}

cargarNivel(0); estado = "titulo";
requestAnimationFrame(bucle);
