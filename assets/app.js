/* =====================================================================
   Hapkido Botto — área logada (núcleo)
   Um app só para os 4 cargos. O menu e as telas mudam pelo papel:
     mestre · professor · aluno · responsavel
   As telas ficam em app-aluno.js e app-equipe.js e se registram aqui.
   ===================================================================== */
window.App = (function () {
  var T = window.HB, U = BD.U, esc = U.esc;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var S = { eu: null, d: {}, alunoSel: null };
  var telas = {};

  var ROTULO = { mestre: 'Painel do mestre', professor: 'Área do professor', aluno: 'Área do aluno', responsavel: 'Área do responsável' };

  /* ---------- ícones (traço simples) ---------- */
  var I = {
    casa: '<path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    faixa: '<path d="M2 10h20v4H2zM10 9l-2 9M14 9l2 9"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    hist: '<path d="M4 4h16v16H4z"/><path d="M8 9h8M8 13h8M8 17h5"/>',
    sino: '<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0"/>',
    check: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m8 12 3 3 5-6"/>',
    pessoas: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
    grafico: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    medalha: '<circle cx="12" cy="15" r="6"/><path d="M8 3h8l-2 6h-4z"/>',
    lista: '<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
    porta: '<path d="M4 21V5a2 2 0 0 1 2-2h9l5 5v13H4z"/><path d="M14 3v5h5"/>',
    equipe: '<circle cx="12" cy="7" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    relogio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    foto: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="m21 17-6-6-9 8"/>',
    sacola: '<path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    qr: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM18 18h3v3h-3zM14 20h2M20 14h1"/>'
  };
  function icone(n) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (I[n] || '') + '</svg>'; }

  var NAV = {
    aluno: [['inicio', 'Início', 'casa'], ['jornada', 'Minha jornada', 'faixa'], ['presenca', 'Presença', 'cal'], ['historico', 'Faixas e certificados', 'medalha'], ['agenda', 'Avisos e eventos', 'sino'], ['compras', 'Loja', 'sacola']],
    professor: [['chamada', 'Chamada', 'check'], ['turma', 'Meus alunos', 'pessoas'], ['avisos', 'Avisos', 'sino'], ['agenda', 'Eventos', 'cal']],
    mestre: [['visao', 'Visão geral', 'grafico'], ['chamada', 'Chamada', 'check'], ['alunos', 'Alunos', 'pessoas'], ['exame', 'Dia de exame', 'medalha'],
      ['tecnicas', 'Técnicas por faixa', 'lista'], ['pedidos', 'Aulas experimentais', 'porta'], ['avisos', 'Avisos e eventos', 'sino'],
      ['#Gestão'], ['equipe', 'Equipe e acessos', 'equipe'], ['turmas', 'Turmas e horários', 'relogio'], ['loja', 'Loja', 'sacola'], ['site', 'Site e galeria', 'foto']]
  };
  NAV.responsavel = NAV.aluno;

  /* ---------- carregamento ---------- */
  var TABS = ['alunos', 'turmas', 'presencas', 'tecnicas', 'avaliacoes', 'graduacoes', 'avisos', 'eventos', 'perfis', 'produtos', 'vendas'];
  var TABS_EQUIPE = ['pedidos', 'galeria', 'depoimentos'];
  function carregar(lista) {
    lista = lista || TABS.concat(equipe() ? TABS_EQUIPE : []);
    return Promise.all(lista.map(function (t) { return BD.listar(t).catch(function () { return []; }); }))
      .then(function (r) { lista.forEach(function (t, i) { S.d[t] = r[i] || []; }); });
  }
  function equipe() { return S.eu && (S.eu.papel === 'mestre' || S.eu.papel === 'professor'); }
  function mestre() { return S.eu && S.eu.papel === 'mestre'; }

  /* ---------- helpers de dados ---------- */
  var H = {
    aluno: function (id) { return S.d.alunos.find(function (a) { return a.id === id; }); },
    turma: function (id) { return S.d.turmas.find(function (t) { return t.id === id; }); },
    perfil: function (id) { return S.d.perfis.find(function (p) { return p.id === id; }); },
    nomeTurma: function (id) { var t = H.turma(id); return t ? t.nome : 'Sem turma'; },
    presencas: function (alunoId) { return S.d.presencas.filter(function (p) { return p.aluno === alunoId; }); },
    aulasDesde: function (a) { return H.presencas(a.id).filter(function (p) { return !a.desde || p.data >= a.desde; }).length; },
    ultimos: function (a, dias) { var lim = U.iso(new Date(Date.now() - dias * 864e5)); return H.presencas(a.id).filter(function (p) { return p.data >= lim; }).length; },
    ultimaPresenca: function (a) { var l = H.presencas(a.id).map(function (p) { return p.data; }).sort(); return l[l.length - 1] || null; },
    tecnicasFaixa: function (a) { return S.d.tecnicas.filter(function (t) { return t.faixa === a.faixa && (t.modalidade === a.modalidade || !t.modalidade); }).sort(function (x, y) { return (x.ordem || 0) - (y.ordem || 0); }); },
    aprovada: function (alunoId, tecId) { return S.d.avaliacoes.find(function (v) { return v.aluno === alunoId && v.tecnica === tecId && v.ok; }); },
    progresso: function (a) {
      var tec = H.tecnicasFaixa(a), ok = tec.filter(function (t) { return H.aprovada(a.id, t.id); }).length;
      var aulas = H.aulasDesde(a), meta = T.aulasParaExame;
      return { tec: tec.length, ok: ok, aulas: aulas, meta: meta, pctAulas: Math.min(100, Math.round(aulas / meta * 100)), pctTec: tec.length ? Math.round(ok / tec.length * 100) : 0 };
    },
    meusAlunos: function () { return (S.eu.alunos || []).map(H.aluno).filter(Boolean); },
    minhasTurmas: function () { return mestre() ? S.d.turmas : S.d.turmas.filter(function (t) { return t.professor === S.eu.id; }); }
  };

  /* ---------- pedaços de interface ---------- */
  var V = {
    avatar: function (a, tam) {
      tam = tam || 40;
      return '<span class="avatar" style="width:' + tam + 'px;height:' + tam + 'px">' + (a && a.foto ? '<img src="' + esc(a.foto) + '" alt="">' : U.iniciais(a ? a.nome : '?')) + '</span>';
    },
    pilula: function (faixaId, grau) {
      var f = U.faixa(faixaId);
      return '<span class="pilula' + (faixaId === 'preta' ? ' preta' : '') + '"><i style="background:' + f.cor + '"></i>' + f.nome + (grau ? ' · ' + (faixaId === 'preta' ? grau + 'º Dan' : grau + 'º grau') : '') + '</span>';
    },
    cabeca: function (kicker, titulo, sub, acoes) {
      return '<div class="tela-cabeca"><div><span class="mono">' + esc(kicker) + '</span><h1>' + titulo + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' + (acoes ? '<div class="tela-acoes">' + acoes + '</div>' : '') + '</div>';
    },
    dataBloco: function (iso) { var p = iso.split('-'); return '<span class="data-bloco"><b>' + (+p[2]) + '</b><span>' + U.MESES[+p[1] - 1].slice(0, 3) + '</span></span>'; },
    qr: function (texto) {
      if (!window.qrcode) return '<small>QR indisponível</small>';
      var q = window.qrcode(0, 'M'); q.addData(texto); q.make();
      return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
    },
    linkCheckin: function (alunoId) { return location.href.split('#')[0].replace(/[^/]*$/, '') + 'app.html#checkin=' + encodeURIComponent(alunoId); }
  };

  /* ---------- modal e toast ---------- */
  var modal = {
    abrir: function (titulo, html, aoMontar) {
      $('#modal-titulo').textContent = titulo; $('#modal-corpo').innerHTML = html; $('#modal').hidden = false;
      if (aoMontar) aoMontar($('#modal-corpo'));
      var f = $('#modal-corpo input, #modal-corpo select, #modal-corpo textarea'); if (f) f.focus();
    },
    fechar: function () { $('#modal').hidden = true; $('#modal-corpo').innerHTML = ''; }
  };
  function toast(msg) { var t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('on'); }, 3000); }
  function erro(e) { toast('Erro: ' + (e && e.message || e)); }

  /* ---------- navegação ---------- */
  function rotaAtual() { var h = location.hash.replace(/^#\/?/, ''); return h.split('?')[0]; }
  function montarNav() {
    var itens = NAV[S.eu.papel] || [], r = rotaAtual() || itens[0][0];
    var novos = (S.d.pedidos || []).filter(function (p) { return p.status === 'novo'; }).length;
    var pix = mestre() ? (S.d.vendas || []).filter(function (v) { return v.status === 'novo'; }).length : 0;
    $('#app-nav').innerHTML = itens.map(function (it) {
      if (it[0][0] === '#') return '<span class="nav-grupo">' + esc(it[0].slice(1)) + '</span>';
      var badge = it[0] === 'pedidos' && novos ? '<span class="badge">' + novos + '</span>' : it[0] === 'loja' && pix ? '<span class="badge">' + pix + '</span>' : '';
      return '<a href="#/' + it[0] + '"' + (it[0] === r ? ' aria-current="page"' : '') + '>' + icone(it[2]) + '<span>' + it[1] + '</span>' + badge + '</a>';
    }).join('');
  }
  function render() {
    var h = location.hash;
    if (/^#checkin=/.test(h)) return telas.checkin(decodeURIComponent(h.split('=')[1]));
    if (/^#certificado=/.test(h)) { telas.certificado(decodeURIComponent(h.split('=')[1])); h = '#/historico'; }
    else $('#certificado').hidden = true;
    var itens = NAV[S.eu.papel], r = rotaAtual();
    var ok = itens.some(function (it) { return it[0] === r; });
    if (!ok) r = itens[0][0];
    montarNav();
    var tela = $('#tela');
    try { tela.innerHTML = telas[r] ? telas[r]() : '<p>Tela não encontrada.</p>'; }
    catch (e) { console.error(e); tela.innerHTML = '<p class="erro">Algo deu errado nesta tela: ' + esc(e.message) + '</p>'; }
    if (telas[r + '_depois']) telas[r + '_depois'](tela);
  }
  function ir(r) { if (location.hash === '#/' + r) render(); else location.hash = '#/' + r; }
  function recarregar(tabs) { return carregar(tabs).then(render); }

  /* ---------- telas comuns: check-in e certificado ---------- */
  telas.checkin = function (alunoId) {
    var tela = $('#tela'); montarNav();
    var a = H.aluno(alunoId);
    if (!equipe()) {
      tela.innerHTML = '<div class="checkin"><h1>Check-in</h1><p>Este QR code é a carteirinha de um aluno. Quem registra a presença é o professor, lendo o código com a câmera do celular.</p><a class="btn btn-tinta" href="#/inicio">Voltar</a></div>';
      return;
    }
    if (!a) { tela.innerHTML = '<div class="checkin"><h1>Aluno não encontrado</h1><p>Confira a carteirinha.</p><a class="btn btn-tinta" href="#/chamada">Ir para a chamada</a></div>'; return; }
    var hoje = U.iso();
    BD.presenca(a.id, a.turma, hoje, true).then(function () { return carregar(['presencas']); }).then(function () {
      tela.innerHTML = '<div class="checkin"><div class="ok-grande">✓</div>' + V.avatar(a, 110) + '<h1>' + esc(a.nome) + '</h1>' + U.faixaSVG(a.faixa, a.grau, 150) +
        '<p>Presença registrada hoje, ' + U.data(hoje) + ', na turma <b>' + esc(H.nomeTurma(a.turma)) + '</b>.</p><p class="mono" style="color:var(--tinta-3)">' + H.aulasDesde(a) + ' aulas desde a última graduação</p>' +
        '<a class="btn btn-tinta" href="#/chamada">Ver a chamada de hoje</a></div>';
    }).catch(erro);
  };

  telas.certificado = function (gradId) {
    var g = S.d.graduacoes.find(function (x) { return x.id === gradId; }); if (!g) return;
    var a = H.aluno(g.aluno) || { nome: g.nome, modalidade: 'Hapkido' }, f = U.faixa(g.para);
    var c = $('#certificado');
    c.innerHTML = '<div class="cert-barra"><button class="btn btn-ouro" onclick="window.print()">Baixar em PDF / imprimir</button><a class="btn btn-linha-clara" href="#/historico">Fechar</a></div>' +
      '<div class="cert"><span class="cert-kr">합기도</span><div class="cert-dentro">' +
      '<img src="fotos/logo.png" alt="">' +
      '<p class="c-mono">Hapkido Botto · Federação, Salvador · desde 2014</p>' +
      '<h2>Certificado de graduação</h2>' +
      '<p class="c-texto">Certificamos que</p><p class="c-nome">' + esc(a.nome) + '</p>' +
      '<p class="c-texto">foi aprovado(a) em exame e promovido(a) à <b>faixa ' + f.nome.toLowerCase() + (g.grau ? ' · ' + (g.para === 'preta' ? g.grau + 'º Dan' : g.grau + 'º grau') : '') + '</b> de ' + esc(a.modalidade || 'Hapkido') + ', em ' + U.dataLonga(g.data) + '.</p>' +
      U.faixaSVG(g.para, g.grau, 160) +
      '<div class="cert-pe"><div>Sabeomnim Ricardo Botto<small>4º Dan Hapkido · fundador</small></div><div>Salvador, ' + U.dataLonga(g.data) + '<small>Registro ' + esc(String(g.id).slice(-8).toUpperCase()) + '</small></div></div>' +
      '</div><span class="selo cert-selo">合氣<br>道</span></div>';
    c.hidden = false;
  };

  /* ---------- início ---------- */
  function iniciar() {
    if (BD.demo) $('#faixa-demo').hidden = false;
    $('#trocar-perfil').onclick = function (e) { e.preventDefault(); BD.sair().then(function () { location.href = 'entrar.html'; }); };
    $('#sair').onclick = function () { BD.sair().then(function () { location.href = 'entrar.html'; }); };
    $('#modal').addEventListener('click', function (e) { if (e.target.id === 'modal' || e.target.closest('.modal-fechar')) modal.fechar(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { modal.fechar(); if (!$('#certificado').hidden) location.hash = '#/historico'; } });

    BD.eu().then(function (eu) {
      if (!eu) { location.replace('entrar.html?volta=' + encodeURIComponent('app.html' + location.hash)); return; }
      S.eu = eu;
      $('#papel-rotulo').textContent = ROTULO[eu.papel] || '';
      $('#app-eu').innerHTML = V.avatar({ nome: eu.nome }, 38) + '<span>' + esc(eu.nome) + '</span>';
      return carregar().then(function () {
        var meus = H.meusAlunos(); S.alunoSel = meus[0] ? meus[0].id : null;
        if (meus[0] && meus[0].foto && eu.papel !== 'responsavel') $('#app-eu').innerHTML = V.avatar(meus[0], 38) + '<span>' + esc(eu.nome) + '</span>';
        window.addEventListener('hashchange', render);
        render();
      });
    }).catch(function (e) { $('#tela').innerHTML = '<p class="erro">Não consegui abrir: ' + esc(e.message) + '</p>'; });
  }

  return { S: S, H: H, V: V, U: U, T: T, esc: esc, telas: telas, modal: modal, toast: toast, erro: erro, ir: ir, render: render,
    recarregar: recarregar, carregar: carregar, equipe: equipe, mestre: mestre, icone: icone, iniciar: iniciar, $: $ };
})();
