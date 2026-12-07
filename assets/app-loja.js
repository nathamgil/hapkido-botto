/* =====================================================================
   Painel do mestre — Loja (pedidos, peças, configuração)
   ===================================================================== */
(function () {
  var A = window.App, S = A.S, V = A.V, U = A.U, esc = A.esc, telas = A.telas, $ = A.$;
  var on = function (sel, ev, fn) { document.addEventListener(ev, function (e) { var t = e.target.closest(sel); if (t) fn(t, e); }); };
  var aba = 'pedidos', filtro = 'abertos', cfg = null;
  var peca = function (id) { return (S.d.produtos || []).find(function (p) { return p.id === id; }); };
  function carregarCfg() { return BD.config().then(function (c) { cfg = c || {}; cfg.loja = cfg.loja || {}; }); }

  telas.loja = function () {
    if (!cfg) { carregarCfg().then(A.render); return '<p>Carregando…</p>'; }
    var vs = S.d.vendas || [];
    var validos = vs.filter(function (v) { return ['pago', 'separado', 'entregue'].indexOf(v.status) >= 0; });
    var fat = validos.reduce(function (s, v) { return s + v.total; }, 0);
    var kpis = '<div class="kpis">' +
      '<div class="kpi"><span>Esperando Pix</span><b>' + vs.filter(function (v) { return v.status === 'novo'; }).length + '</b><small>' + vs.filter(function (v) { return v.status === 'novo' && v.avisouPagamento; }).length + ' avisaram que pagaram</small></div>' +
      '<div class="kpi"><span>Pra entregar</span><b>' + vs.filter(function (v) { return v.status === 'pago' || v.status === 'separado'; }).length + '</b><small>pagos ou separados</small></div>' +
      '<div class="kpi"><span>Faturado</span><b>' + U.reais(fat).replace('R$ ', '') + '</b><small>pedidos pagos</small></div>' +
      '<div class="kpi"><span>Peças vendidas</span><b>' + validos.reduce(function (s, v) { return s + v.itens.reduce(function (a, i) { return a + i.qt; }, 0); }, 0) + '</b><small>' + (S.d.produtos || []).length + ' no catálogo</small></div></div>';
    var abas = '<div class="abas-loja" role="tablist">' + [['pedidos', 'Pedidos'], ['pecas', 'Peças'], ['config', 'Pix e regras']].map(function (a) {
      return '<button role="tab" aria-selected="' + (a[0] === aba) + '" data-aba-loja="' + a[0] + '">' + a[1] + '</button>'; }).join('') + '</div>';
    return V.cabeca('Gestão', 'Loja', 'O que entra aqui aparece em loja.html na hora.', '<a class="btn btn-linha" href="loja.html" target="_blank">Abrir a loja</a>') +
      kpis + abas + (aba === 'pedidos' ? pedidos(vs) : aba === 'pecas' ? pecas() : config());
  };

  /* ---------- pedidos ---------- */
  function resumo(v) { return v.itens.map(function (i) { var p = peca(i.p); return i.qt + 'x ' + (p ? p.nome : 'peça') + ' ' + [i.cor, i.tam].filter(Boolean).join(' ') + (i.nome ? ' “' + i.nome + '”' : ''); }).join('<br>'); }
  function msg(v) {
    var n = v.nome.split(' ')[0];
    return { novo: 'Olá, ' + n + '! Recebemos seu pedido ' + v.id + ' na loja da Hapkido Botto (' + U.reais(v.total) + '). Assim que o Pix cair a gente confirma por aqui.',
      pago: 'Olá, ' + n + '! Pix do pedido ' + v.id + ' confirmado. ' + U.ENTREGA[v.entrega] + ': a gente avisa quando estiver separado.',
      separado: 'Olá, ' + n + '! Seu pedido ' + v.id + ' está separado. ' + U.ENTREGA[v.entrega] + '.',
      entregue: 'Valeu, ' + n + '! Pedido ' + v.id + ' entregue. Bons treinos!',
      cancelado: 'Olá, ' + n + ', o pedido ' + v.id + ' foi cancelado. Qualquer dúvida, fale com a academia.' }[v.status];
  }
  function pedidos(vs) {
    var lista = vs.filter(function (v) { return filtro === 'todos' || (filtro === 'abertos' ? ['entregue', 'cancelado'].indexOf(v.status) < 0 : v.status === filtro); })
      .sort(function (a, b) { return a.data < b.data ? 1 : -1; });
    var retirada = vs.filter(function (v) { return ['pago', 'separado'].indexOf(v.status) >= 0 && v.entrega !== 'salvador'; });
    return '<div class="filtros-loja">' + [['abertos', 'Em aberto'], ['novo', 'Esperando Pix'], ['pago', 'Pagos'], ['entregue', 'Entregues'], ['todos', 'Todos']].map(function (f) {
      return '<button aria-pressed="' + (f[0] === filtro) + '" data-fv="' + f[0] + '">' + f[1] + '</button>'; }).join('') + '</div>' +
      '<div class="tabela-env"><table><thead><tr><th>Pedido</th><th>Quem</th><th class="esconde-cel">Itens</th><th>Total</th><th>Status</th><th></th></tr></thead><tbody>' +
      (lista.length ? lista.map(function (v) {
        return '<tr><td><b class="mono">' + esc(v.id) + '</b><br><small>' + U.data(v.data) + '</small></td>' +
          '<td><b>' + esc(v.nome) + '</b>' + (v.aluno ? ' <span class="tag">aluno</span>' : '') + '<br><small>' + U.ENTREGA[v.entrega] + '</small>' + (v.avisouPagamento && v.status === 'novo' ? '<br><span class="tag vermelha">disse que pagou</span>' : '') + '</td>' +
          '<td class="esconde-cel"><small>' + resumo(v) + '</small></td><td><b>' + U.reais(v.total) + '</b>' + (v.desconto ? '<br><small>− ' + U.reais(v.desconto) + '</small>' : '') + '</td>' +
          '<td><select data-st-venda="' + esc(v.id) + '" style="min-height:40px;padding:.3rem .5rem">' + Object.keys(U.STATUS_VENDA).map(function (k) { return '<option value="' + k + '"' + (k === v.status ? ' selected' : '') + '>' + U.STATUS_VENDA[k] + '</option>'; }).join('') + '</select></td>' +
          '<td>' + (v.fone ? '<a class="btn btn-linha btn-peq" target="_blank" rel="noopener" href="' + U.wa(v.fone, msg(v)) + '">WhatsApp</a>' : '<small>sem fone</small>') + '</td></tr>';
      }).join('') : '<tr><td colspan="6" class="vazio">Nenhum pedido aqui.</td></tr>') + '</tbody></table></div>' +
      '<div class="cartao" style="margin-top:1.2rem"><h2>Lista de entrega no treino <small>' + retirada.length + ' pedido(s)</small> <button class="btn btn-linha btn-peq" onclick="window.print()">Imprimir</button></h2>' +
      (retirada.length ? '<ul class="lista">' + retirada.map(function (v) { return '<li><div class="grow"><b>' + esc(v.nome) + ' · ' + esc(v.id) + '</b><small>' + resumo(v).replace(/<br>/g, ' · ') + ' — ' + U.ENTREGA[v.entrega] + '</small></div><span class="tag">' + U.STATUS_VENDA[v.status] + '</span></li>'; }).join('') + '</ul>' : '<p class="vazio">Nada pra entregar agora.</p>') + '</div>';
  }
  on('[data-aba-loja]', 'click', function (b) { aba = b.dataset.abaLoja; A.render(); });
  on('[data-fv]', 'click', function (b) { filtro = b.dataset.fv; A.render(); });
  on('[data-st-venda]', 'change', function (s) {
    BD.statusVenda(s.dataset.stVenda, s.value).then(function () { A.toast(s.dataset.stVenda + ': ' + U.STATUS_VENDA[s.value] + '.'); return A.recarregar(['vendas', 'produtos']); }).catch(A.erro);
  });

  /* ---------- peças ---------- */
  var ST_PECA = { disponivel: 'À venda', drop: 'Drop (data marcada)', 'em-breve': 'Em breve', esgotado: 'Esgotado' };
  function pecas() {
    var ps = (S.d.produtos || []).slice().sort(function (a, b) { return (a.ordem || 0) - (b.ordem || 0); });
    return '<p style="margin:0 0 1rem"><button class="btn btn-carimbo" data-peca-ed="">+ Nova peça</button></p><div class="pecas-adm">' + ps.map(function (p) {
      var est = U.estoque(p), vend = (S.d.vendas || []).filter(function (v) { return v.status !== 'cancelado'; }).reduce(function (s, v) { return s + v.itens.filter(function (i) { return i.p === p.id; }).reduce(function (a, i) { return a + i.qt; }, 0); }, 0);
      return '<article class="peca-adm"><div class="peca-arte">' + ((p.imgs || [])[0] && p.arte === 'foto' ? '<img src="' + esc(p.imgs[0]) + '" alt="">' : HBArte.svg(p)) + '</div>' +
        '<div><b>' + esc(p.nome) + '</b><small>' + esc(p.cat || '') + ' · ' + (p.preco ? U.reais(p.preco) : 'sem preço') + '</small>' +
        '<small><span class="tag' + (p.status === 'drop' ? ' vermelha' : '') + '">' + ST_PECA[p.status] + '</span> ' + (est ? est + ' em estoque' : '<span class="tag vermelha">sem estoque</span>') + ' · ' + vend + ' vendida(s)</small>' +
        '<div class="acoes-peca"><button class="btn btn-linha btn-peq" data-peca-ed="' + esc(p.id) + '">Editar</button><a class="btn btn-linha btn-peq" href="loja.html#peca=' + esc(p.id) + '" target="_blank">Ver</a></div></div></article>';
    }).join('') + '</div>';
  }
  var ARTES = { dobok: 'Dobok', camiseta: 'Camiseta (frente)', personalizada: 'Camiseta (costas, com nome)', moletom: 'Moletom', caneca: 'Caneca', faixa: 'Faixa', garrafa: 'Garrafa', patch: 'Patch / selo' };
  on('[data-peca-ed]', 'click', function (b) {
    var p = peca(b.dataset.pecaEd) || { nome: '', cat: 'Camisetas', arte: 'camiseta', preco: 0, status: 'disponivel', drop: '', limitada: false, personaliza: false, desc: '', cores: ['Preta'], tamanhos: { P: 0, M: 0, G: 0 }, imgs: [], ordem: (S.d.produtos || []).length };
    var tams = Object.keys(p.tamanhos || {}).map(function (t) { return t + ':' + p.tamanhos[t]; }).join(', ');
    A.modal.abrir(p.id ? 'Editar peça' : 'Nova peça', '<form id="f-peca">' +
      '<div class="campo"><label for="pc-n">Nome</label><input id="pc-n" required value="' + esc(p.nome) + '"></div>' +
      '<div class="duas"><div class="campo"><label for="pc-c">Categoria</label><input id="pc-c" value="' + esc(p.cat || '') + '" list="pc-cats"><datalist id="pc-cats"><option>Uniforme</option><option>Camisetas</option><option>Acessórios</option></datalist></div>' +
      '<div class="campo"><label for="pc-p">Preço (R$)</label><input id="pc-p" type="number" step="0.01" min="0" value="' + (p.preco || '') + '"></div></div>' +
      '<div class="campo"><label for="pc-d">Descrição</label><textarea id="pc-d" style="min-height:80px">' + esc(p.desc || '') + '</textarea></div>' +
      '<div class="duas"><div class="campo"><label for="pc-s">Situação</label><select id="pc-s">' + Object.keys(ST_PECA).map(function (k) { return '<option value="' + k + '"' + (k === p.status ? ' selected' : '') + '>' + ST_PECA[k] + '</option>'; }).join('') + '</select></div>' +
      '<div class="campo"><label for="pc-dr">Data do drop</label><input id="pc-dr" type="datetime-local" value="' + esc(p.drop || '') + '"></div></div>' +
      '<div class="campo"><label for="pc-co">Cores (separadas por vírgula)</label><input id="pc-co" value="' + esc((p.cores || []).join(', ')) + '"></div>' +
      '<div class="campo"><label for="pc-t">Tamanhos e estoque</label><input id="pc-t" value="' + esc(tams) + '" placeholder="P:5, M:8, G:4  ou  Única:20"><small class="ajuda">Tamanho, dois-pontos, quantidade. Separe com vírgula.</small></div>' +
      '<div class="duas"><div class="campo"><label for="pc-a">Desenho</label><select id="pc-a">' + Object.keys(ARTES).map(function (k) { return '<option value="' + k + '"' + (k === p.arte ? ' selected' : '') + '>' + ARTES[k] + '</option>'; }).join('') + '</select></div>' +
      '<div class="campo"><span class="rotulo">Foto real (opcional)</span><input type="file" id="pc-f" accept="image/*"><small class="ajuda">' + ((p.imgs || []).length ? (p.imgs.length + ' foto(s) já cadastrada(s)') : 'Aparece junto do desenho.') + '</small></div></div>' +
      '<label class="check"><input type="checkbox" id="pc-l"' + (p.limitada ? ' checked' : '') + '> Edição limitada (mostra "restam X")</label>' +
      '<label class="check" style="margin-top:.5rem"><input type="checkbox" id="pc-pe"' + (p.personaliza ? ' checked' : '') + '> Cliente escreve o nome dele na peça</label>' +
      '<div class="modal-pe">' + (p.id ? '<button type="button" class="btn btn-perigo esq" id="pc-apagar">Apagar peça</button>' : '') + '<button class="btn btn-tinta">Salvar</button></div></form>', function (c) {
        c.querySelector('#f-peca').onsubmit = function (e) {
          e.preventDefault();
          var t = {}; $('#pc-t').value.split(',').forEach(function (x) { var m = x.split(':'); if (m[0].trim()) t[m[0].trim()] = Math.max(0, parseInt(m[1], 10) || 0); });
          if (!Object.keys(t).length) return A.toast('Informe pelo menos um tamanho.');
          var novo = Object.assign({}, p, { nome: $('#pc-n').value.trim(), cat: $('#pc-c').value.trim(), preco: +$('#pc-p').value || 0, desc: $('#pc-d').value.trim(),
            status: $('#pc-s').value, drop: $('#pc-dr').value, cores: $('#pc-co').value.split(',').map(function (x) { return x.trim(); }).filter(Boolean),
            tamanhos: t, arte: $('#pc-a').value, limitada: $('#pc-l').checked, personaliza: $('#pc-pe').checked });
          if (novo.status === 'drop' && !novo.drop) return A.toast('Drop precisa de data.');
          var f = $('#pc-f').files[0];
          (f ? BD.enviarFoto(f).then(function (url) { novo.imgs = [url].concat(novo.imgs || []); }) : Promise.resolve())
            .then(function () { return BD.salvar('produtos', novo); })
            .then(function () { A.modal.fechar(); A.toast('Peça salva. Já está na loja.'); return A.recarregar(['produtos']); }).catch(A.erro);
        };
        var ap = c.querySelector('#pc-apagar');
        if (ap) ap.onclick = function () { if (confirm('Apagar esta peça da loja?')) BD.excluir('produtos', p.id).then(function () { A.modal.fechar(); return A.recarregar(['produtos']); }).catch(A.erro); };
      });
  });

  /* ---------- aluno: minhas compras ---------- */
  telas.compras = function () {
    var meus = (S.eu.alunos || []);
    var vs = (S.d.vendas || []).filter(function (v) { return v.aluno && meus.indexOf(v.aluno) >= 0; }).sort(function (a, b) { return a.data < b.data ? 1 : -1; });
    var ps = (S.d.produtos || []).filter(function (p) { return p.status !== 'esgotado' && U.estoque(p) > 0; }).sort(function (a, b) { return (a.ordem || 0) - (b.ordem || 0); }).slice(0, 4);
    return V.cabeca('Loja', 'Loja da academia', 'Logado, você paga o preço de aluno e compra os drops 24 horas antes.', '<a class="btn btn-carimbo" href="loja.html">Abrir a loja</a>') +
      '<div class="pecas-vitrine">' + ps.map(function (p) { return '<a href="loja.html#peca=' + esc(p.id) + '">' + HBArte.svg(p) + '<b>' + esc(p.nome) + '</b></a>'; }).join('') + '</div>' +
      '<div class="cartao" style="margin-top:1.2rem"><h2>Minhas compras <small>' + vs.length + '</small></h2>' + (vs.length ? '<ul class="lista">' + vs.map(function (v) {
        return '<li><div class="grow"><b>' + esc(v.id) + ' · ' + U.reais(v.total) + '</b><small>' + U.data(v.data) + ' · ' + resumo(v).replace(/<br>/g, ' · ') + '</small></div><span class="tag' + (v.status === 'novo' ? ' vermelha' : '') + '">' + U.STATUS_VENDA[v.status] + '</span></li>';
      }).join('') + '</ul>' : '<p class="vazio">Nenhuma compra ainda.</p>') + '</div>';
  };

  /* ---------- configuração ---------- */
  function config() {
    var l = cfg.loja;
    return '<form class="cartao" id="f-loja-cfg" style="max-width:640px"><h2>Pix e regras da loja</h2>' +
      '<div class="duas"><div class="campo"><label for="lc-k">Chave Pix</label><input id="lc-k" value="' + esc(l.pixChave || '') + '" placeholder="CNPJ, e-mail ou celular"></div>' +
      '<div class="campo"><label for="lc-n">Nome no Pix</label><input id="lc-n" value="' + esc(l.pixNome || '') + '" maxlength="25"></div></div>' +
      '<div class="duas"><div class="campo"><label for="lc-w">WhatsApp da loja</label><input id="lc-w" type="tel" value="' + esc(l.whats || '') + '" placeholder="71 9 0000-0000"></div>' +
      '<div class="campo"><label for="lc-d">Desconto de aluno (%)</label><input id="lc-d" type="number" min="0" max="50" value="' + (l.desconto != null ? l.desconto : 10) + '"></div></div>' +
      '<label class="check"><input type="checkbox" id="lc-demo"' + (l.demo ? ' checked' : '') + '> Mostrar aviso de demonstração na loja</label>' +
      '<p class="ajuda" style="margin-top:1rem">O Pix é estático: o pagamento cai direto na conta da academia e alguém confere no extrato antes de marcar como pago.</p>' +
      '<div class="modal-pe"><button class="btn btn-tinta">Salvar</button></div></form>';
  }
  document.addEventListener('submit', function (e) {
    if (e.target.id !== 'f-loja-cfg') return;
    e.preventDefault();
    var nova = { pixChave: $('#lc-k').value.trim(), pixNome: $('#lc-n').value.trim() || 'HAPKIDO BOTTO', pixCidade: (cfg.loja || {}).pixCidade || 'SALVADOR',
      whats: U.digitos($('#lc-w').value), desconto: Math.max(0, Math.min(50, +$('#lc-d').value || 0)), demo: $('#lc-demo').checked };
    BD.config().then(function (c) { cfg = Object.assign({}, c, { loja: Object.assign({}, (c || {}).loja, nova) }); return BD.salvarConfig(cfg); }).then(function () { A.toast('Loja configurada.'); }).catch(A.erro);
  });
})();
