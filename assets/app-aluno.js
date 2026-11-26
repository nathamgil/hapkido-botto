/* =====================================================================
   Área do aluno e do responsável
   ===================================================================== */
(function () {
  var A = window.App, S = A.S, H = A.H, V = A.V, U = A.U, T = A.T, esc = A.esc, telas = A.telas;

  function eu() { return H.aluno(S.alunoSel); }
  /* Responsável com mais de um filho troca de aluno aqui. */
  function filhos() {
    var meus = H.meusAlunos(); if (meus.length < 2) return '';
    return '<div class="filhos" role="group" aria-label="Escolher aluno">' + meus.map(function (a) {
      return '<button data-filho="' + esc(a.id) + '" aria-pressed="' + (a.id === S.alunoSel) + '">' + V.avatar(a, 32) + esc(a.nome) + '</button>';
    }).join('') + '</div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-filho]'); if (!b) return; S.alunoSel = b.dataset.filho; A.render();
  });
  function semAluno() { return V.cabeca('Área do aluno', 'Cadastro incompleto', 'Seu login ainda não está ligado a um aluno. Fale com a academia.'); }

  /* ---------- carteirinha ---------- */
  function carteira(a) {
    return '<div class="carteira">' +
      '<div class="carteira-topo"><img src="fotos/logo.png" alt="">Hapkido Botto · carteirinha</div>' +
      '<div class="carteira-corpo"><div>' + V.avatar(a, 66) + '<h2>' + esc(a.nome) + '</h2>' + U.faixaSVG(a.faixa, a.grau, 128) +
      '<p class="info">' + esc(a.modalidade) + ' · ' + esc(H.nomeTurma(a.turma)) + '</p></div>' +
      '<div class="carteira-qr">' + V.qr(V.linkCheckin(a.id)) + '<small>check-in</small></div></div>' +
      '<div class="carteira-pe"><span>Faixa ' + U.faixa(a.faixa).nome.toLowerCase() + (U.grau(a) ? ' · ' + U.grau(a) : '') + '</span><span>Nº ' + esc(String(a.id).slice(-6).toUpperCase()) + '</span></div>' +
      '</div>';
  }

  function blocoProgresso(a) {
    var p = H.progresso(a), prox = U.proxima(a.faixa);
    var h = '<div class="cartao"><h2>Rumo à próxima faixa <small>' + (prox ? 'faixa ' + U.faixa(prox).nome.toLowerCase() : 'faixa preta') + '</small></h2><div class="progresso">';
    if (a.apto) h += '<div class="selo-apto"><span class="selo">合格</span><span>Seu professor te indicou para o próximo exame de faixa.</span></div>';
    h += '<div><div class="barra-rot">Aulas desde a última graduação<span>' + p.aulas + ' de ' + p.meta + '</span></div><div class="barra"><i style="width:' + p.pctAulas + '%"></i></div></div>';
    h += '<div><div class="barra-rot">Técnicas aprovadas na faixa atual<span>' + p.ok + ' de ' + p.tec + '</span></div><div class="barra vermelha"><i style="width:' + p.pctTec + '%"></i></div></div>';
    h += '<a class="btn btn-linha btn-peq" href="#/jornada" style="justify-self:start">Ver as técnicas que faltam</a></div></div>';
    return h;
  }

  function avisosDo(a) {
    return S.d.avisos.filter(function (v) { return !v.turma || v.turma === a.turma; }).sort(function (x, y) { return y.data < x.data ? -1 : 1; });
  }
  function proximosEventos() { var hoje = U.iso(); return S.d.eventos.filter(function (e) { return e.data >= hoje; }).sort(function (x, y) { return x.data < y.data ? -1 : 1; }); }

  /* ---------- INÍCIO ---------- */
  telas.inicio = function () {
    var a = eu(); if (!a) return semAluno();
    var nome = String(S.eu.nome).split(' ')[0].replace(/\(.*\)/, '');
    var saud = (new Date().getHours() < 12 ? 'Bom dia' : new Date().getHours() < 18 ? 'Boa tarde' : 'Boa noite');
    var titulo = S.eu.papel === 'responsavel' ? 'Acompanhando ' + esc(a.nome.replace(/\s*\(.*\)/, '')) : saud + ', ' + esc(nome) + '.';
    var mes = H.presencas(a.id).filter(function (p) { return p.data.slice(0, 7) === U.iso().slice(0, 7); }).length;
    var ev = proximosEventos()[0], av = avisosDo(a).slice(0, 2);
    return filhos() + V.cabeca(U.dataLonga(U.iso()), titulo) +
      '<div class="kpis">' +
      '<div class="kpi"><span>Presenças no mês</span><b>' + mes + '</b><small>aulas</small></div>' +
      '<div class="kpi"><span>Últimos 30 dias</span><b>' + H.ultimos(a, 30) + '</b><small>aulas</small></div>' +
      '<div class="kpi ouro"><span>Na faixa atual</span><b>' + Math.max(0, Math.round((Date.now() - new Date(a.desde)) / (30.4 * 864e5))) + '</b><small>meses</small></div>' +
      '<div class="kpi alerta"><span>Treina desde</span><b>' + (a.inicio ? a.inicio.slice(0, 4) : '—') + '</b><small>' + (a.inicio ? U.mesAno(a.inicio) : '') + '</small></div>' +
      '</div>' +
      '<div class="grade-inicio"><div class="pilha">' + carteira(a) +
      '<p class="ajuda" style="font-size:.85rem;color:var(--tinta-3)">Mostre o QR code ao professor na entrada da aula. Ele lê com a câmera do celular e a presença entra na hora.</p></div>' +
      '<div class="pilha">' + blocoProgresso(a) +
      '<div class="cartao"><h2>Avisos <small><a href="#/agenda">ver todos</a></small></h2><ul class="lista">' +
      (av.length ? av.map(function (v) { return '<li>' + V.dataBloco(v.data) + '<div class="grow"><b>' + esc(v.titulo) + '</b><small>' + esc(v.texto || '') + '</small></div></li>'; }).join('') : '<li class="vazio">Nenhum aviso.</li>') +
      '</ul>' + (ev ? '<h2 style="margin-top:1.2rem">Próximo evento</h2><ul class="lista"><li>' + V.dataBloco(ev.data) + '<div class="grow"><b>' + esc(ev.titulo) + '</b><small>' + esc(ev.local || '') + '</small></div><a class="btn btn-linha btn-peq" href="#/agenda">Ver</a></li></ul>' : '') +
      '</div></div></div>';
  };

  /* ---------- JORNADA ---------- */
  telas.jornada = function () {
    var a = eu(); if (!a) return semAluno();
    var grads = S.d.graduacoes.filter(function (g) { return g.aluno === a.id; });
    var idx = U.idxFaixa(a.faixa);
    var trilha = '<ol class="jornada">' + T.faixas.map(function (f, i) {
      var g = grads.find(function (x) { return x.para === f.id; });
      var cls = i < idx ? 'feita' : i === idx ? 'atual' : 'futura';
      var info = i === 0 ? (a.inicio ? 'Começou em ' + U.mesAno(a.inicio) : 'O começo') : g ? 'Conquistada em ' + U.data(g.data) : i < idx ? 'Conquistada' : i === idx ? 'Faixa atual desde ' + U.mesAno(a.desde) : 'Pela frente';
      return '<li class="' + cls + '"><span class="pino">' + (i < idx ? '✓' : i + 1) + '</span>' + U.faixaSVG(f.id, i === idx ? a.grau : 0, 130) + '<div><b>' + f.nome + '</b><small>' + info + '</small></div></li>';
    }).join('') + '</ol>';
    var tec = H.tecnicasFaixa(a);
    var lista = tec.length ? '<ul class="tecnicas">' + tec.map(function (t) {
      var ok = H.aprovada(a.id, t.id), quem = ok && H.perfil(ok.por);
      return '<li class="tecnica' + (ok ? ' ok' : '') + '"><span class="marca-ok">' + (ok ? '✓' : '') + '</span><div><b>' + esc(t.nome) + '</b><small>' + esc(t.descricao || '') + '</small>' +
        (ok ? '<small style="color:var(--ok);font-weight:700">Aprovada em ' + U.data(ok.data) + (quem ? ' por ' + esc(quem.nome) : '') + '</small>' : '') +
        (t.video ? '<a href="' + esc(t.video) + '" target="_blank" rel="noopener">Ver vídeo da técnica</a>' : '') + '</div></li>';
    }).join('') + '</ul>' : '<p class="vazio">O mestre ainda não cadastrou as técnicas desta faixa.</p>';
    return filhos() + V.cabeca('Minha jornada', 'Faixa ' + U.faixa(a.faixa).nome.toLowerCase() + (U.grau(a) ? ' · ' + U.grau(a) : ''), 'Cada técnica marcada aqui foi aprovada pelo professor no tatame.') +
      '<div class="grade-2"><div class="cartao"><h2>O caminho das faixas</h2>' + trilha + '</div>' +
      '<div class="pilha">' + blocoProgresso(a) + '<div class="cartao"><h2>Técnicas da faixa ' + U.faixa(a.faixa).nome.toLowerCase() + ' <small>' + esc(a.modalidade) + '</small></h2>' + lista + '</div></div></div>';
  };

  /* ---------- PRESENÇA ---------- */
  var mesVisto = null;
  telas.presenca = function () {
    var a = eu(); if (!a) return semAluno();
    if (!mesVisto) mesVisto = U.iso().slice(0, 7);
    var p = mesVisto.split('-'), ano = +p[0], mes = +p[1] - 1;
    var dias = new Set(H.presencas(a.id).map(function (x) { return x.data; }));
    var primeiro = new Date(ano, mes, 1), ultimo = new Date(ano, mes + 1, 0).getDate();
    var vazio = (primeiro.getDay() + 6) % 7, hoje = U.iso();
    var cal = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map(function (d) { return '<span class="sem">' + d + '</span>'; }).join('');
    for (var i = 0; i < vazio; i++) cal += '<span class="fora"></span>';
    var noMes = 0;
    for (var d = 1; d <= ultimo; d++) {
      var iso = mesVisto + '-' + String(d).padStart(2, '0'), foi = dias.has(iso); if (foi) noMes++;
      cal += '<span class="' + (foi ? 'foi' : '') + (iso === hoje ? ' hoje' : '') + '"' + (foi ? ' title="Presente"' : '') + '>' + d + '</span>';
    }
    var ult = H.ultimaPresenca(a);
    return filhos() + V.cabeca('Presença', 'Seus treinos', 'As presenças entram pela chamada do professor ou pelo QR code da carteirinha.') +
      '<div class="kpis">' +
      '<div class="kpi"><span>Neste mês</span><b>' + noMes + '</b><small>aulas</small></div>' +
      '<div class="kpi"><span>Últimos 30 dias</span><b>' + H.ultimos(a, 30) + '</b><small>aulas</small></div>' +
      '<div class="kpi ouro"><span>Desde a última faixa</span><b>' + H.aulasDesde(a) + '</b><small>de ' + T.aulasParaExame + ' para o exame</small></div>' +
      '<div class="kpi alerta"><span>Último treino</span><b style="font-size:1.5rem">' + (ult ? U.data(ult).slice(0, 5) : '—') + '</b><small>' + (ult ? U.data(ult).slice(6) : 'nenhum ainda') + '</small></div>' +
      '</div><div class="cartao" style="max-width:560px"><div class="cal-topo"><button data-mes="-1" aria-label="Mês anterior">‹</button><b>' + U.MESES[mes] + ' ' + ano + '</b><button data-mes="1" aria-label="Próximo mês">›</button></div>' +
      '<div class="cal">' + cal + '</div><div class="legenda"><span><i></i>treinou</span><span><i style="background:none;box-shadow:inset 0 0 0 2px var(--cinabre)"></i>hoje</span></div></div>';
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-mes]'); if (!b) return;
    var p = mesVisto.split('-').map(Number), d = new Date(p[0], p[1] - 1 + (+b.dataset.mes), 1);
    mesVisto = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); A.render();
  });

  /* ---------- HISTÓRICO / CERTIFICADOS ---------- */
  telas.historico = function () {
    var a = eu(); if (!a) return semAluno();
    var g = S.d.graduacoes.filter(function (x) { return x.aluno === a.id; }).sort(function (x, y) { return x.data < y.data ? 1 : -1; });
    return filhos() + V.cabeca('Faixas e certificados', 'Seu histórico', 'Cada graduação gera um certificado. Abra e baixe em PDF.') +
      '<div class="cartao"><ul class="lista">' + (g.length ? g.map(function (x) {
        return '<li>' + U.faixaSVG(x.para, x.grau, 96) + '<div class="grow"><b>Faixa ' + U.faixa(x.para).nome.toLowerCase() + (x.grau ? ' · ' + (x.para === 'preta' ? x.grau + 'º Dan' : x.grau + 'º grau') : '') + '</b><small>' + U.dataLonga(x.data) + ' · antes: ' + U.faixa(x.de).nome.toLowerCase() + '</small></div>' +
          '<a class="btn btn-linha btn-peq" href="#certificado=' + esc(x.id) + '">Certificado</a></li>';
      }).join('') : '<li class="vazio">As graduações aparecem aqui a partir do primeiro exame registrado no sistema.</li>') + '</ul></div>';
  };

  /* ---------- AGENDA (avisos + eventos) ---------- */
  telas.agenda = function () {
    var a = A.equipe() ? null : eu();
    var evs = proximosEventos();
    var avisos = a ? avisosDo(a) : [];
    var html = (a ? filhos() : '') + V.cabeca(a ? 'Avisos e eventos' : 'Eventos', a ? 'O que está rolando' : 'Próximos eventos', a ? '' : 'Quem cria e edita eventos é o mestre.');
    html += '<div class="' + (a ? 'grade-2' : '') + '">';
    if (a) html += '<div class="cartao"><h2>Avisos</h2><ul class="lista">' + (avisos.length ? avisos.map(function (v) {
      var autor = H.perfil(v.autor);
      return '<li style="align-items:flex-start">' + V.dataBloco(v.data) + '<div class="grow"><b>' + esc(v.titulo) + '</b><p style="margin:.2rem 0">' + esc(v.texto || '') + '</p><small>' + (autor ? esc(autor.nome) : '') + (v.turma ? ' · ' + esc(H.nomeTurma(v.turma)) : ' · todos') + '</small></div></li>';
    }).join('') : '<li class="vazio">Nenhum aviso.</li>') + '</ul></div>';
    html += '<div class="cartao"><h2>Eventos</h2><ul class="lista">' + (evs.length ? evs.map(function (e) {
      var insc = (e.inscritos || []), dentro = a && insc.indexOf(a.id) >= 0;
      return '<li style="align-items:flex-start">' + V.dataBloco(e.data) + '<div class="grow"><b>' + esc(e.titulo) + '</b><small>' + esc(e.local || '') + '</small><p style="margin:.3rem 0 0;font-size:.92rem">' + esc(e.descricao || '') + '</p>' +
        (!a ? '<small style="margin-top:.3rem">' + insc.length + ' inscrito(s)</small>' : '') + '</div>' +
        (a && e.inscricao ? '<button class="btn ' + (dentro ? 'btn-linha' : 'btn-carimbo') + ' btn-peq" data-inscrever="' + esc(e.id) + '" data-sim="' + (!dentro) + '">' + (dentro ? 'Cancelar inscrição' : 'Quero participar') + '</button>' : '') + '</li>';
    }).join('') : '<li class="vazio">Nenhum evento marcado.</li>') + '</ul></div></div>';
    return html;
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-inscrever]'); if (!b) return;
    b.disabled = true;
    BD.inscrever(b.dataset.inscrever, S.alunoSel, b.dataset.sim === 'true')
      .then(function () { A.toast(b.dataset.sim === 'true' ? 'Inscrição feita.' : 'Inscrição cancelada.'); return A.recarregar(['eventos']); }).catch(A.erro);
  });
})();
