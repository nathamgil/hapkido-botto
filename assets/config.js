/* =====================================================================
   Hapkido Botto — configuração
   Único arquivo que precisa ser editado para sair do modo demonstração.
   ===================================================================== */

window.HB = {

  /* ---- Academia --------------------------------------------------- */
  nome:      'Hapkido Botto',
  instagram: 'hapkidobotto',
  instagramMestre: 'ric.botto',
  fundacao:  'abril de 2014',

  // WhatsApp da aula experimental, só dígitos com DDI. PENDENTE: pedir ao mestre.
  whatsapp:        '',
  whatsappVisivel: '',

  // Sede. Endereço do site antigo (Wix, 2013) — CONFIRMAR com o mestre.
  endereco: {
    linha1: 'Rua Ângelo de Brito, 1',
    linha2: 'Federação · Salvador, BA',
    maps:   'https://www.google.com/maps/search/?api=1&query=Rua+%C3%82ngelo+de+Brito+1+Federa%C3%A7%C3%A3o+Salvador+BA',
    embed:  'https://www.google.com/maps?q=Rua+%C3%82ngelo+de+Brito,+1,+Federa%C3%A7%C3%A3o,+Salvador+-+BA&output=embed'
  },

  /* ---- Supabase ---------------------------------------------------
     Vazio = MODO DEMONSTRAÇÃO (dados ficam só no navegador).
     Para ligar de verdade, siga o passo a passo do README.
  ------------------------------------------------------------------ */
  supabaseUrl: '',
  supabaseKey: '',

  /* ---- Sistema de faixas (ordem de graduação) ---------------------- */
  faixas: [
    { id: 'branca',   nome: 'Branca',   cor: '#F7F4EC', texto: '#141210', borda: '#CFC8B8' },
    { id: 'cinza',    nome: 'Cinza',    cor: '#8A8D91', texto: '#fff' },
    { id: 'amarela',  nome: 'Amarela',  cor: '#F2C200', texto: '#1a1400' },
    { id: 'laranja',  nome: 'Laranja',  cor: '#EE7A12', texto: '#fff' },
    { id: 'verde',    nome: 'Verde',    cor: '#1E8B3A', texto: '#fff' },
    { id: 'azul',     nome: 'Azul',     cor: '#1F4FB5', texto: '#fff' },
    { id: 'vermelha', nome: 'Vermelha', cor: '#C8102E', texto: '#fff' },
    { id: 'preta',    nome: 'Preta',    cor: '#141210', texto: '#E9CF95' }
  ],

  modalidades: ['Hapkido', 'Senshi Kickboxing'],
  dias: ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'],

  // Aulas mínimas desde a última graduação para aparecer como "perto do exame".
  // A CONFIRMAR com o mestre (valor de exemplo).
  aulasParaExame: 36
};

window.HB.modoDemo = !(window.HB.supabaseUrl && window.HB.supabaseKey);
