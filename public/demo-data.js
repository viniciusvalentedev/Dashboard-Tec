/* Dados fictícios para ver o painel fora do Bitrix24 (http://localhost:3000/?demo=1). */
window.DEMO = {
  build(today) {
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T03:00:00+03:00`;
    const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

    const ctx = {
      enums: {
        tipo: { 34221: 'Rótulos / Etiquetas', 34223: 'Produtos' },
        result: { 31514: 'Aprovada', 31516: 'Não Aprovada', 31517: 'Sem Retorno/Vencida' },
        prorrog: { 34239: 'Em aprovação', 34241: 'Aprovada', 34243: 'Recusada' },
        recolh: { 34245: 'Pendente', 34247: 'Concluído', 34249: 'Não se aplica' },
      },
      pipes: { 121: 'Testes' },
      stages: {
        'C121:UC_UKGDL6': { name: 'Homologação / Envio de Amostras', semantics: null },
        'C121:NEW': { name: 'Em Homologação / Envio de Amostras com cliente', semantics: null },
        'C121:WON': { name: 'Negócio ganho', semantics: 'S' },
        'C121:LOSE': { name: 'Negócio perdido', semantics: 'F' },
      },
      users: { 11: 'Ana Ribeiro', 12: 'Carlos Menezes', 13: 'Fernanda Lopes', 14: 'Rafael Souza' },
      companies: { 1: 'Atacadão Dia a Dia', 2: 'Logística Horizonte', 3: 'Farmácias Vida', 4: 'Distribuidora Norte', 5: 'Mercado Bom Preço', 6: 'Grupo Alvorada' },
    };
    const produtos = [
      ['Notebook Acer Aspire 5', 34223], ['Coletor de dados Zebra TC22', 34223], ['Impressora térmica ZD230', 34223],
      ['Etiqueta térmica 100x150', 34221], ['Ribbon cera 110x74', 34221], ['Leitor de código de barras DS2208', 34223],
      ['Etiqueta BOPP 50x30', 34221], ['Tablet rugged ET40', 34223], ['Notebook Acer Aspire 5 ', 34223],
    ];

    const out = [];
    for (let i = 0; i < 38; i++) {
      const [prod, tipo] = pick(produtos);
      const start = add(today, -Math.floor(rnd() * 75));
      const prorrog = rnd() < 0.15;
      const limit = add(start, prorrog ? 45 : 30);
      const enc = add(start, prorrog ? 60 : 45);
      const passou = limit < today;
      let result = null;
      if (passou) result = pick(['31514', '31514', '31516', '31517']);
      else if (rnd() < 0.2) result = pick(['31514', '31516']);
      let stage = 'C121:NEW';
      if (result === '31514' && rnd() < 0.6) stage = 'C121:WON';
      if (result === '31516' && rnd() < 0.6) stage = 'C121:LOSE';
      if (!result && rnd() < 0.08) stage = 'C121:LOSE';
      const semData = rnd() < 0.06;
      out.push({
        ctx,
        raw: {
          ID: 132500 + i * 2,
          TITLE: `${pick(['Homologação', 'Envio de amostras', 'Teste'])} - ${prod.trim()}`,
          STAGE_ID: semData ? 'C121:UC_UKGDL6' : stage,
          CATEGORY_ID: 121,
          COMPANY_ID: String(1 + Math.floor(rnd() * 6)),
          ASSIGNED_BY_ID: String(11 + Math.floor(rnd() * 4)),
          UF_CRM_1782505925157: prod,
          UF_CRM_1795785858: String(tipo),
          UF_CRM_1782506061324: iso(start),
          UF_CRM_1782506246229: semData ? '' : iso(limit),
          UF_CRM_HML_LIMITE_ENC: semData ? '' : iso(enc),
          UF_CRM_1782506459806: semData ? null : result,
          UF_CRM_HML_PRORROG_STATUS: prorrog ? '34241' : (rnd() < 0.05 ? '34239' : null),
          UF_CRM_HML_RECOLH_STATUS: tipo === 34221 ? (result ? '34249' : null) : (result ? pick(['34245', '34247']) : null),
        },
      });
    }
    return out;
  },
};
