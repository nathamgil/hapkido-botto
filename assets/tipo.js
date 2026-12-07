/* Tipografia na rolagem (logo depois da abertura).
   Cada linha desliza na horizontal conforme a rolagem (sentidos alternados)
   e o contorno vai sendo "pintado" de tinta, da esquerda pra direita, quando a linha sobe pela tela.
   Só transform; o laço de animação roda apenas com a faixa visível. */
(function () {
  const sec = document.getElementById('tipo');
  if (!sec) return;
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const linhas = [...sec.querySelectorAll('.tl')].map(el => ({ el, dir: +el.dataset.dir || -1, html: el.innerHTML }));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  function montar() {
    const vw = innerWidth;
    linhas.forEach(l => {
      // mede uma cópia e repete o bastante pra nunca aparecer buraco
      l.el.innerHTML = `<span class="tl-mov"><span class="tl-contorno">${l.html}</span></span>`;
      const c = l.el.querySelector('.tl-contorno').getBoundingClientRect().width || vw;
      l.D = vw * .55 + 260;                       // quanto a linha anda na passagem inteira
      l.base = c * .12;
      const n = reduz ? 2 : Math.ceil((l.base + l.D + vw) / c) + 1;
      const u = l.html.repeat(n);
      l.el.innerHTML = `<span class="tl-mov"><span class="tl-contorno">${u}</span><span class="tl-cheio"><span>${u}</span></span></span>`;
      l.mov = l.el.firstChild; l.cheio = l.mov.lastChild; l.tinta = l.cheio.firstChild;
      l.W = l.mov.getBoundingClientRect().width;
      l.meio = l.el.offsetTop + l.el.offsetHeight / 2;   // relativo à seção
    });
    larg = vw;
  }

  let larg = 0, alvo = 0, atual = -1, rodando = false, visivel = false;

  function progresso() {
    const r = sec.getBoundingClientRect(), vh = innerHeight;
    return clamp((vh - r.top) / (vh + r.height));
  }

  function render(p) {
    const vw = innerWidth, vh = innerHeight, topo = sec.getBoundingClientRect().top;
    linhas.forEach(l => {
      const T = l.dir < 0 ? -l.base - p * l.D : -l.base - l.D + p * l.D;
      l.mov.style.transform = `translate3d(${T.toFixed(1)}px,0,0)`;
      // preenchimento: começa quando o meio da linha passa de 92% da altura da tela, completa em 42%
      const f = clamp((vh * .92 - topo - l.meio) / (vh * .5));
      const e = clamp(f * (vw + 40) - T, 0, l.W);  // borda da tinta, em coordenadas da linha
      l.cheio.style.transform = `translate3d(${(e - l.W).toFixed(1)}px,0,0)`;
      l.tinta.style.transform = `translate3d(${(l.W - e).toFixed(1)}px,0,0)`;
    });
  }

  function loop() {
    atual = atual < 0 ? alvo : atual + (alvo - atual) * .14;
    render(atual);
    if (visivel && Math.abs(alvo - atual) > .0003) requestAnimationFrame(loop); else rodando = false;
  }
  function aoRolar() {
    if (!visivel) return;
    alvo = progresso();
    if (!rodando) { rodando = true; requestAnimationFrame(loop); }
  }

  function iniciar() {
    montar();
    if (reduz) return;                 // movimento reduzido: tudo cheio e parado (CSS)
    sec.classList.add('viva');
    atual = -1; alvo = progresso(); render(alvo);
    new IntersectionObserver(es => {
      visivel = es[0].isIntersecting;
      if (visivel) aoRolar();
    }, { rootMargin: '120px 0px' }).observe(sec);
    addEventListener('scroll', aoRolar, { passive: true });
    let t;
    addEventListener('resize', () => {
      clearTimeout(t);
      t = setTimeout(() => {
        if (innerWidth === larg) { aoRolar(); return; }   // barra do navegador no celular: só altura mudou
        montar(); atual = -1; alvo = progresso(); render(alvo);
      }, 150);
    });
  }

  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(iniciar);
})();
