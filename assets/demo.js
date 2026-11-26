/* =====================================================================
   Dados de partida do MODO DEMONSTRAÇÃO.
   Só o mestre é real (bio do @ric.botto). Professores, alunos, técnicas
   e eventos são EXEMPLOS marcados com "(exemplo)" até a academia
   cadastrar os dados de verdade no painel.
   ===================================================================== */

window.HB_DEMO = (function () {
  var hoje = new Date();
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function diasAtras(n) { var d = new Date(hoje); d.setDate(d.getDate() - n); return iso(d); }
  function diasFrente(n) { var d = new Date(hoje); d.setDate(d.getDate() + n); return iso(d); }

  /* ---- logins (senha de todos na demo: demo) ---- */
  var perfis = [
    { id: 'p-mestre', nome: 'Ricardo Botto', email: 'mestre@hapkidobotto.demo', papel: 'mestre', alunos: ['a0'] },
    { id: 'p-prof1', nome: 'Professor (exemplo)', email: 'professor@hapkidobotto.demo', papel: 'professor', alunos: ['a1'] },
    { id: 'p-prof2', nome: 'Professora (exemplo)', email: 'professora@hapkidobotto.demo', papel: 'professor', alunos: ['a2'] },
    { id: 'p-aluno', nome: 'Lucas (exemplo)', email: 'aluno@hapkidobotto.demo', papel: 'aluno', alunos: ['a7'] },
    { id: 'p-resp', nome: 'Responsável (exemplo)', email: 'responsavel@hapkidobotto.demo', papel: 'responsavel', alunos: ['a12', 'a13'] }
  ];

  var turmas = [
    { id: 't1', nome: 'Hapkido Kids', modalidade: 'Hapkido', dias: [], hora: '', professor: 'p-prof2', publico: 'Crianças', ordem: 0 },
    { id: 't2', nome: 'Hapkido Jovens e Adultos', modalidade: 'Hapkido', dias: [], hora: '', professor: 'p-prof1', publico: 'Jovens e adultos', ordem: 1 },
    { id: 't3', nome: 'Senshi Kickboxing', modalidade: 'Senshi Kickboxing', dias: ['Terça', 'Quinta', 'Sábado'], hora: '', professor: 'p-mestre', publico: 'Jovens e adultos', ordem: 2 }
  ];

  function A(id, nome, faixa, grau, turma, desde, extra) {
    return Object.assign({ id: id, nome: nome, faixa: faixa, grau: grau, turma: turma,
      modalidade: turma === 't3' ? 'Senshi Kickboxing' : 'Hapkido', desde: desde, inicio: '2023-02-01',
      foto: '', bio: '', titulo: '', publicar: true, autorizado: false, ativo: true, apto: false, exemplo: true }, extra || {});
  }
  var alunos = [
    { id: 'a0', nome: 'Ricardo Botto', titulo: 'Sabeomnim · fundador', faixa: 'preta', grau: 4, modalidade: 'Hapkido', turma: 't2',
      desde: '2014-04-01', inicio: '2014-04-01', foto: 'fotos/mestre-neve.jpg',
      bio: '4º Dan Hapkido · 3º Dan Senshi Kickboxing · 2º Kyu Karatê Kyokushin. Melhor Técnico de Hapkido 2026 (Melhores do Esporte).',
      publicar: true, autorizado: true, ativo: true, apto: false, exemplo: false, ordem: 0 },
    A('a1', 'Professor (exemplo)', 'preta', 1, 't2', '2022-12-10', { titulo: 'Instrutor', bio: 'Espaço para a trajetória de cada faixa preta.', ordem: 1 }),
    A('a2', 'Professora (exemplo)', 'preta', 1, 't1', '2024-06-15', { titulo: 'Instrutora', ordem: 2 }),
    A('a3', 'Faixa preta (exemplo)', 'preta', 1, 't3', '2025-11-29', { ordem: 3 }),
    A('a4', 'Marina (exemplo)', 'vermelha', 0, 't2', '2026-06-20', { apto: true }),
    A('a5', 'Rafael (exemplo)', 'vermelha', 0, 't2', '2026-06-20'),
    A('a6', 'Bianca (exemplo)', 'azul', 1, 't2', '2025-12-13'),
    A('a7', 'Lucas (exemplo)', 'verde', 0, 't2', '2026-03-21', { nascimento: '2008-05-14' }),
    A('a8', 'Tiago (exemplo)', 'azul', 0, 't3', '2026-03-21'),
    A('a9', 'Paula (exemplo)', 'laranja', 0, 't3', '2026-06-20', { apto: true }),
    A('a10', 'Caio (exemplo)', 'amarela', 0, 't2', '2026-06-20'),
    A('a11', 'Júlia (exemplo)', 'cinza', 0, 't2', '2026-06-20'),
    A('a12', 'Davi (exemplo)', 'amarela', 1, 't1', '2026-06-20', { nascimento: '2016-09-02' }),
    A('a13', 'Sofia (exemplo)', 'cinza', 0, 't1', '2026-06-20', { nascimento: '2018-01-22' }),
    A('a14', 'Enzo (exemplo)', 'branca', 0, 't1', '2026-09-01', { publicar: true }),
    A('a15', 'Helena (exemplo)', 'laranja', 0, 't1', '2025-12-13'),
    A('a16', 'Pedro (exemplo)', 'branca', 0, 't3', '2026-10-05')
  ];

  /* ---- presenças dos últimos 75 dias (aleatório fixo) ---- */
  var semente = 7;
  function rnd() { semente = (semente * 9301 + 49297) % 233280; return semente / 233280; }
  var diaTurma = { t1: [1, 3], t2: [1, 3, 5], t3: [2, 4, 6] }; // dias da semana de exemplo
  var presencas = [];
  for (var n = 75; n >= 1; n--) {
    var d = new Date(hoje); d.setDate(d.getDate() - n);
    alunos.forEach(function (a) {
      if (a.id === 'a0') return;
      if ((diaTurma[a.turma] || []).indexOf(d.getDay()) < 0) return;
      var chance = a.id === 'a7' ? 0.86 : 0.7;
      if (rnd() < chance) presencas.push({ id: 'pr' + presencas.length, aluno: a.id, turma: a.turma, data: iso(d), por: 'chamada' });
    });
  }

  /* ---- técnicas por faixa (LISTA DE EXEMPLO; o mestre define a real) ---- */
  var base = [
    ['Nakbeop: quedas e rolamentos', 'Cair para frente, para trás e de lado sem se machucar.'],
    ['Chagi: chutes básicos', 'Chute frontal, lateral e circular com base firme.'],
    ['Defesa de pegada no punho', 'Soltar e controlar quem segura o seu punho.'],
    ['Projeção', 'Levar o parceiro ao chão usando a força dele.'],
    ['Defesa contra soco', 'Esquiva, bloqueio e contra-ataque.'],
    ['Torção de punho', 'Controle de articulação com segurança.']
  ];
  var tecnicas = [];
  ['branca', 'cinza', 'amarela', 'laranja', 'verde', 'azul', 'vermelha'].forEach(function (f, i) {
    for (var k = 0; k < 4; k++) {
      var b = base[(i + k) % base.length];
      tecnicas.push({ id: 'tc-' + f + k, modalidade: 'Hapkido', faixa: f, nome: b[0] + (i ? ' · nível ' + (i + 1) : ''), descricao: b[1], video: '', ordem: k });
    }
  });

  /* técnicas já aprovadas (o Lucas, faixa verde, já mostrou 2 de 4) */
  var avaliacoes = [
    { id: 'av1', aluno: 'a7', tecnica: 'tc-verde0', ok: true, por: 'p-prof1', data: diasAtras(20) },
    { id: 'av2', aluno: 'a7', tecnica: 'tc-verde1', ok: true, por: 'p-prof1', data: diasAtras(9) },
    { id: 'av3', aluno: 'a12', tecnica: 'tc-amarela0', ok: true, por: 'p-prof2', data: diasAtras(12) }
  ];

  var graduacoes = [
    { id: 'g1', aluno: 'a7', nome: 'Lucas (exemplo)', de: 'branca', de_grau: 0, para: 'cinza', grau: 0, data: '2023-12-09' },
    { id: 'g2', aluno: 'a7', nome: 'Lucas (exemplo)', de: 'cinza', de_grau: 0, para: 'amarela', grau: 0, data: '2024-06-15' },
    { id: 'g3', aluno: 'a7', nome: 'Lucas (exemplo)', de: 'amarela', de_grau: 0, para: 'laranja', grau: 0, data: '2024-12-14' },
    { id: 'g4', aluno: 'a7', nome: 'Lucas (exemplo)', de: 'laranja', de_grau: 0, para: 'verde', grau: 0, data: '2026-03-21' },
    { id: 'g5', aluno: 'a12', nome: 'Davi (exemplo)', de: 'cinza', de_grau: 0, para: 'amarela', grau: 0, data: '2026-06-20' }
  ];

  var avisos = [
    { id: 'v1', titulo: 'Bem-vindo à área do aluno', texto: 'Aqui você acompanha sua faixa, suas presenças e os recados da academia. (aviso de exemplo)', turma: '', autor: 'p-mestre', data: diasAtras(3) },
    { id: 'v2', titulo: 'Treino de sábado (exemplo)', texto: 'Recado de exemplo para a turma de Senshi.', turma: 't3', autor: 'p-mestre', data: diasAtras(1) }
  ];

  var eventos = [
    { id: 'e1', titulo: 'Dia de exame de faixa (exemplo)', data: diasFrente(24), local: 'Sede · Federação', descricao: 'Data de exemplo. O mestre cadastra a data real no painel.', inscricao: true, inscritos: ['a4', 'a9'] },
    { id: 'e2', titulo: 'Seminário de defesa pessoal (exemplo)', data: diasFrente(45), local: 'A confirmar', descricao: 'Evento de exemplo.', inscricao: true, inscritos: [] }
  ];

  var pedidos = [
    { id: 'pd1', nome: 'Visitante (exemplo)', idade: '9 anos', fone: '', modalidade: 'Hapkido', turma: 't1', obs: 'Pedido de exemplo vindo do site.', inclusao: true, status: 'novo', data: diasAtras(1) }
  ];

  var galeria = [
    ['fotos/equipe-dojang.jpg', 'Família Hapkido Botto no dojang'],
    ['fotos/equipe-brasil.jpg', 'Equipe e troféus em competição'],
    ['fotos/trofeus-2026.jpg', 'Melhores do Esporte 2026 · Melhor Técnico e Melhor Atleta'],
    ['fotos/turma-kids.jpg', 'Turma infantil'],
    ['fotos/mestre-aula.jpg', '12 anos de Hapkido Botto'],
    ['fotos/atleta-faixa-vermelha.jpg', 'Atleta da equipe'],
    ['fotos/aula-colegio.jpg', 'Aula em colégio parceiro'],
    ['fotos/mestre-atletas.jpg', 'Mestre Botto e atletas'],
    ['fotos/mestre-neve.jpg', 'Hapkido em qualquer lugar']
  ].map(function (g, i) { return { id: 'gl' + i, src: g[0], legenda: g[1], ordem: i }; });

  return {
    perfis: perfis, turmas: turmas, alunos: alunos, presencas: presencas, tecnicas: tecnicas,
    avaliacoes: avaliacoes, graduacoes: graduacoes, avisos: avisos, eventos: eventos,
    pedidos: pedidos, galeria: galeria, depoimentos: [],
    config: { whatsapp: '', whatsappVisivel: '' }
  };
})();
