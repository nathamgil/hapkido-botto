/* =====================================================================
   Área do professor e painel do mestre
   ===================================================================== */
(function () {
  var A = window.App, S = A.S, H = A.H, V = A.V, U = A.U, T = A.T, esc = A.esc, telas = A.telas, $ = A.$;
  var on = function (sel, ev, fn) { document.addEventListener(ev, function (e) { var t = e.target.closest(sel); if (t) fn(t, e); }); };
  function ativos() { return S.d.alunos.filter(function (a) { return a.ativo !== false && a.id !== 'a0'; }); }
  function opcoesTurma(sel, vazio) {
    return (vazio ? '<option value="">' + vazio + '</option>' : '') + S.d.turmas.map(function (t) { return '<option value="' + esc(t.id) + '"' + (t.id === sel ? ' selected' : '') + '>' + esc(t.nome) + '</option>'; }).join('');
  }
  function opcoesFaixa(sel, aPartir) {
    var i0 = aPartir ? U.idxFaixa(aPartir) : 0;
    return T.faixas.slice(i0).map(function (f) { return '<option value="' + f.id + '"' + (f.id === sel ? ' selected' : '') + '>' + f.nome + '</option>'; }).join('');
  }
  function linhaPessoa(a, sub) { return '<div class="pessoa">' + V.avatar(a, 38) + '<div><b>' + esc(a.nome) + '</b><small>' + (sub || '') + '</small></div></div>'; }

  /* =========================== CHAMADA =========================== */
  var ch = { turma: null, data: null };
  telas.chamada = function () {
    var minhas = H.minhasTurmas();
    if (!minhas.length) return V.cabeca('Chamada', 'Nenhuma turma sua', 'Peça ao mestre para te colocar como professor de uma turma.');
    if (!ch.turma || !minhas.some(function (t) { return t.id === ch.turma; })) {
      var hojeDia = T.dias[(new Date().getDay() + 6) % 7];
      var deHoje = minhas.find(function (t) { return (t.dias || []).indexOf(hojeDia) >= 0; });
      ch.turma = (deHoje || minhas[0]).id;
    }
    if (!ch.data) ch.data = U.iso();
    var turma = H.turma(ch.turma);
    var lista = ativos().filter(function (a) { return a.turma === ch.turma; }).sort(function (x, y) { return x.nome.localeCompare(y.nome); });
    var pres = S.d.presencas.filter(function (p) { return p.turma === ch.turma && p.data === ch.data; });
    var marc = new Set(pres.map(function (p) { return p.aluno; }));
    return V.cabeca('Chamada', esc(turma.nome), (turma.dias || []).length ? turma.dias.join(', ') + (turma.hora ? ' · ' + esc(turma.hora) : '') : 'Dias a confirmar') +
      '<div class="chamada-filtros"><div class="campo"><label for="ch-turma">Turma</label><select id="ch-turma">' + minhas.map(function (t) { return '<option value="' + esc(t.id) + '"' + (t.id === ch.turma ? ' selected' : '') + '>' + esc(t.nome) + '</option>'; }).join('') + '</select></div>' +
      '<div class="campo"><label for="ch-data">Data</label><input type="date" id="ch-data" value="' + ch.data + '" max="' + U.iso() + '"></div>' +
      '<div style="margin-left:auto;text-align:right"><span class="mono" style="color:var(--tinta-3)">Presentes</span><div class="contador" id="ch-cont">' + marc.size + ' / ' + lista.length + '</div></div></div>' +
      '<div class="chamada-lista">' + (lista.length ? lista.map(function (a) {
        return '<button class="presente" data-presente="' + esc(a.id) + '" aria-pressed="' + marc.has(a.id) + '">' + V.avatar(a, 42) + '<span class="grow"><b>' + esc(a.nome) + '</b><small>' + U.faixa(a.faixa).nome + (U.grau(a) ? ' · ' + U.grau(a) : '') + '</small></span><span class="caixa">' + (marc.has(a.id) ? '✓' : '') + '</span></button>';
      }).join('') : '<p class="vazio">Nenhum aluno nesta turma.</p>') + '</div>' +
      '<div class="dica">' + A.icone('qr') + '<span><b>Check-in por QR:</b> abra a câmera do celular e aponte para a carteirinha do aluno. Com você logado aqui, a presença entra sozinha.</span></div>';
  };
  on('#ch-turma', 'change', function (s) { ch.turma = s.value; A.render(); });
  on('#ch-data', 'change', function (s) { ch.data = s.value || U.iso(); A.render(); });
  on('[data-presente]', 'click', function (b) {
    var sim = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', sim); b.querySelector('.caixa').textContent = sim ? '✓' : '';
    BD.presenca(b.dataset.presente, ch.turma, ch.data, sim).then(function () { return A.carregar(['presencas']); }).then(function () {
      var n = document.querySelectorAll('[data-presente][aria-pressed=true]').length, t = document.querySelectorAll('[data-presente]').length;
      var c = $('#ch-cont'); if (c) c.textContent = n + ' / ' + t;
    }).catch(A.erro);
  });

  /* =========================== MEUS ALUNOS (professor) =========================== */
  telas.turma = function () {
    var ids = H.minhasTurmas().map(function (t) { return t.id; });
    var lista = ativos().filter(function (a) { return ids.indexOf(a.turma) >= 0; });
    return V.cabeca('Meus alunos', lista.length + ' alunos nas suas turmas', 'Toque num aluno para aprovar técnicas e indicar para o exame.') + tabelaAlunos(lista, false);
  };

  function tabelaAlunos(lista, gestao) {
    lista = lista.slice().sort(function (x, y) { return U.idxFaixa(y.faixa) - U.idxFaixa(x.faixa) || x.nome.localeCompare(y.nome); });
    return '<div class="tabela-env"><table><thead><tr><th>Aluno</th><th>Faixa</th><th class="esconde-cel">Turma</th><th class="esconde-cel">30 dias</th><th class="esconde-cel">Técnicas</th><th>Exame</th></tr></thead><tbody>' +
      (lista.length ? lista.map(function (a) {
        var p = H.progresso(a), ult = H.ultimaPresenca(a), sumido = !ult || (Date.now() - new Date(ult)) > 21 * 864e5;
        return '<tr class="clicavel" data-ficha="' + esc(a.id) + '"><td>' + linhaPessoa(a, a.exemplo ? 'exemplo' : (a.nascimento ? U.idade(a.nascimento) + ' anos' : '')) + '</td><td>' + V.pilula(a.faixa, a.grau) + '</td>' +
          '<td class="esconde-cel">' + esc(H.nomeTurma(a.turma)) + '</td><td class="esconde-cel">' + H.ultimos(a, 30) + (sumido ? ' <span class="tag vermelha">sumido</span>' : '') + '</td>' +
          '<td class="esconde-cel">' + p.ok + '/' + p.tec + '</td><td>' + (a.apto ? '<span class="tag vermelha">indicado</span>' : '<span class="tag">' + p.aulas + ' aulas</span>') + '</td></tr>';
      }).join('') : '<tr><td colspan="6" class="vazio">Nenhum aluno.</td></tr>') + '</tbody></table></div>';
  }

  /* ficha do aluno: avaliar técnicas, indicar exame */
  function abrirFicha(id) {
    var a = H.aluno(id); if (!a) return;
    var p = H.progresso(a), tec = H.tecnicasFaixa(a);
    var html = '<div class="pessoa" style="margin-bottom:1rem">' + V.avatar(a, 64) + '<div><b style="font-size:1.2rem">' + esc(a.nome) + '</b><small>' + esc(H.nomeTurma(a.turma)) + ' · ' + esc(a.modalidade) + '</small><div style="margin-top:.4rem">' + V.pilula(a.faixa, a.grau) + '</div></div></div>' +
      '<div class="grade-3" style="gap:.6rem;margin-bottom:1rem"><div class="kpi"><span>30 dias</span><b>' + H.ultimos(a, 30) + '</b></div><div class="kpi ouro"><span>Desde a faixa</span><b>' + p.aulas + '</b></div><div class="kpi alerta"><span>Último treino</span><b style="font-size:1.3rem">' + (H.ultimaPresenca(a) ? U.data(H.ultimaPresenca(a)).slice(0, 5) : '—') + '</b></div></div>' +
      '<label class="check" style="padding:.9rem 1rem;border:1.5px solid var(--cinabre);border-radius:6px;background:#FBEDE6;font-weight:800"><input type="checkbox" id="fi-apto"' + (a.apto ? ' checked' : '') + '> Indicar para o próximo exame de faixa</label>' +
      '<p class="secao-form">Técnicas da faixa ' + U.faixa(a.faixa).nome.toLowerCase() + ' · toque para aprovar</p>' +
      (tec.length ? '<div class="tecnicas">' + tec.map(function (t) {
        var ok = H.aprovada(a.id, t.id);
        return '<button class="tecnica' + (ok ? ' ok' : '') + '" data-avaliar="' + esc(t.id) + '"><span class="marca-ok">' + (ok ? '✓' : '') + '</span><div><b>' + esc(t.nome) + '</b><small>' + (ok ? 'Aprovada em ' + U.data(ok.data) : esc(t.descricao || 'Ainda não aprovada')) + '</small></div></button>';
      }).join('') + '</div>' : '<p class="vazio">Sem técnicas cadastradas para esta faixa.</p>') +
      '<div class="modal-pe">' + (A.mestre() ? '<button class="btn btn-linha esq" data-editar-aluno="' + esc(a.id) + '">Editar cadastro</button>' : '') + '<button class="btn btn-tinta" onclick="App.modal.fechar()">Pronto</button></div>';
    A.modal.abrir('Ficha do aluno', html, function (c) {
      c.querySelector('#fi-apto').onchange = function (e) {
        BD.indicar(a.id, e.target.checked).then(function () { return A.carregar(['alunos']); }).then(function () { A.toast(e.target.checked ? 'Indicado para o exame.' : 'Indicação retirada.'); A.render(); }).catch(A.erro);
      };
      c.addEventListener('click', function (e) {
        var b = e.target.closest('[data-avaliar]'); if (!b) return;
        var sim = !b.classList.contains('ok');
        BD.avaliar(a.id, b.dataset.avaliar, sim, S.eu.id).then(function () { return A.carregar(['avaliacoes']); }).then(function () { abrirFicha(a.id); A.render(); }).catch(A.erro);
      });
    });
  }
  on('[data-ficha]', 'click', function (t) { abrirFicha(t.dataset.ficha); });

  /* =========================== AVISOS (e eventos para o mestre) =========================== */
  telas.avisos = function () {
    var minhas = H.minhasTurmas();
    var lista = S.d.avisos.slice().sort(function (x, y) { return x.data < y.data ? 1 : -1; });
    var html = V.cabeca('Comunicação', A.mestre() ? 'Avisos e eventos' : 'Avisos para os alunos', 'O aviso aparece na área de cada aluno da turma escolhida.');
    html += '<div class="grade-2"><div class="pilha"><form class="cartao" id="f-aviso"><h2>Novo aviso</h2>' +
      '<div class="campo"><label for="av-titulo">Título</label><input id="av-titulo" required maxlength="80"></div>' +
      '<div class="campo"><label for="av-texto">Mensagem</label><textarea id="av-texto" rows="3"></textarea></div>' +
      '<div class="campo"><label for="av-turma">Para quem</label><select id="av-turma">' + (A.mestre() ? '<option value="">Todos os alunos</option>' : '') + minhas.map(function (t) { return '<option value="' + esc(t.id) + '">' + esc(t.nome) + '</option>'; }).join('') + '</select></div>' +
      '<button class="btn btn-carimbo">Publicar aviso</button></form>' +
      '<div class="cartao"><h2>Avisos publicados</h2><ul class="lista">' + (lista.length ? lista.map(function (v) {
        var autor = H.perfil(v.autor), podeApagar = A.mestre() || v.autor === S.eu.id;
        return '<li style="align-items:flex-start">' + V.dataBloco(v.data) + '<div class="grow"><b>' + esc(v.titulo) + '</b><small>' + esc(v.texto || '') + '</small><small>' + (autor ? esc(autor.nome) + ' · ' : '') + (v.turma ? esc(H.nomeTurma(v.turma)) : 'todos') + '</small></div>' +
          (podeApagar ? '<button class="btn btn-perigo btn-peq" data-apagar-aviso="' + esc(v.id) + '">Apagar</button>' : '') + '</li>';
      }).join('') : '<li class="vazio">Nenhum aviso.</li>') + '</ul></div></div>';
    if (A.mestre()) {
      var evs = S.d.eventos.slice().sort(function (x, y) { return x.data < y.data ? -1 : 1; });
      html += '<div class="cartao"><h2>Eventos <button class="btn btn-tinta btn-peq" data-evento="">Novo evento</button></h2><ul class="lista">' + (evs.length ? evs.map(function (e) {
        var nomes = (e.inscritos || []).map(function (id) { var a = H.aluno(id); return a ? a.nome : ''; }).filter(Boolean);
        return '<li style="align-items:flex-start">' + V.dataBloco(e.data) + '<div class="grow"><b>' + esc(e.titulo) + '</b><small>' + esc(e.local || '') + '</small><small>' + (e.inscricao ? nomes.length + ' inscrito(s)' + (nomes.length ? ': ' + esc(nomes.join(', ')) : '') : 'sem inscrição') + '</small></div><button class="btn btn-linha btn-peq" data-evento="' + esc(e.id) + '">Editar</button></li>';
      }).join('') : '<li class="vazio">Nenhum evento.</li>') + '</ul></div>';
    } else html += '<div></div>';
    return html + '</div>';
  };
  on('#f-aviso', 'submit', function (f, e) {
    e.preventDefault();
    BD.salvar('avisos', { titulo: $('#av-titulo').value.trim(), texto: $('#av-texto').value.trim(), turma: $('#av-turma').value || null, autor: S.eu.id, data: U.iso() })
      .then(function () { A.toast('Aviso publicado.'); return A.recarregar(['avisos']); }).catch(A.erro);
  });
  on('[data-apagar-aviso]', 'click', function (b) {
    if (!confirm('Apagar este aviso?')) return;
    BD.excluir('avisos', b.dataset.apagarAviso).then(function () { return A.recarregar(['avisos']); }).catch(A.erro);
  });
  on('[data-evento]', 'click', function (b) {
    var e = S.d.eventos.find(function (x) { return x.id === b.dataset.evento; }) || { titulo: '', data: '', local: '', descricao: '', inscricao: true, inscritos: [] };
    A.modal.abrir(e.id ? 'Editar evento' : 'Novo evento',
      '<form id="f-evento"><div class="campo"><label for="ev-t">Nome do evento</label><input id="ev-t" required value="' + esc(e.titulo) + '"></div>' +
      '<div class="duas"><div class="campo"><label for="ev-d">Data</label><input id="ev-d" type="date" required value="' + esc(e.data) + '"></div><div class="campo"><label for="ev-l">Local</label><input id="ev-l" value="' + esc(e.local || '') + '"></div></div>' +
      '<div class="campo"><label for="ev-x">Descrição</label><textarea id="ev-x">' + esc(e.descricao || '') + '</textarea></div>' +
      '<label class="check"><input type="checkbox" id="ev-i"' + (e.inscricao ? ' checked' : '') + '> Alunos podem se inscrever pela área do aluno</label>' +
      '<div class="modal-pe">' + (e.id ? '<button type="button" class="btn btn-perigo esq" id="ev-apagar">Apagar</button>' : '') + '<button class="btn btn-tinta">Salvar</button></div></form>',
      function (c) {
        c.querySelector('#f-evento').onsubmit = function (ev) {
          ev.preventDefault();
          BD.salvar('eventos', Object.assign({}, e, { titulo: $('#ev-t').value.trim(), data: $('#ev-d').value, local: $('#ev-l').value.trim(), descricao: $('#ev-x').value.trim(), inscricao: $('#ev-i').checked }))
            .then(function () { A.modal.fechar(); A.toast('Evento salvo.'); return A.recarregar(['eventos']); }).catch(A.erro);
        };
        var ap = c.querySelector('#ev-apagar');
        if (ap) ap.onclick = function () { if (confirm('Apagar o evento?')) BD.excluir('eventos', e.id).then(function () { A.modal.fechar(); return A.recarregar(['eventos']); }).catch(A.erro); };
      });
  });

  /* =========================== VISÃO GERAL (mestre) =========================== */
  telas.visao = function () {
    var at = ativos(), hoje = new Date();
    var lim30 = U.iso(new Date(Date.now() - 30 * 864e5));
    var pres30 = S.d.presencas.filter(function (p) { return p.data >= lim30; }).length;
    var aptos = at.filter(function (a) { return a.apto; });
    var novos = (S.d.pedidos || []).filter(function (p) { return p.status === 'novo'; });
    var semanas = [];
    for (var i = 7; i >= 0; i--) {
      var fim = new Date(hoje); fim.setDate(fim.getDate() - i * 7); var ini = new Date(fim); ini.setDate(ini.getDate() - 6);
      var a = U.iso(ini), b = U.iso(fim);
      semanas.push({ rot: U.data(a).slice(0, 5), n: S.d.presencas.filter(function (p) { return p.data >= a && p.data <= b; }).length });
    }
    var max = Math.max.apply(null, semanas.map(function (s) { return s.n; }).concat([1]));
    var porFaixa = T.faixas.map(function (f) { return { f: f, n: at.filter(function (a) { return a.faixa === f.id; }).length }; });
    var maxF = Math.max.apply(null, porFaixa.map(function (x) { return x.n; }).concat([1]));
    var sumidos = at.filter(function (a) { var u = H.ultimaPresenca(a); return !u || (Date.now() - new Date(u)) > 21 * 864e5; });
    var perto = at.filter(function (a) { return !a.apto && H.progresso(a).pctAulas >= 80; });

    return V.cabeca(U.dataLonga(U.iso()), 'Visão geral da academia', 'Tudo o que acontece no tatame, num lugar só.') +
      '<div class="kpis">' +
      '<a class="kpi" href="#/alunos"><span>Alunos ativos</span><b>' + at.length + '</b><small>' + S.d.turmas.length + ' turmas</small></a>' +
      '<a class="kpi" href="#/chamada"><span>Presenças em 30 dias</span><b>' + pres30 + '</b><small>' + (at.length ? (pres30 / at.length).toFixed(1).replace('.', ',') : 0) + ' por aluno</small></a>' +
      '<a class="kpi alerta" href="#/exame"><span>Indicados ao exame</span><b>' + aptos.length + '</b><small>' + perto.length + ' perto da meta de aulas</small></a>' +
      '<a class="kpi ouro" href="#/pedidos"><span>Aulas experimentais</span><b>' + novos.length + '</b><small>pedidos novos</small></a>' +
      '</div>' +
      '<div class="grade-2"><div class="cartao"><h2>Presenças por semana <small>últimas 8</small></h2><div class="barras">' + semanas.map(function (s) {
        return '<div><b>' + s.n + '</b><i style="height:' + Math.round(s.n / max * 100) + '%"></i><span>' + s.rot + '</span></div>';
      }).join('') + '</div></div>' +
      '<div class="cartao"><h2>Alunos por faixa</h2><div class="dist">' + porFaixa.map(function (x) {
        return '<div><span>' + x.f.nome + '</span><span class="trilho"><i style="width:' + Math.round(x.n / maxF * 100) + '%;background:' + x.f.cor + '"></i></span><span>' + x.n + '</span></div>';
      }).join('') + '</div></div>' +
      '<div class="cartao"><h2>Sem treinar há 3 semanas <small>' + sumidos.length + '</small></h2><ul class="lista">' + (sumidos.length ? sumidos.slice(0, 6).map(function (a) {
        var u = H.ultimaPresenca(a);
        return '<li class="clicavel" data-ficha="' + esc(a.id) + '" style="cursor:pointer">' + V.avatar(a, 38) + '<div class="grow"><b>' + esc(a.nome) + '</b><small>' + (u ? 'último treino em ' + U.data(u) : 'nenhuma presença registrada') + ' · ' + esc(H.nomeTurma(a.turma)) + '</small></div>' + V.pilula(a.faixa) + '</li>';
      }).join('') : '<li class="vazio">Todo mundo treinando.</li>') + '</ul></div>' +
      '<div class="cartao"><h2>Pedidos de aula experimental <small><a href="#/pedidos">ver todos</a></small></h2><ul class="lista">' + (novos.length ? novos.slice(0, 5).map(function (p) {
        return '<li>' + V.dataBloco(p.data) + '<div class="grow"><b>' + esc(p.nome) + '</b><small>' + esc([p.idade, p.modalidade, p.turma ? H.nomeTurma(p.turma) : ''].filter(Boolean).join(' · ')) + (p.inclusao ? ' · <b style="display:inline;color:var(--cinabre)">inclusão</b>' : '') + '</small></div></li>';
      }).join('') : '<li class="vazio">Nenhum pedido novo.</li>') + '</ul></div></div>';
  };

  /* =========================== ALUNOS (mestre) =========================== */
  var filtroAl = { q: '', faixa: '', turma: '', status: 'ativos' };
  telas.alunos = function () {
    var lista = S.d.alunos.filter(function (a) {
      if (a.id === 'a0') return false;
      if (filtroAl.status === 'ativos' && a.ativo === false) return false;
      if (filtroAl.status === 'inativos' && a.ativo !== false) return false;
      if (filtroAl.faixa && a.faixa !== filtroAl.faixa) return false;
      if (filtroAl.turma && a.turma !== filtroAl.turma) return false;
      if (filtroAl.q && a.nome.toLowerCase().indexOf(filtroAl.q.toLowerCase()) < 0) return false;
      return true;
    });
    return V.cabeca('Cadastro', 'Alunos', lista.length + ' na lista', '<button class="btn btn-carimbo" data-editar-aluno="">+ Novo aluno</button>') +
      '<div class="filtros"><input type="search" id="al-q" placeholder="Buscar pelo nome…" value="' + esc(filtroAl.q) + '">' +
      '<select id="al-faixa"><option value="">Todas as faixas</option>' + opcoesFaixa(filtroAl.faixa) + '</select>' +
      '<select id="al-turma">' + opcoesTurma(filtroAl.turma, 'Todas as turmas') + '</select>' +
      '<select id="al-status"><option value="ativos"' + (filtroAl.status === 'ativos' ? ' selected' : '') + '>Ativos</option><option value="inativos"' + (filtroAl.status === 'inativos' ? ' selected' : '') + '>Inativos</option><option value="todos"' + (filtroAl.status === 'todos' ? ' selected' : '') + '>Todos</option></select></div>' +
      tabelaAlunos(lista, true);
  };
  telas.alunos_depois = function () { var q = $('#al-q'); if (q && filtroAl.q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } };
  on('#al-q', 'input', function (i) { filtroAl.q = i.value; clearTimeout(on.t); on.t = setTimeout(A.render, 250); });
  on('#al-faixa', 'change', function (s) { filtroAl.faixa = s.value; A.render(); });
  on('#al-turma', 'change', function (s) { filtroAl.turma = s.value; A.render(); });
  on('#al-status', 'change', function (s) { filtroAl.status = s.value; A.render(); });

  function acessoDe(alunoId) { return S.d.perfis.filter(function (p) { return (p.alunos || []).indexOf(alunoId) >= 0 && (p.papel === 'aluno' || p.papel === 'responsavel'); }); }

  function formAluno(id, pre) {
    var a = Object.assign({ nome: '', faixa: 'branca', grau: 0, modalidade: 'Hapkido', turma: '', desde: U.iso(), inicio: U.iso(), publicar: true, autorizado: false, ativo: true }, H.aluno(id) || {}, pre || {});
    var acessos = id ? acessoDe(id) : [];
    var html = '<form id="f-aluno">' +
      '<div class="foto-campo campo">' + V.avatar(a, 72) + '<div><label class="btn btn-linha btn-peq" for="al-foto">Escolher foto</label><input type="file" id="al-foto" accept="image/*" hidden><small style="display:block;color:var(--tinta-3);margin-top:.3rem">A foto só vai para o site com a autorização marcada.</small></div></div>' +
      '<div class="campo"><label for="fa-nome">Nome completo</label><input id="fa-nome" required value="' + esc(a.nome) + '"></div>' +
      '<div class="duas"><div class="campo"><label for="fa-nasc">Nascimento</label><input id="fa-nasc" type="date" value="' + esc(a.nascimento || '') + '"></div>' +
      '<div class="campo"><label for="fa-fone">WhatsApp</label><input id="fa-fone" type="tel" value="' + esc(a.fone || '') + '"></div></div>' +
      '<div class="duas"><div class="campo"><label for="fa-mod">Modalidade</label><select id="fa-mod">' + T.modalidades.map(function (m) { return '<option' + (m === a.modalidade ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select></div>' +
      '<div class="campo"><label for="fa-turma">Turma</label><select id="fa-turma">' + opcoesTurma(a.turma, 'Sem turma') + '</select></div></div>' +
      '<div class="duas"><div class="campo"><label for="fa-faixa">Faixa atual</label><select id="fa-faixa">' + opcoesFaixa(a.faixa) + '</select></div>' +
      '<div class="campo"><label for="fa-grau">Grau (ou Dan na preta)</label><input id="fa-grau" type="number" min="0" max="10" value="' + (a.grau || 0) + '"></div></div>' +
      '<div class="duas"><div class="campo"><label for="fa-inicio">Começou a treinar em</label><input id="fa-inicio" type="date" value="' + esc(a.inicio || '') + '"></div>' +
      '<div class="campo"><label for="fa-desde">Na faixa atual desde</label><input id="fa-desde" type="date" value="' + esc(a.desde || '') + '"></div></div>' +
      '<p class="secao-form">Site</p>' +
      '<label class="check"><input type="checkbox" id="fa-pub"' + (a.publicar ? ' checked' : '') + '> Aparece no mural de graduados do site</label>' +
      '<label class="check" style="margin-top:.6rem"><input type="checkbox" id="fa-aut"' + (a.autorizado ? ' checked' : '') + '> Tem autorização de uso de imagem (assinada pelo responsável, se for menor)</label>' +
      '<div class="campo" style="margin-top:1rem"><label for="fa-tit">Título (só para faixas pretas, opcional)</label><input id="fa-tit" value="' + esc(a.titulo || '') + '" placeholder="ex.: Instrutor"></div>' +
      '<div class="campo"><label for="fa-bio">Trajetória (opcional)</label><textarea id="fa-bio" rows="2">' + esc(a.bio || '') + '</textarea></div>' +
      '<p class="secao-form">Acesso à área do aluno</p>' +
      (acessos.length ? '<p>' + acessos.map(function (p) { return '<span class="tag verde">' + esc(p.email) + ' · ' + (p.papel === 'responsavel' ? 'responsável' : 'aluno') + '</span>'; }).join(' ') + '</p>' : '') +
      '<div class="duas"><div class="campo"><label for="fa-email">E-mail para login' + (acessos.length ? ' (adicionar outro)' : '') + '</label><input id="fa-email" type="email" placeholder="opcional"></div>' +
      '<div class="campo"><label for="fa-quem">Quem vai usar</label><select id="fa-quem"><option value="aluno">O próprio aluno</option><option value="responsavel"' + (a.nascimento && U.idade(a.nascimento) < 14 ? ' selected' : '') + '>Pai, mãe ou responsável</option></select></div></div>' +
      '<p class="ajuda" style="font-size:.85rem">Depois de salvar, a pessoa entra em "Primeiro acesso" com esse e-mail e cria a senha. Um responsável com vários filhos usa o mesmo e-mail em cada um.</p>' +
      '<label class="check"><input type="checkbox" id="fa-ativo"' + (a.ativo !== false ? ' checked' : '') + '> Aluno ativo</label>' +
      '<div class="modal-pe">' + (id ? '<button type="button" class="btn btn-perigo esq" id="fa-apagar">Excluir</button>' : '') + '<button type="button" class="btn btn-linha" onclick="App.modal.fechar()">Cancelar</button><button class="btn btn-tinta" id="fa-salvar">Salvar aluno</button></div></form>';
    A.modal.abrir(id ? 'Editar aluno' : 'Novo aluno', html, function (c) {
      var foto = a.foto || '';
      c.querySelector('#al-foto').onchange = function (e) {
        var f = e.target.files[0]; if (!f) return;
        BD.enviarFoto(f).then(function (url) { foto = url; c.querySelector('.foto-campo .avatar').innerHTML = '<img src="' + url + '" alt="">'; }).catch(A.erro);
      };
      c.querySelector('#f-aluno').onsubmit = function (ev) {
        ev.preventDefault();
        var btn = c.querySelector('#fa-salvar'); btn.disabled = true;
        var novo = Object.assign({}, H.aluno(id) || {}, {
          id: id || undefined, nome: $('#fa-nome').value.trim(), nascimento: $('#fa-nasc').value || null, fone: $('#fa-fone').value.trim(),
          modalidade: $('#fa-mod').value, turma: $('#fa-turma').value || null, faixa: $('#fa-faixa').value, grau: +$('#fa-grau').value || 0,
          inicio: $('#fa-inicio').value || null, desde: $('#fa-desde').value || null, publicar: $('#fa-pub').checked, autorizado: $('#fa-aut').checked,
          titulo: $('#fa-tit').value.trim(), bio: $('#fa-bio').value.trim(), ativo: $('#fa-ativo').checked, foto: foto
        });
        if (!novo.id) delete novo.id;
        delete novo.exemplo;
        var email = $('#fa-email').value.trim().toLowerCase(), quem = $('#fa-quem').value;
        BD.salvar('alunos', novo).then(function (salvo) {
          if (!email) return salvo;
          var p = S.d.perfis.find(function (x) { return x.email.toLowerCase() === email; });
          if (p) { if ((p.alunos || []).indexOf(salvo.id) < 0) p = Object.assign({}, p, { alunos: (p.alunos || []).concat(salvo.id) }); return BD.salvar('perfis', p).then(function () { return salvo; }); }
          return BD.salvar('perfis', { email: email, nome: quem === 'aluno' ? salvo.nome : 'Responsável de ' + salvo.nome.split(' ')[0], papel: quem, alunos: [salvo.id] }).then(function () { return salvo; });
        }).then(function () {
          var ped = pre && pre._pedido && S.d.pedidos.find(function (x) { return x.id === pre._pedido; });
          if (ped) return BD.salvar('pedidos', Object.assign({}, ped, { status: 'matriculado' }));
        }).then(function () { A.modal.fechar(); A.toast('Aluno salvo.'); return A.recarregar(); })
          .catch(function (e) { btn.disabled = false; A.erro(e); });
      };
      var ap = c.querySelector('#fa-apagar');
      if (ap) ap.onclick = function () {
        if (!confirm('Excluir ' + a.nome + '? Prefira desmarcar "Aluno ativo" para guardar o histórico.')) return;
        BD.excluir('alunos', id).then(function () { A.modal.fechar(); return A.recarregar(); }).catch(A.erro);
      };
    });
  }
  on('[data-editar-aluno]', 'click', function (b) { formAluno(b.dataset.editarAluno || null); });

  /* =========================== DIA DE EXAME =========================== */
  telas.exame = function () {
    var lista = ativos().slice().sort(function (x, y) {
      return (y.apto ? 1 : 0) - (x.apto ? 1 : 0) || H.progresso(y).pctAulas - H.progresso(x).pctAulas;
    });
    var aptos = lista.filter(function (a) { return a.apto; }).length;
    return V.cabeca('Graduação', 'Dia de exame', 'Os indicados pelos professores já vêm marcados. Confira a nova faixa de cada um e gradue todos de uma vez. Cada um ganha o certificado.') +
      '<form id="f-exame" class="tabela-env">' +
      '<div class="exame-linha" style="font:600 .68rem var(--f-mono);letter-spacing:.08em;text-transform:uppercase;color:var(--tinta-3);border-bottom:1.5px solid var(--tinta)"><span></span><span>Aluno</span><span>Nova faixa</span><span>Grau</span></div>' +
      lista.map(function (a) {
        var p = H.progresso(a), prox = U.proxima(a.faixa) || a.faixa;
        return '<label class="exame-linha"><input type="checkbox" name="ex" value="' + esc(a.id) + '"' + (a.apto ? ' checked' : '') + '>' +
          '<span>' + linhaPessoa(a, V.pilula(a.faixa, a.grau) + ' · ' + p.aulas + '/' + p.meta + ' aulas · ' + p.ok + '/' + p.tec + ' técnicas' + (a.apto ? ' · <b style="display:inline;color:var(--cinabre)">indicado</b>' : '')) + '</span>' +
          '<select data-para="' + esc(a.id) + '">' + opcoesFaixa(prox, a.faixa) + '</select>' +
          '<input type="number" min="0" max="10" value="' + (prox === 'preta' && a.faixa !== 'preta' ? 1 : prox === a.faixa ? (a.grau || 0) + 1 : 0) + '" data-grau="' + esc(a.id) + '" aria-label="Grau"></label>';
      }).join('') +
      '<div class="exame-barra"><b id="ex-cont">' + aptos + ' selecionado(s)</b><label style="display:flex;align-items:center;gap:.5rem;margin-left:auto">Data do exame <input type="date" id="ex-data" value="' + U.iso() + '"></label><button class="btn btn-carimbo">Graduar selecionados</button></div></form>';
  };
  on('#f-exame input[name=ex]', 'change', function () { $('#ex-cont').textContent = document.querySelectorAll('#f-exame input[name=ex]:checked').length + ' selecionado(s)'; });
  on('#f-exame', 'submit', function (f, e) {
    e.preventDefault();
    var sel = [].slice.call(document.querySelectorAll('#f-exame input[name=ex]:checked')).map(function (c) {
      return { id: c.value, faixa: document.querySelector('[data-para="' + c.value + '"]').value, grau: +document.querySelector('[data-grau="' + c.value + '"]').value || 0 };
    });
    if (!sel.length) return A.toast('Selecione pelo menos um aluno.');
    if (!confirm('Graduar ' + sel.length + ' aluno(s) em ' + U.data($('#ex-data').value) + '?')) return;
    BD.graduar(sel, $('#ex-data').value).then(function () { return A.carregar(); }).then(function () {
      var novos = S.d.graduacoes.slice(-sel.length);
      A.modal.abrir('Graduação registrada', '<p>' + sel.length + ' aluno(s) graduado(s). O mural do site e a área de cada aluno já estão atualizados.</p><ul class="lista">' + novos.map(function (g) {
        return '<li>' + U.faixaSVG(g.para, g.grau, 80) + '<div class="grow"><b>' + esc(g.nome) + '</b><small>faixa ' + U.faixa(g.para).nome.toLowerCase() + '</small></div><a class="btn btn-linha btn-peq" href="#certificado=' + esc(g.id) + '" onclick="App.modal.fechar()">Certificado</a></li>';
      }).join('') + '</ul>');
      A.render();
    }).catch(A.erro);
  });

  /* =========================== TÉCNICAS POR FAIXA =========================== */
  var tf = { mod: 'Hapkido', faixa: 'branca' };
  telas.tecnicas = function () {
    var lista = S.d.tecnicas.filter(function (t) { return t.modalidade === tf.mod && t.faixa === tf.faixa; }).sort(function (a, b) { return (a.ordem || 0) - (b.ordem || 0); });
    return V.cabeca('Currículo', 'Técnicas por faixa', 'O que o aluno precisa mostrar em cada faixa. Os professores aprovam item por item e o aluno acompanha na área dele.') +
      '<div class="filtros"><select id="tf-mod">' + T.modalidades.map(function (m) { return '<option' + (m === tf.mod ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select></div>' +
      '<div class="filhos">' + T.faixas.slice(0, -1).map(function (f) {
        var n = S.d.tecnicas.filter(function (t) { return t.modalidade === tf.mod && t.faixa === f.id; }).length;
        return '<button data-tf="' + f.id + '" aria-pressed="' + (f.id === tf.faixa) + '"><i style="width:18px;height:8px;border-radius:2px;background:' + f.cor + ';border:1px solid rgba(0,0,0,.2);display:inline-block;margin-left:.5rem"></i>' + f.nome + ' <small>(' + n + ')</small></button>';
      }).join('') + '</div>' +
      '<div class="grade-2"><div class="cartao"><h2>Faixa ' + U.faixa(tf.faixa).nome.toLowerCase() + ' <small>' + lista.length + ' técnicas</small></h2>' +
      (S.d.tecnicas.some(function (t) { return /^tc-/.test(t.id); }) ? '<p class="ajuda" style="color:var(--cinabre);font-weight:700">Lista de exemplo. Troque pelas técnicas reais da academia.</p>' : '') +
      '<ul class="lista">' + (lista.length ? lista.map(function (t) {
        return '<li><div class="grow"><b>' + esc(t.nome) + '</b><small>' + esc(t.descricao || '') + (t.video ? ' · com vídeo' : '') + '</small></div><button class="btn btn-linha btn-peq" data-tec="' + esc(t.id) + '">Editar</button></li>';
      }).join('') : '<li class="vazio">Nenhuma técnica nesta faixa.</li>') + '</ul></div>' +
      '<form class="cartao" id="f-tec"><h2>Adicionar técnica</h2><div class="campo"><label for="tc-n">Nome</label><input id="tc-n" required></div>' +
      '<div class="campo"><label for="tc-d">Como o professor avalia (opcional)</label><textarea id="tc-d" rows="2"></textarea></div>' +
      '<div class="campo"><label for="tc-v">Link de vídeo (YouTube, Instagram, opcional)</label><input id="tc-v" type="url" placeholder="https://"></div><button class="btn btn-tinta">Adicionar à faixa ' + U.faixa(tf.faixa).nome.toLowerCase() + '</button></form></div>';
  };
  on('#tf-mod', 'change', function (s) { tf.mod = s.value; A.render(); });
  on('[data-tf]', 'click', function (b) { tf.faixa = b.dataset.tf; A.render(); });
  on('#f-tec', 'submit', function (f, e) {
    e.preventDefault();
    var n = S.d.tecnicas.filter(function (t) { return t.modalidade === tf.mod && t.faixa === tf.faixa; }).length;
    BD.salvar('tecnicas', { modalidade: tf.mod, faixa: tf.faixa, nome: $('#tc-n').value.trim(), descricao: $('#tc-d').value.trim(), video: $('#tc-v').value.trim(), ordem: n })
      .then(function () { A.toast('Técnica adicionada.'); return A.recarregar(['tecnicas']); }).catch(A.erro);
  });
  on('[data-tec]', 'click', function (b) {
    var t = S.d.tecnicas.find(function (x) { return x.id === b.dataset.tec; });
    A.modal.abrir('Editar técnica', '<form id="f-tec2"><div class="campo"><label for="t2-n">Nome</label><input id="t2-n" required value="' + esc(t.nome) + '"></div>' +
      '<div class="campo"><label for="t2-d">Descrição</label><textarea id="t2-d">' + esc(t.descricao || '') + '</textarea></div><div class="campo"><label for="t2-v">Vídeo</label><input id="t2-v" type="url" value="' + esc(t.video || '') + '"></div>' +
      '<div class="modal-pe"><button type="button" class="btn btn-perigo esq" id="t2-apagar">Remover</button><button class="btn btn-tinta">Salvar</button></div></form>', function (c) {
        c.querySelector('#f-tec2').onsubmit = function (e) { e.preventDefault(); BD.salvar('tecnicas', Object.assign({}, t, { nome: $('#t2-n').value.trim(), descricao: $('#t2-d').value.trim(), video: $('#t2-v').value.trim() })).then(function () { A.modal.fechar(); return A.recarregar(['tecnicas']); }).catch(A.erro); };
        c.querySelector('#t2-apagar').onclick = function () { if (confirm('Remover a técnica?')) BD.excluir('tecnicas', t.id).then(function () { A.modal.fechar(); return A.recarregar(['tecnicas']); }).catch(A.erro); };
      });
  });

  /* =========================== PEDIDOS DE AULA EXPERIMENTAL =========================== */
  var ST = { novo: 'Novo', contatado: 'Contatado', agendado: 'Aula agendada', matriculado: 'Matriculado', arquivado: 'Arquivado' };
  telas.pedidos = function () {
    var lista = (S.d.pedidos || []).slice().sort(function (x, y) { return x.data < y.data ? 1 : -1; });
    return V.cabeca('Captação', 'Aulas experimentais', 'Pedidos que chegam pelo formulário do site.') +
      '<div class="tabela-env"><table><thead><tr><th>Data</th><th>Quem</th><th class="esconde-cel">Interesse</th><th>Status</th><th></th></tr></thead><tbody>' +
      (lista.length ? lista.map(function (p) {
        return '<tr><td>' + U.data(p.data) + '</td><td><b>' + esc(p.nome) + '</b><br><small>' + esc(p.idade || '') + (p.inclusao ? ' · <span class="tag vermelha">inclusão</span>' : '') + '</small>' + (p.obs ? '<br><small style="color:var(--tinta-3)">' + esc(p.obs) + '</small>' : '') + '</td>' +
          '<td class="esconde-cel">' + esc(p.modalidade || '') + '<br><small>' + (p.turma ? esc(H.nomeTurma(p.turma)) : 'turma a definir') + '</small></td>' +
          '<td><select data-status="' + esc(p.id) + '" style="min-height:40px;padding:.3rem .5rem">' + Object.keys(ST).map(function (k) { return '<option value="' + k + '"' + (k === p.status ? ' selected' : '') + '>' + ST[k] + '</option>'; }).join('') + '</select></td>' +
          '<td style="white-space:nowrap">' + (p.fone ? '<a class="btn btn-linha btn-peq" href="' + U.wa(p.fone, 'Olá, ' + p.nome.split(' ')[0] + '! Aqui é da Hapkido Botto, sobre a sua aula experimental.') + '" target="_blank" rel="noopener">WhatsApp</a> ' : '') +
          (p.status !== 'matriculado' ? '<button class="btn btn-tinta btn-peq" data-matricular="' + esc(p.id) + '">Matricular</button>' : '') + '</td></tr>';
      }).join('') : '<tr><td colspan="5" class="vazio">Nenhum pedido ainda.</td></tr>') + '</tbody></table></div>';
  };
  on('[data-status]', 'change', function (s) {
    BD.salvar('pedidos', Object.assign({}, S.d.pedidos.find(function (p) { return p.id === s.dataset.status; }), { status: s.value }))
      .then(function () { A.toast('Status atualizado.'); return A.recarregar(['pedidos']); }).catch(A.erro);
  });
  on('[data-matricular]', 'click', function (b) {
    var p = S.d.pedidos.find(function (x) { return x.id === b.dataset.matricular; });
    formAluno(null, { nome: p.nome, fone: p.fone, turma: p.turma, modalidade: p.modalidade === 'Senshi Kickboxing' ? p.modalidade : 'Hapkido', _pedido: p.id });
  });

  /* =========================== EQUIPE E ACESSOS =========================== */
  telas.equipe = function () {
    var equipe = S.d.perfis.filter(function (p) { return p.papel === 'mestre' || p.papel === 'professor'; });
    var outros = S.d.perfis.filter(function (p) { return p.papel === 'aluno' || p.papel === 'responsavel'; });
    return V.cabeca('Gestão', 'Equipe e acessos', 'Quem entra no sistema e o que cada um pode fazer.', '<button class="btn btn-carimbo" data-prof="">+ Novo professor</button>') +
      '<div class="cartao" style="margin-bottom:1.2rem"><h2>Professores e mestre</h2><ul class="lista">' + equipe.map(function (p) {
        var ts = S.d.turmas.filter(function (t) { return t.professor === p.id; }).map(function (t) { return t.nome; });
        return '<li>' + V.avatar(H.aluno((p.alunos || [])[0]) || { nome: p.nome }, 44) + '<div class="grow"><b>' + esc(p.nome) + ' <span class="tag ' + (p.papel === 'mestre' ? 'ouro' : '') + '">' + p.papel + '</span></b><small>' + esc(p.email) + ' · ' + (ts.length ? esc(ts.join(', ')) : 'sem turma') + '</small></div>' +
          (p.papel !== 'mestre' ? '<button class="btn btn-linha btn-peq" data-prof="' + esc(p.id) + '">Editar</button>' : '') + '</li>';
      }).join('') + '</ul></div>' +
      '<div class="grade-2"><div class="cartao"><h2>O que cada cargo faz</h2><ul class="lista">' +
      '<li><div class="grow"><b>Mestre</b><small>Tudo: alunos, exame, técnicas, turmas, equipe, site e pedidos.</small></div></li>' +
      '<li><div class="grow"><b>Professor</b><small>Chamada das suas turmas, aprovar técnicas, indicar para exame e publicar avisos.</small></div></li>' +
      '<li><div class="grow"><b>Aluno</b><small>Carteirinha com QR, jornada, presenças, certificados e eventos.</small></div></li>' +
      '<li><div class="grow"><b>Responsável</b><small>O mesmo do aluno, para cada filho ligado ao e-mail dele.</small></div></li></ul></div>' +
      '<div class="cartao"><h2>Acessos de alunos e responsáveis <small>' + outros.length + '</small></h2><ul class="lista">' + (outros.length ? outros.map(function (p) {
        var nomes = (p.alunos || []).map(function (id) { var a = H.aluno(id); return a ? a.nome : ''; }).filter(Boolean);
        return '<li><div class="grow"><b>' + esc(p.nome) + '</b><small>' + esc(p.email) + ' · ' + (p.papel === 'responsavel' ? 'responsável por ' : '') + esc(nomes.join(', ')) + '</small></div><button class="btn btn-perigo btn-peq" data-tirar-acesso="' + esc(p.id) + '">Remover</button></li>';
      }).join('') : '<li class="vazio">Crie o acesso no cadastro do aluno.</li>') + '</ul></div></div>';
  };
  on('[data-tirar-acesso]', 'click', function (b) {
    if (!confirm('Remover este acesso? A pessoa não entra mais na área do aluno.')) return;
    BD.excluir('perfis', b.dataset.tirarAcesso).then(function () { return A.recarregar(['perfis']); }).catch(A.erro);
  });
  on('[data-prof]', 'click', function (b) {
    var p = S.d.perfis.find(function (x) { return x.id === b.dataset.prof; }) || { nome: '', email: '', papel: 'professor', alunos: [] };
    var pretas = S.d.alunos.filter(function (a) { return a.faixa === 'preta' || U.idxFaixa(a.faixa) >= 5; });
    A.modal.abrir(p.id ? 'Editar professor' : 'Novo professor', '<form id="f-prof"><div class="campo"><label for="pf-n">Nome</label><input id="pf-n" required value="' + esc(p.nome) + '"></div>' +
      '<div class="campo"><label for="pf-e">E-mail de login</label><input id="pf-e" type="email" required value="' + esc(p.email) + '"></div>' +
      '<div class="campo"><label for="pf-a">É também aluno graduado? (liga a ficha de faixa dele)</label><select id="pf-a"><option value="">Não ligar</option>' + pretas.map(function (a) { return '<option value="' + esc(a.id) + '"' + ((p.alunos || [])[0] === a.id ? ' selected' : '') + '>' + esc(a.nome) + ' · ' + U.faixa(a.faixa).nome + '</option>'; }).join('') + '</select></div>' +
      '<p class="ajuda" style="font-size:.85rem">As turmas de cada professor são escolhidas em Turmas e horários. Ele entra em "Primeiro acesso" com este e-mail.</p>' +
      '<div class="modal-pe">' + (p.id ? '<button type="button" class="btn btn-perigo esq" id="pf-apagar">Remover acesso</button>' : '') + '<button class="btn btn-tinta">Salvar</button></div></form>', function (c) {
        c.querySelector('#f-prof').onsubmit = function (e) {
          e.preventDefault();
          var al = $('#pf-a').value;
          BD.salvar('perfis', Object.assign({}, p, { nome: $('#pf-n').value.trim(), email: $('#pf-e').value.trim().toLowerCase(), papel: 'professor', alunos: al ? [al] : [] }))
            .then(function () { A.modal.fechar(); A.toast('Professor salvo.'); return A.recarregar(['perfis']); }).catch(A.erro);
        };
        var ap = c.querySelector('#pf-apagar');
        if (ap) ap.onclick = function () { if (confirm('Remover o acesso de ' + p.nome + '?')) BD.excluir('perfis', p.id).then(function () { A.modal.fechar(); return A.recarregar(['perfis']); }).catch(A.erro); };
      });
  });

  /* =========================== TURMAS E HORÁRIOS =========================== */
  telas.turmas = function () {
    var lista = S.d.turmas.slice().sort(function (a, b) { return (a.ordem || 0) - (b.ordem || 0); });
    return V.cabeca('Gestão', 'Turmas e horários', 'O que estiver aqui aparece na grade do site.', '<button class="btn btn-carimbo" data-turma="">+ Nova turma</button>') +
      '<div class="tabela-env"><table><thead><tr><th>Turma</th><th>Dias</th><th class="esconde-cel">Horário</th><th class="esconde-cel">Professor</th><th>Alunos</th><th></th></tr></thead><tbody>' +
      lista.map(function (t) {
        var prof = H.perfil(t.professor), n = ativos().filter(function (a) { return a.turma === t.id; }).length;
        return '<tr><td><b>' + esc(t.nome) + '</b><br><small>' + esc(t.modalidade) + (t.publico ? ' · ' + esc(t.publico) : '') + '</small></td><td>' + ((t.dias || []).length ? t.dias.map(function (d) { return d.slice(0, 3); }).join(', ') : '<span class="tag vermelha">a confirmar</span>') + '</td>' +
          '<td class="esconde-cel">' + (t.hora ? esc(t.hora) : '<span class="tag vermelha">a confirmar</span>') + '</td><td class="esconde-cel">' + (prof ? esc(prof.nome) : '—') + '</td><td>' + n + '</td><td><button class="btn btn-linha btn-peq" data-turma="' + esc(t.id) + '">Editar</button></td></tr>';
      }).join('') + '</tbody></table></div>';
  };
  on('[data-turma]', 'click', function (b) {
    var t = H.turma(b.dataset.turma) || { nome: '', modalidade: 'Hapkido', dias: [], hora: '', publico: '', professor: '', ordem: S.d.turmas.length };
    var profs = S.d.perfis.filter(function (p) { return p.papel === 'mestre' || p.papel === 'professor'; });
    A.modal.abrir(t.id ? 'Editar turma' : 'Nova turma', '<form id="f-turma"><div class="campo"><label for="tu-n">Nome da turma</label><input id="tu-n" required value="' + esc(t.nome) + '" placeholder="ex.: Hapkido Kids"></div>' +
      '<div class="duas"><div class="campo"><label for="tu-m">Modalidade</label><select id="tu-m">' + T.modalidades.map(function (m) { return '<option' + (m === t.modalidade ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select></div>' +
      '<div class="campo"><label for="tu-p">Público</label><input id="tu-p" value="' + esc(t.publico || '') + '" placeholder="ex.: 6 a 12 anos"></div></div>' +
      '<div class="campo"><span class="rotulo">Dias</span><div class="dias-escolha">' + T.dias.map(function (d) { return '<label><input type="checkbox" name="tu-d" value="' + d + '"' + ((t.dias || []).indexOf(d) >= 0 ? ' checked' : '') + '><span>' + d + '</span></label>'; }).join('') + '</div></div>' +
      '<div class="duas"><div class="campo"><label for="tu-h">Horário</label><input id="tu-h" value="' + esc(t.hora || '') + '" placeholder="ex.: 18h às 19h"></div>' +
      '<div class="campo"><label for="tu-pr">Professor</label><select id="tu-pr"><option value="">Sem professor</option>' + profs.map(function (p) { return '<option value="' + esc(p.id) + '"' + (p.id === t.professor ? ' selected' : '') + '>' + esc(p.nome) + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="modal-pe">' + (t.id ? '<button type="button" class="btn btn-perigo esq" id="tu-apagar">Excluir turma</button>' : '') + '<button class="btn btn-tinta">Salvar</button></div></form>', function (c) {
        c.querySelector('#f-turma').onsubmit = function (e) {
          e.preventDefault();
          var dias = [].slice.call(c.querySelectorAll('input[name=tu-d]:checked')).map(function (x) { return x.value; });
          BD.salvar('turmas', Object.assign({}, t, { nome: $('#tu-n').value.trim(), modalidade: $('#tu-m').value, publico: $('#tu-p').value.trim(), dias: dias, hora: $('#tu-h').value.trim(), professor: $('#tu-pr').value || null }))
            .then(function () { A.modal.fechar(); A.toast('Turma salva.'); return A.recarregar(['turmas']); }).catch(A.erro);
        };
        var ap = c.querySelector('#tu-apagar');
        if (ap) ap.onclick = function () { if (confirm('Excluir a turma? Os alunos dela ficam sem turma.')) BD.excluir('turmas', t.id).then(function () { A.modal.fechar(); return A.recarregar(['turmas']); }).catch(A.erro); };
      });
  });

  /* =========================== SITE E GALERIA =========================== */
  telas.site = function () {
    var gal = (S.d.galeria || []).slice().sort(function (a, b) { return (a.ordem || 0) - (b.ordem || 0); });
    var dep = S.d.depoimentos || [];
    return V.cabeca('Gestão', 'Site e galeria', 'O que muda aqui aparece no site na hora.', '<a class="btn btn-linha" href="index.html" target="_blank">Abrir o site</a>') +
      '<div class="cartao" style="margin-bottom:1.2rem"><h2>Galeria de fotos <label class="btn btn-tinta btn-peq" for="gl-nova">+ Adicionar foto</label></h2><input type="file" id="gl-nova" accept="image/*" hidden>' +
      '<div class="galeria-adm">' + gal.map(function (g, i) {
        return '<figure><img src="' + esc(g.src) + '" alt=""><figcaption><input value="' + esc(g.legenda || '') + '" data-legenda="' + esc(g.id) + '" aria-label="Legenda" style="min-height:36px;padding:.3rem .5rem;font-size:.82rem"></figcaption>' +
          '<div class="acoes-foto"><button data-mover="' + i + '" data-dir="-1" aria-label="Mover para trás">←</button><button data-mover="' + i + '" data-dir="1" aria-label="Mover para frente">→</button><button data-tirar-foto="' + esc(g.id) + '" aria-label="Remover">✕</button></div></figure>';
      }).join('') + '</div></div>' +
      '<div class="grade-2"><div class="cartao"><h2>Depoimentos <button class="btn btn-tinta btn-peq" data-depo="">+ Novo</button></h2>' +
      '<p class="ajuda">A seção de depoimentos só aparece no site quando tiver pelo menos um. Use frases reais, com autorização.</p><ul class="lista">' + (dep.length ? dep.map(function (d) {
        return '<li><div class="grow"><b>' + esc(d.nome) + '</b><small>“' + esc(d.texto.slice(0, 90)) + (d.texto.length > 90 ? '…' : '') + '”</small></div><button class="btn btn-linha btn-peq" data-depo="' + esc(d.id) + '">Editar</button></li>';
      }).join('') : '<li class="vazio">Nenhum depoimento ainda.</li>') + '</ul></div>' +
      '<form class="cartao" id="f-config"><h2>Contato</h2><div class="campo"><label for="cf-wa">WhatsApp da aula experimental (com DDD)</label><input id="cf-wa" type="tel" placeholder="71 9…"></div>' +
      '<p class="ajuda">Com o número preenchido, o formulário do site abre a conversa no WhatsApp da academia depois de registrar o pedido.</p><button class="btn btn-tinta">Salvar</button></form></div>';
  };
  telas.site_depois = function () { BD.config().then(function (c) { var w = $('#cf-wa'); if (w) w.value = c.whatsappVisivel || c.whatsapp || ''; }); };
  on('#f-config', 'submit', function (f, e) {
    e.preventDefault(); var v = $('#cf-wa').value.trim();
    BD.config().then(function (c) { return BD.salvarConfig(Object.assign({}, c, { whatsapp: U.digitos(v), whatsappVisivel: v })); }).then(function () { A.toast('Contato salvo.'); }).catch(A.erro);
  });
  on('#gl-nova', 'change', function (i) {
    var f = i.files[0]; if (!f) return;
    BD.enviarFoto(f).then(function (url) { return BD.salvar('galeria', { src: url, legenda: '', ordem: (S.d.galeria || []).length }); })
      .then(function () { A.toast('Foto adicionada.'); return A.recarregar(['galeria']); }).catch(A.erro);
  });
  on('[data-legenda]', 'change', function (i) {
    var g = S.d.galeria.find(function (x) { return x.id === i.dataset.legenda; });
    BD.salvar('galeria', Object.assign({}, g, { legenda: i.value.trim() })).then(function () { A.toast('Legenda salva.'); return A.carregar(['galeria']); }).catch(A.erro);
  });
  on('[data-tirar-foto]', 'click', function (b) { if (confirm('Remover esta foto da galeria?')) BD.excluir('galeria', b.dataset.tirarFoto).then(function () { return A.recarregar(['galeria']); }).catch(A.erro); });
  on('[data-mover]', 'click', function (b) {
    var gal = S.d.galeria.slice().sort(function (a, c) { return (a.ordem || 0) - (c.ordem || 0); }), i = +b.dataset.mover, j = i + (+b.dataset.dir);
    if (j < 0 || j >= gal.length) return;
    var x = gal[i]; gal[i] = gal[j]; gal[j] = x;
    Promise.all(gal.map(function (g, k) { return BD.salvar('galeria', Object.assign({}, g, { ordem: k })); })).then(function () { return A.recarregar(['galeria']); }).catch(A.erro);
  });
  on('[data-depo]', 'click', function (b) {
    var d = (S.d.depoimentos || []).find(function (x) { return x.id === b.dataset.depo; }) || { nome: '', papel: '', texto: '' };
    A.modal.abrir(d.id ? 'Editar depoimento' : 'Novo depoimento', '<form id="f-depo"><div class="duas"><div class="campo"><label for="dp-n">Nome</label><input id="dp-n" required value="' + esc(d.nome) + '"></div><div class="campo"><label for="dp-p">Quem é</label><input id="dp-p" value="' + esc(d.papel || '') + '" placeholder="ex.: aluna há 3 anos"></div></div>' +
      '<div class="campo"><label for="dp-t">Depoimento</label><textarea id="dp-t" required>' + esc(d.texto) + '</textarea></div><div class="modal-pe">' + (d.id ? '<button type="button" class="btn btn-perigo esq" id="dp-apagar">Apagar</button>' : '') + '<button class="btn btn-tinta">Salvar</button></div></form>', function (c) {
        c.querySelector('#f-depo').onsubmit = function (e) { e.preventDefault(); BD.salvar('depoimentos', Object.assign({}, d, { nome: $('#dp-n').value.trim(), papel: $('#dp-p').value.trim(), texto: $('#dp-t').value.trim(), ordem: d.ordem || 0 })).then(function () { A.modal.fechar(); return A.recarregar(['depoimentos']); }).catch(A.erro); };
        var ap = c.querySelector('#dp-apagar'); if (ap) ap.onclick = function () { BD.excluir('depoimentos', d.id).then(function () { A.modal.fechar(); return A.recarregar(['depoimentos']); }).catch(A.erro); };
      });
  });
})();
