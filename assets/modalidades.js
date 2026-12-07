/* Modalidades: preenche os dias de cada modalidade com as turmas cadastradas no painel. */
BD.listar('turmas').then(function (ts) {
  ['Hapkido', 'Senshi Kickboxing'].forEach(function (m) {
    var dias = [];
    ts.filter(function (t) { return t.modalidade === m; }).forEach(function (t) { (t.dias || []).forEach(function (d) { if (dias.indexOf(d) < 0) dias.push(d); }); });
    var el = document.getElementById(m === 'Hapkido' ? 'dias-hapkido' : 'dias-senshi');
    if (el && dias.length) el.textContent = HB.dias.filter(function (d) { return dias.indexOf(d) >= 0; }).join(', ');
  });
});
