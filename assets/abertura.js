/* =====================================================================
   Abertura: dois lutadores em traço de pincel. Um gira, acerta o chute
   giratório, o outro recua, os dois se cumprimentam e o nome é carimbado.
   Esqueleto 2D (cinemática direta): cada pose é um conjunto de ângulos,
   interpolados quadro a quadro. Só SVG + requestAnimationFrame.
   ===================================================================== */
(function () {
  var sec = document.getElementById('abertura'); if (!sec) return;
  var svg = sec.querySelector('svg.ab-palco'), NS = 'http://www.w3.org/2000/svg';
  var reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;

  var L = { torso: 60, pesc: 7, cab: 13, ua: 30, fa: 28, th: 50, sh: 50 };
  var rad = Math.PI / 180;
  var v = function (a, len) { return [Math.sin(a * rad) * len, Math.cos(a * rad) * len]; };

  /* ---- poses (no referencial de quem olha para a direita) ----
     t: inclinação do tronco (+ = pra frente) · h: cabeça
     a1/b1: braço da frente (ombro, cotovelo) · a2/b2: braço de trás
     c1/d1: perna da frente (coxa, canela) · c2/d2: perna de trás
     ângulo 0 = pra baixo, 90 = pra frente, 180 = pra cima, -90 = pra trás */
  var G = { y: 249, t: 6, h: 4, a1: 62, b1: 158, a2: 28, b2: 148, c1: 20, d1: 6, c2: -22, d2: -8 };
  function P(o) { var p = {}; for (var k in G) p[k] = G[k]; for (k in o) p[k] = o[k]; return p; }

  var A = [ // quem chuta (começa olhando pra direita)
    [0.00, P({ x: 205, s: 1 })],
    [0.35, P({ x: 208, s: 1, y: 253 })],
    [0.70, P({ x: 214, s: 1 })],
    [0.95, P({ x: 222, s: 1, y: 253, c1: 26, c2: -16 })],
    [1.18, P({ x: 236, s: 0.05, t: -2, a1: 20, b1: 120, a2: -10, b2: 110, c1: 8, d1: 2, c2: -10, d2: -6 })],
    [1.38, P({ x: 248, s: -1, y: 246, t: 34, h: 20, a1: 110, b1: 140, a2: -40, b2: -10, c1: 6, d1: 0, c2: -100, d2: -40 })],
    [1.55, P({ x: 252, s: -1, y: 240, t: 52, h: 30, a1: 130, b1: 150, a2: -55, b2: -20, c1: 4, d1: -2, c2: -136, d2: -138 }), 'saida'],
    [1.78, P({ x: 252, s: -1, y: 240, t: 50, h: 30, a1: 128, b1: 150, a2: -55, b2: -20, c1: 4, d1: -2, c2: -134, d2: -136 })],
    [2.10, P({ x: 244, s: 0.05, y: 247, t: 8, a1: 30, b1: 120, a2: 0, b2: 100, c1: 10, d1: 2, c2: -30, d2: -20 })],
    [2.40, P({ x: 232, s: 1 })],
    [2.95, P({ x: 232, s: 1 })],
    [3.40, P({ x: 232, s: 1, y: 252, t: 42, h: 30, a1: 4, b1: 6, a2: 2, b2: 4, c1: 2, d1: 0, c2: -2, d2: 0 })],
    [3.95, P({ x: 232, s: 1, y: 252, t: 42, h: 30, a1: 4, b1: 6, a2: 2, b2: 4, c1: 2, d1: 0, c2: -2, d2: 0 })],
    [4.35, P({ x: 232, s: 1, y: 247, t: 0, h: 0, a1: 4, b1: 6, a2: 2, b2: 4, c1: 6, d1: 0, c2: -6, d2: 0 })]
  ];
  var B = [ // quem recebe (olha pra esquerda)
    [0.00, P({ x: 355, s: -1 })],
    [0.35, P({ x: 355, s: -1, y: 253 })],
    [0.70, P({ x: 352, s: -1 })],
    [1.05, P({ x: 350, s: -1, y: 253 })],
    [1.55, P({ x: 348, s: -1 })],
    [1.70, P({ x: 360, s: -1, y: 246, t: -26, h: -34, a1: 150, b1: 200, a2: 120, b2: 170, c1: 30, d1: 10, c2: -14, d2: -4 }), 'saida'],
    [2.00, P({ x: 384, s: -1, y: 250, t: -18, h: -16, a1: 110, b1: 170, a2: 70, b2: 150, c1: 34, d1: 16, c2: -30, d2: -14 })],
    [2.45, P({ x: 392, s: -1 })],
    [2.95, P({ x: 392, s: -1 })],
    [3.40, P({ x: 392, s: -1, y: 252, t: 42, h: 30, a1: 4, b1: 6, a2: 2, b2: 4, c1: 2, d1: 0, c2: -2, d2: 0 })],
    [3.95, P({ x: 392, s: -1, y: 252, t: 42, h: 30, a1: 4, b1: 6, a2: 2, b2: 4, c1: 2, d1: 0, c2: -2, d2: 0 })],
    [4.35, P({ x: 392, s: -1, y: 247, t: 0, h: 0, a1: 4, b1: 6, a2: 2, b2: 4, c1: 6, d1: 0, c2: -6, d2: 0 })]
  ];
  var IMPACTO = 1.6, FIM = 4.5;

  var suave = function (u) { return u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; };
  var saida = function (u) { return 1 - Math.pow(1 - u, 3); };
  function poseEm(lista, t) {
    if (t <= lista[0][0]) return lista[0][1];
    for (var i = 1; i < lista.length; i++) {
      if (t <= lista[i][0]) {
        var a = lista[i - 1], b = lista[i], u = (t - a[0]) / (b[0] - a[0]);
        u = (b[2] === 'saida' ? saida : suave)(u);
        var p = {}; for (var k in b[1]) p[k] = a[1][k] + (b[1][k] - a[1][k]) * u; return p;
      }
    }
    return lista[lista.length - 1][1];
  }

  /* ---- desenho ---- */
  function el(n, at, pai) { var e = document.createElementNS(NS, n); for (var k in at) e.setAttribute(k, at[k]); (pai || svg).appendChild(e); return e; }
  function lutador(cor, tras, faixa) {
    var g = el('g', { filter: 'url(#pincel)' }, svg.querySelector('.ab-lutadores'));
    var lin = function (w, c) { return el('path', { stroke: c, 'stroke-width': w, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g); };
    var f = { sombra: el('ellipse', { rx: 38, ry: 5, fill: '#141210', opacity: .16 }, g) };
    f.a2 = lin(15, tras); f.m2 = el('circle', { r: 7.5, fill: tras }, g);
    f.p2 = lin(20, tras); f.pe2 = lin(9, tras);
    f.jaq = el('path', { fill: cor }, g);
    f.gola = lin(2.2, '#F4EFE4'); f.gola.setAttribute('opacity', '.55');
    f.cab = el('circle', { r: L.cab, fill: cor }, g);
    f.p1 = lin(21, cor); f.pe1 = lin(9.5, cor);
    f.faixa = lin(6, faixa); f.pontas = lin(4.5, faixa);
    f.a1 = lin(16, cor); f.m1 = el('circle', { r: 8, fill: cor }, g);
    return f;
  }
  function desenhar(f, p) {
    var s = p.s, hx = p.x, hy = p.y, X = function (dx) { return hx + s * dx; };
    var ux = Math.sin(p.t * rad), uy = -Math.cos(p.t * rad);       // eixo do tronco (pra cima)
    var nx = -uy, ny = ux;                                          // perpendicular (pra frente)
    var sx = ux * L.torso, sy = hy + uy * L.torso;
    var pt = function (ax, ay) { return X(ax) + ' ' + ay; };
    // jaqueta do dobok: mais larga no ombro, desce abaixo da faixa
    var w1 = 13, w2 = 16, desce = 12;
    f.jaq.setAttribute('d', 'M' + pt(-ux * desce - nx * w1, hy - uy * desce - ny * w1) + 'L' + pt(-ux * desce + nx * w1, hy - uy * desce + ny * w1) +
      'L' + pt(sx + nx * w2, sy + ny * w2) + 'Q' + pt(sx + ux * 8, sy + uy * 8) + ' ' + pt(sx - nx * w2, sy - ny * w2) + 'Z');
    f.gola.setAttribute('d', 'M' + pt(sx + nx * 6, sy + ny * 6) + 'L' + pt(ux * 6 + nx * 3, hy + uy * 6 + ny * 3));
    var nv = [Math.sin((p.t + p.h) * rad) * (L.pesc + L.cab), -Math.cos((p.t + p.h) * rad) * (L.pesc + L.cab)];
    f.cab.setAttribute('cx', X(sx + nv[0])); f.cab.setAttribute('cy', sy + nv[1]);
    function membro(path, ponta, a, b, l1, l2, ox, oy, pe) {
      var j = v(a, l1), m = v(b, l2), ex = ox + j[0] + m[0], ey = oy + j[1] + m[1];
      path.setAttribute('d', 'M' + pt(ox, oy) + 'L' + pt(ox + j[0], oy + j[1]) + 'L' + pt(ex, ey));
      if (pe) { var d = v(b + 90, 15); ponta.setAttribute('d', 'M' + pt(ex - d[0] * .25, ey - d[1] * .25) + 'L' + pt(ex + d[0], ey + d[1])); }
      else { ponta.setAttribute('cx', X(ex)); ponta.setAttribute('cy', ey); }
    }
    membro(f.a1, f.m1, p.a1, p.b1, L.ua, L.fa, sx - ux * 6, sy - uy * 6);
    membro(f.a2, f.m2, p.a2, p.b2, L.ua, L.fa, sx - ux * 6 - nx * 3, sy - uy * 6 - ny * 3);
    membro(f.p1, f.pe1, p.c1, p.d1, L.th, L.sh, 0, hy, true);
    membro(f.p2, f.pe2, p.c2, p.d2, L.th, L.sh, 0, hy, true);
    // faixa: volta na cintura + duas pontas que caem
    var by = hy + uy * 5, bx = ux * 5;
    f.faixa.setAttribute('d', 'M' + pt(bx - nx * 13, by - ny * 13) + 'L' + pt(bx + nx * 14, by + ny * 14));
    var kx = bx + nx * 9, ky = by + ny * 9, q1 = v(12 + p.t * .5, 17), q2 = v(-8 + p.t * .5, 15);
    f.pontas.setAttribute('d', 'M' + pt(kx, ky) + 'l' + (s * q1[0]) + ' ' + q1[1] + 'M' + pt(kx, ky) + 'l' + (s * q2[0]) + ' ' + q2[1]);
    f.sombra.setAttribute('cx', hx); f.sombra.setAttribute('cy', 344);
  }

  var fa = lutador('#141210', '#4F473F', '#C9A24A'), fb = lutador('#2B2622', '#615850', '#B3231A');
  var rastro = svg.querySelector('.ab-rastro'), respingo = svg.querySelector('.ab-respingo');
  var gotas = [].slice.call(respingo.children);

  var t0 = null, rodando = false, fimMostrado = false;
  function quadro(agora) {
    if (t0 === null) t0 = agora;
    var t = (agora - t0) / 1000;
    pintar(t);
    if (t < FIM) requestAnimationFrame(quadro); else { rodando = false; sec.classList.add('acabou'); }
  }
  function pintar(t) {
    desenhar(fa, poseEm(A, t)); desenhar(fb, poseEm(B, t));
    // rastro do chute: arco que aparece e some
    var r = t < 1.3 ? 0 : t < 1.6 ? (t - 1.3) / .3 : t < 2.1 ? 1 - (t - 1.6) / .5 : 0;
    rastro.style.opacity = r.toFixed(3); rastro.style.strokeDashoffset = String(260 - Math.min(1, (t - 1.3) / .3) * 260);
    // impacto
    var k = t - IMPACTO;
    if (k > 0 && k < 1.2) {
      gotas.forEach(function (c, i) { var e = Math.min(1, k / (.18 + i * .03)); c.setAttribute('transform', 'translate(' + (c.dataset.dx * saida(e)).toFixed(1) + ' ' + (c.dataset.dy * saida(e)).toFixed(1) + ') scale(' + (.2 + .8 * saida(e)).toFixed(3) + ')'); });
      respingo.style.opacity = k < .7 ? 1 : (1 - (k - .7) / .5).toFixed(3);
      sec.style.setProperty('--tremor', k < .25 ? ((Math.random() - .5) * 8 * (1 - k / .25)).toFixed(1) + 'px' : '0px');
      sec.classList.toggle('flash', k < .09);
    } else { respingo.style.opacity = k >= 1.2 ? 0 : 0; sec.style.setProperty('--tremor', '0px'); sec.classList.remove('flash'); }
    if (t > 3.1 && !fimMostrado) { fimMostrado = true; sec.classList.add('revelado'); }
  }
  window.HBAbertura = { pintar: pintar };
  function tocar() {
    if (rodando) return;
    t0 = null; fimMostrado = false; rodando = true;
    sec.classList.remove('revelado', 'acabou');
    requestAnimationFrame(quadro);
  }
  function final() {
    desenhar(fa, A[A.length - 1][1]); desenhar(fb, B[B.length - 1][1]);
    respingo.style.opacity = 0; rastro.style.opacity = 0;
    sec.classList.add('revelado', 'acabou');
  }

  // gotas do respingo: direções fixas pra não "pular" entre recargas
  gotas.forEach(function (c, i) { var ang = (i * 47 + 20) * rad, d = 18 + (i % 4) * 14; c.dataset.dx = Math.cos(ang) * d; c.dataset.dy = Math.sin(ang) * d * .8; });

  sec.querySelector('.ab-pular').addEventListener('click', function () { t0 = -1e9; final(); });
  sec.querySelector('.ab-repetir').addEventListener('click', tocar);

  if (reduz) final();
  else (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () { setTimeout(tocar, 250); });
  desenhar(fa, A[0][1]); desenhar(fb, B[0][1]);
})();
