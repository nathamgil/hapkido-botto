/* =====================================================================
   Hapkido Botto — ilustração das peças da loja (SVG desenhado em código)
   Enquanto não houver foto de produto, cada peça é desenhada no estilo
   do site: papel de arroz, tinta e carimbo. Quando o mestre mandar foto,
   ela entra em `imgs` e aparece antes do desenho.
   ===================================================================== */
window.HBArte = (function () {
  var TONS = {
    preto: '#1A1714', preta: '#1A1714', branca: '#F7F3EA', branco: '#F7F3EA', vinho: '#6E1A16', vermelho: '#B3231A',
    cinza: '#8A8D91', amarela: '#F2C200', laranja: '#EE7A12', verde: '#1E8B3A', azul: '#1F4FB5', vermelha: '#C8102E'
  };
  function tom(cor, padrao) { var k = String(cor || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); return TONS[k] || padrao || '#1A1714'; }
  function claro(hex) { var n = parseInt(hex.slice(1), 16); return ((n >> 16) * .299 + ((n >> 8) & 255) * .587 + (n & 255) * .114) > 150; }
  var KR = "font-family:'Noto Serif KR',serif;font-weight:900";
  var MONO = "font-family:'IBM Plex Mono',monospace;font-weight:600";
  var SERIF = "font-family:Fraunces,Georgia,serif;font-weight:900";

  function fundo(id, legenda) {
    return '<defs><pattern id="fibra' + id + '" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M0 6h12M6 0v12" stroke="#D9CFBB" stroke-width=".5" opacity=".55"/></pattern></defs>' +
      '<rect width="400" height="480" fill="#EFE8D8"/><rect width="400" height="480" fill="url(#fibra' + id + ')"/>' +
      '<text x="368" y="70" style="' + KR + '" font-size="54" fill="#141210" opacity=".06" writing-mode="tb">합기도</text>' +
      '<g transform="translate(330 400) rotate(-6)"><rect width="46" height="46" rx="4" fill="#B3231A" opacity=".9"/><text x="23" y="32" text-anchor="middle" style="' + KR + '" font-size="24" fill="#F4EFE4">合</text></g>' +
      '<text x="26" y="452" style="' + MONO + '" font-size="11" letter-spacing="1.6" fill="#6B6358">' + legenda + '</text>';
  }

  var desenhos = {
    dobok: function (c) {
      var t = claro(c) ? '#2A2622' : '#3A342D', o = '#0E0C0A';
      return '<g stroke="' + o + '" stroke-width="2" stroke-linejoin="round">' +
        '<path d="M128 112 58 250l40 24 52-78z" fill="' + c + '"/><path d="M272 112l70 138-40 24-52-78z" fill="' + c + '"/>' +
        '<path d="M128 108h144l14 284H114z" fill="' + c + '"/>' +
        '<path d="M166 108l34 120 34-120" fill="none" stroke="' + t + '" stroke-width="16"/>' +
        '<path d="M166 108l34 120 34-120" fill="none" stroke="#C9A24A" stroke-width="1.6"/></g>' +
        '<rect x="112" y="292" width="176" height="20" fill="#141210" stroke="' + o + '" stroke-width="2"/>' +
        '<path d="M196 300l-26 74 14 4 22-66zM204 300l26 74-14 4-22-66z" fill="#141210" stroke="' + o + '" stroke-width="2"/>' +
        '<rect x="188" y="290" width="24" height="24" rx="3" fill="#141210" stroke="#C9A24A" stroke-width="1.4"/>' +
        '<text x="250" y="150" style="' + KR + '" font-size="15" fill="#C9A24A" writing-mode="tb">합기도</text>';
    },
    camiseta: function (c, op) { return camisa(c, op, 'frente'); },
    personalizada: function (c, op) { return camisa(c, op, 'costas'); },
    moletom: function (c) {
      var tx = claro(c) ? '#141210' : '#F4EFE4';
      return '<g stroke="#0E0C0A" stroke-width="2" stroke-linejoin="round">' +
        '<path d="M160 92q40-52 80 0l-8 26h-64z" fill="' + c + '"/>' +
        '<path d="M130 100 62 300l38 12 52-150zM270 100l68 200-38 12-52-150z" fill="' + c + '"/>' +
        '<path d="M130 100q70 30 140 0l12 296H118z" fill="' + c + '"/>' +
        '<path d="M156 320h88l10 52h-108z" fill="none"/><path d="M118 384h164" /></g>' +
        '<path d="M186 120v58M214 120v58" stroke="' + tx + '" stroke-width="2"/>' +
        '<text x="200" y="222" text-anchor="middle" style="' + SERIF + '" font-size="26" fill="' + tx + '">BOTTO</text>' +
        '<text x="200" y="246" text-anchor="middle" style="' + MONO + '" font-size="10" letter-spacing="2.4" fill="' + tx + '">EQUIPE DE COMPETIÇÃO</text>' +
        '<text x="200" y="278" text-anchor="middle" style="' + KR + '" font-size="18" fill="#C9A24A">합기도</text>';
    },
    caneca: function () {
      return '<g stroke="#0E0C0A" stroke-width="2.2"><path d="M270 196q64-6 60 58t-64 52" fill="none" stroke-width="18" stroke-linecap="round"/>' +
        '<path d="M270 196q64-6 60 58t-64 52" fill="none" stroke="#F7F3EA" stroke-width="13" stroke-linecap="round"/>' +
        '<path d="M110 160h166v196q0 28-28 28H138q-28 0-28-28z" fill="#F7F3EA"/>' +
        '<ellipse cx="193" cy="160" rx="83" ry="16" fill="#E2DACA"/><ellipse cx="193" cy="160" rx="70" ry="11" fill="#3B2A1E"/></g>' +
        '<text x="176" y="206" style="' + KR + '" font-size="34" fill="#141210" writing-mode="tb">합기도</text>' +
        '<g transform="translate(212 300) rotate(-5)"><rect width="38" height="38" rx="3" fill="#B3231A"/><text x="19" y="26" text-anchor="middle" style="' + KR + '" font-size="19" fill="#F4EFE4">道</text></g>' +
        '<path d="M110 384q83 22 166 0" stroke="#0E0C0A" stroke-width="2" fill="none" opacity=".25"/>';
    },
    faixa: function (c) {
      var o = '#0E0C0A';
      return '<g stroke="' + o + '" stroke-width="2" stroke-linejoin="round">' +
        '<path d="M64 214q136-30 272 0v34q-136-30-272 0z" fill="' + c + '"/>' +
        '<path d="M186 232l-58 156 26 8 52-150zM214 232l58 156-26 8-52-150z" fill="' + c + '"/>' +
        '<rect x="178" y="210" width="44" height="44" rx="6" fill="' + c + '"/></g>' +
        '<path d="M184 222h32M184 242h32" stroke="' + o + '" stroke-width="1.4" opacity=".4"/>' +
        '<path d="M74 226q126-26 252 0" stroke="' + o + '" stroke-width="1" stroke-dasharray="4 5" fill="none" opacity=".35"/>';
    },
    garrafa: function (c) {
      return '<g stroke="#0E0C0A" stroke-width="2.2"><rect x="166" y="82" width="68" height="40" rx="10" fill="#2A2622"/>' +
        '<path d="M160 122h80q16 0 16 22v232q0 22-22 22h-68q-22 0-22-22V144q0-22 16-22z" fill="' + c + '"/></g>' +
        '<rect x="144" y="220" width="112" height="104" fill="#F4EFE4" opacity=".08"/>' +
        '<text x="186" y="232" style="' + KR + '" font-size="24" fill="#C9A24A" writing-mode="tb">합기도</text>' +
        '<text x="200" y="372" text-anchor="middle" style="' + MONO + '" font-size="10" letter-spacing="2" fill="#C9A24A">750 ML</text>';
    },
    patch: function (c) {
      return '<defs><path id="arco" d="M200 250m-104 0a104 104 0 1 1 208 0a104 104 0 1 1-208 0"/></defs>' +
        '<circle cx="200" cy="250" r="132" fill="' + c + '" stroke="#0E0C0A" stroke-width="2"/>' +
        '<circle cx="200" cy="250" r="122" fill="none" stroke="#E9CF95" stroke-width="3" stroke-dasharray="2 4"/>' +
        '<circle cx="200" cy="250" r="82" fill="#141210"/>' +
        '<text style="' + MONO + '" font-size="15" letter-spacing="4" fill="#F4EFE4"><textPath href="#arco" startOffset="2%">HAPKIDO BOTTO · SALVADOR · DESDE 2014 ·</textPath></text>' +
        '<text x="200" y="244" text-anchor="middle" style="' + KR + '" font-size="40" fill="#E9CF95">合氣</text>' +
        '<text x="200" y="290" text-anchor="middle" style="' + KR + '" font-size="40" fill="#E9CF95">道</text>';
    }
  };

  function camisa(c, op, lado) {
    var tx = claro(c) ? '#141210' : '#F4EFE4';
    var corpo = '<path d="M132 92l40-12q28 22 56 0l40 12 70 52-30 48-34-22v218H126V170l-34 22-30-48z" fill="' + c + '" stroke="#0E0C0A" stroke-width="2" stroke-linejoin="round"/>';
    if (lado === 'frente') {
      return corpo + '<path d="M172 80q28 26 56 0" fill="none" stroke="#0E0C0A" stroke-width="2"/>' +
        '<g transform="translate(222 140)"><rect width="34" height="34" rx="3" fill="#B3231A"/><text x="17" y="24" text-anchor="middle" style="' + KR + '" font-size="17" fill="#F4EFE4">道</text></g>' +
        '<text x="200" y="250" text-anchor="middle" style="' + SERIF + '" font-size="30" fill="' + tx + '">HAPKIDO</text>' +
        '<text x="200" y="276" text-anchor="middle" style="' + MONO + '" font-size="12" letter-spacing="5" fill="' + tx + '">BOTTO · SSA</text>';
    }
    var nome = String((op && op.nome) || 'SEU NOME').toUpperCase().slice(0, 14);
    var tam = nome.length > 10 ? 24 : nome.length > 7 ? 30 : 36;
    return corpo + '<path d="M172 80q28 8 56 0" fill="none" stroke="#0E0C0A" stroke-width="2"/>' +
      '<text x="200" y="168" text-anchor="middle" style="' + SERIF + '" font-size="' + tam + '" letter-spacing="1" fill="' + tx + '">' + nome.replace(/[<&>"]/g, '') + '</text>' +
      '<text x="200" y="250" text-anchor="middle" style="' + SERIF + '" font-size="66" fill="#B3231A">합</text>' +
      '<text x="200" y="306" text-anchor="middle" style="' + MONO + '" font-size="11" letter-spacing="3" fill="' + tx + '">HAPKIDO BOTTO</text>';
  }

  var n = 0;
  /* svg(peça, cor escolhida, {nome}) */
  function svg(p, cor, op) {
    var c = tom(cor || (p.cores || [])[0], p.tom), d = desenhos[p.arte] || desenhos.patch;
    var leg = { dobok: 'UNIFORME OFICIAL', camiseta: 'FRENTE', personalizada: 'COSTAS · PERSONALIZADA', moletom: 'EDIÇÃO LIMITADA', caneca: 'CERÂMICA', faixa: 'FAIXA DE TREINO', garrafa: 'TÉRMICA', patch: 'BORDADO' }[p.arte] || '';
    return '<svg viewBox="0 0 400 480" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Ilustração: ' + String(p.nome).replace(/"/g, '') + '">' + fundo(++n, leg) + d(c, op || {}) + '</svg>';
  }
  return { svg: svg, tom: tom };
})();
