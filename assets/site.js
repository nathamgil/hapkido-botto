/* =====================================================================
   Hapkido Botto — site público (index.html e graduados.html)
   ===================================================================== */
(function () {
  var T = window.HB, U = BD.U, $ = function (s) { return document.querySelector(s); };
  var esc = U.esc;

  function toast(msg) {
    var t = $('#toast'); if (!t) return;
    t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('on'); }, 3200);
  }

  /* ---------- menu ---------- */
  var mb = $('#menu-btn'), menu = $('#menu');
  if (mb) {
    mb.addEventListener('click', function () { var a = menu.classList.toggle('aberto'); mb.setAttribute('aria-expanded', a); });
    menu.addEventListener('click', function (e) { if (e.target.tagName === 'A') { menu.classList.remove('aberto'); mb.setAttribute('aria-expanded', false); } });
  }

  /* ---------- endereço / WhatsApp ---------- */
  var cfg = {};
  BD.config().then(function (c) {
    cfg = Object.assign({ whatsapp: T.whatsapp, whatsappVisivel: T.whatsappVisivel }, c || {});
    if ($('#end')) $('#end').innerHTML = esc(T.endereco.linha1) + '<br>' + esc(T.endereco.linha2) + '<small>Endereço a confirmar com a academia</small>';
    if ($('#mapa')) $('#mapa').src = T.endereco.embed;
    if (cfg.whatsapp && $('#rede-wa')) { var w = $('#rede-wa'); w.hidden = false; w.href = U.wa(cfg.whatsapp); w.textContent = 'WhatsApp ' + (cfg.whatsappVisivel || ''); }
    if (cfg.whatsapp && $('#social-wa')) $('#social-wa').href = U.wa(cfg.whatsapp, 'Olá! Quero saber como apoiar o projeto social da Hapkido Botto.');
  });

  /* ---------- horários ---------- */
  var turmas = [];
  BD.listar('turmas').then(function (lista) {
    turmas = lista.sort(function (a, b) { return (a.ordem || 0) - (b.ordem || 0); });
    desenharGrade(); preencherTurmas();
  });
  function desenharGrade() {
    var g = $('#grade'); if (!g) return;
    var hoje = T.dias[(new Date().getDay() + 6) % 7];
    var html = T.dias.map(function (dia) {
      var aulas = turmas.filter(function (t) { return (t.dias || []).indexOf(dia) >= 0; });
      return '<div class="grade-dia' + (dia === hoje ? ' hoje' : '') + (aulas.length ? '' : ' sem-aula') + '"><b>' + dia + '</b>' +
        (aulas.length ? aulas.map(function (t) {
          return '<div class="aula' + (t.modalidade === 'Senshi Kickboxing' ? ' senshi' : '') + '"><strong>' + esc(t.nome) + '</strong><span>' + esc(t.hora || 'Horário a confirmar') + (t.publico ? ' · ' + esc(t.publico) : '') + '</span></div>';
        }).join('') : '<span class="grade-vazio" aria-label="sem aula">·</span>') + '</div>';
    }).join('');
    var semDia = turmas.filter(function (t) { return !(t.dias || []).length; });
    if (semDia.length) html += '<div class="grade-confirmar"><span class="mono">Dias a confirmar</span>' + semDia.map(function (t) { return '<span class="aula"><strong>' + esc(t.nome) + '</strong><span>' + esc(t.publico || t.modalidade) + '</span></span>'; }).join('') + '</div>';
    g.innerHTML = html;
  }

  /* ---------- formulário de aula experimental ---------- */
  function modEscolhida() { var r = document.querySelector('input[name=mod]:checked'); return r ? r.value : ''; }
  function preencherTurmas() {
    var s = $('#f-turma'); if (!s) return;
    var m = modEscolhida();
    var lista = turmas.filter(function (t) { return m === 'Ainda não sei' || t.modalidade === m; });
    s.innerHTML = '<option value="">A academia indica a melhor turma</option>' + lista.map(function (t) {
      return '<option value="' + esc(t.id) + '">' + esc(t.nome) + ((t.dias || []).length ? ' · ' + t.dias.map(function (d) { return d.slice(0, 3); }).join(', ') : '') + '</option>';
    }).join('');
  }
  var form = $('#form-aula');
  if (form) {
    $('#f-mod').addEventListener('change', preencherTurmas);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = $('#f-enviar'), nota = $('#f-nota');
      var p = { nome: $('#f-nome').value.trim(), idade: $('#f-idade').value.trim(), fone: $('#f-fone').value.trim(),
        modalidade: modEscolhida(), turma: $('#f-turma').value || null, inclusao: $('#f-inc').checked, obs: $('#f-obs').value.trim() };
      if (!p.nome) { $('#f-nome').focus(); return; }
      btn.disabled = true; btn.textContent = 'Enviando…';
      BD.pedido(p).then(function () {
        var turma = turmas.find(function (t) { return t.id === p.turma; });
        nota.className = 'nota ok';
        if (cfg.whatsapp) {
          var txt = 'Olá! Quero agendar uma aula experimental.\nNome: ' + p.nome + (p.idade ? '\nIdade: ' + p.idade : '') + '\nModalidade: ' + p.modalidade +
            (turma ? '\nTurma: ' + turma.nome : '') + (p.inclusao ? '\nTem TDAH/TEA ou necessidade específica.' : '') + (p.obs ? '\n' + p.obs : '');
          window.open(U.wa(cfg.whatsapp, txt), '_blank');
          nota.textContent = 'Pedido registrado. Abrimos o WhatsApp da academia para você confirmar.';
        } else {
          nota.textContent = 'Pedido recebido! A academia vai te chamar' + (p.fone ? ' no ' + p.fone : '') + ' para confirmar o horário.';
        }
        form.reset(); preencherTurmas();
      }).catch(function (err) { nota.className = 'nota'; nota.textContent = 'Não consegui enviar: ' + err.message; })
        .then(function () { btn.disabled = false; btn.textContent = 'Pedir minha aula experimental'; });
    });
  }

  /* ---------- faixas, honra e mural ---------- */
  var alunos = [];
  BD.mural().then(function (lista) {
    alunos = lista;
    desenharTrilha(); desenharHall(); desenharMural();
  });

  function desenharTrilha() {
    var t = $('#trilha'); if (!t) return;
    t.innerHTML = T.faixas.map(function (f, i) {
      var n = alunos.filter(function (a) { return a.faixa === f.id; }).length;
      return '<li><span class="num">' + String(i + 1).padStart(2, '0') + '</span>' + U.faixaSVG(f.id, 0, 120) +
        '<b>' + f.nome + '</b><small>' + (f.id === 'branca' ? 'o começo de todos' : n + (n === 1 ? ' graduado' : ' graduados')) + '</small></li>';
    }).join('');
  }

  function cartaoHonra(a, grande) {
    var foto = a.foto ? '<img src="' + esc(a.foto) + '" alt="' + esc(a.nome) + '" loading="lazy">' : '<span class="ini">' + U.iniciais(a.nome) + '</span>';
    return '<button class="honra' + (grande ? ' mestre-card' : '') + '" data-id="' + esc(a.id) + '">' +
      '<div class="honra-foto">' + foto + '</div><div><span class="dan">' + U.grau(a) + ' · ' + esc(a.modalidade) + '</span>' +
      '<h3>' + esc(a.nome) + '</h3><p>' + esc(a.titulo || (a.desde ? 'Faixa preta desde ' + U.mesAno(a.desde) : 'Faixa preta Hapkido Botto')) + '</p>' +
      (grande && a.bio ? '<p style="margin-top:.6rem">' + esc(a.bio) + '</p>' : '') + '</div></button>';
  }
  function pretas() {
    return alunos.filter(function (a) { return a.faixa === 'preta'; })
      .sort(function (a, b) { return (a.ordem == null ? 99 : a.ordem) - (b.ordem == null ? 99 : b.ordem) || (b.grau || 0) - (a.grau || 0); });
  }
  function desenharHall() {
    var h = $('#hall'), todos = $('#hall-todos'), lista = pretas();
    var cont = $('#contagem-preta'); if (cont) cont.textContent = lista.length + (lista.length === 1 ? ' faixa preta' : ' faixas pretas') + ' formados no tatame da Federação. Anos de suor, disciplina e exame.';
    if (h) h.innerHTML = lista.slice(0, 5).map(function (a, i) { return cartaoHonra(a, i === 0); }).join('') || '<p class="carregando">Em breve.</p>';
    if (todos) todos.innerHTML = lista.map(function (a, i) { return cartaoHonra(a, i === 0); }).join('');
  }

  var filtro = 'todas';
  function desenharMural() {
    var abas = $('#abas'), lista = $('#mural-lista'); if (!lista) return;
    var cores = T.faixas.filter(function (f) { return f.id !== 'branca' && f.id !== 'preta'; });
    abas.innerHTML = '<button role="tab" data-f="todas" aria-selected="' + (filtro === 'todas') + '">Todas</button>' + cores.map(function (f) {
      return '<button role="tab" data-f="' + f.id + '" aria-selected="' + (filtro === f.id) + '"><i style="background:' + f.cor + '"></i>' + f.nome + '</button>';
    }).join('');
    var busca = ($('#busca').value || '').trim().toLowerCase();
    var html = cores.slice().reverse().filter(function (f) { return filtro === 'todas' || filtro === f.id; }).map(function (f) {
      var dela = alunos.filter(function (a) { return a.faixa === f.id && (!busca || a.nome.toLowerCase().indexOf(busca) >= 0); });
      if (!dela.length) return '';
      return '<section class="mural-faixa"><header>' + U.faixaSVG(f.id, 0, 90) + '<h3>Faixa ' + f.nome.toLowerCase() + '</h3><span class="mono">' + dela.length + '</span></header><div class="mural-grade">' +
        dela.map(function (a) {
          return '<button class="graduado" data-id="' + esc(a.id) + '"><span class="avatar" style="width:52px;height:52px">' + (a.foto ? '<img src="' + esc(a.foto) + '" alt="">' : U.iniciais(a.nome)) + '</span>' +
            '<span><b>' + esc(a.nome) + '</b><small>' + esc(a.modalidade) + (a.desde ? ' · desde ' + U.mesAno(a.desde) : '') + (U.grau(a) ? ' · ' + U.grau(a) : '') + '</small></span></button>';
        }).join('') + '</div></section>';
    }).join('');
    lista.innerHTML = html || '<p class="carregando">Ninguém encontrado com esse nome.</p>';
  }
  document.addEventListener('click', function (e) {
    var aba = e.target.closest('#abas button'); if (aba) { filtro = aba.dataset.f; desenharMural(); return; }
    var card = e.target.closest('.honra, .graduado'); if (card) abrirFicha(card.dataset.id);
  });
  if ($('#busca')) $('#busca').addEventListener('input', desenharMural);

  function abrirFicha(id) {
    var a = alunos.find(function (x) { return x.id === id; }), f = $('#ficha'); if (!a || !f) return;
    var fx = U.faixa(a.faixa);
    f.innerHTML = '<div class="ficha-caixa"><button class="ficha-fechar" aria-label="Fechar">×</button><div class="honra-foto" style="background:' + (a.faixa === 'preta' ? '#2A2622' : 'var(--papel-3)') + '">' +
      (a.foto ? '<img src="' + esc(a.foto) + '" alt="">' : '<span class="ini" style="color:' + (a.faixa === 'preta' ? 'var(--ouro-claro)' : 'var(--tinta-3)') + '">' + U.iniciais(a.nome) + '</span>') + '</div>' +
      '<div class="ficha-txt">' + U.faixaSVG(a.faixa, a.faixa === 'preta' ? a.grau : a.grau, 120) + '<h3>' + esc(a.nome) + '</h3>' +
      '<p class="mono" style="color:var(--cinabre)">Faixa ' + fx.nome.toLowerCase() + (U.grau(a) ? ' · ' + U.grau(a) : '') + '</p>' +
      '<p>' + esc(a.modalidade) + (a.desde ? ' · nesta faixa desde ' + U.mesAno(a.desde) : '') + '</p>' + (a.titulo ? '<p><b>' + esc(a.titulo) + '</b></p>' : '') + (a.bio ? '<p>' + esc(a.bio) + '</p>' : '') + '</div></div>';
    f.hidden = false;
    f.querySelector('.ficha-fechar').focus();
  }
  var ficha = $('#ficha');
  if (ficha) ficha.addEventListener('click', function (e) { if (e.target === ficha || e.target.closest('.ficha-fechar')) ficha.hidden = true; });

  /* ---------- depoimentos ---------- */
  if ($('#depos')) BD.listar('depoimentos').then(function (d) {
    if (!d.length) return;
    $('#depoimentos').hidden = false;
    $('#depos').innerHTML = d.map(function (x) { return '<blockquote class="depo"><p>“' + esc(x.texto) + '”</p><cite>' + esc(x.nome) + '<small>' + esc(x.papel || '') + '</small></cite></blockquote>'; }).join('');
  });

  /* ---------- galeria + lightbox ---------- */
  var fotos = [], atual = 0;
  if ($('#galeria-lista')) BD.listar('galeria').then(function (g) {
    fotos = g.sort(function (a, b) { return (a.ordem || 0) - (b.ordem || 0); });
    $('#galeria-lista').innerHTML = fotos.map(function (f, i) {
      return '<button data-i="' + i + '" aria-label="Ampliar: ' + esc(f.legenda || 'foto') + '"><img src="' + esc(f.src) + '" alt="' + esc(f.legenda || '') + '" loading="lazy"><span>' + esc(f.legenda || '') + '</span></button>';
    }).join('');
  });
  function mostrar(i) { atual = (i + fotos.length) % fotos.length; $('#lb-img').src = fotos[atual].src; $('#lb-img').alt = fotos[atual].legenda || ''; $('#lb-leg').textContent = fotos[atual].legenda || ''; }
  if ($('#galeria-lista')) {
    $('#galeria-lista').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; mostrar(+b.dataset.i); $('#lightbox').hidden = false; $('#lb-fechar').focus(); });
    $('#lb-fechar').onclick = function () { $('#lightbox').hidden = true; };
    $('#lb-ant').onclick = function () { mostrar(atual - 1); };
    $('#lb-prox').onclick = function () { mostrar(atual + 1); };
    $('#lightbox').addEventListener('click', function (e) { if (e.target.id === 'lightbox') $('#lightbox').hidden = true; });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if ($('#lightbox')) $('#lightbox').hidden = true; if (ficha) ficha.hidden = true; }
    if ($('#lightbox') && !$('#lightbox').hidden) { if (e.key === 'ArrowLeft') mostrar(atual - 1); if (e.key === 'ArrowRight') mostrar(atual + 1); }
  });

  window.HB_toast = toast;
})();
