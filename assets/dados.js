/* =====================================================================
   Hapkido Botto — camada de dados
   Mesma interface nos dois modos:
     - demonstração: localStorage (dados só neste navegador)
     - no ar: Supabase (db/schema.sql). A segurança de quem vê o quê
       fica nas regras RLS do banco; aqui só chamamos.
   Site e área logada falam só com window.BD.
   ===================================================================== */

window.BD = (function () {
  var T = window.HB, demo = T.modoDemo;
  var SEED = 'v3b-' + new Date().toISOString().slice(0, 10).slice(0, 7); // renova a demo todo mês

  /* ---------- utilidades ---------- */
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var U = {
    esc: function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); },
    digitos: function (s) { return String(s || '').replace(/\D/g, ''); },
    wa: function (fone, texto) {
      var d = U.digitos(fone); if (d && d.length <= 11) d = '55' + d;
      return 'https://wa.me/' + d + (texto ? '?text=' + encodeURIComponent(texto) : '');
    },
    iso: function (d) { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); },
    data: function (iso) { if (!iso) return ''; var p = iso.slice(0, 10).split('-'); return p[2] + '/' + p[1] + '/' + p[0]; },
    dataLonga: function (iso) { if (!iso) return ''; var p = iso.slice(0, 10).split('-'); return (+p[2]) + ' de ' + MESES[+p[1] - 1] + ' de ' + p[0]; },
    mesAno: function (iso) { if (!iso) return ''; var p = iso.split('-'); return MESES[+p[1] - 1].slice(0, 3) + '/' + p[0]; },
    MESES: MESES,
    faixa: function (id) { return T.faixas.find(function (f) { return f.id === id; }) || T.faixas[0]; },
    idxFaixa: function (id) { return T.faixas.findIndex(function (f) { return f.id === id; }); },
    proxima: function (id) { var i = U.idxFaixa(id); return i >= 0 && i < T.faixas.length - 1 ? T.faixas[i + 1].id : null; },
    iniciais: function (nome) {
      var p = String(nome || '').replace(/\(.*?\)/g, '').trim().split(/\s+/).filter(Boolean);
      return ((p[0] || '?')[0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase();
    },
    grau: function (a) {
      if (a.faixa === 'preta') return (a.grau || 1) + 'º Dan';
      return a.grau ? a.grau + (a.grau > 1 ? ' graus' : ' grau') : '';
    },
    idade: function (nasc) {
      if (!nasc) return null; var n = new Date(nasc), h = new Date();
      var i = h.getFullYear() - n.getFullYear(); if (h < new Date(h.getFullYear(), n.getMonth(), n.getDate())) i--; return i;
    },
    /* Faixa desenhada em SVG: a cor, o nó e a ponta preta com os graus. */
    faixaSVG: function (id, grau, w) {
      var f = U.faixa(id), g = Math.max(0, Math.min(grau || 0, 6)), w2 = w || 120;
      var ponta = id === 'preta' ? '#B88A2E' : '#141210', borda = f.borda || 'rgba(0,0,0,.25)';
      var listras = ''; for (var i = 0; i < g; i++) listras += '<rect x="' + (104 - i * 5) + '" y="9" width="2.4" height="14" fill="' + (id === 'preta' ? '#141210' : '#F2E6C4') + '"/>';
      return '<svg class="faixa-svg" viewBox="0 0 120 32" width="' + w2 + '" height="' + (w2 * 32 / 120) + '" aria-hidden="true">' +
        '<rect x="1" y="9" width="118" height="14" rx="1.5" fill="' + f.cor + '" stroke="' + borda + '"/>' +
        '<rect x="90" y="9" width="29" height="14" fill="' + ponta + '"/>' + listras +
        '<path d="M44 4h14l3 12-3 12H44l-3-12z" fill="' + f.cor + '" stroke="' + borda + '"/>' +
        '<path d="M47 16 38 31h7l6-10M55 16l9 15h-7l-6-10" fill="' + f.cor + '" stroke="' + borda + '"/>' +
        '</svg>';
    },
    reduzir: function (arquivo, lado) {
      lado = lado || 900;
      return new Promise(function (ok, erro) {
        var img = new Image(), url = URL.createObjectURL(arquivo);
        img.onload = function () {
          var e = Math.min(1, lado / Math.max(img.width, img.height));
          var c = document.createElement('canvas'); c.width = Math.round(img.width * e); c.height = Math.round(img.height * e);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          URL.revokeObjectURL(url);
          c.toBlob(function (b) { b ? ok(b) : erro(new Error('Não consegui ler a foto.')); }, 'image/jpeg', 0.84);
        };
        img.onerror = function () { erro(new Error('Arquivo de imagem inválido.')); };
        img.src = url;
      });
    }
  };

  /* ---------- loja ---------- */
  U.reais = function (v) { return 'R$ ' + Number(v || 0).toFixed(2).replace('.', ','); };
  U.estoque = function (p) { return Object.keys(p.tamanhos || {}).reduce(function (s, k) { return s + (+p.tamanhos[k] || 0); }, 0); };
  U.STATUS_VENDA = { novo: 'Aguardando pagamento', pago: 'Pago', separado: 'Separado', entregue: 'Entregue', cancelado: 'Cancelado' };
  U.ENTREGA = { treino: 'Retirar na academia, no treino', professor: 'Entregar pelo professor da turma', salvador: 'Entrega em Salvador (a combinar)' };
  // drop: abre pra aluno logado 24h antes, pra todo mundo na hora marcada
  U.estadoDrop = function (p, aluno) {
    if (p.status !== 'drop' || !p.drop) return 'aberto';
    var t = new Date(p.drop) - new Date();
    if (t <= 0) return 'aberto';
    return aluno && t <= 864e5 ? 'aberto' : 'fechado';
  };
  // Pix copia-e-cola (BR Code estático, padrão EMV do Banco Central)
  U.pix = function (cfg, valor, txid) {
    var f = function (id, v) { return id + String(v.length).padStart(2, '0') + v; };
    var limpa = function (x, n) { return String(x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().slice(0, n); };
    var p = f('00', '01') + f('26', f('00', 'br.gov.bcb.pix') + f('01', cfg.pixChave || '')) + f('52', '0000') + f('53', '986') +
      f('54', Number(valor).toFixed(2)) + f('58', 'BR') + f('59', limpa(cfg.pixNome || 'HAPKIDO BOTTO', 25)) + f('60', limpa(cfg.pixCidade || 'SALVADOR', 15)) +
      f('62', f('05', String(txid || '***').replace(/[^A-Za-z0-9]/g, '').slice(0, 25))) + '6304';
    var crc = 0xFFFF;
    for (var i = 0; i < p.length; i++) { crc ^= p.charCodeAt(i) << 8; for (var j = 0; j < 8; j++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF; }
    return p + crc.toString(16).toUpperCase().padStart(4, '0');
  };

  /* Público do site: só alunos publicados, fora da branca, e foto só com autorização. */
  function paraMural(lista) {
    return lista.filter(function (a) { return a.publicar && a.ativo !== false && a.faixa !== 'branca'; })
      .map(function (a) { var c = Object.assign({}, a); if (!c.autorizado) c.foto = ''; delete c.nascimento; delete c.fone; return c; });
  }

  /* ================= MODO DEMONSTRAÇÃO ================= */
  var K = function (k) { return 'hb2_' + k; };
  function ler(k, def) { try { var v = localStorage.getItem(K(k)); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
  function gravar(k, v) {
    try { localStorage.setItem(K(k), JSON.stringify(v)); }
    catch (e) { throw new Error('O navegador ficou sem espaço no modo demonstração. Ligue o Supabase para guardar de verdade.'); }
  }
  function sessaoLer() { try { return JSON.parse(sessionStorage.getItem('hb2_sessao') || localStorage.getItem('hb2_sessao') || 'null'); } catch (e) { return null; } }
  function semear() {
    if (ler('seed') === SEED) return;
    var D = window.HB_DEMO;
    Object.keys(D).forEach(function (k) { gravar(k, JSON.parse(JSON.stringify(D[k]))); });
    gravar('seed', SEED);
  }
  function novoId(p) { return (p || 'x') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  var ok = function (v) { return Promise.resolve(v); };
  function tenta(fn) { try { return ok(fn()); } catch (e) { return Promise.reject(e); } }

  var Demo = {
    listar: function (tab) { semear(); return ok(ler(tab, [])); },
    salvar: function (tab, o) {
      return tenta(function () {
        semear(); var t = ler(tab, []);
        if (!o.id) { o.id = novoId(tab.slice(0, 2)); t.push(o); }
        else { var i = t.findIndex(function (x) { return x.id === o.id; }); if (i >= 0) t[i] = Object.assign(t[i], o); else t.push(o); }
        gravar(tab, t); return o;
      });
    },
    excluir: function (tab, id) { return tenta(function () { gravar(tab, ler(tab, []).filter(function (x) { return x.id !== id; })); }); },
    config: function () { semear(); return ok(ler('config', {})); },
    salvarConfig: function (c) { return tenta(function () { gravar('config', c); }); },
    mural: function () { semear(); return ok(paraMural(ler('alunos', []))); },

    entrar: function (email, senha) {
      semear();
      var p = ler('perfis', []).find(function (x) { return x.email.toLowerCase() === String(email).trim().toLowerCase(); });
      if (!p || senha !== 'demo') return Promise.reject(new Error('E-mail ou senha incorretos. Na demonstração, a senha é "demo".'));
      localStorage.setItem('hb2_sessao', JSON.stringify(p.id)); return ok(p);
    },
    primeiroAcesso: function () { return Promise.reject(new Error('Na demonstração, use um dos acessos prontos.')); },
    eu: function () { semear(); var id = sessaoLer(); return ok(id ? ler('perfis', []).find(function (p) { return p.id === id; }) || null : null); },
    sair: function () { localStorage.removeItem('hb2_sessao'); sessionStorage.removeItem('hb2_sessao'); return ok(); },

    pedido: function (p) { p.status = 'novo'; p.data = U.iso(); return Demo.salvar('pedidos', p); },
    presenca: function (aluno, turma, data, marcar) {
      return tenta(function () {
        var t = ler('presencas', []), i = t.findIndex(function (x) { return x.aluno === aluno && x.data === data && x.turma === turma; });
        if (marcar && i < 0) t.push({ id: novoId('pr'), aluno: aluno, turma: turma, data: data, por: 'chamada' });
        if (!marcar && i >= 0) t.splice(i, 1);
        gravar('presencas', t);
      });
    },
    avaliar: function (aluno, tecnica, okk, por) {
      return tenta(function () {
        var t = ler('avaliacoes', []), i = t.findIndex(function (x) { return x.aluno === aluno && x.tecnica === tecnica; });
        if (okk) { if (i < 0) t.push({ id: novoId('av'), aluno: aluno, tecnica: tecnica, ok: true, por: por, data: U.iso() }); }
        else if (i >= 0) t.splice(i, 1);
        gravar('avaliacoes', t);
      });
    },
    inscrever: function (evento, aluno, sim) {
      return tenta(function () {
        var t = ler('eventos', []), e = t.find(function (x) { return x.id === evento; }); if (!e) return;
        e.inscritos = (e.inscritos || []).filter(function (x) { return x !== aluno; }); if (sim) e.inscritos.push(aluno);
        gravar('eventos', t);
      });
    },
    indicar: function (aluno, apto) { return Demo.salvar('alunos', { id: aluno, apto: apto }); },
    graduar: function (lista, data) {
      return tenta(function () {
        var t = ler('alunos', []), h = ler('graduacoes', []);
        lista.forEach(function (g) {
          var a = t.find(function (x) { return x.id === g.id; }); if (!a) return;
          h.push({ id: novoId('g'), aluno: a.id, nome: a.nome, de: a.faixa, de_grau: a.grau || 0, para: g.faixa, grau: g.grau || 0, data: data });
          a.faixa = g.faixa; a.grau = g.grau || 0; a.desde = data; a.apto = false;
        });
        gravar('alunos', t); gravar('graduacoes', h);
      });
    },
    enviarFoto: function (arquivo) {
      return U.reduzir(arquivo, 700).then(function (b) {
        return new Promise(function (res) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.readAsDataURL(b); });
      });
    },
    /* loja: na demo reserva o estoque no navegador; no ar o banco confere preço, drop e estoque */
    criarVenda: function (v) {
      return tenta(function () {
        var ps = ler('produtos', []), vs = ler('vendas', []);
        v.itens.forEach(function (i) { var p = ps.find(function (x) { return x.id === i.p; }); if (!p || (p.tamanhos[i.tam] || 0) < i.qt) throw new Error('Só restam ' + (p ? p.tamanhos[i.tam] || 0 : 0) + ' de ' + (p ? p.nome : 'uma peça') + ' ' + i.tam + '.'); });
        var num = Math.max.apply(null, [1040].concat(vs.map(function (x) { return +String(x.id).split('-')[1] || 0; }))) + 1;
        v.itens.forEach(function (i) { ps.find(function (x) { return x.id === i.p; }).tamanhos[i.tam] -= i.qt; });
        var nova = Object.assign({ id: 'HB-' + num, data: new Date().toISOString().slice(0, 16), status: 'novo' }, v);
        vs.push(nova); gravar('produtos', ps); gravar('vendas', vs); return nova;
      });
    },
    verVenda: function (id) { semear(); return ok(ler('vendas', []).find(function (x) { return x.id.toUpperCase() === String(id).trim().toUpperCase(); }) || null); },
    avisarPagamento: function (id) { return Demo.salvar('vendas', { id: id, avisouPagamento: true }); },
    statusVenda: function (id, st) {
      return tenta(function () {
        var vs = ler('vendas', []), ps = ler('produtos', []), v = vs.find(function (x) { return x.id === id; }), antes = v.status;
        var mexe = function (sinal) { v.itens.forEach(function (i) { var p = ps.find(function (x) { return x.id === i.p; }); if (p && p.tamanhos[i.tam] != null) p.tamanhos[i.tam] = Math.max(0, p.tamanhos[i.tam] + sinal * i.qt); }); };
        if (st === 'cancelado' && antes !== 'cancelado') mexe(1);
        if (antes === 'cancelado' && st !== 'cancelado') mexe(-1);
        v.status = st; gravar('vendas', vs); gravar('produtos', ps);
      });
    },
    zerarDemo: function () { Object.keys(localStorage).filter(function (k) { return k.indexOf('hb2_') === 0; }).forEach(function (k) { localStorage.removeItem(k); }); }
  };

  /* ================= MODO NO AR (Supabase) ================= */
  var sb = null;
  function cliente() {
    if (sb) return Promise.resolve(sb);
    return new Promise(function (res, erro) {
      var s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js';
      s.onload = function () { sb = window.supabase.createClient(T.supabaseUrl, T.supabaseKey); res(sb); };
      s.onerror = function () { erro(new Error('Sem conexão com o banco.')); };
      document.head.appendChild(s);
    });
  }
  function q(fn) { return cliente().then(fn).then(function (r) { if (r && r.error) throw new Error(r.error.message); return r ? r.data : null; }); }
  var uuid = /^[0-9a-f-]{36}$/;
  function limpo(o) { var d = Object.assign({}, o); if (!uuid.test(d.id || '')) delete d.id; delete d.exemplo; return d; }
  var ORDEM = { turmas: 'ordem', alunos: 'nome', galeria: 'ordem', tecnicas: 'ordem', presencas: 'data', graduacoes: 'data', avisos: 'data', eventos: 'data', pedidos: 'data', avaliacoes: 'data', perfis: 'nome', depoimentos: 'ordem', produtos: 'ordem', vendas: 'data' };
  var perfilCache = null;

  var Nuvem = {
    listar: function (tab) { return q(function (c) { return c.from(tab).select('*').order(ORDEM[tab] || 'id').limit(5000); }); },
    salvar: function (tab, o) { return q(function (c) { return c.from(tab).upsert(limpo(o)).select().single(); }); },
    excluir: function (tab, id) { return q(function (c) { return c.from(tab).delete().eq('id', id); }); },
    config: function () { return q(function (c) { return c.from('config').select('dados').eq('id', 1).maybeSingle(); }).then(function (r) { return (r && r.dados) || {}; }); },
    salvarConfig: function (cfg) { return q(function (c) { return c.from('config').upsert({ id: 1, dados: cfg }); }); },
    mural: function () { return q(function (c) { return c.from('mural').select('*'); }); },

    entrar: function (email, senha) {
      return cliente().then(function (c) { return c.auth.signInWithPassword({ email: email, password: senha }); })
        .then(function (r) { if (r.error) throw new Error('E-mail ou senha incorretos.'); perfilCache = null; return Nuvem.eu(); })
        .then(function (p) { if (!p) throw new Error('Seu e-mail ainda não foi liberado pela academia.'); return p; });
    },
    /* Primeiro acesso: o mestre cadastra o e-mail; a pessoa cria a própria senha. */
    primeiroAcesso: function (email, senha) {
      return cliente().then(function (c) { return c.auth.signUp({ email: email, password: senha }); })
        .then(function (r) { if (r.error) throw new Error(r.error.message); return true; });
    },
    eu: function () {
      if (perfilCache) return Promise.resolve(perfilCache);
      return cliente().then(function (c) {
        return c.auth.getSession().then(function (s) {
          if (!s.data || !s.data.session) return null;
          return c.from('perfis').select('*').eq('user_id', s.data.session.user.id).maybeSingle().then(function (r) { perfilCache = r.data || null; return perfilCache; });
        });
      });
    },
    sair: function () { perfilCache = null; return cliente().then(function (c) { return c.auth.signOut(); }); },

    pedido: function (p) { return q(function (c) { return c.from('pedidos').insert(limpo(p)); }); },
    presenca: function (aluno, turma, data, marcar) {
      return q(function (c) {
        return marcar ? c.from('presencas').upsert({ aluno: aluno, turma: turma, data: data, por: 'chamada' }, { onConflict: 'aluno,turma,data' })
          : c.from('presencas').delete().match({ aluno: aluno, turma: turma, data: data });
      });
    },
    avaliar: function (aluno, tecnica, okk) {
      return q(function (c) {
        return okk ? c.from('avaliacoes').upsert({ aluno: aluno, tecnica: tecnica, ok: true }, { onConflict: 'aluno,tecnica' })
          : c.from('avaliacoes').delete().match({ aluno: aluno, tecnica: tecnica });
      });
    },
    inscrever: function (evento, aluno, sim) { return q(function (c) { return c.rpc('inscrever', { p_evento: evento, p_aluno: aluno, p_sim: sim }); }); },
    indicar: function (aluno, apto) { return q(function (c) { return c.rpc('indicar', { p_aluno: aluno, p_apto: apto }); }); },
    graduar: function (lista, data) { return q(function (c) { return c.rpc('graduar', { p_lista: lista, p_data: data }); }); },
    enviarFoto: function (arquivo) {
      return U.reduzir(arquivo, 1400).then(function (b) {
        var nome = Date.now() + '-' + Math.random().toString(36).slice(2, 7) + '.jpg';
        return cliente().then(function (c) {
          return c.storage.from('fotos').upload(nome, b, { contentType: 'image/jpeg' }).then(function (r) {
            if (r.error) throw new Error(r.error.message);
            return c.storage.from('fotos').getPublicUrl(nome).data.publicUrl;
          });
        });
      });
    },
    criarVenda: function (v) {
      return q(function (c) { return c.rpc('criar_venda', { p_nome: v.nome, p_fone: v.fone, p_entrega: v.entrega,
        p_itens: v.itens.map(function (i) { return { p: i.p, cor: i.cor, tam: i.tam, qt: i.qt, nome: i.nome || '' }; }) }); });
    },
    verVenda: function (id) { return q(function (c) { return c.rpc('ver_venda', { p_id: id }); }); },
    avisarPagamento: function (id) { return q(function (c) { return c.rpc('avisar_pagamento', { p_id: id }); }); },
    statusVenda: function (id, st) { return q(function (c) { return c.rpc('status_venda', { p_id: id, p_status: st }); }); },
    zerarDemo: function () {}
  };

  var api = demo ? Demo : Nuvem;
  api.U = U;
  api.demo = demo;
  return api;
})();
