/* Dados fictícios para ver o painel fora do Bitrix24 (…/app?demo=1). Mesmo formato da API. */
window.DEMO = {
  build(today, buildRow) {
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
    const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
    const days = (a, b) => Math.round((a - b) / 864e5);
    const iso = (d) => (d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T03:00:00+03:00` : '');

    const ctx = {
      enums: {
        empGrupo: { 6099: 'TECNOSET', 18733: 'GRUPO TECNOSET', 6103: 'TR SERVICE' },
        tipo: { 34221: 'Rótulos / Etiquetas', 34223: 'Produtos' },
        gc: { 31508: 'Pendente', 31510: 'Aprovado', 31512: 'Reprovado' },
        prorrog: { 34239: 'Em aprovação', 34241: 'Aprovada', 34243: 'Recusada' },
        result: { 31514: 'Aprovada', 31516: 'Não Aprovada', 31517: 'Sem Retorno/Vencida' },
        proxAcao: { 34231: 'Encaminhar proposta comercial ao cliente', 34233: 'Encerrar processo comercial', 34235: 'Fazer follow-up com o cliente' },
        recolh: { 34245: 'Pendente', 34247: 'Concluído', 34249: 'Não se aplica' },
      },
      stages: {
        'C121:UC_UKGDL6': { name: 'Homologação / Envio de Amostras', semantics: null },
        'C121:NEW': { name: 'Em Homologação / Envio de Amostras com cliente', semantics: null },
        'C121:WON': { name: 'Negócio ganho', semantics: 'S' },
        'C121:LOSE': { name: 'Negócio perdido', semantics: 'F' },
      },
      users: { 11: 'Ana Ribeiro', 12: 'Carlos Menezes', 13: 'Fernanda Lopes', 14: 'Rafael Souza', 15: 'Juliana Prado', 2: 'Jeferson Cezar', 1433: 'Alexsander Giusti' },
      companies: { 1: 'Atacadão Dia a Dia', 2: 'Logística Horizonte', 3: 'Farmácias Vida', 4: 'Distribuidora Norte', 5: 'Mercado Bom Preço', 6: 'Grupo Alvorada', 7: 'Rede Sol Supermercados' },
      resultDates: {},
    };
    const produtos = [
      ['Notebook Acer Aspire 5', 34223, 4200], ['Coletor de dados Zebra TC22', 34223, 6800], ['Impressora térmica ZD230', 34223, 3100],
      ['Etiqueta térmica 100x150', 34221, 900], ['Ribbon cera 110x74', 34221, 650], ['Leitor de código de barras DS2208', 34223, 1400],
      ['Etiqueta BOPP 50x30', 34221, 700], ['Tablet rugged ET40', 34223, 7400], ['Impressora industrial ZT411', 34223, 18500],
      ['Rótulo couché 80x40', 34221, 480],
    ];
    const motivos = ['Teste em linha de produção do cliente', 'Validação de compatibilidade com o ERP', 'Cliente quer comparar com o fornecedor atual', 'Renovação do parque de equipamentos', 'Novo centro de distribuição'];
    const motivosRep = ['Cliente sem potencial de compra no curto prazo', 'Produto fora de linha', 'Quantidade solicitada acima do permitido', 'Falta de justificativa comercial'];

    const out = [];
    let id = 132600;
    const base = () => {
      const [prod, tipo, unit] = pick(produtos);
      const qty = 1 + Math.floor(rnd() * 4);
      return {
        ID: id += 2, TITLE: `${pick(['Homologação', 'Envio de amostras', 'Teste'])} - ${prod}`,
        COMPANY_ID: String(1 + Math.floor(rnd() * 7)), ASSIGNED_BY_ID: String(11 + Math.floor(rnd() * 5)),
        OPPORTUNITY: (unit * qty * (8 + rnd() * 30)).toFixed(2),
        UF_CRM_1584388140: pick(['6099', '18733', '18733', '6103']),
        UF_CRM_1782505925157: prod, UF_CRM_1782505975806: String(qty), UF_CRM_1795785858: String(tipo),
        UF_CRM_1782506036625: pick(['31503', '31505', '31505', '31505', '31507']),
        UF_CRM_1770814108963: pick(motivos), UF_CRM_1770814237257: 'Cliente estratégico na região, potencial de compra recorrente.',
      };
    };

    // homologações iniciadas
    for (let i = 0; i < 46; i++) {
      const r = base();
      const start = i < 2 ? today : add(today, -Math.floor(rnd() * 80));
      const prorrog = rnd() < 0.15;
      const limit = add(start, prorrog ? 45 : 30);
      const enc = add(start, prorrog ? 60 : 45);
      let result = null;
      if (limit < today) result = pick(['31514', '31514', '31516', '31517', '31517']);
      else if (rnd() < 0.15) result = pick(['31514', '31516']);
      let stage = 'C121:NEW';
      if (result === '31514' && rnd() < 0.4) stage = 'C121:WON';
      if (result === '31516' && rnd() < 0.6) stage = 'C121:LOSE';
      if (!result && rnd() < 0.06) stage = 'C121:LOSE';
      const semPrazo = i === 2;
      // data em que o resultado foi registrado (no portal vem do comentário "Próxima ação comercial" do fluxo 2671)
      let rDate = null;
      if (result && !semPrazo) {
        if (result === '31517') rDate = limit;                       // Sem retorno: gravado pelo fluxo no vencimento
        else {
          const span = Math.max(1, Math.min(days(limit, start), days(today, start)));
          rDate = add(start, Math.max(1, Math.round(span * (0.35 + rnd() * 0.65))));
        }
        if (rDate > today) rDate = today;
        if (rnd() < 0.88) ctx.resultDates[r.ID] = rDate;             // ~12% sem comentário (negócios antigos)
      }
      const closedStage = stage === 'C121:WON' || stage === 'C121:LOSE';
      Object.assign(r, {
        STAGE_ID: stage,
        DATE_CREATE: iso(add(start, -3)), MOVED_TIME: iso(closedStage && rDate ? rDate : start),
        DATE_MODIFY: iso(rDate || start),
        UF_CRM_1782506233448: '31510', UF_CRM_1773682099: iso(add(start, -1)), UF_CRM_1773682111: pick(['2', '1433']),
        UF_CRM_1782506061324: iso(start),
        UF_CRM_1782506246229: semPrazo ? '' : iso(limit),
        UF_CRM_HML_LIMITE_ENC: semPrazo ? '' : iso(enc),
        UF_CRM_1782506459806: semPrazo ? null : result,
        UF_CRM_HML_PRORROG_STATUS: prorrog ? '34241' : (!result && rnd() < 0.08 ? '34239' : null),
        UF_CRM_HML_PRORROG_JUST: prorrog ? 'Cliente pediu mais tempo para testar em todas as filiais.' : '',
        UF_CRM_HML_PROX_ACAO: { 31514: '34231', 31516: '34233', 31517: '34235' }[result] || null,
        UF_CRM_HML_RECOLH_STATUS: String(r.UF_CRM_1795785858) === '34221' ? (result ? '34249' : null) : (result ? pick(['34245', '34247']) : null),
      });
      out.push(r);
    }
    // solicitações ainda sem início
    for (let i = 0; i < 12; i++) {
      const r = base();
      const kind = i < 5 ? 'pend' : i < 7 ? 'aprov' : 'reprov';
      const moved = add(today, -Math.floor(rnd() * 12));
      Object.assign(r, {
        STAGE_ID: kind === 'reprov' ? 'C121:LOSE' : kind === 'pend' ? 'C121:UC_UKGDL6' : 'C121:NEW',
        DATE_CREATE: iso(add(moved, -2)), MOVED_TIME: iso(moved),
        UF_CRM_1782506233448: { pend: '31508', aprov: '31510', reprov: '31512' }[kind],
        UF_CRM_1773682099: kind === 'pend' ? '' : iso(moved),
        UF_CRM_1773682111: kind === 'pend' ? '' : pick(['2', '1433']),
        UF_CRM_1782701812149: kind === 'reprov' ? pick(motivosRep) : '',
      });
      out.push(r);
    }
    return out.map((raw) => buildRow(raw, ctx));
  },
};
