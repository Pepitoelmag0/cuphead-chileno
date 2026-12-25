"use strict";
/* Jefes nuevos: la Libreta de Notas (4° Medio), la PAES y la Universidad */
function crearExtra(tipo, x, vida) {
  return { tipo, x, y: SUELO, baseX: x, vida, max: vida, espera: 1.8, flash: 0, fase: 1, muerto: 0, atk: 0 };
}
function atacarExtra(j, dt) {
  j.x = j.baseX + Math.sin(tiempo * 1.2) * 18;
  j.espera -= dt;
  if (j.espera > 0) return;
  const lento = facil ? 1.25 : 1, v = facil ? 270 : 340;
  const a = j.atk++ % (j.fase === 2 ? 4 : 3);
  const caer = (s, n) => {
    const xs = [J.x, limitar(J.x + azar(160, 280), 60, 640), limitar(J.x - azar(160, 280), 60, 640)];
    xs.slice(0, n).forEach((x, i) => mala({ tipo: "sello", s, x: limitar(x, 50, 700), y: -40, r: 30, aviso: 0.75 + i * 0.3 }));
  };
  const rodar = lista => mala({ tipo: "palabra", s: elegir(lista), x: j.x - 90, y: SUELO - 22, vx: -(v + 20), r: 21 });
  const arco = (tipo, n, r) => { for (let i = 0; i < n; i++) mala({ tipo, x: j.x - 60, y: j.y - 210, vx: -azar(150, 450), vy: -azar(150, 420), g: 600, r, rosa: i === 1 }); };
  if (j.tipo === "libreta") {
    if (a === 0) { caer("1,0", j.fase === 2 ? 3 : 2); j.espera = 2.1; }
    else if (a === 1) { arco("tiza", 4, 12); j.espera = 2; }
    else if (a === 2) { rodar(["PRUEBA SORPRESA", "DISERTACIÓN", "TAREA", "ANOTACIÓN"]); j.espera = 1.8; }
    else { for (let i = 0; i < 3; i++) mala({ tipo: "avion", x: j.x - 70 + i * 90, y: [430, 300, 390][i], vx: -v, r: 14, rosa: i === 1 }); j.espera = 2.1; }
  } else if (j.tipo === "paes") {
    if (a === 0) { "ABCD".split("").forEach((s, i) => mala({ tipo: "burbuja", s, x: j.x - 80 + i * 60, y: 200 + i * 20, vx: -(v - 40), g: 700, r: 17, rebota: true, rosa: i === 2 })); j.espera = 2.6; }
    else if (a === 1) { mala({ tipo: "lapiz", x: j.x - 80, y: SUELO - 26, vx: -(v + 110), r: 17 }); mala({ tipo: "lapiz", x: j.x + 260, y: SUELO - 26, vx: -(v + 110), r: 17 }); j.espera = 2; }
    else if (a === 2) { caer("TIEMPO", j.fase === 2 ? 3 : 2); j.espera = 2.1; }
    else { rodar(["ENSAYO", "PUNTAJE", "M2"]); arco("tiza", 3, 12); j.espera = 2.1; }
  } else {
    if (a === 0) { arco("libro", 5, 18); j.espera = 2.1; }
    else if (a === 1) { for (let i = 0; i < 3; i++) mala({ tipo: "birrete", x: j.x - 80 + i * 130, y: 340, base: 340, vx: -(v - 30), r: 18, rosa: i === 2 }); j.espera = 2.4; }
    else if (a === 2) { rodar(["ARANCEL", "CAE", "CERTAMEN", "TESIS"]); j.espera = 1.7; }
    else { caer("REPROBADO", 3); j.espera = 2.3; }
  }
  j.espera *= lento;
  tono(220, 0.12, "square", 0.05, 0, 440);
}
function dibujarExtra(j) {
  const enojo = j.fase === 2, b = Math.sin(t * 5) * 6, f = j.flash > 0;
  g.save(); g.translate(j.x, j.y);
  if (j.muerto) { g.rotate(Math.min(1.45, j.muerto) * 0.9); g.globalAlpha = Math.max(0, 2 - j.muerto); }
  manguera(-35, -50, -55, -25, -40, -6, 10); manguera(35, -50, 55, -25, 40, -6, 10);
  elip(-48, -6, 22, 10, "#5a3826"); elip(48, -6, 22, 10, "#5a3826");
  manguera(-72, -150, -125, -140 + b * 4, -112, -95 + b * 3, 9); guante(-112, -95 + b * 3, 15);
  manguera(72, -150, 118, -190 - b * 3, 102, -218 - b * 3, 9); guante(102, -218 - b * 3, 15);
  g.translate(0, b);
  if (j.tipo === "libreta") {
    caj(-78, -275, 156, 235, 14, f ? "#fff" : enojo ? "#a93f33" : "#3f7a5a", 5);
    for (let i = 0; i < 8; i++) caj(-90, -262 + i * 28, 24, 9, 4, "#c3ccd0", 3);
    caj(-46, -262, 108, 46, 6, CREMA, 3); escribir("NOTAS", 8, -248, 18, TINTA, false); escribir("4° MEDIO", 8, -229, 15, ROJO, false);
    ojos(8, -172, 17, enojo);
    boca(8, -128, enojo);
    escribir("Promedio: 3,9", 8, -68, 16, CREMA);
  } else if (j.tipo === "paes") {
    caj(-80, -285, 160, 245, 6, f ? "#fff" : enojo ? "#f2c3ae" : "#f7f3ea", 5);
    escribir("P A E S", 0, -262, 26, "#6a3f8f", false);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) circ(-36 + c * 24, -103 + r * 17, 6, (r * 3 + c) % 4 ? "#fff" : TINTA, 2);
    for (let r = 0; r < 4; r++) escribir(String(r + 1), -60, -103 + r * 17, 12, TINTA, false);
    ojos(0, -195, 17, enojo); boca(0, -148, enojo);
    g.save(); g.translate(104, -225 - b * 3); g.rotate(0.35);
    caj(-11, -70, 22, 100, 3, ORO, 4); caj(-11, -88, 22, 18, 5, ROSA, 4);
    g.beginPath(); g.moveTo(-11, 30); g.lineTo(0, 58); g.lineTo(11, 30); g.closePath(); forma("#e9b98f", 4); g.restore();
  } else {
    const muro = f ? "#fff" : enojo ? "#c98a7c" : "#d9cbb0";
    caj(-90, -215, 180, 175, 4, muro, 5);
    g.beginPath(); g.moveTo(-104, -215); g.lineTo(0, -285); g.lineTo(104, -215); g.closePath(); forma(muro, 5);
    for (const x of [-80, 62]) caj(x, -205, 18, 156, 8, "#efe6d2", 3);
    caj(-102, -50, 204, 16, 3, "#a89a7e", 4);
    ojos(0, -170, 17, enojo); boca(0, -122, enojo);
    escribir("U", 0, -235, 30, "#2c3f6b", false);
    g.beginPath(); g.moveTo(-64, -298); g.lineTo(0, -325); g.lineTo(64, -298); g.lineTo(0, -275); g.closePath(); forma("#2a2433", 4);
    manguera(30, -298, 62, -290, 62, -258, 3); circ(62, -254, 7, ORO, 2);
  }
  g.restore();
}
function boca(x, y, enojo) {
  g.beginPath(); g.moveTo(x - 34, y); g.quadraticCurveTo(x, enojo ? y - 22 : y + 40, x + 34, y);
  g.quadraticCurveTo(x, enojo ? y + 8 : y + 4, x - 34, y); forma("#6e1f16", 4);
}
