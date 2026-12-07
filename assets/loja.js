/* =====================================================================
   Hapkido Botto — loja (catálogo, drop, sacola, Pix, acompanhar pedido)
   Modelo: a loja do Collective Runners, adaptada à academia.
   Aluno logado (qualquer perfil da área do aluno) paga o preço de aluno
   e compra drop 24h antes.
   ===================================================================== */
(function () {
  var U = BD.U, E = U.esc, R = U.reais;
  var $ = function (s) { return document.querySelector(s); };
  var db = { produtos: [], cfg: {} }, eu = null;

  function toast(t) { var el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { el.classList.remove('on'); }, 2800); }
  var desc = function () { return eu ? (+db.cfg.desconto || 0) : 0; };
  var precoAluno = function (p) { return Math.round(p.preco * (100 - (+db.cfg.desconto || 0))) / 100; };
  var precoDe = function (p) { return eu ? precoAluno(p) : p.preco; };
  var peca = function (id) { return db.produtos.find(function (p) { return p.id === id; }); };
  var arte = function (p, cor, op) { return HBArte.svg(p, cor, op); };

  Promise.all([BD.listar('produtos'), BD.config(), BD.eu().catch(function () { return null; })]).then(function (r) {
    db.produtos = (r[0] || []).slice().sort(function (a, b) { return (a.ordem || 0) - (b.ordem || 0); });
    db.cfg = (r[1] && r[1].loja) || {};
    eu = r[2];
    iniciar();
  }).catch(function (e) { $('#grade').innerHTML = '<p class="carregando">Não consegui abrir a loja: ' + E(e.message) + '</p>'; });

  function iniciar() {
    $('#aviso-demo').hidden = !(db.cfg.demo || BD.demo);
    if (eu) { var l = $('#link-area'); l.textContent = 'Oi, ' + eu.nome.split(' ')[0]; l.href = 'app.html'; }
    contar(); desenharDrop(); filtros(); grade(); links();
  }

  /* ===== Sacola (guardada neste navegador) ===== */
  var sacola = [];
  try { sacola = JSON.parse(localStorage.getItem('hb_sacola') || '[]'); } catch (e) { }
  function guardar() { try { localStorage.setItem('hb_sacola', JSON.stringify(sacola)); } catch (e) { } contar(); }
  function contar() { sacola = sacola.filter(function (i) { return peca(i.p); }); $('#n-sacola').textContent = sacola.reduce(function (s, i) { return s + i.qt; }, 0); }

  /* ===== Drop em destaque ===== */
  function desenharDrop() {
    var d = db.produtos.find(function (p) { return p.status === 'drop' && p.drop; });
    if (!d) return;
    var el = $('#drop'); el.hidden = false;
    var alvo = new Date(d.drop), alvoAluno = new Date(alvo - 864e5);
    var aberto = U.estadoDrop(d, eu) === 'aberto';
    el.innerHTML = '<div class="largura drop-in">' +
      '<div class="drop-txt"><p class="mono kicker kicker-ouro">Drop · edição limitada</p>' +
      '<h2>' + E(d.nome) + '<br><span>' + U.data(d.drop) + ' · ' + d.drop.slice(11, 13) + 'h</span></h2>' +
      '<p>' + E(d.desc) + '</p><div class="relogio" id="relogio" aria-live="polite"></div>' +
      '<div class="acoes"><button class="btn btn-carimbo" data-peca="' + d.id + '">' + (aberto ? 'Garantir o meu' : 'Ver a peça') + '</button>' +
      (eu ? '' : '<a class="btn btn-linha-clara" href="entrar.html?volta=app.html">Sou aluno: entrar</a>') + '</div></div>' +
      '<div class="drop-arte">' + arte(d) + '<span class="selo drop-selo">' + (aberto ? '개방<br>aberto' : '곧<br>em breve') + '</span></div></div>';
    function relogio() {
      var fim = eu ? alvoAluno : alvo, t = Math.max(0, fim - new Date());
      var dd = Math.floor(t / 864e5), h = Math.floor(t / 36e5) % 24, m = Math.floor(t / 6e4) % 60, s = Math.floor(t / 1e3) % 60;
      $('#relogio').innerHTML = t > 0
        ? [['dias', dd], ['horas', h], ['min', m], ['seg', s]].map(function (x) { return '<div><b>' + String(x[1]).padStart(2, '0') + '</b><span>' + x[0] + '</span></div>'; }).join('') +
          '<small>' + (eu ? 'pra abrir pros alunos' : 'pra abrir') + '</small>'
        : '<div class="no-ar"><b>no ar</b><span>enquanto durar o estoque</span></div>';
    }
    relogio(); setInterval(relogio, 1000);
  }

  /* ===== Catálogo ===== */
  var filtro = 'Tudo';
  function filtros() {
    var cats = ['Tudo'].concat(db.produtos.map(function (p) { return p.cat; }).filter(function (c, i, a) { return c && a.indexOf(c) === i; }));
    $('#filtros').innerHTML = cats.map(function (c) { return '<button aria-pressed="' + (c === filtro) + '" data-cat="' + E(c) + '">' + E(c) + '</button>'; }).join('');
  }
  $('#filtros').addEventListener('click', function (e) {
    var b = e.target.closest('[data-cat]'); if (!b) return;
    filtro = b.dataset.cat; filtros(); grade();
  });
  function esgotado(p) { return p.status === 'esgotado' || (p.status !== 'em-breve' && U.estoque(p) === 0); }
  function grade() {
    var ordem = { drop: 0, disponivel: 1, 'em-breve': 2, esgotado: 3 };
    var lista = db.produtos.filter(function (p) { return filtro === 'Tudo' || p.cat === filtro; })
      .sort(function (a, b) { return ((ordem[a.status] || 0) + (esgotado(a) ? 5 : 0)) - ((ordem[b.status] || 0) + (esgotado(b) ? 5 : 0)) || (a.ordem || 0) - (b.ordem || 0); });
    if (!lista.length) { $('#grade').innerHTML = '<p class="carregando">Nenhuma peça nesta categoria.</p>'; return; }
    $('#grade').innerHTML = lista.map(function (p) {
      var est = U.estoque(p), esg = esgotado(p), selos = [];
      if (p.status === 'drop' && p.drop) selos.push('<span class="tag-l vermelha">Drop ' + U.data(p.drop).slice(0, 5) + '</span>');
      if (esg) selos.push('<span class="tag-l">Esgotado</span>');
      if (p.status === 'em-breve') selos.push('<span class="tag-l">Em breve</span>');
      if (p.limitada && !esg) selos.push('<span class="tag-l ouro">Edição limitada</span>');
      if (p.personaliza) selos.push('<span class="tag-l">Com o seu nome</span>');
      var foto = (p.imgs || [])[0];
      return '<button class="card-peca' + (esg ? ' esgotado' : '') + '" data-peca="' + p.id + '">' +
        '<div class="img">' + arte(p) + (foto ? '<img class="b" src="' + E(foto) + '" alt="" loading="lazy">' : '') + '<div class="selos">' + selos.join('') + '</div></div>' +
        '<h3>' + E(p.nome) + '</h3>' +
        '<div class="precos">' + (p.preco ? (eu ? '<s>' + R(p.preco) + '</s><em>' + R(precoAluno(p)) + ' aluno</em>' : '<span>' + R(p.preco) + '</span><em>' + R(precoAluno(p)) + ' p/ aluno</em>') : 'preço a definir') + '</div>' +
        (!esg && p.limitada && est > 0 && est <= 10 ? '<span class="resta">Restam ' + est + '</span>' : '') + '</button>';
    }).join('');
  }

  /* ===== Gavetas ===== */
  var veu = $('#veu');
  function abrirG(id) { fecharG(); var g = $(id); g.classList.add('on'); g.setAttribute('aria-hidden', 'false'); veu.classList.add('on'); document.body.style.overflow = 'hidden'; }
  function fecharG() { document.querySelectorAll('.gaveta.on').forEach(function (g) { g.classList.remove('on'); g.setAttribute('aria-hidden', 'true'); }); veu.classList.remove('on'); document.body.style.overflow = ''; }
  veu.addEventListener('click', fecharG);
  document.addEventListener('click', function (e) { if (e.target.closest('[data-fechar]')) fecharG(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fecharG(); });

  /* ===== Peça ===== */
  var sel = null;
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-peca]'); if (b) abrirPeca(b.dataset.peca); });
  function abrirPeca(id) {
    var p = peca(id); if (!p) return;
    var tams = Object.keys(p.tamanhos || {});
    sel = { p: id, cor: (p.cores || [])[0] || '', tam: tams.find(function (t) { return p.tamanhos[t] > 0; }) || tams[0] || '', qt: 1, nome: '' };
    pintarPeca(p); abrirG('#g-peca');
  }
  function vendivel(p) {
    var estado = U.estadoDrop(p, eu);
    return (p.status === 'disponivel' || (p.status === 'drop' && estado === 'aberto')) && U.estoque(p) > 0 && p.preco;
  }
  function pintarPeca(p) {
    var estado = U.estadoDrop(p, eu), pode = vendivel(p);
    var tams = Object.keys(p.tamanhos || {}), unico = tams.length === 1 && /^(Única|Único|Kit)$/.test(tams[0]);
    var slides = [arte(p, sel.cor, { nome: sel.nome })].concat((p.imgs || []).map(function (s) { return '<img src="' + E(s) + '" alt="' + E(p.nome) + ' em uso">'; }));
    $('#peca-corpo').innerHTML =
      '<div class="galeria" id="galeria">' + slides.map(function (s) { return '<div class="slide">' + s + '</div>'; }).join('') + '</div>' +
      (slides.length > 1 ? '<div class="pontos" id="pontos">' + slides.map(function (_, i) { return '<i class="' + (i ? '' : 'on') + '"></i>'; }).join('') + '</div>' : '') +
      '<div class="ficha-peca"><span class="tag-l">' + E(p.cat) + '</span>' + (p.limitada ? ' <span class="tag-l ouro">Edição limitada</span>' : '') +
      '<h3>' + E(p.nome) + '</h3>' +
      '<div class="precos">' + (p.preco ? (eu ? '<s>' + R(p.preco) + '</s> <em>' + R(precoAluno(p)) + '</em> <small>preço de aluno</small>' : R(p.preco) + ' <small>· aluno paga ' + R(precoAluno(p)) + '</small>') : 'preço a definir') + '</div>' +
      '<p>' + E(p.desc) + '</p>' +
      ((p.cores || []).length > 1 ? '<div class="opcoes"><span>' + (p.arte === 'faixa' ? 'Cor da faixa' : 'Cor') + '</span><div class="lista">' + p.cores.map(function (c) { return '<button data-cor="' + E(c) + '" aria-pressed="' + (c === sel.cor) + '"><i style="background:' + HBArte.tom(c) + '"></i>' + E(c) + '</button>'; }).join('') + '</div></div>' : '') +
      (!unico ? '<div class="opcoes"><span>Tamanho</span><div class="lista">' + tams.map(function (t) { var n = p.tamanhos[t]; return '<button data-tam="' + E(t) + '" aria-pressed="' + (t === sel.tam) + '"' + (n > 0 ? '' : ' disabled') + ' title="' + (n > 0 ? n + ' em estoque' : 'esgotado') + '">' + E(t) + '</button>'; }).join('') + '</div></div>' : '') +
      (p.personaliza && pode ? '<div class="opcoes"><label for="nome-costas">Nome nas costas</label><input id="nome-costas" maxlength="14" value="' + E(sel.nome) + '" placeholder="ex.: VITÓRIA" autocomplete="off"><small class="ajuda-l">Até 14 letras. Do jeito que você escrever, sai na camiseta.</small></div>' : '') +
      (pode ? '<div class="opcoes"><span>Quantidade</span><div class="qtd"><button data-q="-1" aria-label="Menos">−</button><span id="qt">' + sel.qt + '</span><button data-q="1" aria-label="Mais">+</button></div></div>' : '') +
      (p.status === 'drop' && estado === 'fechado' ? '<div class="trava">Esse drop abre em ' + U.data(p.drop) + ', às ' + p.drop.slice(11, 16) + '. Aluno logado compra 24h antes. ' + (eu ? '' : '<a href="entrar.html?volta=app.html">Entrar como aluno</a>') + '</div>' : '') +
      '</div>';
    $('#peca-pe').innerHTML = pode
      ? '<button class="btn btn-carimbo largo" id="add-sacola">Pôr na sacola · ' + R(precoDe(p) * sel.qt) + '</button>'
      : '<a class="btn btn-linha largo" target="_blank" rel="noopener" href="' + avisoLink(p) + '">' + (esgotado(p) ? 'Esgotou · pedir pra avisar' : 'Me avisa quando abrir') + '</a>';
    var gal = $('#galeria');
    if ($('#pontos')) gal.addEventListener('scroll', function () { var i = Math.round(gal.scrollLeft / gal.clientWidth); [].forEach.call($('#pontos').children, function (d, k) { d.classList.toggle('on', k === i); }); }, { passive: true });
    var nc = $('#nome-costas');
    if (nc) nc.addEventListener('input', function () {
      sel.nome = nc.value.toUpperCase();
      var s = $('#galeria .slide'); if (s) s.innerHTML = arte(p, sel.cor, { nome: sel.nome });
    });
  }
  function avisoLink(p) {
    var w = db.cfg.whats || window.HB.whatsapp;
    var txt = 'Oi! Quero ser avisado(a) quando a peça "' + p.nome + '" estiver disponível na loja da Hapkido Botto.';
    return w ? U.wa(w, txt) : 'https://www.instagram.com/' + window.HB.instagram + '/';
  }
  $('#g-peca').addEventListener('click', function (e) {
    var p = peca(sel.p);
    var c = e.target.closest('[data-cor]'), t = e.target.closest('[data-tam]'), q = e.target.closest('[data-q]');
    if (c) { sel.cor = c.dataset.cor; pintarPeca(p); }
    if (t) { sel.tam = t.dataset.tam; sel.qt = Math.max(1, Math.min(sel.qt, p.tamanhos[sel.tam])); pintarPeca(p); }
    if (q) { sel.qt = Math.max(1, Math.min(p.tamanhos[sel.tam] || 1, sel.qt + +q.dataset.q)); pintarPeca(p); }
    if (e.target.closest('#add-sacola')) {
      if (!sel.tam) return toast('Escolha o tamanho.');
      if (p.personaliza && sel.nome.trim().length < 2) { toast('Escreva o nome que vai nas costas.'); var n = $('#nome-costas'); if (n) n.focus(); return; }
      var ja = sacola.find(function (i) { return i.p === sel.p && i.cor === sel.cor && i.tam === sel.tam && (i.nome || '') === sel.nome.trim(); });
      var max = p.tamanhos[sel.tam];
      if (ja) ja.qt = Math.min(max, ja.qt + sel.qt); else sacola.push({ p: sel.p, cor: sel.cor, tam: sel.tam, qt: sel.qt, nome: sel.nome.trim() });
      guardar(); toast('Foi pra sacola.'); abrirSacola();
    }
  });

  /* ===== Sacola e pagamento ===== */
  var etapa = 'sacola', dados = { nome: '', fone: '', entrega: 'treino' }, pedido = null;
  function totais() {
    var bruto = 0, total = 0;
    sacola.forEach(function (i) { var p = peca(i.p); bruto += p.preco * i.qt; total += precoDe(p) * i.qt; });
    return { bruto: bruto, total: Math.round(total * 100) / 100, desconto: Math.round((bruto - total) * 100) / 100 };
  }
  function abrirSacola() { etapa = 'sacola'; pintarSacola(); abrirG('#g-sacola'); }
  $('#abrir-sacola').addEventListener('click', abrirSacola);
  var passos = function (n) { return '<div class="passos-s">' + [1, 2, 3].map(function (i) { return '<i class="' + (i <= n ? 'on' : '') + '"></i>'; }).join('') + '</div>'; };
  function miniatura(p, i) { return '<div class="mini">' + arte(p, i.cor, { nome: i.nome }) + '</div>'; }

  function pintarSacola() {
    var corpo = $('#sac-corpo'), pe = $('#sac-pe'), t = totais();
    if (etapa === 'sacola') {
      $('#sac-tit').textContent = 'Sacola';
      if (!sacola.length) {
        corpo.innerHTML = '<div class="vazio-s"><span class="kr">빈</span>A sacola está vazia. Bora escolher uma peça?</div>';
        pe.innerHTML = '<button class="btn btn-tinta largo" data-fechar>Ver as peças</button>'; return;
      }
      corpo.innerHTML = passos(1) + sacola.map(function (i, k) {
        var p = peca(i.p);
        return '<div class="item-sacola">' + miniatura(p, i) +
          '<div><b>' + E(p.nome) + '</b><span class="sub">' + [i.cor, i.tam !== 'Única' && i.tam !== 'Único' ? i.tam : '', i.nome ? '“' + i.nome + '”' : ''].filter(Boolean).map(E).join(' · ') + '</span>' +
          '<div class="qtd peq"><button data-iq="' + k + '" data-d="-1" aria-label="Menos">−</button><span>' + i.qt + '</span><button data-iq="' + k + '" data-d="1" aria-label="Mais">+</button></div></div>' +
          '<div class="lado"><span class="mono">' + R(precoDe(p) * i.qt) + '</span><button data-rm="' + k + '">remover</button></div></div>';
      }).join('') +
        (eu ? '' : '<p class="nota-s">Aluno paga ' + (+db.cfg.desconto || 0) + '% menos. <a href="entrar.html?volta=app.html">Entrar</a></p>');
      pe.innerHTML = (t.desconto ? '<div class="linha-total desc"><span>Desconto de aluno</span><span>− ' + R(t.desconto) + '</span></div>' : '') +
        '<div class="linha-total grande"><span>Total</span><span>' + R(t.total) + '</span></div>' +
        '<button class="btn btn-carimbo largo" id="ir-dados">Continuar</button>';
    }
    if (etapa === 'dados') {
      $('#sac-tit').textContent = 'Seus dados';
      if (!dados.nome && eu) dados.nome = eu.nome;
      corpo.innerHTML = passos(2) +
        '<div class="campo"><label for="c-nome">Nome</label><input id="c-nome" value="' + E(dados.nome) + '" autocomplete="name" required></div>' +
        '<div class="campo"><label for="c-fone">WhatsApp</label><input id="c-fone" type="tel" value="' + E(dados.fone) + '" inputmode="tel" autocomplete="tel" placeholder="(71) 9 0000-0000" required></div>' +
        '<span class="rotulo">Como você recebe</span><div class="escolha">' +
        Object.keys(U.ENTREGA).map(function (k) {
          var sub = { treino: 'na recepção, no dia do seu treino · grátis', professor: 'o professor leva pra sua turma · grátis', salvador: 'frete combinado pelo WhatsApp, pago à parte' }[k];
          return '<label><input type="radio" name="ent" value="' + k + '"' + (dados.entrega === k ? ' checked' : '') + '><span><b>' + U.ENTREGA[k] + '</b><small>' + sub + '</small></span></label>';
        }).join('') + '</div>';
      pe.innerHTML = '<div class="linha-total grande"><span>Total</span><span>' + R(t.total) + '</span></div>' +
        '<div class="duas-s"><button class="btn btn-linha" id="voltar">Voltar</button><button class="btn btn-carimbo" id="ir-pix">Ir pro Pix</button></div>';
    }
    if (etapa === 'pix') {
      $('#sac-tit').textContent = 'Pagamento';
      var codigo = U.pix(db.cfg, pedido.total, pedido.id);
      corpo.innerHTML = passos(3) + '<div class="pix-box"><p class="mono">Pedido <b>' + E(pedido.id) + '</b> · ' + R(pedido.total) + '</p>' +
        '<div class="qr" id="qr"></div><p>Abra o app do banco, escolha Pix e leia o QR. Ou copie o código:</p>' +
        '<textarea id="pix-cod" readonly>' + codigo + '</textarea>' +
        '<button class="btn btn-linha btn-peq" id="copiar-pix">Copiar código Pix</button>' +
        (db.cfg.demo || BD.demo ? '<p class="demo-pix">DEMONSTRAÇÃO: a chave Pix é de exemplo. Não pague.</p>' : '') + '</div>';
      pe.innerHTML = '<button class="btn btn-carimbo largo" id="ja-paguei">Já paguei</button><button class="btn btn-linha btn-peq largo" id="pagar-depois">Pago depois (o pedido fica reservado)</button>';
      if (window.qrcode) { var q = window.qrcode(0, 'M'); q.addData(codigo); q.make(); $('#qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); }
      else $('#qr').innerHTML = '<p class="mono">QR indisponível. Use o copia e cola.</p>';
    }
    if (etapa === 'ok') acompanhar(pedido, true);
  }
  function guardarDados() {
    var n = $('#c-nome'); if (!n) return;
    dados.nome = n.value.trim(); dados.fone = $('#c-fone').value.trim();
    dados.entrega = (document.querySelector('input[name=ent]:checked') || {}).value || 'treino';
  }
  $('#g-sacola').addEventListener('click', function (e) {
    var iq = e.target.closest('[data-iq]'), rm = e.target.closest('[data-rm]');
    if (iq) { var i = sacola[+iq.dataset.iq], p = peca(i.p); i.qt = Math.max(1, Math.min(p.tamanhos[i.tam] || 1, i.qt + +iq.dataset.d)); guardar(); pintarSacola(); }
    if (rm) { sacola.splice(+rm.dataset.rm, 1); guardar(); pintarSacola(); }
    if (e.target.closest('#ir-dados')) { etapa = 'dados'; pintarSacola(); }
    if (e.target.closest('#voltar')) { guardarDados(); etapa = 'sacola'; pintarSacola(); }
    var irPix = e.target.closest('#ir-pix');
    if (irPix) {
      guardarDados();
      if (dados.nome.length < 2 || U.digitos(dados.fone).length < 10) return toast('Preencha nome e WhatsApp com DDD.');
      irPix.disabled = true; irPix.textContent = 'Reservando…';
      var t = totais();
      BD.criarVenda({ nome: dados.nome, fone: dados.fone, entrega: dados.entrega, aluno: eu && (eu.alunos || [])[0] || null, desconto: t.desconto, total: t.total,
        itens: sacola.map(function (i) { return { p: i.p, cor: i.cor, tam: i.tam, qt: i.qt, nome: i.nome || '', preco: precoDe(peca(i.p)) }; }) })
        .then(function (v) {
          pedido = v;
          try { var meus = JSON.parse(localStorage.getItem('hb_meus_pedidos') || '[]'); meus.push(v.id); localStorage.setItem('hb_meus_pedidos', JSON.stringify(meus)); } catch (err) { }
          sacola = []; guardar();
          return BD.listar('produtos').then(function (ps) { db.produtos = ps.sort(function (a, b) { return (a.ordem || 0) - (b.ordem || 0); }); grade(); });
        })
        .then(function () { etapa = 'pix'; pintarSacola(); })
        .catch(function (err) { irPix.disabled = false; irPix.textContent = 'Ir pro Pix'; toast(err.message); });
    }
    if (e.target.closest('#copiar-pix')) {
      var c = $('#pix-cod').value;
      (navigator.clipboard ? navigator.clipboard.writeText(c) : Promise.reject()).then(function () { toast('Código Pix copiado.'); }, function () { $('#pix-cod').select(); toast('Selecione e copie o código.'); });
    }
    if (e.target.closest('#ja-paguei')) { pedido.avisouPagamento = true; BD.avisarPagamento(pedido.id).catch(function () { }); etapa = 'ok'; pintarSacola(); }
    if (e.target.closest('#pagar-depois')) { etapa = 'ok'; pintarSacola(); }
  });

  /* ===== Acompanhar pedido ===== */
  function acompanhar(v, recem) {
    $('#sac-tit').textContent = recem ? 'Pedido feito!' : 'Seu pedido';
    var ordem = ['novo', 'pago', 'separado', 'entregue'], at = ordem.indexOf(v.status);
    var nomes = { novo: v.avisouPagamento ? 'Pagamento enviado · conferindo' : 'Aguardando pagamento', pago: 'Pagamento confirmado', separado: 'Separado pra entrega', entregue: 'Entregue' };
    var resumo = v.itens.map(function (i) { var p = peca(i.p); return i.qt + 'x ' + (p ? p.nome : 'peça') + ' ' + [i.cor, i.tam, i.nome ? '"' + i.nome + '"' : ''].filter(Boolean).join(' '); }).join(', ');
    var msg = 'Oi! Fiz o pedido ' + v.id + ' na loja da Hapkido Botto: ' + resumo + '. Total ' + R(v.total) + '. ' + U.ENTREGA[v.entrega] + '.' + (v.avisouPagamento ? ' Já paguei no Pix.' : '');
    var w = db.cfg.whats || window.HB.whatsapp;
    $('#sac-corpo').innerHTML = '<div class="ok-pedido">' + (recem ? '<span class="selo ok-selo">감사<br>valeu</span>' : '') +
      '<div class="num">' + E(v.id) + '</div><p class="mono">' + E(resumo) + '<br>' + R(v.total) + ' · ' + U.ENTREGA[v.entrega] + '</p>' +
      (v.status === 'cancelado' ? '<p class="trava">Pedido cancelado. Fale com a academia.</p>'
        : '<ul class="linha-tempo">' + ordem.map(function (s, k) { return '<li class="' + (k <= at ? 'feito' : '') + '">' + nomes[s] + '</li>'; }).join('') + '</ul>') +
      '<p>Guarde o número. Dá pra acompanhar por aqui a qualquer hora.</p></div>';
    $('#sac-pe').innerHTML = (w ? '<a class="btn btn-carimbo largo" target="_blank" rel="noopener" href="' + U.wa(w, msg) + '">Mandar comprovante no WhatsApp</a>' : '<p class="nota-s">O WhatsApp da loja ainda não foi cadastrado. Mostre o número do pedido na recepção.</p>') +
      '<button class="btn btn-linha btn-peq largo" data-fechar>Continuar olhando</button>';
  }
  function links() {
    $('#link-pedido').addEventListener('click', function (e) {
      e.preventDefault();
      var meus = []; try { meus = JSON.parse(localStorage.getItem('hb_meus_pedidos') || '[]'); } catch (err) { }
      var num = prompt('Número do pedido (ex.: HB-1041)', meus[meus.length - 1] || '');
      if (!num) return;
      BD.verVenda(num).then(function (v) { if (!v) return toast('Pedido não encontrado.'); acompanhar(v, false); abrirG('#g-sacola'); }, function (err) { toast(err.message); });
    });
    // links diretos: loja.html#peca=pr1 · #pedido=HB-1041
    var h = new URLSearchParams(location.hash.slice(1));
    if (h.get('peca') && peca(h.get('peca'))) abrirPeca(h.get('peca'));
    if (h.get('pedido')) BD.verVenda(h.get('pedido')).then(function (v) { if (v) { acompanhar(v, false); abrirG('#g-sacola'); } });
  }
})();
