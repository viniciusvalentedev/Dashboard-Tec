/* Dash de Homologações e envio de amostras — Tecnoset (v4: tendência, tempo até o resultado, devolução)
 * App local do Bitrix24. Lê o pipeline 121 (Testes) com o token de quem abriu o app,
 * então cada usuário só vê os negócios que já vê no CRM.
 */

// ============================================================ configuração
const CFG = {
  PIPELINE: 121,
  PROXIMO_DIAS: 15,      // mesma regra do campo "Status do prazo da homologação"
  TOP: 8,
  PORTAL: 'https://grupotecnoset.bitrix24.com.br',
  F: {
    empGrupo:  'UF_CRM_1584388140',     // Empresa do Grupo
    product:   'UF_CRM_1782505925157',  // Produto / Equipamento (texto)
    qty:       'UF_CRM_1782505975806',  // Quantidade
    prio:      'UF_CRM_1782506036625',  // Prioridade da Solicitação
    tipo:      'UF_CRM_1795785858',     // Tipo de homologação / envio de amostras
    motivo:    'UF_CRM_1770814108963',  // Motivo da Homologação
    just:      'UF_CRM_1770814237257',  // Justificativa Comercial
    gc:        'UF_CRM_1782506233448',  // Status da Aprovação GC
    decisao:   'UF_CRM_1773682099',     // Data da decisão (GC)
    aprovador: 'UF_CRM_1773682111',     // Aprovado/Reprovado por
    motivoRep: 'UF_CRM_1782701812149',  // Motivo da Reprovação
    start:     'UF_CRM_1782506061324',  // Data de Início da Homologação
    limit:     'UF_CRM_1782506246229',  // Data Limite da Homologação
    enc:       'UF_CRM_HML_LIMITE_ENC', // Data limite para encerramento
    prorrog:   'UF_CRM_HML_PRORROG_STATUS',
    prorrogJust: 'UF_CRM_HML_PRORROG_JUST',
    result:    'UF_CRM_1782506459806',  // Resultado da Homologação
    proxAcao:  'UF_CRM_HML_PROX_ACAO',  // Próxima ação comercial
    recolh:    'UF_CRM_HML_RECOLH_STATUS',
  },
  GC_IDS: { '31508': 'pendente', '31510': 'aprovado', '31512': 'reprovado' },
  RESULT_IDS: { '31514': 'aprovada', '31516': 'nao_aprovada', '31517': 'sem_retorno' },
  PRORROG_IDS: { '34239': 'em_aprovacao', '34241': 'aprovada', '34243': 'recusada' },
  PRIO_IDS: { '31503': 'baixa', '31505': 'media', '31507': 'alta' },
  RECOLH_IDS: { '34245': 'pendente', '34247': 'concluido', '34249': 'na' },   // Status do recolhimento (devolução)
  // o fluxo 2671 escreve este comentário na timeline no momento em que o Resultado é gravado:
  // a data dele é a "data do resultado" (não existe campo para isso)
  RESULT_COMMENT: /^\s*Pr[óo]xima a[çc][ãa]o comercial/i,
  TREND_WINDOWS: [7, 30, 90],
};

// ============================================================ ícones (Lucide, inline)
const ICONS = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  hourglass: '<path d="M5 22h14M5 2h14M17 22v-4.17a2 2 0 0 0-.59-1.42L12 12l-4.41 4.41A2 2 0 0 0 7 17.83V22M7 2v4.17a2 2 0 0 0 .59 1.42L12 12l4.41-4.41A2 2 0 0 0 17 6.17V2"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>',
  checkCircle: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  chevDown: '<path d="m6 9 6 6 6-6"/>',
  chevRight: '<path d="m9 18 6-6-6-6"/>',
  arrowRight: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  external: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  minus: '<path d="M5 12h14"/>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7"/>',
  play: '<circle cx="12" cy="12" r="10"/><path d="m10 8 6 4-6 4Z"/>',
  calendarPlus: '<path d="M8 2v4M16 2v4M21 13V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8M3 10h18M16 19h6M19 16v6"/>',
  timer: '<path d="M10 2h4M12 14l3-3"/><circle cx="12" cy="14" r="8"/>',
  coins: '<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18M7 6h1v4M16.71 13.88l.7.71-2.82 2.82"/>',
  trend: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
  userCheck: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="m16 11 2 2 4-4"/>',
  percent: '<path d="M19 5 5 19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
  calendarX: '<path d="M8 2v4M16 2v4"/><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M3 10h18M10 14l4 4M14 14l-4 4"/>',
  layers: '<path d="m12 2 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 17l9 5 9-5"/>',
  chevLeft: '<path d="m15 18-6-6 6-6"/>',
  sliders: '<path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4"/>',
  expand: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
  rotate: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
  arrowUpRight: '<path d="M7 17 17 7M7 7h10v10"/>',
  arrowDownRight: '<path d="m7 7 10 10M17 7v10H7"/>',
  package: '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12M3.3 7l8.7 5 8.7-5M7.5 4.27l9 5.15"/>',
  stopwatch: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M5 3 2 6M22 6l-3-3M10 2h4"/>',
};
const ic = (name, extra = '') => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true" ${extra}>${ICONS[name] || ''}</svg>`;

// ============================================================ vocabulário de status
// status sempre com ícone + texto (nunca só cor)
const SIT = {
  em_dia:            { label: 'Em dia',                     color: 'var(--s-ok)',     icon: 'check' },
  proxima:           { label: 'Próximo do vencimento',      color: 'var(--s-warn)',   icon: 'clock' },
  vencida:           { label: 'Vencida',                    color: 'var(--s-late)',   icon: 'alert' },
  sem_prazo:         { label: 'Aguardando prazo',           color: 'var(--s-wait)',   icon: 'minus' },
  concluida:         { label: 'Concluída',                  color: 'var(--s-done)',   icon: 'flag' },
  encerrada:         { label: 'Encerrada sem resultado',    color: 'var(--s-gray)',   icon: 'x' },
  aguardando_gc:     { label: 'Aguardando aprovação do GC', color: 'var(--s-wait)',   icon: 'userCheck' },
  aguardando_inicio: { label: 'Aprovada, sem data de início', color: 'var(--s-wait)', icon: 'play' },
  reprovada_gc:      { label: 'Reprovada pelo GC',          color: 'var(--s-gray)',   icon: 'x' },
  descartada:        { label: 'Encerrada antes de iniciar', color: 'var(--s-gray)',   icon: 'x' },
};
const ABERTAS = ['em_dia', 'proxima', 'vencida', 'sem_prazo'];
const EM_ANDAMENTO = ['em_dia', 'proxima', 'sem_prazo'];
const SIT_PRIORIDADE = ['vencida', 'proxima', 'em_dia', 'sem_prazo', 'concluida', 'encerrada'];

const RES = {
  aprovada:     { label: 'Aprovada',            color: 'var(--s-ok)' },
  nao_aprovada: { label: 'Não aprovada',        color: 'var(--s-late)' },
  sem_retorno:  { label: 'Sem retorno/Vencida', color: 'var(--s-orange)' },
  aberto:       { label: 'Sem resultado ainda', color: 'var(--s-done)' },
  encerrada:    { label: 'Encerrada sem resultado', color: 'var(--s-gray)' },
};
const RES_ORDER = ['aprovada', 'nao_aprovada', 'sem_retorno', 'aberto', 'encerrada'];
const PRIO = { alta: { label: 'Alta', color: 'var(--s-late)' }, media: { label: 'Média', color: 'var(--text-2)' }, baixa: { label: 'Baixa', color: 'var(--text-3)' } };

const PAGES = {
  geral:      { title: 'Visão geral',  icon: 'grid' },
  andamento:  { title: 'Em andamento', icon: 'hourglass' },
  vencidas:   { title: 'Vencidas',     icon: 'alert' },
  concluidas: { title: 'Concluídas',   icon: 'checkCircle' },
  ajuda:      { title: 'Como calculamos', icon: 'help' },
};

const PERIODS = [
  ['all', 'Todo o período'], ['today', 'Hoje'], ['week', 'Esta semana'], ['month', 'Este mês'],
  ['lastmonth', 'Mês passado'], ['30d', 'Últimos 30 dias'], ['3m', 'Últimos 3 meses'], ['6m', 'Últimos 6 meses'],
  ['year', 'Este ano'], ['custom', 'Personalizado…'],
];

// ============================================================ estado
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const state = {
  rows: [], demo: false, loadedAt: null,
  page: 'geral',
  f: { period: 'all', de: '', ate: '', emp: '', resp: '', prod: '', tipo: '', sit: '' },
  valueMode: 'abertas',
  sort: {},
  pg: {},                                  // página atual da tabela, por página do dash
  pageSize: (() => { try { return +localStorage.getItem('dashHml.pageSize') || 10; } catch (e) { return 10; } })(),
  tsit: {},                                // status escolhido nas opções da tabela ('' = todos)

  open: new Set(),
  openRep: new Set(),                      // responsáveis expandidos em "Motivos de reprovação"
  filtersOpen: false,
  funnelModal: false,    // pop-up com o funil detalhado
  combo: { open: false, q: '' },
  // janela da tendência dos KPIs (comparar com N dias atrás); fica salva no navegador
  trendWin: (() => { try { const v = +localStorage.getItem('dashHml.trendWin'); return CFG.TREND_WINDOWS.includes(v) ? v : 30; } catch (e) { return 30; } })(),
};

// ============================================================ utilitários
const today = (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); })();
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
function parseD(v) {
  if (!v || typeof v !== 'string') return null;
  const m = v.match(/^(\d{4})-(\d{2})-(\d{2})/);   // a API devolve "2026-09-27T03:00:00+03:00": vale só o dia
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
}
const days = (a, b) => Math.round((a - b) / 864e5);
const fmtD = (d) => (d ? d.toLocaleDateString('pt-BR') : '—');
const isoD = (d) => (d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : '');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// textos livres do CRM trazem "Nome (email@empresa): ..." — mostra só o nome
const txt = (v) => String(v || '').replace(/\s*[(<\[]\s*[^\s()<>\[\]]+@[^\s()<>\[\]]+\s*[)>\]]/g, '').replace(/\s{2,}/g, ' ').trim();
const normProd = (s) => (s || '').trim().replace(/\s+/g, ' ');
const plural = (n, s, p) => `${n} ${n === 1 ? s : p}`;
const sum = (arr, fn) => arr.reduce((a, x) => a + (fn(x) || 0), 0);
const sumMoney = (arr) => arr.reduce((a, r) => a + cents(r.valor), 0) / 100;
const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
// valor sempre exato, com milhar e centavos (R$ 26.218,23). Nunca abreviar.
// Soma em centavos para não acumular erro de ponto flutuante.
const money = (v) => BRL.format(Math.round((v || 0) * 100) / 100);
const cents = (v) => Math.round((+v || 0) * 100);
const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '—');

// ============================================================ regras
function classify(r) {
  if (!r.isHml) {
    if (r.gc === 'reprovado') return 'reprovada_gc';
    if (r.semantics === 'S' || r.semantics === 'F') return 'descartada';
    if (r.gc === 'pendente') return 'aguardando_gc';
    if (r.gc === 'aprovado') return 'aguardando_inicio';
    return 'descartada';
  }
  if (r.result === 'aprovada' || r.result === 'nao_aprovada') return 'concluida';
  if (r.result === 'sem_retorno') return 'vencida';
  if (r.semantics === 'S' || r.semantics === 'F') return 'encerrada';
  if (!r.limit) return 'sem_prazo';
  if (r.diasRestantes < 0) return 'vencida';
  if (r.diasRestantes <= CFG.PROXIMO_DIAS) return 'proxima';
  return 'em_dia';
}
// desfecho comercial, usado nos valores "convertido x perdido"
function desfecho(r) {
  if (r.result === 'aprovada' || r.semantics === 'S') return 'convertido';
  if (r.result === 'nao_aprovada' || r.semantics === 'F' || r.sit === 'reprovada_gc') return 'perdido';
  if (r.result === 'sem_retorno' && r.enc && r.enc < today) return 'perdido';
  return 'aberto';
}

function buildRow(raw, ctx) {
  const F = CFG.F;
  const r = {
    id: String(raw.ID),
    title: raw.TITLE || `Negócio #${raw.ID}`,
    stageId: raw.STAGE_ID,
    stage: ctx.stages[raw.STAGE_ID]?.name || raw.STAGE_ID,
    semantics: ctx.stages[raw.STAGE_ID]?.semantics || null,
    company: ctx.companies[raw.COMPANY_ID] || '',
    respId: String(raw.ASSIGNED_BY_ID || ''),
    resp: ctx.users[raw.ASSIGNED_BY_ID] || (raw.ASSIGNED_BY_ID ? `Usuário ${raw.ASSIGNED_BY_ID}` : '—'),
    valor: +raw.OPPORTUNITY || 0,
    created: parseD(raw.DATE_CREATE),
    moved: parseD(raw.MOVED_TIME),
    emp: ctx.enums.empGrupo[raw[F.empGrupo]] || '',
    product: normProd(raw[F.product]) || 'Sem produto informado',
    qty: raw[F.qty] ? +raw[F.qty] : null,
    prio: CFG.PRIO_IDS[raw[F.prio]] || null,
    tipo: ctx.enums.tipo[raw[F.tipo]] || '',
    motivo: txt(raw[F.motivo]),
    just: txt(raw[F.just]),
    gc: CFG.GC_IDS[raw[F.gc]] || null,
    gcLabel: ctx.enums.gc[raw[F.gc]] || '',
    decisao: parseD(raw[F.decisao]),
    aprovador: ctx.users[String(raw[F.aprovador] || '').replace('user_', '')] || '',
    motivoRep: txt(raw[F.motivoRep]),
    start: parseD(raw[F.start]),
    limit: parseD(raw[F.limit]),
    enc: parseD(raw[F.enc]),
    prorrog: CFG.PRORROG_IDS[raw[F.prorrog]] || null,
    prorrogLabel: ctx.enums.prorrog[raw[F.prorrog]] || '',
    prorrogJust: txt(raw[F.prorrogJust]),
    result: CFG.RESULT_IDS[raw[F.result]] || null,
    resultLabel: ctx.enums.result[raw[F.result]] || '',
    proxAcao: ctx.enums.proxAcao[raw[F.proxAcao]] || '',
    recolh: ctx.enums.recolh[raw[F.recolh]] || '',
  };
  r.isHml = !!r.start;
  r.productKey = r.product.toLowerCase();
  r.diasRestantes = r.limit ? days(r.limit, today) : null;
  r.sit = classify(r);
  r.aberta = ABERTAS.includes(r.sit);
  r.diasAndamento = r.aberta && r.start ? Math.max(0, days(today, r.start)) : null;
  r.atraso = r.sit === 'vencida' && r.limit ? Math.max(0, days(today, r.limit)) : null;
  r.resKey = r.result || (r.sit === 'encerrada' ? 'encerrada' : 'aberto');
  r.desfecho = desfecho(r);
  r.ref = r.start || r.decisao || r.moved || r.created;   // data usada no filtro de período
  r.diasNoGC = r.sit === 'aguardando_gc' && r.moved ? days(today, r.moved) : null;
  r.diasEtapa = r.moved ? Math.max(0, days(today, r.moved)) : null;   // tempo parado na etapa atual (MOVED_TIME)
  r.modified = parseD(raw.DATE_MODIFY);
  r.recolhKey = CFG.RECOLH_IDS[raw[F.recolh]] || null;

  // ---- data do resultado (sem campo próprio). Ordem de confiança:
  // 1) comentário "Próxima ação comercial" do fluxo 2671 (exato) · 2) Sem retorno gravado pelo fluxo no D-0 = Data Limite
  // 3) negócio em etapa final = data em que entrou nela · 4) última alteração do negócio (aproximado; fica fora do tempo médio)
  const closed = r.semantics === 'S' || r.semantics === 'F';
  const rd = ctx.resultDates?.[r.id];
  r.resultDate = null; r.resultSrc = null;
  if (r.result && r.isHml) {
    if (rd) { r.resultDate = rd; r.resultSrc = 'comentario'; }
    else if (r.result === 'sem_retorno' && r.limit && r.limit <= today) { r.resultDate = r.limit; r.resultSrc = 'vencimento'; }
    else if (closed && r.moved) { r.resultDate = r.moved; r.resultSrc = 'etapa'; }
    else if (r.modified) { r.resultDate = r.modified; r.resultSrc = 'alteracao'; }
    if (r.resultDate && r.start && r.resultDate < r.start) r.resultDate = r.start;
  }
  // tempo de homologação = Início → resultado (só Aprovada / Não aprovada, com data confiável)
  r.duracao = r.sit === 'concluida' && r.resultDate && r.resultSrc !== 'alteracao' ? days(r.resultDate, r.start) : null;

  // ---- quando a homologação deixou de estar aberta (para reconstruir o painel em datas passadas)
  if (r.result === 'aprovada' || r.result === 'nao_aprovada') r.closedAt = r.resultDate || r.moved || today;
  else if (r.result === 'sem_retorno') r.closedAt = null;           // continua "vencida" até o GC registrar o resultado real
  else r.closedAt = closed ? (r.moved || r.modified) : null;

  // ---- devolução da amostra: Status do recolhimento = Pendente
  r.devolver = r.recolhKey === 'pendente';
  r.devolverDesde = r.devolver ? (r.resultDate || r.limit || r.moved) : null;
  r.diasDevolver = r.devolverDesde ? Math.max(0, days(today, r.devolverDesde)) : null;
  return r;
}

// situação de uma homologação numa data qualquer (fim do dia D). Em D = hoje dá o mesmo que classify().
function sitAt(r, D) {
  if (!r.isHml || !r.start || r.start > D) return null;
  if (r.closedAt && r.closedAt <= D) return null;
  if (r.result === 'sem_retorno') { const v = r.resultDate || r.limit; if (!v || v <= D) return 'vencida'; }
  if (!r.limit) return 'sem_prazo';
  const dr = days(r.limit, D);
  return dr < 0 ? 'vencida' : dr <= CFG.PROXIMO_DIAS ? 'proxima' : 'em_dia';
}

// ============================================================ Bitrix24 (BX24.js)
function call(method, p = {}) {
  return new Promise((resolve, reject) => {
    BX24.callMethod(method, p, (res) => {
      if (res.error()) reject(new Error(`${method}: ${res.error().ex?.error_description || res.error()}`));
      else resolve(res);
    });
  });
}
async function listAll(method, p = {}) {
  let res = await call(method, p);
  const out = [...res.data()];
  while (res.more()) {
    res = await new Promise((resolve, reject) => res.next((r) => (r.error() ? reject(new Error(String(r.error()))) : resolve(r))));
    out.push(...res.data());
  }
  return out;
}

// até 50 chamadas por requisição (limite do Bitrix)
function callBatch(cmds) {
  return new Promise((resolve) => {
    BX24.callBatch(cmds, (res) => {
      const out = {};
      Object.keys(cmds).forEach((k) => { const r = res[k]; out[k] = r && !r.error() ? r.data() : null; });
      resolve(out);
    });
  });
}

// data em que o Resultado foi gravado = último comentário "Próxima ação comercial" do fluxo 2671.
// Volta { idNegócio: Date }. Se der erro, o painel segue com as datas de reserva (ver buildRow).
async function loadResultDates(ids) {
  const out = {};
  for (let i = 0; i < ids.length; i += 50) {
    const cmds = {};
    ids.slice(i, i + 50).forEach((id) => {
      cmds[`d${id}`] = ['crm.timeline.comment.list', { filter: { ENTITY_ID: id, ENTITY_TYPE: 'deal' }, select: ['ID', 'CREATED', 'COMMENT'], order: { ID: 'DESC' } }];
    });
    try {
      const res = await callBatch(cmds);
      Object.entries(res).forEach(([k, list]) => {
        const hits = (list || []).filter((c) => CFG.RESULT_COMMENT.test(c.COMMENT || '')).map((c) => new Date(c.CREATED)).filter((d) => !isNaN(d));
        if (hits.length) { const d = new Date(Math.max(...hits)); out[k.slice(1)] = new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
      });
    } catch (e) { console.warn('Datas de resultado indisponíveis:', e); }
  }
  return out;
}

async function loadFromBitrix() {
  const F = CFG.F;
  const [fieldsRes, stageRes] = await Promise.all([
    call('crm.deal.fields'),
    call('crm.status.list', { filter: { ENTITY_ID: `DEAL_STAGE_${CFG.PIPELINE}` } }),
  ]);
  const fields = fieldsRes.data();
  const enumOf = (code) => Object.fromEntries((fields[code]?.items || []).map((i) => [String(i.ID), i.VALUE]));
  const enums = {};
  ['empGrupo', 'tipo', 'gc', 'prorrog', 'result', 'proxAcao', 'recolh'].forEach((k) => { enums[k] = enumOf(F[k]); });

  const deals = await listAll('crm.deal.list', {
    filter: { CATEGORY_ID: CFG.PIPELINE },
    select: ['ID', 'TITLE', 'STAGE_ID', 'COMPANY_ID', 'ASSIGNED_BY_ID', 'OPPORTUNITY', 'DATE_CREATE', 'DATE_MODIFY', 'MOVED_TIME', ...Object.values(F)],
    order: { ID: 'DESC' },
  });
  // só o que entrou no processo de homologação: pediu aprovação ao GC ou tem Data de Início
  const relevant = deals.filter((d) => d[F.gc] || d[F.start]);

  const userIds = [...new Set(relevant.flatMap((d) => [d.ASSIGNED_BY_ID, String(d[F.aprovador] || '').replace('user_', '')]).filter((x) => x && x !== '0'))];
  const companyIds = [...new Set(relevant.map((d) => d.COMPANY_ID).filter((x) => x && x !== '0'))];
  const withResult = relevant.filter((d) => d[F.result] && d[F.start]).map((d) => String(d.ID));
  const [users, companies, resultDates] = await Promise.all([
    userIds.length ? listAll('user.get', { filter: { ID: userIds } }) : [],
    companyIds.length ? listAll('crm.company.list', { filter: { ID: companyIds }, select: ['ID', 'TITLE'] }) : [],
    withResult.length ? loadResultDates(withResult) : {},
  ]);

  const stages = {};
  stageRes.data().forEach((s) => { stages[s.STATUS_ID] = { name: s.NAME, semantics: s.SEMANTICS || null }; });
  const ctx = {
    enums, stages, resultDates,
    users: Object.fromEntries(users.map((u) => [String(u.ID), `${u.NAME || ''} ${u.LAST_NAME || ''}`.trim() || u.EMAIL])),
    companies: Object.fromEntries(companies.map((c) => [String(c.ID), c.TITLE])),
  };
  return relevant.map((d) => buildRow(d, ctx));
}

// ============================================================ período e filtros
function periodRange() {
  const p = state.f.period;
  const y = today.getFullYear(), m = today.getMonth();
  const dow = (today.getDay() + 6) % 7; // segunda = 0
  switch (p) {
    case 'today': return [today, today];
    case 'week': return [addDays(today, -dow), addDays(today, 6 - dow)];
    case 'month': return [new Date(y, m, 1), new Date(y, m + 1, 0)];
    case 'lastmonth': return [new Date(y, m - 1, 1), new Date(y, m, 0)];
    case '30d': return [addDays(today, -29), today];
    case '3m': return [new Date(y, m - 2, 1), today];
    case '6m': return [new Date(y, m - 5, 1), today];
    case 'year': return [new Date(y, 0, 1), new Date(y, 11, 31)];
    case 'custom': return [parseD(state.f.de), parseD(state.f.ate)];
    default: return [null, null];
  }
}
function periodLabel() {
  const [a, b] = periodRange();
  if (!a && !b) return 'Todo o período';
  return `${a ? fmtD(a) : '…'} – ${b ? fmtD(b) : '…'}`;
}

function filterRows(rows, { skipPeriod = false, skipSit = false, skipProd = false } = {}) {
  const f = state.f;
  const [de, ate] = skipPeriod ? [null, null] : periodRange();
  return rows.filter((r) => {
    if (de && (!r.ref || r.ref < de)) return false;
    if (ate && (!r.ref || r.ref > ate)) return false;
    if (f.emp && r.emp !== f.emp) return false;
    if (f.resp && r.respId !== f.resp) return false;
    if (f.tipo && r.tipo !== f.tipo) return false;
    if (!skipProd && f.prod && r.productKey !== f.prod) return false;
    if (!skipSit && f.sit && r.sit !== f.sit) return false;
    return true;
  });
}
const hml = (rows) => rows.filter((r) => r.isHml);

// ============================================================ componentes
let TIPS = [];
let tipEl = null;
const hideTip = () => { const t = $('tooltip'); if (t) t.hidden = true; tipEl = null; };
const tip = (html) => { TIPS.push(html); return `data-tip="${TIPS.length - 1}"`; };

// conteúdo padrão dos tooltips: cabeçalho, número de destaque, barra, linhas chave/valor e a regra
// head: texto ou [texto, valor à direita]; rows: [rótulo, valor, cor?]
function tipCard({ head, color, big, bigSub = '', bar, barColor, rows = [], rule = '' }) {
  const [h, hv] = Array.isArray(head) ? head : [head, null];
  return `<div class="tt">
    ${h ? `<div class="tt-head">${color ? `<i style="background:${color}"></i>` : ''}<span>${h}</span>${hv != null ? `<b>${hv}</b>` : ''}</div>` : ''}
    ${big != null ? `<div class="tt-big${String(big).includes('R$') ? ' stack' : ''}">${big}${bigSub ? `<span>${bigSub}</span>` : ''}</div>` : ''}
    ${bar != null ? `<div class="tt-bar">${Array.isArray(bar)
      ? bar.filter(([v]) => v > 0).map(([v, c]) => `<span style="flex:${v};background:${c}"></span>`).join('')
      : `<span style="width:${Math.max(0, Math.min(100, bar))}%;background:${barColor || color || 'var(--bar)'}"></span>`}</div>` : ''}
    ${rows.length ? `<div class="tt-rows">${rows.map(([k, v, c]) => `<div class="tt-row"><span>${c ? `<i style="background:${c}"></i>` : ''}${k}</span><b>${v}</b></div>`).join('')}</div>` : ''}
    ${rule ? `<div class="tt-rule">${rule}</div>` : ''}
  </div>`;
}
const share = (n, total) => (total ? Math.round((n / total) * 100) : 0);
// barra fina de proporção no rodapé do card (o próprio percentual em forma visual)
const meter = (parts) => `<div class="meter" aria-hidden="true">${parts.filter(([v]) => v > 0).map(([v, c]) => `<span style="flex:${v};background:${c}"></span>`).join('')}</div>`;

// ============================================================ tendência
// Reconstrói o painel em cada dia da janela (sitAt) para comparar "agora" com "N dias atrás".
// Janela de 90 dias usa um ponto a cada 3 dias.
function trendSeries(rows, win = state.trendWin) {
  const step = win > 31 ? 3 : 1;
  const hm = rows.filter((r) => r.isHml);
  const out = [];
  for (let k = win; k >= 0; k -= step) {
    const D = addDays(today, -k);
    const c = { D, abertas: 0, em_dia: 0, proxima: 0, vencida: 0, sem_prazo: 0 };
    hm.forEach((r) => { const s = sitAt(r, D); if (s) { c[s]++; c.abertas++; } });
    out.push(c);
  }
  return out;
}
const signed = (d, fmt = (v) => v) => (d > 0 ? `+${fmt(d)}` : d < 0 ? `−${fmt(-d)}` : '0');
// selo de variação. good: 'up' (subir é bom), 'down' (cair é bom) ou null (neutro)
function trendChip(now, prev, { good = null, fmt = (v) => v, unit = '', title = '' } = {}) {
  if (now == null || prev == null || !isFinite(now) || !isFinite(prev)) return '';
  const d = Math.round((now - prev) * 10) / 10;
  const cls = d === 0 ? 'flat' : good == null ? 'neutral' : (d > 0) === (good === 'up') ? 'good' : 'bad';
  const icon = d > 0 ? 'arrowUpRight' : d < 0 ? 'arrowDownRight' : 'minus';
  return `<span class="trend ${cls}" ${title ? `title="${esc(title)}"` : ''}>${ic(icon)}${d === 0 ? 'igual' : `${fmt(Math.abs(d))}${unit}`}</span>`;
}
// linha fininha com área, no rodapé do card. O ponto marca hoje.
function sparkline(values, color) {
  if (!values.length) return '';
  const W = 100, H = 30, n = values.length;
  const max = Math.max(...values), min = Math.min(...values), span = max - min || 1;
  const x = (i) => (n === 1 ? W : (i / (n - 1)) * W);
  const y = (v) => (max === min ? H / 2 : H - 3 - ((v - min) / span) * (H - 8));
  const pts = values.map((v, i) => `${x(i).toFixed(2)},${y(v).toFixed(2)}`);
  const lx = x(n - 1), ly = y(values[n - 1]);
  return `<div class="spark" aria-hidden="true" style="--c:${color}"><div class="sp-box">
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
      <path class="sp-area" d="M0,${H} L${pts.join(' L')} L${W},${H} Z"/>
      <polyline class="sp-line" points="${pts.join(' ')}"/>
    </svg>
    <i style="left:${(lx / W) * 100}%;top:${(ly / H) * 100}%"></i>
  </div></div>`;
}
const winLabel = (w = state.trendWin) => `Há ${w} dias`;
// média de um campo nas linhas cuja data cai numa janela [a, b]
const avgIn = (rows, dateFn, valFn, a, b) => {
  const l = rows.filter((r) => { const d = dateFn(r); return d && d >= a && d <= b && valFn(r) != null; });
  return { n: l.length, avg: l.length ? sum(l, valFn) / l.length : null, rows: l };
};

// card de KPI: só rótulo, número e (opcional) o valor em R$. O resto mora no tooltip.
function kpi({ label, icon, color, value, money: m, href, sit, tipHtml, extra = '', cls = '', valueCls = '', trend = '', spark = '' }) {
  const mark = icon ? `<span style="color:${color || 'var(--text-2)'};display:inline-flex">${ic(icon)}</span>` : '';
  const val = `<div class="k-value ${valueCls}">${value}</div>`;
  const inner = `<div class="k-label">${mark}<span>${esc(label)}</span></div>${trend ? `<div class="k-row">${val}${trend}</div>` : val}${m != null ? `<div class="k-money">${m}</div>` : ''}${extra}${spark}`;
  const t = tipHtml ? `${tip(tipHtml)} data-tipa` : '';
  return href
    ? `<a class="card kpi ${cls}" href="${href}" ${sit ? `data-sitlink="${sit}"` : ''} ${t}>${inner}<span class="go">${ic('arrowRight')}</span></a>`
    : `<div class="card kpi ${cls}" ${t} ${t ? 'tabindex="0"' : ''}>${inner}</div>`;
}

// ícone ⓘ que guarda a explicação (antes era subtítulo fixo)
const info = (html) => (html ? `<span class="info" ${tip(`<div class="tt"><div class="tt-rule plain">${html}</div></div>`)} data-tipa tabindex="0" aria-label="Sobre este bloco">${ic('help')}</span>` : '');

function badge(sitKey) {
  const s = SIT[sitKey];
  return `<span class="badge"><span style="color:${s.color};display:inline-flex">${ic(s.icon)}</span>${s.label}</span>`;
}

function chartCard(title, sub, body, extraHead = '') {
  return `<article class="card"><div class="card-head"><h2>${title}${info(sub)}</h2>${extraHead}</div>${body}</article>`;
}

// barras horizontais (empilhadas ou simples)
function hbars(items, { action } = {}) {
  if (!items.length) return '<div class="empty">Nada para mostrar com esses filtros.</div>';
  const max = Math.max(1, ...items.map((it) => it.total));
  return `<div class="hbars">${items.map((it) => {
    const tag = action && it.key != null ? 'button' : 'div';
    const attrs = tag === 'button' ? `data-action="${action}" data-val="${esc(it.key)}"` : '';
    const segs = it.segs.filter((s) => s.v > 0);
    const t = tip(tipCard({
      head: [esc(it.label), it.total],
      rows: [
        ...(segs.length > 1 || it.tipAll ? segs.map((s) => [esc(s.label), s.v, s.color]) : []),
        ...(it.tipRows || []),
      ],
    }));
    return `<${tag} class="hbar${it.on ? ' on' : ''}" ${attrs} ${t}>
      <span class="name" title="${esc(it.label)}">${it.icon || ''}${esc(it.label)}</span>
      <span class="track" style="width:${(it.total / max) * 100}%">${segs.map((s) => `<span style="flex:${s.v};background:${s.color}"></span>`).join('')}</span>
      <span class="v">${it.display ?? it.total}</span>
    </${tag}>`;
  }).join('')}</div>`;
}

function legend(keys, dict) {
  return `<div class="legend">${keys.map((k) => `<span><i style="background:${dict[k].color}"></i>${dict[k].label}</span>`).join('')}</div>`;
}

function groupBy(rows, keyFn, labelFn) {
  const m = new Map();
  rows.forEach((r) => {
    const k = keyFn(r);
    if (!m.has(k)) m.set(k, { key: k, label: labelFn(r), rows: [] });
    m.get(k).rows.push(r);
  });
  return [...m.values()].sort((a, b) => b.rows.length - a.rows.length || String(a.label).localeCompare(String(b.label), 'pt-BR'));
}
function topN(groups, n) {
  if (groups.length <= n) return groups;
  const rest = groups.slice(n - 1);
  return [...groups.slice(0, n - 1), { key: null, label: `Outros (${rest.length})`, rows: rest.flatMap((g) => g.rows) }];
}

// gráfico: resultados por produto
function chartProdutos(rows) {
  const groups = topN(groupBy(rows, (r) => r.productKey, (r) => r.product), CFG.TOP);
  const used = RES_ORDER.filter((k) => rows.some((r) => r.resKey === k));
  const items = groups.map((g) => ({
    key: g.key, label: g.label, total: g.rows.length, on: state.f.prod && state.f.prod === g.key, tipAll: true,
    segs: RES_ORDER.map((k) => ({ v: g.rows.filter((r) => r.resKey === k).length, color: RES[k].color, label: RES[k].label })),
    tipRows: [['Valor', money(sumMoney(g.rows))]],
  }));
  return legend(used, RES) + hbars(items, { action: 'prod' });
}

// gráfico: abertas por responsável, empilhado por situação
function chartResponsaveis(rows, keys = ['vencida', 'proxima', 'em_dia', 'sem_prazo']) {
  const groups = topN(groupBy(rows, (r) => r.respId, (r) => r.resp), CFG.TOP);
  const used = keys.filter((k) => rows.some((r) => r.sit === k));
  const items = groups.map((g) => ({
    key: g.key, label: g.label, total: g.rows.length, on: state.f.resp && state.f.resp === g.key, tipAll: true,
    segs: keys.map((k) => ({ v: g.rows.filter((r) => r.sit === k).length, color: SIT[k].color, label: SIT[k].label })),
    tipRows: [['Valor', money(sumMoney(g.rows))]],
  }));
  return legend(used, SIT) + hbars(items, { action: 'resp' });
}

// funil do processo: cada etapa é uma barra centrada que vai afunilando.
// Entre uma etapa e a seguinte, o "gargalo" mostra quantos saíram do caminho e por quê.
function funnel(all, detail = false) {
  const steps = [
    { label: 'Solicitações enviadas ao GC', short: 'Solicitações', rule: 'Negócios que pediram aprovação ao GC ou já têm Data de Início.',
      rs: all.filter((r) => r.gc || r.isHml) },
    { label: 'Aprovadas pelo GC', short: 'Aprovadas pelo GC', rule: 'O GC aprovou a solicitação (ou a homologação já começou).',
      rs: all.filter((r) => r.gc === 'aprovado' || r.isHml) },
    { label: 'Homologação iniciada', short: 'Iniciadas', rule: 'Tem Data de Início da Homologação preenchida.',
      rs: all.filter((r) => r.isHml) },
    { label: 'Resultado registrado', short: 'Com resultado', rule: 'Resultado preenchido: Aprovada, Não aprovada ou Sem retorno/Vencida.',
      rs: all.filter((r) => r.isHml && r.result) },
    { label: 'Aprovadas pelo cliente', short: 'Aprovadas pelo cliente', rule: 'Resultado da homologação = Aprovada.',
      rs: all.filter((r) => r.isHml && r.result === 'aprovada') },
  ];
  const first = steps[0].rs.length;
  if (!first) return '<div class="empty">Nada para mostrar com esses filtros.</div>';
  const W = (n) => Math.max(12, (n / first) * 100);   // largura mínima para o número caber na barra
  const last = steps.length - 1;
  const colorOf = (i) => (i === last ? 'var(--s-ok)' : `color-mix(in srgb, var(--fun) ${100 - i * 6}%, var(--card))`);

  // por que cada negócio não passou para a etapa seguinte: [chave, rótulo curto, rótulo longo, cor]
  const WHY = [
    (r) => (r.sit === 'reprovada_gc' ? ['rep', 'reprovadas', 'Reprovadas pelo GC', SIT.reprovada_gc.color]
      : r.sit === 'aguardando_gc' ? ['gc', 'aguardando GC', 'Aguardando decisão do GC', SIT.aguardando_gc.color]
      : ['enc', 'encerradas', 'Encerradas sem decisão do GC', SIT.encerrada.color]),
    (r) => (r.sit === 'aguardando_inicio' ? ['ini', 'aguardando início', 'Aprovadas, ainda sem data de início', SIT.aguardando_inicio.color]
      : ['enc', 'encerradas', 'Encerradas antes de iniciar', SIT.encerrada.color]),
    (r) => (EM_ANDAMENTO.includes(r.sit) ? ['and', 'em andamento', 'Ainda em andamento', 'var(--s-done)']
      : r.sit === 'vencida' ? ['ven', 'vencidas', 'Vencidas, sem resultado', SIT.vencida.color]
      : ['enc', 'encerradas', 'Encerradas sem resultado', SIT.encerrada.color]),
    (r) => (r.result === 'nao_aprovada' ? ['nao', 'não aprovadas', 'Não aprovadas pelo cliente', RES.nao_aprovada.color]
      : ['sem', 'sem retorno', 'Sem retorno / vencidas', RES.sem_retorno.color]),
  ];
  const groupBy2 = (rows, fn) => {
    const m = new Map();
    rows.forEach((r) => { const [k, sh, lg, c] = fn(r); if (!m.has(k)) m.set(k, { sh, lg, c, rs: [] }); m.get(k).rs.push(r); });
    return [...m.values()].sort((a, b) => b.rs.length - a.rs.length);
  };

  let html = `<div class="fn${detail ? ' detail' : ' basic'}" role="img" aria-label="Funil do processo: ${steps.map((s) => `${s.label} ${s.rs.length}`).join(', ')}">`;
  let worst = null;
  steps.forEach((s, i) => {
    const n = s.rs.length, v = sumMoney(s.rs), w = W(n);

    if (i > 0 && detail) {
      const prev = steps[i - 1], pw = W(prev.rs.length);
      const keep = new Set(s.rs);
      const lost = prev.rs.filter((r) => !keep.has(r));
      const groups = groupBy2(lost, WHY[i - 1]);
      const drop = prev.rs.length ? lost.length / prev.rs.length : 0;
      if (lost.length && (!worst || drop > worst.drop)) worst = { drop, from: prev.short, to: s.short };
      const a = (100 - pw) / 2, b = (100 - w) / 2;
      const t = tip(tipCard({
        head: [`${prev.short} → ${s.short}`, lost.length ? `−${lost.length}` : '0'],
        rows: [['Avançaram', `${n} (${pct(n, prev.rs.length)})`],
          ...groups.map((g) => [esc(g.lg), `${g.rs.length} · ${money(sumMoney(g.rs))}`, g.c])],
        rule: lost.length ? `Valor que ficou pelo caminho: ${money(sumMoney(lost))}.` : 'Nenhum negócio ficou pelo caminho nesta etapa.',
      }));
      html += `<div class="fn-link" tabindex="0" ${t}>
        <span></span>
        <span class="fn-neck"><i style="clip-path:polygon(${a}% 0,${100 - a}% 0,${100 - b}% 100%,${b}% 100%);background:linear-gradient(180deg,color-mix(in srgb, ${colorOf(i - 1)} 28%, transparent),color-mix(in srgb, ${colorOf(i)} 28%, transparent))"></i><span class="fn-conv">${ic('chevDown')}${pct(n, prev.rs.length)}</span></span>
        ${detail ? `<span class="fn-lost">${lost.length
          ? `<b>−${lost.length}</b><span class="fn-chips">${groups.map((g) => `<span title="${esc(g.lg)}"><i style="background:${g.c}"></i>${esc(g.sh)} <b>${g.rs.length}</b></span>`).join('')}</span>`
          : '<span class="muted">ninguém saiu</span>'}</span>` : ''}
      </div>`;
    }

    const prevN = i > 0 ? steps[i - 1].rs.length : null;
    const t = tip(tipCard({
      head: [s.label, n],
      rows: [
        ...(prevN != null ? [['Da etapa anterior', pct(n, prevN)]] : []),
        ['Do início do processo', pct(n, first)],
        ['Valor', money(v)],
        ...(n ? [['Média por negócio', money(v / n)]] : []),
      ],
      rule: s.rule,
    }));
    html += `<div class="fn-row" tabindex="0" ${t}>
      <span class="fn-name">${s.label}</span>
      <span class="fn-wrap"><span class="fn-bar${n ? '' : ' zero'}${i === last ? ' final' : ''}" style="width:${w}%;${n && i !== last ? `background:${colorOf(i)}` : ''}">${n}</span></span>
      ${detail ? `<span class="fn-val"><b>${money(v)}</b><small>${i === 0 ? 'ponto de partida' : `${pct(n, first)} do início`}</small></span>` : ''}
    </div>`;
  });
  html += '</div>';

  html += `<div class="fn-foot">
    <span>Conversão total <b>${pct(steps[last].rs.length, first)}</b> <em>chegaram à aprovação do cliente</em></span>
    ${detail && worst ? `<span>Maior queda <b>${esc(worst.from)} → ${esc(worst.to)}</b> <em>−${Math.round(worst.drop * 100)}%</em></span>` : ''}
  </div>`;
  return html;
}

// lista "precisa de atenção"
function attentionList(rows, n = 6) {
  const list = rows.filter((r) => r.sit === 'vencida' || r.sit === 'proxima')
    .sort((a, b) => (a.diasRestantes ?? -999) - (b.diasRestantes ?? -999)).slice(0, n);
  if (!list.length) return '<div class="empty">Nenhuma homologação vencida ou perto de vencer.</div>';
  return `<div class="alist">${list.map((r) => {
    const s = SIT[r.sit];
    const d = r.sit === 'vencida'
      ? `<span class="late">${r.atraso != null ? plural(r.atraso, 'dia', 'dias') : 'Sem retorno'}</span><small>${r.atraso != null ? 'de atraso' : 'resultado automático'}</small>`
      : `<span class="warn">${r.diasRestantes === 0 ? 'Vence hoje' : plural(r.diasRestantes, 'dia', 'dias')}</span><small>${r.diasRestantes === 0 ? fmtD(r.limit) : 'para o limite'}</small>`;
    return `<div class="aitem" data-action="open" data-val="${r.id}" tabindex="0" title="Clique para ver na tabela">
      <span class="pill-ico" style="color:${s.color};background:color-mix(in srgb, ${s.color} 14%, transparent)">${ic(s.icon)}</span>
      <span style="min-width:0"><a class="t t-link" href="${dealUrl(r.id)}" target="_blank" rel="noopener" data-action="bitrix" data-val="${r.id}" title="Abrir no Bitrix24">${esc(r.title)}${ic('external')}</a><div class="s">${esc(r.product)} · ${esc(r.resp)} · ${money(r.valor)}</div></span>
      <span class="d">${d}</span></div>`;
  }).join('')}</div>`;
}

// ============================================================ tabela
const COLS = {
  id:       { label: 'ID', r: true, val: (r) => +r.id, html: (r) => `<span class="muted">${r.id}</span>` },
  deal:     { label: 'Negócio', val: (r) => r.title, html: (r) => `<div class="deal"><a class="t-link deal-link" href="${dealUrl(r.id)}" target="_blank" rel="noopener" data-action="bitrix" data-val="${r.id}" title="Abrir no Bitrix24: ${esc(r.title)}"><span class="tl">${esc(r.title)}</span>${ic('external')}</a><small>${esc(r.company || 'Sem empresa')}${r.emp ? ` · ${esc(r.emp)}` : ''}</small></div>` },
  sit:      { label: 'Situação', val: (r) => SIT_PRIORIDADE.indexOf(r.sit), html: (r) => badge(r.sit) },
  prio:     { label: 'Prioridade', val: (r) => ({ alta: 0, media: 1, baixa: 2 }[r.prio] ?? null), html: (r) => (r.prio ? `<span style="color:${PRIO[r.prio].color};font-weight:600">${PRIO[r.prio].label}</span>` : '<span class="muted">—</span>') },
  product:  { label: 'Produto', val: (r) => r.product, html: (r) => `<span class="ell" title="${esc(r.product)}">${esc(r.product)}</span>` },
  tipo:     { label: 'Tipo', val: (r) => r.tipo, html: (r) => esc(r.tipo) || '<span class="muted">—</span>' },
  resp:     { label: 'GC responsável', val: (r) => r.resp },
  start:    { label: 'Início', val: (r) => r.start, html: (r) => fmtD(r.start) },
  limit:    { label: 'Data limite', val: (r) => r.limit, html: (r) => fmtD(r.limit) },
  enc:      { label: 'Encerramento', val: (r) => r.enc, html: (r) => (r.enc && r.enc < today && r.aberta ? `<span class="late">${fmtD(r.enc)}</span>` : fmtD(r.enc)) },
  dias:     { label: 'Dias p/ limite', r: true, val: (r) => (r.aberta && r.sit !== 'vencida' ? r.diasRestantes : null),
              html: (r) => (r.aberta && r.sit !== 'vencida' && r.diasRestantes != null ? (r.diasRestantes <= CFG.PROXIMO_DIAS ? `<span class="warn">${r.diasRestantes}</span>` : r.diasRestantes) : '<span class="muted">—</span>') },
  atraso:   { label: 'Atraso (dias)', r: true, val: (r) => r.atraso, html: (r) => (r.atraso != null ? `<span class="late">${r.atraso}</span>` : '<span class="muted">—</span>') },
  andam:    { label: 'Dias em aberto', r: true, val: (r) => r.diasAndamento, html: (r) => r.diasAndamento ?? '<span class="muted">—</span>' },
  prorrog:  { label: 'Prorrogação', val: (r) => r.prorrogLabel, html: (r) => esc(r.prorrogLabel) || '<span class="muted">—</span>' },
  result:   { label: 'Resultado', val: (r) => r.resultLabel, html: (r) => (r.result ? `<span style="color:${RES[r.result].color};font-weight:600">${esc(r.resultLabel)}</span>` : '<span class="muted">—</span>') },
  prox:     { label: 'Próxima ação', val: (r) => r.proxAcao, html: (r) => (r.proxAcao ? `<span class="ell" title="${esc(r.proxAcao)}">${esc(r.proxAcao)}</span>` : '<span class="muted">—</span>') },
  recolh:   { label: 'Devolução', val: (r) => r.recolh,
              html: (r) => (r.devolver ? `<span class="pend" title="Amostra ainda com o cliente">${ic('package')}Pendente${r.diasDevolver != null ? ` · ${r.diasDevolver} d` : ''}</span>` : esc(r.recolh) || '<span class="muted">—</span>') },
  resDate:  { label: 'Resultado em', val: (r) => r.resultDate,
              html: (r) => (r.resultDate ? `<span ${r.resultSrc !== 'comentario' ? `class="muted" title="${{ vencimento: 'Gravado pelo fluxo no vencimento', etapa: 'Data em que entrou na etapa final', alteracao: 'Aproximado: última alteração do negócio' }[r.resultSrc]}"` : ''}>${fmtD(r.resultDate)}${r.resultSrc === 'alteracao' ? '*' : ''}</span>` : '<span class="muted">—</span>') },
  duracao:  { label: 'Duração', r: true, val: (r) => r.duracao, html: (r) => (r.duracao != null ? plural(r.duracao, 'dia', 'dias') : '<span class="muted">—</span>') },
  stage:    { label: 'Fase', val: (r) => r.stage, html: (r) => `<span class="ell" title="${esc(r.stage)}">${esc(r.stage)}</span>` },
  valor:    { label: 'Valor', r: true, val: (r) => r.valor, html: (r) => money(r.valor) },
  etapa:    { label: 'Parado na etapa', r: true, val: (r) => r.diasEtapa,
              html: (r) => (r.diasEtapa != null ? `<span title="${esc(r.stage)} desde ${fmtD(r.moved)}">${plural(r.diasEtapa, 'dia', 'dias')}</span>` : '<span class="muted">—</span>') },
  gcDias:   { label: 'Dias no GC', r: true, val: (r) => r.diasNoGC, html: (r) => r.diasNoGC ?? '<span class="muted">—</span>' },
};
const PAGE_COLS = {
  geral:      ['deal', 'sit', 'product', 'resp', 'start', 'limit', 'dias', 'etapa', 'result', 'valor', 'id'],
  andamento:  ['deal', 'sit', 'prio', 'product', 'resp', 'start', 'limit', 'dias', 'etapa', 'prorrog', 'valor', 'id'],
  vencidas:   ['deal', 'atraso', 'product', 'resp', 'limit', 'enc', 'etapa', 'result', 'prox', 'recolh', 'valor', 'id'],
  concluidas: ['deal', 'result', 'product', 'resp', 'start', 'resDate', 'duracao', 'prox', 'recolh', 'etapa', 'valor', 'id'],
};
const DEFAULT_SORT = { geral: ['sit', 1], andamento: ['dias', 1], vencidas: ['atraso', -1], concluidas: ['start', -1] };
const PAGE_SIZES = [5, 10, 20, 50, 100];
const STATUS_TABS = ['geral', 'andamento'];   // páginas com mais de uma situação na tabela

function sortRows(rows, page) {
  const [key, dir] = state.sort[page] || DEFAULT_SORT[page];
  const col = COLS[key];
  return [...rows].sort((a, b) => {
    let x = col.val(a), y = col.val(b);
    if (x instanceof Date) x = +x; if (y instanceof Date) y = +y;
    const ex = x == null || x === '', ey = y == null || y === '';
    if (ex || ey) return ex && ey ? 0 : ex ? 1 : -1;   // vazios sempre no fim
    const c = (typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'pt-BR')) * dir;
    return c || ((a.limit ? +a.limit : Infinity) - (b.limit ? +b.limit : Infinity));
  });
}

// status escolhido nas opções da tabela (só vale se ainda existir linha com ele)
function tableSit(rows, page) {
  const k = STATUS_TABS.includes(page) ? state.tsit[page] : '';
  return k && rows.some((r) => r.sit === k) ? k : '';
}
function tableOrder(rows, page) {
  const k = tableSit(rows, page);
  return sortRows(k ? rows.filter((r) => r.sit === k) : rows, page);
}
const resetPg = () => { state.pg = {}; };

function pageNums(cur, total) {
  if (total <= 7) return [...Array(total).keys()];
  const set = new Set([0, total - 1, cur - 1, cur, cur + 1].filter((i) => i >= 0 && i < total));
  const list = [...set].sort((a, b) => a - b);
  const out = [];
  list.forEach((i, j) => { if (j && i - list[j - 1] > 1) out.push(null); out.push(i); });
  return out;
}

function pager(total, cur, pages) {
  const size = state.pageSize;
  const from = total ? cur * size + 1 : 0, to = Math.min(total, (cur + 1) * size);
  const nav = pages > 1 ? `<div class="pager-nav" role="navigation" aria-label="Páginas da tabela">
      <button class="pg-btn" data-action="pg" data-val="${cur - 1}" ${cur === 0 ? 'disabled' : ''} aria-label="Página anterior">${ic('chevLeft')}</button>
      ${pageNums(cur, pages).map((i) => (i == null ? '<span class="pg-gap">…</span>'
        : `<button class="pg-btn${i === cur ? ' on' : ''}" data-action="pg" data-val="${i}" ${i === cur ? 'aria-current="page"' : ''}>${i + 1}</button>`)).join('')}
      <button class="pg-btn" data-action="pg" data-val="${cur + 1}" ${cur >= pages - 1 ? 'disabled' : ''} aria-label="Próxima página">${ic('chevRight')}</button>
    </div>` : '<div></div>';
  return `<div class="pager">
    <span class="pager-info">Mostrando <b>${from}–${to}</b> de <b>${total}</b></span>
    ${nav}
    <label class="pager-size">Por página
      <select class="control" data-pagesize aria-label="Linhas por página">${PAGE_SIZES.map((n) => `<option value="${n}" ${n === size ? 'selected' : ''}>${n}</option>`).join('')}</select>
    </label>
  </div>`;
}

function detailHtml(r) {
  const dl = (pairs) => `<dl>${pairs.filter(([, v]) => v !== undefined).map(([k, v]) => `<dt>${k}</dt><dd>${v === '' || v == null ? '<span class="muted">—</span>' : v}</dd>`).join('')}</dl>`;
  return `<div class="det">
    <div><h3>Solicitação</h3>${dl([
      ['Produto', esc(r.product)], ['Quantidade', r.qty ?? ''], ['Tipo', esc(r.tipo)],
      ['Prioridade', r.prio ? PRIO[r.prio].label : ''], ['Empresa do grupo', esc(r.emp)],
      ['Motivo', esc(r.motivo)], ['Justificativa', esc(r.just)]])}</div>
    <div><h3>Aprovação do GC</h3>${dl([
      ['Status', esc(r.gcLabel)], ['Data da decisão', r.decisao ? fmtD(r.decisao) : ''],
      ['Decidido por', esc(r.aprovador)], ['Motivo da reprovação', esc(r.motivoRep)]])}</div>
    <div><h3>Prazos</h3>${dl([
      ['Início', fmtD(r.start)], ['Data limite', fmtD(r.limit)], ['Encerramento', fmtD(r.enc)],
      ['Na etapa atual', r.diasEtapa != null ? `${plural(r.diasEtapa, 'dia', 'dias')} (desde ${fmtD(r.moved)})` : ''],
      ['Dias para o limite', r.diasRestantes ?? ''], ['Prorrogação', esc(r.prorrogLabel)],
      ['Justificativa', esc(r.prorrogJust)]])}</div>
    <div><h3>Resultado</h3>${dl([
      ['Situação', SIT[r.sit].label], ['Resultado', esc(r.resultLabel)],
      ['Registrado em', r.resultDate ? `${fmtD(r.resultDate)}${r.resultSrc !== 'comentario' ? ` <span class="muted">(${{ vencimento: 'no vencimento', etapa: 'etapa final', alteracao: 'aproximado' }[r.resultSrc]})</span>` : ''}` : ''],
      ['Duração', r.duracao != null ? plural(r.duracao, 'dia', 'dias') : ''], ['Próxima ação', esc(r.proxAcao)],
      ['Devolução', r.devolver ? `Pendente${r.diasDevolver != null ? ` há ${plural(r.diasDevolver, 'dia', 'dias')}` : ''}` : esc(r.recolh)], ['Fase', esc(r.stage)], ['Valor', money(r.valor)]])}</div>
    <div class="full">
      <button class="btn primary" data-action="bitrix" data-val="${r.id}">${ic('external')} Abrir negócio no Bitrix24</button>
    </div>
  </div>`;
}

function table(rows, page, title, hint = 'Clique na linha para ver os detalhes da homologação.') {
  const cols = PAGE_COLS[page];
  const [sk, sd] = state.sort[page] || DEFAULT_SORT[page];
  const head = `<th class="nosort" style="width:34px"></th>` + cols.map((k) =>
    `<th class="${COLS[k].r ? 'r' : ''}" data-action="sort" data-val="${k}" aria-sort="${sk === k ? (sd > 0 ? 'ascending' : 'descending') : 'none'}">${COLS[k].label}${sk === k ? `<span class="arrow">${sd > 0 ? '↑' : '↓'}</span>` : ''}</th>`).join('');

  // botão "Status" com menu: Todos + cada situação presente, com a quantidade
  const sel = tableSit(rows, page);
  const tabs = STATUS_TABS.includes(page) ? (() => {
    const present = SIT_PRIORIDADE.filter((k) => rows.some((r) => r.sit === k));
    if (present.length < 2 && !sel) return '';
    const sitIco = (k) => `<span style="color:${SIT[k].color};display:inline-flex">${ic(SIT[k].icon)}</span>`;
    const opt = (k, label, n, icon = '') => `<button role="option" aria-selected="${sel === k}" class="st-opt${sel === k ? ' on' : ''}" data-action="tsit" data-val="${k}">
      ${icon || '<span class="st-ico-empty"></span>'}<span class="st-label">${label}</span><span class="n">${n}</span>${sel === k ? `<span class="st-check">${ic('check')}</span>` : '<span class="st-check"></span>'}</button>`;
    return `<div class="st-drop" id="stDrop">
      <button class="btn sm st-btn${sel ? ' active' : ''}" data-action="stToggle" aria-haspopup="listbox" aria-expanded="false">
        ${sel ? sitIco(sel) : ic('layers')}<span>Status</span><span class="st-val">${sel ? SIT[sel].label : 'Todos'}</span><span class="st-chev">${ic('chevDown')}</span>
      </button>
      <div class="st-menu" role="listbox" aria-label="Ver homologações por status">
        ${opt('', 'Todos', rows.length)}
        <div class="st-sep"></div>
        ${present.map((k) => opt(k, SIT[k].label, rows.filter((r) => r.sit === k).length, sitIco(k))).join('')}
      </div>
    </div>`;
  })() : '';

  const ordered = tableOrder(rows, page);
  const size = state.pageSize;
  const pages = Math.max(1, Math.ceil(ordered.length / size));
  const cur = Math.min(Math.max(0, state.pg[page] || 0), pages - 1);
  state.pg[page] = cur;
  const slice = ordered.slice(cur * size, (cur + 1) * size);

  const body = ordered.length ? slice.map((r) => {
    const open = state.open.has(r.id);
    return `<tr class="row${open ? ' open' : ''}" data-action="toggle" data-val="${r.id}" tabindex="0" aria-expanded="${open}" title="Clique para ver os detalhes">
      <td><span class="chev">${ic('chevRight')}</span></td>
      ${cols.map((k) => `<td class="${COLS[k].r ? 'r' : ''}">${COLS[k].html ? COLS[k].html(r) : esc(COLS[k].val(r))}</td>`).join('')}</tr>
      ${open ? `<tr class="detail"><td colspan="${cols.length + 1}">${detailHtml(r)}</td></tr>` : ''}`;
  }).join('') : `<tr><td colspan="${cols.length + 1}" class="empty">Nenhuma homologação com esses filtros.</td></tr>`;

  const valorSel = sel ? ` · ${money(sumMoney(ordered))}` : '';
  return `<section class="card table-card" id="tabela">
    <div class="table-top"><h2>${title}<span class="c">${ordered.length}${valorSel}</span>${info(hint)}</h2></div>
    ${tabs ? `<div class="table-tools">${tabs}</div>` : ''}
    <div class="table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>
    ${ordered.length ? pager(ordered.length, cur, pages) : ''}</section>`;
}

// ============================================================ páginas
// linha principal: abertas e as 3 situações de prazo (cada número aparece uma vez só)
// cabeçalho de seção com o seletor da janela de comparação (7, 30 ou 90 dias)
function trendSection(title) {
  return `<div class="kpi-section has-tools"><span>${title}</span>
    <div class="trend-ctl" role="group" aria-label="Comparar com">
      <span class="tc-label">${ic('trend')}Comparar com</span>
      <div class="seg mini">${CFG.TREND_WINDOWS.map((w) =>
        `<button class="${state.trendWin === w ? 'on' : ''}" aria-pressed="${state.trendWin === w}" data-action="trendWin" data-val="${w}">${w} dias</button>`).join('')}</div>
    </div></div>`;
}

// tooltip padrão da tendência de um KPI: agora × N dias atrás, maior e menor da janela
function trendTipRows(ser, key) {
  const vals = ser.map((p) => p[key]);
  const prev = vals[0], now = vals[vals.length - 1];
  const iMax = vals.lastIndexOf(Math.max(...vals)), iMin = vals.lastIndexOf(Math.min(...vals));
  return [
    [`Hoje`, now], [winLabel(), prev], ['Variação', signed(now - prev)],
    ['Maior na janela', `${vals[iMax]} em ${fmtD(ser[iMax].D).slice(0, 5)}`],
    ['Menor na janela', `${vals[iMin]} em ${fmtD(ser[iMin].D).slice(0, 5)}`],
  ];
}

function statusRow(rows) {
  const ab = rows.filter((r) => r.aberta);
  const by = (k) => ab.filter((r) => r.sit === k);
  const keys = ['em_dia', 'proxima', 'vencida', 'sem_prazo'];
  const ser = trendSeries(rows);
  const first = ser[0], last = ser[ser.length - 1];
  const tRule = `Tendência: o painel é reconstruído dia a dia com as datas de início, limite e resultado. Mudanças de prazo (prorrogação) usam a data limite atual.`;

  // abertas: o tooltip mostra a divisão por situação (o que antes era a barra colorida)
  const abertas = kpi({
    label: 'Homologações abertas', icon: 'hourglass', value: ab.length, cls: 'main has-spark',
    money: money(sumMoney(ab)),
    trend: trendChip(last.abertas, first.abertas, { title: `Comparado com ${state.trendWin} dias atrás` }),
    spark: sparkline(ser.map((p) => p.abertas), 'var(--s-done)'),
    tipHtml: tipCard({
      head: 'Homologações abertas', big: money(sumMoney(ab)), bigSub: 'em negociação',
      bar: keys.map((k) => [by(k).length, SIT[k].color]),
      rows: [...keys.filter((k) => k !== 'sem_prazo' || by(k).length).map((k) => [SIT[k].label, by(k).length, SIT[k].color]),
        [winLabel(), first.abertas]],
      rule: by('sem_prazo').length ? 'Aguardando prazo = tem Data de Início, mas ainda sem Data Limite.' : '',
    }),
  });

  // good: se subir é bom ('up') ou ruim ('down')
  const tile = (k, label, href, rule, good, moneyNote) => {
    const rs = by(k);
    const s = share(rs.length, ab.length);
    return kpi({
      label, icon: SIT[k].icon, color: SIT[k].color, value: rs.length, cls: 'main has-spark', href, sit: k === 'vencida' ? null : k,
      money: money(sumMoney(rs)),
      trend: trendChip(last[k], first[k], { good, title: `Comparado com ${state.trendWin} dias atrás` }),
      spark: sparkline(ser.map((p) => p[k]), SIT[k].color),
      tipHtml: tipCard({
        head: label, color: SIT[k].color,
        big: ab.length ? `${s}%` : '—', bigSub: 'das abertas', bar: s,
        rows: [...(moneyNote ? [[moneyNote, money(sumMoney(rs))]] : []), ...trendTipRows(ser, k)],
        rule: `${rule} ${tRule}`,
      }),
    });
  };
  return `${trendSection('Abertas agora')}
  <div class="kpi-grid">
    ${abertas}
    ${tile('em_dia', 'Em dia', '#andamento', `Faltam mais de ${CFG.PROXIMO_DIAS} dias para a Data Limite.`, 'up')}
    ${tile('proxima', 'Próximas do vencimento', '#andamento', `Vencem em até ${CFG.PROXIMO_DIAS} dias.`, 'down')}
    ${tile('vencida', 'Vencidas', '#vencidas', 'Passaram da Data Limite sem resultado.', 'down', 'Valor em risco')}
  </div>`;
}

// ---- tempo médio de homologação (Início → resultado), com tendência: últimos N dias × N dias anteriores
function tempoMedioKpi(rows, rowsAll, { cls = '', label = 'Tempo médio de homologação' } = {}) {
  const l = rows.filter((r) => r.duracao != null);
  const avg = l.length ? Math.round(sum(l, (r) => r.duracao) / l.length) : null;
  const w = state.trendWin;
  const cur = avgIn(rowsAll, (r) => r.resultDate, (r) => r.duracao, addDays(today, -w + 1), today);
  const prev = avgIn(rowsAll, (r) => r.resultDate, (r) => r.duracao, addDays(today, -2 * w + 1), addDays(today, -w));
  const by = (k) => { const x = l.filter((r) => r.result === k); return x.length ? `${Math.round(sum(x, (r) => r.duracao) / x.length)} dias` : '—'; };
  const src = (k) => rows.filter((r) => r.sit === 'concluida' && r.resultSrc === k).length;
  const semData = rows.filter((r) => r.sit === 'concluida' && r.duracao == null).length;
  return kpi({
    label, icon: 'stopwatch', color: 'var(--s-done)', cls,
    value: avg != null ? `${avg} dias` : '—',
    trend: cur.avg != null && prev.avg != null ? trendChip(Math.round(cur.avg), Math.round(prev.avg), { good: 'down', unit: ' d', title: `Últimos ${w} dias × ${w} dias anteriores` }) : '',
    tipHtml: tipCard({
      head: 'Tempo médio de homologação', big: avg != null ? `${avg} dias` : '—', bigSub: `em ${plural(l.length, 'homologação', 'homologações')}`,
      rows: [['Aprovadas', by('aprovada'), 'var(--s-ok)'], ['Não aprovadas', by('nao_aprovada'), 'var(--s-late)'],
        [`Últimos ${w} dias`, cur.avg != null ? `${Math.round(cur.avg)} dias (${cur.n})` : '—'],
        [`${w} dias anteriores`, prev.avg != null ? `${Math.round(prev.avg)} dias (${prev.n})` : '—'],
        ...(src('comentario') ? [['Data exata (comentário do fluxo)', src('comentario')]] : []),
        ...(src('etapa') ? [['Data da etapa final', src('etapa')]] : []),
        ...(semData ? [['Sem data confiável (fora da média)', semData]] : [])],
      rule: 'Dias entre a Data de Início e o registro do Resultado (Aprovada ou Não aprovada). A data do resultado vem do comentário “Próxima ação comercial” que o fluxo grava na hora.',
    }),
  });
}

// ---- aprovação pelo cliente com tendência (resultados registrados nos últimos N dias × N anteriores)
function aprovTrend(rowsAll) {
  const w = state.trendWin;
  const rate = (a, b) => { const l = rowsAll.filter((r) => r.result && r.resultDate && r.resultDate >= a && r.resultDate <= b); return l.length ? { p: (l.filter((r) => r.result === 'aprovada').length / l.length) * 100, n: l.length } : null; };
  const cur = rate(addDays(today, -w + 1), today), prev = rate(addDays(today, -2 * w + 1), addDays(today, -w));
  return {
    chip: cur && prev ? trendChip(Math.round(cur.p), Math.round(prev.p), { good: 'up', unit: ' p.p.', title: `Últimos ${w} dias × ${w} dias anteriores` }) : '',
    rows: [[`Últimos ${w} dias`, cur ? `${Math.round(cur.p)}% (${cur.n})` : '—'], [`${w} dias anteriores`, prev ? `${Math.round(prev.p)}% (${prev.n})` : '—']],
  };
}

// ---- amostras que ainda precisam voltar (Status do recolhimento = Pendente)
function devolverKpi(rows, { cls = '', href = '#concluidas' } = {}) {
  const l = rows.filter((r) => r.devolver);
  const max = l.length ? Math.max(...l.map((r) => r.diasDevolver ?? 0)) : null;
  const mais30 = l.filter((r) => (r.diasDevolver ?? 0) > 30).length;
  return kpi({
    label: 'Amostras a devolver', icon: 'package', color: 'var(--s-orange)', value: l.length, href, cls,
    tipHtml: tipCard({
      head: 'Amostras a devolver', color: 'var(--s-orange)', big: money(sumMoney(l)), bigSub: 'em amostras fora',
      rows: [['Unidades', sum(l, (r) => r.qty || 0) || '—'], ...(max != null ? [['Mais antiga', plural(max, 'dia', 'dias')]] : []),
        ...(mais30 ? [['Há mais de 30 dias', mais30, 'var(--s-late)']] : [])],
      rule: 'Tipo Produtos com Status do recolhimento = Pendente. Conta desde o registro do resultado.',
    }),
  });
}

// lista: amostras a devolver, mais antigas primeiro
function devolverList(rows, n = 8) {
  const l = rows.filter((r) => r.devolver).sort((a, b) => (b.diasDevolver ?? 0) - (a.diasDevolver ?? 0));
  if (!l.length) return '<div class="empty">Nenhuma amostra pendente de devolução.</div>';
  const col = (d) => (d > 30 ? 'var(--s-late)' : d > 15 ? 'var(--s-warn)' : 'var(--s-orange)');
  return `<div class="alist">${l.slice(0, n).map((r) => `<div class="aitem" data-action="bitrix" data-val="${r.id}" tabindex="0" role="button">
      <span class="pill-ico" style="color:${col(r.diasDevolver)};background:color-mix(in srgb, ${col(r.diasDevolver)} 14%, transparent)">${ic('package')}</span>
      <span style="min-width:0"><a class="t-link" href="${dealUrl(r.id)}" target="_blank" rel="noopener" data-action="bitrix" data-val="${r.id}">${esc(r.title)}${ic('external')}</a>
        <div class="s">${esc(r.product)}${r.qty ? ` · ${plural(r.qty, 'unidade', 'unidades')}` : ''} · ${esc(r.resp)} · ${esc(r.company || 'Sem empresa')}</div></span>
      <span class="d">${r.diasDevolver != null ? plural(r.diasDevolver, 'dia', 'dias') : '—'}<small>${r.resultLabel ? esc(r.resultLabel) : 'pendente'}</small></span></div>`).join('')}
    ${l.length > n ? `<div class="alist-more">+ ${l.length - n} na tabela (coluna Devolução)</div>` : ''}</div>`;
}

// gráfico: entradas (iniciadas) e saídas (resultado registrado) por semana, últimas 12 semanas
function chartFluxo(rowsAll, weeks = 12) {
  const dow = (today.getDay() + 6) % 7;
  const mon0 = addDays(today, -dow);
  const W = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const a = addDays(mon0, -7 * i), b = addDays(a, 6);
    const ini = rowsAll.filter((r) => r.isHml && r.start >= a && r.start <= b);
    const fim = rowsAll.filter((r) => r.isHml && r.result && r.resultDate && r.resultDate >= a && r.resultDate <= b);
    const end = b > today ? today : b;
    const abertas = rowsAll.filter((r) => sitAt(r, end)).length;
    W.push({ a, b, ini, fim, abertas, cur: i === 0 });
  }
  const max = Math.max(1, ...W.map((w) => Math.max(w.ini.length, w.fim.length)));
  const totI = sum(W, (w) => w.ini.length), totF = sum(W, (w) => w.fim.length);
  const net = totI - totF;
  const nice = Math.max(1, Math.ceil(max / 2) * 2);
  const ticks = [nice, nice / 2, 0];
  const resumo = `<div class="fx-sum">
    <span><b>${totI}</b> iniciadas</span><span><b>${totF}</b> com resultado</span>
    <span class="fx-net ${net > 0 ? 'up' : net < 0 ? 'down' : ''}">${net > 0 ? `A fila cresceu <b>${net}</b>` : net < 0 ? `A fila diminuiu <b>${-net}</b>` : 'Fila estável'} em ${weeks} semanas</span></div>`;
  const cols = W.map((w) => {
    const ap = w.fim.filter((r) => r.result === 'aprovada').length;
    const t = tip(tipCard({
      head: [`Semana ${fmtD(w.a).slice(0, 5)} – ${fmtD(w.b).slice(0, 5)}${w.cur ? ' (atual)' : ''}`, ''],
      rows: [['Iniciadas', w.ini.length, 'var(--s-done)'], ['Com resultado', w.fim.length, 'var(--s-ok)'],
        ...(w.fim.length ? [['Aprovadas pelo cliente', ap]] : []), ['Abertas no fim da semana', w.abertas]],
    }));
    const h = (n) => `${(n / nice) * 100}%`;
    return `<div class="fx-col${w.cur ? ' cur' : ''}" ${t}>
      <div class="fx-bars"><span class="fx-b ini${w.ini.length ? '' : ' z'}" style="height:${h(w.ini.length)}"></span><span class="fx-b fim${w.fim.length ? '' : ' z'}" style="height:${h(w.fim.length)}"></span></div>
      <div class="fx-x">${fmtD(w.a).slice(0, 5)}</div></div>`;
  }).join('');
  return `${legend(['ini', 'fim'], { ini: { label: 'Iniciadas', color: 'var(--s-done)' }, fim: { label: 'Com resultado registrado', color: 'var(--s-ok)' } })}
    ${resumo}
    <div class="fx"><div class="fx-y">${ticks.map((t) => `<span>${t}</span>`).join('')}</div>
      <div class="fx-plot"><div class="fx-grid">${ticks.map(() => '<i></i>').join('')}</div><div class="fx-cols">${cols}</div></div></div>`;
}

function valueCard(rows) {
  const modes = { abertas: 'Abertas', convertidas: 'Ganhas', perdidas: 'Perdidas', todas: 'Todas' };
  const pick = {
    abertas: rows.filter((r) => r.aberta),
    convertidas: rows.filter((r) => r.desfecho === 'convertido'),
    perdidas: rows.filter((r) => r.desfecho === 'perdido'),
    todas: rows,
  }[state.valueMode];
  const v = sumMoney(pick);
  return kpi({
    label: 'Valor das homologações', icon: 'coins', value: money(v), valueCls: 'money',
    tipHtml: tipCard({
      head: `Valor · ${modes[state.valueMode]}`, big: money(v),
      rows: [['Negócios', pick.length], ...(pick.length ? [['Média por negócio', money(v / pick.length)]] : [])],
      rule: 'Soma do campo Valor dos negócios.',
    }),
    extra: `<div class="seg" role="tablist">${Object.entries(modes).map(([k, l]) =>
      `<button role="tab" aria-selected="${state.valueMode === k}" class="${state.valueMode === k ? 'on' : ''}" data-action="valueMode" data-val="${k}">${l}</button>`).join('')}</div>`,
  });
}

function convCard(rows) {
  const conv = rows.filter((r) => r.desfecho === 'convertido');
  const perd = rows.filter((r) => r.desfecho === 'perdido');
  const vc = sumMoney(conv), vp = sumMoney(perd);
  const tot = vc + vp;
  return kpi({
    label: 'Ganho x perdido', icon: 'trend', value: tot ? pct(vc, tot) : '—',
    extra: tot ? meter([[vc, 'var(--s-ok)'], [vp, 'var(--s-late)']]) : '',
    tipHtml: tipCard({
      head: 'Ganho x perdido', big: tot ? pct(vc, tot) : '—', bigSub: 'do valor decidido foi ganho',
      bar: [[vc, 'var(--s-ok)'], [vp, 'var(--s-late)']],
      rows: [[`Ganho (${conv.length})`, money(vc), 'var(--s-ok)'], [`Perdido (${perd.length})`, money(vp), 'var(--s-late)']],
      rule: 'Homologações ainda abertas não entram na conta.',
    }),
  });
}

function pageGeral() {
  const all = filterRows(state.rows);
  const rows = hml(all);
  const noPeriod = hml(filterRows(state.rows, { skipPeriod: true, skipSit: true }));
  const hoje = noPeriod.filter((r) => r.start && +r.start === +today);
  const semana = noPeriod.filter((r) => r.start && r.start >= addDays(today, -((today.getDay() + 6) % 7)) && r.start <= today);
  const abertas = rows.filter((r) => r.aberta);
  const pror = abertas.filter((r) => r.prorrog === 'aprovada');
  const prorPend = abertas.filter((r) => r.prorrog === 'em_aprovacao');
  const noPeriodAll = filterRows(state.rows, { skipPeriod: true, skipSit: true });
  const gc = noPeriodAll.filter((r) => r.sit === 'aguardando_gc');
  const semInicio = noPeriodAll.filter((r) => r.sit === 'aguardando_inicio');
  const comRes = rows.filter((r) => r.result);
  const aprov = comRes.filter((r) => r.result === 'aprovada');
  const media = abertas.filter((r) => r.diasAndamento != null);
  const tm = media.length ? Math.round(sum(media, (r) => r.diasAndamento) / media.length) : null;
  const rowsNoProd = hml(filterRows(state.rows, { skipProd: true }));

  const gcMax = gc.length ? Math.max(...gc.map((r) => r.diasNoGC ?? 0)) : null;
  const apT = aprovTrend(noPeriod);
  return `
  ${statusRow(rows)}
  <div class="kpi-section">Acompanhamento</div>
  <div class="kpi-grid compact cols-5">
    ${kpi({ label: 'Iniciando hoje', icon: 'calendarPlus', color: 'var(--s-done)', value: hoje.length, href: '#andamento',
      tipHtml: tipCard({ head: 'Iniciando hoje', rows: [['Hoje', hoje.length], ['Nesta semana', semana.length]], rule: 'Data de Início = hoje. Não segue o filtro de período.' }) })}
    ${kpi({ label: 'Em prorrogação', icon: 'rotate', color: 'var(--s-wait)', value: pror.length, href: '#andamento',
      tipHtml: tipCard({ head: 'Em prorrogação', rows: [['Prorrogação aprovada', pror.length], ['Pedidos aguardando aprovação', prorPend.length]], rule: 'Prazo estendido para 45 dias.' }) })}
    ${kpi({ label: 'Aguardando o GC', icon: 'userCheck', color: 'var(--s-wait)', value: gc.length, href: '#andamento',
      tipHtml: tipCard({ head: 'Aguardando o GC', rows: [...(gcMax != null ? [['Mais antiga', plural(gcMax, 'dia', 'dias')]] : []), ['Aprovadas sem data de início', semInicio.length]], rule: 'Status da Aprovação GC = Pendente.' }) })}
    ${kpi({ label: 'Tempo médio em aberto', icon: 'timer', value: tm != null ? `${tm} dias` : '—',
      tipHtml: tipCard({ head: 'Tempo médio em aberto', rows: [['Prazo padrão', '30 dias'], ['Abertas consideradas', media.length]], rule: 'Média de dias desde a Data de Início.' }) })}
    ${devolverKpi(noPeriod)}
  </div>
  <div class="kpi-section">Resultado comercial</div>
  <div class="kpi-grid">
    ${valueCard(rows)}
    ${convCard(rows)}
    ${kpi({ label: 'Aprovação pelo cliente', icon: 'percent', color: 'var(--s-ok)', value: pct(aprov.length, comRes.length), href: '#concluidas',
      trend: apT.chip,
      extra: comRes.length ? meter([[aprov.length, 'var(--s-ok)'], [comRes.length - aprov.length, 'color-mix(in srgb, var(--text-3) 30%, transparent)']]) : '',
      tipHtml: tipCard({ head: 'Aprovação pelo cliente', bar: share(aprov.length, comRes.length), color: 'var(--s-ok)',
        rows: [['Aprovadas', aprov.length, 'var(--s-ok)'], ['Com resultado registrado', comRes.length], ...apT.rows], rule: 'Aprovadas ÷ todas com resultado (inclui Sem retorno). A tendência compara os resultados registrados em cada janela.' }) })}
    ${tempoMedioKpi(rows, noPeriod)}
  </div>
  <div class="charts" style="grid-template-columns:1fr">
    ${chartCard('Entradas e saídas por semana', 'Homologações iniciadas e com resultado registrado em cada semana (segunda a domingo), nas últimas 12 semanas. Se entram mais do que saem, a fila de abertas cresce. Segue os filtros, menos o período. Passe o mouse numa semana para ver os números.', chartFluxo(noPeriod))}
  </div>
  <div class="charts">
    ${chartCard('Funil do processo', 'Quantos negócios chegam a cada etapa, da solicitação ao GC até a aprovação do cliente. Passe o mouse em uma etapa para ver o percentual e o valor. Em "Ver mais detalhes" aparece o que ficou pelo caminho entre as etapas.', funnel(all, false),
      `<button class="btn sm fn-toggle" data-action="funnelDetail" aria-haspopup="dialog">Ver mais detalhes${ic('expand')}</button>`)}
    ${chartCard('Precisa de atenção', 'Vencidas e mais perto do limite', attentionList(rows))}
  </div>
  <div class="charts even">
    ${chartCard('Resultados por produto', 'Clique num produto para filtrar', chartProdutos(rowsNoProd))}
    ${chartCard('Abertas por responsável', 'Situação das homologações abertas de cada GC', chartResponsaveis(abertas))}
  </div>
  ${table(rows, 'geral', 'Todas as homologações')}`;
}

// gráfico: prazo restante das homologações em andamento, em faixas de dias
function chartPrazo(rows) {
  const PROR = 'color-mix(in srgb, var(--s-ok) 55%, transparent)';
  const L = (d) => rows.filter((r) => r.diasRestantes != null && r.sit !== 'sem_prazo' && d(r.diasRestantes));
  const items = [
    { label: '0 a 7 dias', rs: L((d) => d <= 7), color: SIT.proxima.color, sit: 'proxima' },
    { label: '8 a 15 dias', rs: L((d) => d > 7 && d <= CFG.PROXIMO_DIAS), color: SIT.proxima.color, sit: 'proxima' },
    { sep: true },
    { label: '16 a 22 dias', rs: L((d) => d > CFG.PROXIMO_DIAS && d <= 22), color: SIT.em_dia.color, sit: 'em_dia' },
    { label: '23 a 30 dias', rs: L((d) => d > 22 && d <= 30), color: SIT.em_dia.color, sit: 'em_dia' },
    { label: 'Mais de 30 dias', tag: 'prorrogadas', rs: L((d) => d > 30), color: PROR, sit: 'em_dia' },
    { label: 'Sem Data Limite', rs: rows.filter((r) => r.sit === 'sem_prazo'), color: SIT.sem_prazo.color, sit: 'sem_prazo', hideEmpty: true },
  ].filter((it) => it.sep || !it.hideEmpty || it.rs.length);
  const max = Math.max(1, ...items.filter((it) => !it.sep).map((it) => it.rs.length));
  const lg = [
    [SIT.proxima.color, `Próximo do vencimento (até ${CFG.PROXIMO_DIAS} dias)`],
    [SIT.em_dia.color, 'Em dia'], [PROR, 'Em dia, prorrogada'],
    ...(rows.some((r) => r.sit === 'sem_prazo') ? [[SIT.sem_prazo.color, 'Aguardando prazo']] : []),
  ];
  const legendHtml = `<div class="legend">${lg.map(([c, l]) => `<span><i style="background:${c}"></i>${l}</span>`).join('')}</div>`;
  const body = items.map((it) => {
    if (it.sep) return `<div class="pz-sep"><span>Alerta · ${CFG.PROXIMO_DIAS} dias</span></div>`;
    const n = it.rs.length, v = sumMoney(it.rs);
    const alta = it.rs.filter((r) => r.prio === 'alta').length;
    const menor = n ? Math.min(...it.rs.map((r) => r.diasRestantes ?? Infinity)) : null;
    const t = tip(tipCard({
      head: [it.label, n], color: it.color,
      rows: [['Valor', money(v)],
        ...(alta ? [['Prioridade alta', alta, 'var(--s-late)']] : []),
        ...(menor != null && isFinite(menor) ? [['Menor prazo', menor === 0 ? 'vence hoje' : plural(menor, 'dia', 'dias')]] : [])],
      rule: n ? 'Clique para ver na tabela.' : '',
    }));
    return `<button class="pz-row${n ? '' : ' zero'}" ${n ? `data-action="tsitGo" data-val="${it.sit}"` : 'disabled'} ${t}>
      <span class="pz-name">${it.label}${it.tag ? `<small>${it.tag}</small>` : ''}</span>
      <span class="pz-rail"><span class="pz-bar" style="width:${(n / max) * 100}%;background:${it.color}"></span></span>
      <span class="pz-v"><b>${n}</b><small>${n ? money(v) : '—'}</small></span>
    </button>`;
  }).join('');
  return legendHtml + `<div class="pz">${body}</div>`;
}

function pageAndamento() {
  const all = filterRows(state.rows);
  const rows = hml(all).filter((r) => EM_ANDAMENTO.includes(r.sit));
  const noPeriod = filterRows(state.rows, { skipPeriod: true, skipSit: true });
  const gc = noPeriod.filter((r) => r.sit === 'aguardando_gc');
  const semInicio = noPeriod.filter((r) => r.sit === 'aguardando_inicio');
  const hoje = hml(noPeriod).filter((r) => r.start && +r.start === +today);
  const pror = rows.filter((r) => r.prorrog === 'aprovada');
  const prorPend = rows.filter((r) => r.prorrog === 'em_aprovacao');
  const prox = rows.filter((r) => r.sit === 'proxima');
  const tmL = rows.filter((r) => r.diasAndamento != null);
  const tm = tmL.length ? Math.round(sum(tmL, (r) => r.diasAndamento) / tmL.length) : null;

  const semPrazo = rows.filter((r) => r.sit === 'sem_prazo').length;

  const gcList = gc.length ? `<div class="alist">${gc.sort((a, b) => (b.diasNoGC ?? 0) - (a.diasNoGC ?? 0)).slice(0, 6).map((r) =>
    `<button class="aitem" data-action="bitrix" data-val="${r.id}">
      <span class="pill-ico" style="color:var(--s-wait);background:color-mix(in srgb, var(--s-wait) 14%, transparent)">${ic('userCheck')}</span>
      <span style="min-width:0"><div class="t">${esc(r.title)}</div><div class="s">${esc(r.product)} · ${esc(r.resp)}${r.prio === 'alta' ? ' · <b style="color:var(--s-late)">Alta</b>' : ''}</div></span>
      <span class="d">${r.diasNoGC != null ? plural(r.diasNoGC, 'dia', 'dias') : '—'}<small>aguardando</small></span></button>`).join('')}</div>`
    : '<div class="empty">Nenhuma solicitação aguardando o GC.</div>';

  const byS = (k) => rows.filter((r) => r.sit === k).length;
  return `
  <div class="kpi-grid cols-3">
    ${kpi({ label: 'Em andamento', icon: 'hourglass', color: 'var(--s-done)', value: rows.length, money: money(sumMoney(rows)),
      tipHtml: tipCard({ head: 'Em andamento', big: money(sumMoney(rows)), bigSub: 'em negociação',
        bar: EM_ANDAMENTO.map((k) => [byS(k), SIT[k].color]),
        rows: EM_ANDAMENTO.filter((k) => k !== 'sem_prazo' || semPrazo).map((k) => [SIT[k].label, byS(k), SIT[k].color]) }) })}
    ${kpi({ label: 'Próximas do vencimento', icon: 'clock', color: 'var(--s-warn)', value: prox.length, money: money(sumMoney(prox)),
      tipHtml: tipCard({ head: 'Próximas do vencimento', color: SIT.proxima.color, big: rows.length ? `${share(prox.length, rows.length)}%` : '—', bigSub: 'das em andamento', bar: share(prox.length, rows.length), rule: `Vencem em até ${CFG.PROXIMO_DIAS} dias.` }) })}
    ${kpi({ label: 'Em prorrogação', icon: 'rotate', color: 'var(--s-wait)', value: pror.length,
      tipHtml: tipCard({ head: 'Em prorrogação', rows: [['Prorrogação aprovada', pror.length], ['Pedidos aguardando aprovação', prorPend.length]], rule: 'Status da prorrogação = Aprovada. Prazo estendido para 45 dias.' }) })}
    ${kpi({ label: 'Iniciando hoje', icon: 'calendarPlus', color: 'var(--s-done)', value: hoje.length,
      tipHtml: tipCard({ head: 'Iniciando hoje', rule: `Data de Início = ${fmtD(today)}. Não segue o filtro de período.` }) })}
    ${kpi({ label: 'Aguardando aprovação do GC', icon: 'userCheck', color: 'var(--s-wait)', value: gc.length,
      tipHtml: tipCard({ head: 'Aguardando o GC', rows: [['Aprovadas sem data de início', semInicio.length]], rule: 'Status da Aprovação GC = Pendente.' }) })}
    ${kpi({ label: 'Tempo médio em aberto', icon: 'timer', value: tm != null ? `${tm} dias` : '—',
      tipHtml: tipCard({ head: 'Tempo médio em aberto', rows: [['Prazo padrão', '30 dias'], ['Consideradas', tmL.length]], rule: 'Média de dias desde a Data de Início.' }) })}
  </div>
  <div class="charts">
    ${chartCard('Prazo restante', `Quantos dias faltam para a Data Limite de cada homologação em andamento. A linha tracejada marca o alerta de ${CFG.PROXIMO_DIAS} dias. Clique numa faixa para ver os negócios na tabela.`, chartPrazo(rows))}
    ${chartCard('Solicitações paradas no GC', 'Há mais tempo aguardando a decisão primeiro. Clique para abrir no Bitrix', gcList)}
  </div>
  ${table(rows, 'andamento', 'Homologações em andamento')}`;
}

function pageVencidas() {
  const rows = hml(filterRows(state.rows)).filter((r) => r.sit === 'vencida');
  const comAtraso = rows.filter((r) => r.atraso != null);
  const atrasoMedio = comAtraso.length ? Math.round(sum(comAtraso, (r) => r.atraso) / comAtraso.length) : null;
  const semRet = rows.filter((r) => r.result === 'sem_retorno');
  const passouEnc = rows.filter((r) => r.enc && r.enc < today);
  const faixas = [['1 a 7 dias', (d) => d <= 7], ['8 a 15 dias', (d) => d > 7 && d <= 15], ['16 a 30 dias', (d) => d > 15 && d <= 30], ['Mais de 30 dias', (d) => d > 30]];
  const items = faixas.map(([l, fn]) => {
    const rs = comAtraso.filter((r) => fn(r.atraso));
    return { key: null, label: l, total: rs.length, segs: [{ v: rs.length, color: 'var(--s-late)', label: l }], tipRows: [['Valor', money(sumMoney(rs))]] };
  });
  return `
  <div class="kpi-grid">
    ${kpi({ label: 'Vencidas', icon: 'alert', color: 'var(--s-late)', value: rows.length,
      tipHtml: tipCard({ head: 'Vencidas', color: SIT.vencida.color, rule: 'Passaram da Data Limite sem resultado, ou o fluxo gravou “Sem retorno/Vencida”.' }) })}
    ${kpi({ label: 'Valor em risco', icon: 'coins', color: 'var(--s-late)', value: money(sumMoney(rows)), valueCls: 'money',
      tipHtml: tipCard({ head: 'Valor em risco', rule: 'Soma do campo Valor das homologações vencidas.' }) })}
    ${kpi({ label: 'Atraso médio', icon: 'timer', value: atrasoMedio != null ? `${atrasoMedio} dias` : '—',
      tipHtml: tipCard({ head: 'Atraso médio', rows: [['Consideradas', comAtraso.length]], rule: 'Média de dias desde a Data Limite.' }) })}
    ${kpi({ label: 'Passaram do encerramento', icon: 'calendarX', color: 'var(--s-late)', value: passouEnc.length,
      tipHtml: tipCard({ head: 'Passaram do encerramento', rows: [['Com resultado automático “Sem retorno”', semRet.length]], rule: 'Data limite para encerramento já passou.' }) })}
  </div>
  <div class="charts even">
    ${chartCard('Tempo de atraso', 'Dias desde a Data Limite', hbars(items))}
    ${chartCard('Vencidas por responsável', 'Clique para filtrar', chartResponsaveis(rows, ['vencida']))}
  </div>
  ${table(rows, 'vencidas', 'Homologações vencidas', 'O GC precisa registrar o resultado real até a data de encerramento.')}`;
}

// Motivos de reprovação do GC: uma linha por responsável; clicar abre os cards reprovados (card, motivo, data)
const repDate = (r) => r.decisao || r.moved || null;
function reprovTable(list) {
  if (!list.length) return '<div class="empty">Nenhuma reprovação do GC com esses filtros.</div>';
  const groups = groupBy(list, (r) => r.respId || '_', (r) => r.resp || 'Sem responsável').map((g) => {
    const rows = [...g.rows].sort((a, b) => (repDate(b)?.getTime() || 0) - (repDate(a)?.getTime() || 0));
    const mot = groupBy(rows, (r) => (r.motivoRep || '').toLowerCase(), (r) => r.motivoRep).sort((a, b) => b.rows.length - a.rows.length)[0];
    return { ...g, rows, top: mot && mot.label ? mot.label : '', last: repDate(rows[0]), valor: sumMoney(rows) };
  }).sort((a, b) => b.rows.length - a.rows.length || a.label.localeCompare(b.label, 'pt-BR'));
  const total = list.length, max = Math.max(1, ...groups.map((g) => g.rows.length));
  const body = groups.map((g) => {
    const open = state.openRep.has(g.key), n = g.rows.length;
    const sub = open ? `<tr class="detail"><td colspan="7"><div class="rep-sub"><table>
        <thead><tr><th>Card</th><th>Motivo da reprovação</th><th>Data</th></tr></thead>
        <tbody>${g.rows.map((r) => `<tr>
          <td><a class="t-link" href="${dealUrl(r.id)}" target="_blank" rel="noopener" data-action="bitrix" data-val="${r.id}" title="Abrir no Bitrix24"><span class="tl">${esc(r.title)}</span>${ic('external')}</a></td>
          <td>${r.motivoRep ? esc(r.motivoRep) : '<span class="muted">Sem motivo informado</span>'}</td>
          <td class="nw">${fmtD(repDate(r))}</td></tr>`).join('')}</tbody></table></div></td></tr>` : '';
    return `<tr class="row${open ? ' open' : ''}" data-action="rtoggle" data-val="${esc(g.key)}" tabindex="0" aria-expanded="${open}" title="Clique para ver os cards reprovados">
      <td><span class="chev">${ic('chevRight')}</span></td>
      <td class="rname">${esc(g.label)}</td>
      <td class="r"><span class="rbar"><i style="width:${Math.round((n / max) * 100)}%"></i></span><b>${n}</b></td>
      <td class="r">${pct(n, total)}</td>
      <td class="r">${money(g.valor)}</td>
      <td><span class="ell" style="max-width:260px" title="${esc(g.top)}">${g.top ? esc(g.top) : '<span class="muted">Sem motivo informado</span>'}</span></td>
      <td>${fmtD(g.last)}</td></tr>${sub}`;
  }).join('');
  return `<div class="table-wrap rep-table"><table>
    <thead><tr><th class="nosort" style="width:34px"></th><th>Responsável</th><th class="r">Reprovações</th><th class="r">% do total</th><th class="r">Valor reprovado</th><th>Motivo mais comum</th><th>Última reprovação</th></tr></thead>
    <tbody>${body}</tbody></table></div>`;
}

function pageConcluidas() {
  const all = filterRows(state.rows);
  const rows = hml(all).filter((r) => r.sit === 'concluida');
  const aprov = rows.filter((r) => r.result === 'aprovada');
  const nao = rows.filter((r) => r.result === 'nao_aprovada');
  const vc = sumMoney(aprov), vn = sumMoney(nao);
  const reprovGC = all.filter((r) => r.sit === 'reprovada_gc');
  const prox = groupBy(rows.filter((r) => r.proxAcao), (r) => r.proxAcao, (r) => r.proxAcao)
    .map((g) => ({ key: null, label: g.label, total: g.rows.length, segs: [{ v: g.rows.length, color: 'var(--bar)', label: g.label }] }));
  const rowsNoProd = hml(filterRows(state.rows, { skipProd: true })).filter((r) => r.sit === 'concluida');
  const noPeriod = hml(filterRows(state.rows, { skipPeriod: true, skipSit: true }));
  // tempo médio por produto (só com data confiável)
  const tProd = topN(groupBy(rows.filter((r) => r.duracao != null), (r) => r.productKey, (r) => r.product), CFG.TOP).map((g) => {
    const avg = Math.round(sum(g.rows, (r) => r.duracao) / g.rows.length);
    return { key: null, label: g.label, total: avg, display: `${avg} d`, segs: [{ v: avg, color: 'var(--s-done)', label: 'Dias' }],
      tipRows: [['Homologações', g.rows.length], ['Mais rápida', `${Math.min(...g.rows.map((r) => r.duracao))} dias`], ['Mais lenta', `${Math.max(...g.rows.map((r) => r.duracao))} dias`]] };
  }).sort((a, b) => b.total - a.total);

  return `
  <div class="kpi-grid cols-5">
    ${kpi({ label: 'Concluídas', icon: 'flag', color: 'var(--s-done)', value: rows.length,
      tipHtml: tipCard({ head: 'Concluídas', rows: [['Aprovadas', aprov.length, 'var(--s-ok)'], ['Não aprovadas', nao.length, 'var(--s-late)']], rule: 'Resultado Aprovada ou Não aprovada.' }) })}
    ${kpi({ label: 'Aprovação pelo cliente', icon: 'percent', color: 'var(--s-ok)', value: pct(aprov.length, rows.length),
      tipHtml: tipCard({ head: 'Aprovação pelo cliente', bar: [[aprov.length, 'var(--s-ok)'], [nao.length, 'var(--s-late)']],
        rows: [['Aprovadas', aprov.length, 'var(--s-ok)'], ['Não aprovadas', nao.length, 'var(--s-late)']] }) })}
    ${kpi({ label: 'Valor aprovado', icon: 'coins', color: 'var(--s-ok)', value: money(vc), valueCls: 'money',
      tipHtml: tipCard({ head: 'Valor aprovado', rows: [['Homologações', aprov.length]], rule: 'Segue para proposta comercial.' }) })}
    ${kpi({ label: 'Valor não aprovado', icon: 'coins', color: 'var(--s-late)', value: money(vn), valueCls: 'money',
      tipHtml: tipCard({ head: 'Valor não aprovado', rows: [['Homologações', nao.length]], rule: 'Não aprovadas pelo cliente.' }) })}
    ${tempoMedioKpi(rows, noPeriod, { label: 'Tempo médio' })}
  </div>
  <div class="charts">
    ${chartCard('Resultados por produto', 'Clique num produto para filtrar', chartProdutos(rowsNoProd))}
    ${chartCard(`Amostras a devolver <span class="c-count">${noPeriod.filter((r) => r.devolver).length}</span>`, 'Produtos enviados ao cliente com Status do recolhimento = Pendente, há mais tempo primeiro. Os dias contam desde o registro do resultado. Inclui as vencidas. Não segue o filtro de período. Clique para abrir no Bitrix.', devolverList(noPeriod))}
  </div>
  <div class="charts even">
    ${chartCard('Tempo de homologação por produto', 'Média de dias entre a Data de Início e o registro do resultado, por produto', tProd.length ? hbars(tProd) : '<div class="empty">Sem homologações concluídas com data de resultado.</div>')}
    ${chartCard('Próxima ação comercial', 'Definida pelo fluxo depois do resultado', hbars(prox))}
  </div>
  <div class="charts even" style="grid-template-columns:1fr">
    ${chartCard('Motivos de reprovação do GC', 'Solicitações que o GC reprovou antes de a homologação começar. Clique no responsável para ver os cards, o motivo e a data.', reprovTable(reprovGC))}
  </div>
  ${table(rows, 'concluidas', 'Homologações concluídas')}`;
}

function pageAjuda() {
  const d = (t, x) => `<dt>${t}</dt><dd>${x}</dd>`;
  return `<div class="help">
    <article class="card"><h2>De onde vêm os dados</h2><dl>
      ${d('Base', `Negócios do pipeline <b>Testes (121)</b> que pediram aprovação ao GC ou têm Data de Início. Uma homologação = um negócio com <code>Data de Início da Homologação</code> preenchida.`)}
      ${d('Permissões', 'O painel lê o CRM com o seu usuário. Você só vê os negócios que já vê no Bitrix24.')}
      ${d('Período', 'Filtra pela Data de Início. Para solicitações que ainda não começaram, usa a Data da decisão do GC ou a data em que o card entrou na etapa.')}
      ${d('Valor', 'Campo Valor do negócio.')}
      ${d('Atualização', 'Os dias e situações são calculados na hora em que o painel carrega, com a mesma regra dos campos “Dias restantes” e “Status do prazo”.')}
    </dl></article>
    <article class="card"><h2>Situações</h2><dl>
      ${d('Em dia', `Mais de ${CFG.PROXIMO_DIAS} dias até a Data Limite.`)}
      ${d('Próximo do vencimento', `De 0 a ${CFG.PROXIMO_DIAS} dias até a Data Limite.`)}
      ${d('Vencida', 'Passou da Data Limite sem resultado, ou o fluxo gravou “Sem retorno/Vencida” no vencimento.')}
      ${d('Aguardando prazo', 'Tem Data de Início, mas a Data Limite ainda não foi calculada.')}
      ${d('Concluída', 'Resultado Aprovada ou Não aprovada.')}
      ${d('Encerrada sem resultado', 'O negócio foi para Ganho/Perdido sem resultado registrado.')}
    </dl></article>
    <article class="card"><h2>Indicadores</h2><dl>
      ${d('Iniciando hoje', 'Data de Início igual a hoje (ignora o filtro de período).')}
      ${d('Em prorrogação', 'Abertas com Status da prorrogação = Aprovada. Os pedidos “Em aprovação” aparecem ao passar o mouse no card.')}
      ${d('Aprovação pelo cliente', 'Aprovadas ÷ todas com resultado registrado (inclui Sem retorno).')}
      ${d('Tempo médio em aberto', 'Média de dias desde a Data de Início das homologações abertas.')}
      ${d('Tempo médio de homologação', 'Média de dias entre a Data de Início e o registro do Resultado, nas homologações Aprovadas ou Não aprovadas.')}
      ${d('Aguardando aprovação do GC', 'Status da Aprovação GC = Pendente, em etapa aberta.')}
      ${d('Amostras a devolver', 'Status do recolhimento = Pendente (só existe para o tipo Produtos). Os dias contam desde o registro do resultado. Não segue o filtro de período.')}
    </dl></article>
    <article class="card"><h2>Data do resultado</h2><dl>
      ${d('De onde vem', 'Não existe campo para isso. Quando o Resultado é gravado, o fluxo 2671 escreve na timeline o comentário “Próxima ação comercial…”, e a data desse comentário é a data do resultado. Se o resultado mudou, vale o último.')}
      ${d('Reservas', 'Sem o comentário (negócios de antes de 30/11/2026): Sem retorno gravado no vencimento usa a Data Limite; negócio em Ganho/Perdido usa a data em que entrou na etapa; nos demais, a última alteração do negócio (aproximado, marcado com * e fora do tempo médio).')}
    </dl></article>
    <article class="card"><h2>Tendência</h2><dl>
      ${d('Comparar com', 'Escolha 7, 30 ou 90 dias no topo da Visão geral. A escolha fica salva no navegador.')}
      ${d('Situação das abertas', 'O painel é reconstruído dia a dia com as datas de início, limite e resultado, e a seta compara hoje com N dias atrás. A linha no card mostra o caminho. Prazos prorrogados usam a Data Limite atual, então o passado pode ficar um pouco diferente do que se via no dia.')}
      ${d('Aprovação e tempo médio', 'Comparam os resultados registrados nos últimos N dias com os N dias anteriores.')}
      ${d('Cores da seta', 'Verde quando a mudança é boa (mais em dia, menos vencidas, mais aprovação, menos tempo). Vermelho quando é ruim. Cinza quando é neutra.')}
    </dl></article>
    <article class="card"><h2>Ganho x perdido</h2><dl>
      ${d('Ganho (convertido)', 'Resultado Aprovada, ou negócio Ganho.')}
      ${d('Perdido', 'Resultado Não aprovada, negócio Perdido, reprovado pelo GC, ou “Sem retorno/Vencida” depois da data de encerramento.')}
      ${d('Percentual', 'Valor ganho ÷ (ganho + perdido). Homologações ainda abertas não entram na conta.')}
    </dl></article>
  </div>`;
}

// ============================================================ shell (nav, filtros, header)
function renderNav() {
  const rows = hml(filterRows(state.rows, { skipSit: true }));
  const n = { andamento: rows.filter((r) => EM_ANDAMENTO.includes(r.sit)).length, vencidas: rows.filter((r) => r.sit === 'vencida').length, concluidas: rows.filter((r) => r.sit === 'concluida').length };
  const link = (k) => `<a href="#${k}" class="${state.page === k ? 'active' : ''}" ${state.page === k ? 'aria-current="page"' : ''}>${ic(PAGES[k].icon)}${PAGES[k].title}${n[k] != null && state.rows.length ? `<span class="badge-n${k === 'vencidas' && n[k] ? ' alert' : ''}">${n[k]}</span>` : ''}</a>`;
  $('nav').innerHTML = `${['geral', 'andamento', 'vencidas', 'concluidas'].map(link).join('')}<div class="nav-label">Ajuda</div>${link('ajuda')}`;
}

function uniqOpts(fn) {
  return [...new Map(state.rows.filter((r) => fn(r)[0]).map(fn)).entries()].sort((a, b) => String(a[1]).localeCompare(String(b[1]), 'pt-BR'));
}
function selectField(label, key, opts, allLabel = 'Todos') {
  return `<label class="field"><span>${label}</span><select class="control" data-filter="${key}">
    <option value="">${allLabel}</option>${opts.map(([v, l]) => `<option value="${esc(v)}" ${state.f[key] === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
}

function comboList() {
  const counts = new Map();
  hml(filterRows(state.rows, { skipProd: true })).forEach((r) => {
    const c = counts.get(r.productKey) || { label: r.product, n: 0 }; c.n++; counts.set(r.productKey, c);
  });
  const q = state.combo.q.trim().toLowerCase();
  const opts = [...counts.entries()].sort((a, b) => b[1].n - a[1].n || a[1].label.localeCompare(b[1].label, 'pt-BR'))
    .filter(([, c]) => !q || c.label.toLowerCase().includes(q));
  const all = `<button class="combo-opt${!state.f.prod ? ' sel' : ''}" data-action="pickProd" data-val="">Todos os produtos</button>`;
  return all + (opts.length ? opts.map(([k, c]) => `<button class="combo-opt${state.f.prod === k ? ' sel' : ''}" data-action="pickProd" data-val="${esc(k)}"><span>${esc(c.label)}</span><span class="c">${c.n}</span></button>`).join('')
    : '<div class="combo-empty">Nenhum produto encontrado.</div>');
}

function renderFilters() {
  const prodLabel = state.f.prod ? (state.rows.find((r) => r.productKey === state.f.prod)?.product || 'Produto') : 'Todos';
  const sitOpts = {
    geral: ['em_dia', 'proxima', 'vencida', 'sem_prazo', 'concluida', 'encerrada'],
    andamento: ['em_dia', 'proxima', 'sem_prazo'],
  }[state.page];
  const custom = state.f.period === 'custom'
    ? `<div class="custom-range">
        <input type="date" class="control" data-filter="de" value="${state.f.de}" aria-label="Data inicial">
        <span class="sep">–</span>
        <input type="date" class="control" data-filter="ate" value="${state.f.ate}" aria-label="Data final"></div>` : '';
  // filtros avançados ficam recolhidos; os que estão ativos aparecem como chips removíveis
  const respName = state.rows.find((r) => r.respId === state.f.resp)?.resp || state.f.resp;
  const active = [
    ['emp', 'Empresa', state.f.emp], ['resp', 'Responsável', respName && state.f.resp ? respName : ''],
    ['prod', 'Produto', state.f.prod ? prodLabel : ''], ['tipo', 'Tipo', state.f.tipo],
    ['sit', 'Situação', state.f.sit && SIT[state.f.sit] ? SIT[state.f.sit].label : ''],
  ].filter(([, , v]) => v);
  const any = active.length || state.f.period !== 'all';
  const open = state.filtersOpen;
  $('filters').hidden = state.page === 'ajuda';
  $('filters').innerHTML = `
    <div class="f-main">
      <select class="control" data-filter="period" aria-label="Período">
        ${PERIODS.map(([v, l]) => `<option value="${v}" ${state.f.period === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
      ${custom}
      <button class="btn${open ? ' on' : ''}" data-action="filtersToggle" aria-expanded="${open}">${ic('sliders')}Filtros${active.length ? `<span class="f-count">${active.length}</span>` : ''}</button>
      ${any ? '<button class="btn ghost" data-action="clear">Limpar</button>' : ''}
    </div>
    ${!open && active.length ? `<div class="f-chips">${active.map(([k, l, v]) =>
      `<button class="chip" data-action="unfilter" data-val="${k}" title="Remover filtro"><span>${l}:</span> ${esc(v)}${ic('x')}</button>`).join('')}</div>` : ''}
    ${open ? `<div class="f-adv">
      ${selectField('Empresa do grupo', 'emp', uniqOpts((r) => [r.emp, r.emp]), 'Todas')}
      ${selectField('Responsável', 'resp', uniqOpts((r) => [r.respId, r.resp]))}
      <div class="field combo" id="combo"><span>Produto</span>
        <button class="control combo-btn" data-action="combo" aria-haspopup="listbox" aria-expanded="${state.combo.open}"><span class="val">${esc(prodLabel)}</span>${ic('chevDown')}</button>
        ${state.combo.open ? `<div class="combo-panel"><div class="combo-search">${ic('search')}<input class="control" id="prodSearch" placeholder="Pesquisar produto" value="${esc(state.combo.q)}" autocomplete="off"></div><div class="combo-list" id="comboList">${comboList()}</div></div>` : ''}
      </div>
      ${selectField('Tipo', 'tipo', uniqOpts((r) => [r.tipo, r.tipo]))}
      ${sitOpts ? selectField('Situação', 'sit', sitOpts.map((k) => [k, SIT[k].label]), 'Todas') : ''}
    </div>` : ''}`;
}

const RENDER = { geral: pageGeral, andamento: pageAndamento, vencidas: pageVencidas, concluidas: pageConcluidas, ajuda: pageAjuda };

function render({ keepFilters = false } = {}) {
  TIPS = [];
  hideTip();
  renderNav();
  if (!keepFilters) renderFilters();
  $('pageTitle').textContent = PAGES[state.page].title;
  $('pageSub').textContent = state.page === 'ajuda' ? 'Regras usadas nos indicadores' : periodLabel();
  if (!state.rows.length && !state.loadedAt) { $('page').innerHTML = '<div class="loading">Carregando dados do CRM…</div>'; return; }
  $('page').innerHTML = RENDER[state.page]();
  if (state.funnelModal) renderFunnelBody();
  if (state.loadedAt) $('updated').textContent = `Atualizado às ${state.loadedAt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
  fit();
}

// ============================================================ ações
const dealUrl = (id) => `${CFG.PORTAL}/crm/deal/details/${id}/`;
function openDeal(id) {
  const path = `/crm/deal/details/${id}/`;
  if (!state.demo && typeof BX24 !== 'undefined') BX24.openPath(path);
  else window.open(CFG.PORTAL + path, '_blank', 'noopener');
}

function exportCsv() {
  const page = state.page === 'ajuda' ? 'geral' : state.page;
  const all = hml(filterRows(state.rows));
  const rows = sortRows({
    geral: all, andamento: all.filter((r) => EM_ANDAMENTO.includes(r.sit)),
    vencidas: all.filter((r) => r.sit === 'vencida'), concluidas: all.filter((r) => r.sit === 'concluida'),
  }[page], page);
  const cols = [
    ['ID', (r) => r.id], ['Negócio', (r) => r.title], ['Empresa', (r) => r.company], ['Empresa do grupo', (r) => r.emp],
    ['GC responsável', (r) => r.resp], ['Produto', (r) => r.product], ['Quantidade', (r) => r.qty], ['Tipo', (r) => r.tipo],
    ['Prioridade', (r) => (r.prio ? PRIO[r.prio].label : '')], ['Motivo da homologação', (r) => r.motivo],
    ['Data da decisão GC', (r) => fmtD(r.decisao)], ['Início', (r) => fmtD(r.start)], ['Data limite', (r) => fmtD(r.limit)],
    ['Encerramento', (r) => fmtD(r.enc)], ['Dias p/ limite', (r) => r.diasRestantes], ['Situação', (r) => SIT[r.sit].label],
    ['Prorrogação', (r) => r.prorrogLabel], ['Resultado', (r) => r.resultLabel],
    ['Resultado registrado em', (r) => fmtD(r.resultDate)], ['Duração (dias)', (r) => r.duracao], ['Próxima ação', (r) => r.proxAcao],
    ['Devolução', (r) => r.recolh], ['Dias com a amostra pendente', (r) => (r.devolver ? r.diasDevolver : '')], ['Fase', (r) => r.stage], ['Valor', (r) => (+r.valor || 0).toFixed(2).replace('.', ',')],
  ];
  const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [cols.map(([h]) => cell(h)).join(';'), ...rows.map((r) => cols.map(([, fn]) => cell(fn(r) === '—' ? '' : fn(r))).join(';'))].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `homologacoes-${page}-${isoD(today)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function setTheme(t) {
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem('dashHml.theme', t); } catch (e) { /* sem storage */ }
  $('btnTheme').innerHTML = ic(t === 'dark' ? 'sun' : 'moon');
}

function goPage() {
  closeFunnelModal();
  const p = (location.hash || '#geral').slice(1);
  const page = PAGES[p] ? p : 'geral';
  if (page !== state.page) {
    state.page = page;
    const allowed = { geral: true, andamento: ['em_dia', 'proxima', 'sem_prazo'] }[page];
    if (!allowed || (Array.isArray(allowed) && !allowed.includes(state.f.sit))) state.f.sit = '';
    state.open.clear();
  }
  render();
  window.scrollTo(0, 0);
}

// ============================================================ pop-up do funil detalhado
function renderFunnelBody() {
  $('fnModalSub').textContent = periodLabel();
  $('fnModalBody').innerHTML = funnel(filterRows(state.rows), true);
}
function openFunnelModal(trigger) {
  const m = $('fnModal'), card = m.querySelector('.modal-card');
  hideTip();
  state.funnelModal = true;
  renderFunnelBody();
  // Dentro do Bitrix o iframe é esticado até o fim do conteúdo (BX24.fitWindow): não existe rolagem aqui dentro,
  // então um pop-up centralizado ficaria no meio da página, longe de quem clicou. Nesse caso ele nasce junto do botão.
  const docH = document.documentElement.scrollHeight;
  const fitted = window.innerHeight >= docH - 4;
  m.classList.toggle('fit', fitted);
  m.hidden = false;
  if (fitted) {
    const H = card.offsetHeight;
    const top = Math.max(16, Math.min(trigger.getBoundingClientRect().top + window.scrollY - 12, docH - H - 16));
    card.style.top = `${top}px`;
    m.style.height = `${Math.max(docH, top + H + 16)}px`;
  } else {
    card.style.top = ''; m.style.height = '';
    document.body.style.overflow = 'hidden';
  }
  card.scrollTop = 0;
  m.querySelector('.modal-close').focus({ preventScroll: true });
  fit();
}
function closeFunnelModal() {
  if (!state.funnelModal) return;
  state.funnelModal = false;
  const m = $('fnModal');
  m.hidden = true; m.style.height = '';
  document.body.style.overflow = '';
  hideTip();
  document.querySelector('[data-action="funnelDetail"]')?.focus({ preventScroll: true });
  fit();
}

function closeStatusMenu() {
  const d = $('stDrop');
  if (!d || !d.classList.contains('open')) return;
  d.classList.remove('open');
  d.querySelector('.st-btn')?.setAttribute('aria-expanded', 'false');
}

function bind() {
  document.addEventListener('change', (e) => {
    if (e.target.hasAttribute('data-pagesize')) {
      state.pageSize = +e.target.value || 10;
      try { localStorage.setItem('dashHml.pageSize', state.pageSize); } catch (err) { /* sem storage */ }
      resetPg(); render({ keepFilters: true });
      document.getElementById('tabela')?.scrollIntoView({ block: 'nearest' });
      return;
    }
    const k = e.target.dataset.filter;
    if (!k) return;
    state.f[k] = e.target.value;
    resetPg();
    if (k === 'period' && e.target.value === 'custom' && !state.f.de) { state.f.de = isoD(new Date(today.getFullYear(), today.getMonth(), 1)); state.f.ate = isoD(today); }
    render();
  });
  document.addEventListener('input', (e) => {
    if (e.target.id === 'prodSearch') { state.combo.q = e.target.value; $('comboList').innerHTML = comboList(); }
  });
  document.addEventListener('click', (e) => {
    const sitLink = e.target.closest('[data-sitlink]');
    if (sitLink) {
      state.f.sit = sitLink.dataset.sitlink === 'vencida' ? '' : sitLink.dataset.sitlink;
      resetPg();
      if (sitLink.getAttribute('href') === `#${state.page}`) { e.preventDefault(); render(); return; }
    }
    if (!e.target.closest('#stDrop')) closeStatusMenu();
    const el = e.target.closest('[data-action]');
    if (state.combo.open && !e.target.closest('#combo')) { state.combo.open = false; renderFilters(); }
    if (!el) return;
    const v = el.dataset.val;
    switch (el.dataset.action) {
      case 'combo': state.combo.open = !state.combo.open; state.combo.q = ''; renderFilters(); if (state.combo.open) $('prodSearch')?.focus(); break;
      case 'funnelDetail': openFunnelModal(el); break;
      case 'fnClose': closeFunnelModal(); break;
      case 'filtersToggle': state.filtersOpen = !state.filtersOpen; state.combo.open = false; renderFilters(); break;
      case 'unfilter': state.f[v] = ''; resetPg(); render(); break;
      case 'pickProd': state.f.prod = v; state.combo.open = false; resetPg(); render(); break;
      case 'prod': state.f.prod = state.f.prod === v ? '' : v; resetPg(); render(); break;
      case 'resp': state.f.resp = state.f.resp === v ? '' : v; resetPg(); render(); break;
      case 'pg': state.pg[state.page] = +v; render({ keepFilters: true }); document.getElementById('tabela')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); break;
      case 'tsit': state.tsit[state.page] = v; state.pg[state.page] = 0; render({ keepFilters: true }); break;
      case 'tsitGo':   // gráfico de prazo: mostra na tabela só a situação da faixa clicada
        state.tsit[state.page] = v; state.pg[state.page] = 0; render({ keepFilters: true });
        document.getElementById('tabela')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); break;
      case 'stToggle': {
        const d = $('stDrop'); const open = !d.classList.contains('open');
        d.classList.toggle('open', open); el.setAttribute('aria-expanded', open);
        if (open) d.querySelector('.st-opt.on')?.focus({ preventScroll: true });
        break;
      }
      case 'valueMode': state.valueMode = v; render({ keepFilters: true }); break;
      case 'trendWin':
        state.trendWin = +v;
        try { localStorage.setItem('dashHml.trendWin', v); } catch (err) { /* sem storage */ }
        render({ keepFilters: true }); break;
      case 'sort': {
        const cur = state.sort[state.page] || DEFAULT_SORT[state.page];
        state.sort[state.page] = [v, cur[0] === v ? -cur[1] : 1];
        resetPg();
        render({ keepFilters: true }); break;
      }
      case 'toggle': if (e.target.closest('a,button')) break; state.open.has(v) ? state.open.delete(v) : state.open.add(v); render({ keepFilters: true }); break;
      case 'open': {
        state.open.add(v);
        const base = hml(filterRows(state.rows));
        if (!tableOrder(base, 'geral').some((r) => r.id === v)) state.tsit.geral = '';   // o card não está no status escolhido: volta para Todos
        const pos = tableOrder(base, 'geral').findIndex((r) => r.id === v);
        if (pos >= 0) state.pg.geral = Math.floor(pos / state.pageSize);
        render({ keepFilters: true });
        document.querySelector(`tr.row[data-val="${v}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); break;
      }
      case 'rtoggle': if (e.target.closest('a,button')) break; state.openRep.has(v) ? state.openRep.delete(v) : state.openRep.add(v); render({ keepFilters: true }); break;
      case 'bitrix': e.preventDefault(); e.stopPropagation(); openDeal(v); break;
      case 'clear':
        state.f = { period: 'all', de: '', ate: '', emp: '', resp: '', prod: '', tipo: '', sit: '' };
        resetPg(); render(); break;
      default: break;
    }
  });
  document.addEventListener('keydown', (e) => {
    if (state.funnelModal) {
      if (e.key === 'Escape') { e.preventDefault(); closeFunnelModal(); return; }
      if (e.key === 'Tab') {   // mantém o foco dentro do pop-up
        const f = [...$('fnModal').querySelectorAll('button, [tabindex="0"]')];
        const i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
        return;
      }
    }
    if (e.key === 'Escape' && state.combo.open) { state.combo.open = false; renderFilters(); }
    if (e.key === 'Escape' && $('stDrop')?.classList.contains('open')) { closeStatusMenu(); $('stDrop').querySelector('.st-btn').focus(); }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('tr.row, div.aitem')) { e.preventDefault(); e.target.click(); }
  });
  // tooltip: KPIs e ícones de info ficam presos ao elemento (data-tipa); barras seguem o mouse
  const showTip = (el, x0, y0) => {
    const t = $('tooltip');
    if (!el || TIPS[+el.dataset.tip] == null) { t.hidden = true; tipEl = null; return; }
    if (el !== tipEl) {
      t.innerHTML = TIPS[+el.dataset.tip]; t.hidden = false;
      t.classList.remove('in'); void t.offsetWidth; t.classList.add('in');
      tipEl = el;
    }
    const w = t.offsetWidth, h = t.offsetHeight, gap = 10, m = 8;
    let x, y;
    if (el.hasAttribute('data-tipa') || x0 == null) {
      const r = el.getBoundingClientRect();
      const small = r.width < 60;   // ícone: centraliza; card: alinha à esquerda
      x = small ? r.left + r.width / 2 - w / 2 : r.left + 12;
      y = r.bottom + gap;
      if (y + h > innerHeight - m && r.top - gap - h > m) y = r.top - gap - h;
    } else {
      x = x0 + 14; y = y0 + 14;
      if (x + w > innerWidth - m) x = x0 - w - 14;
      if (y + h > innerHeight - m) y = y0 - h - 14;
    }
    t.style.left = `${Math.max(m, Math.min(x, innerWidth - w - m))}px`;
    t.style.top = `${Math.max(m, y)}px`;
  };
  document.addEventListener('mousemove', (e) => showTip(e.target.closest('[data-tip]'), e.clientX, e.clientY));
  document.addEventListener('mouseleave', () => showTip(null));
  document.addEventListener('focusin', (e) => { const el = e.target.closest('[data-tip]'); if (el) showTip(el); });
  document.addEventListener('focusout', () => showTip(null));
  window.addEventListener('scroll', () => showTip(null), { passive: true });
  window.addEventListener('hashchange', goPage);
  $('btnReload').onclick = () => load();
  $('btnCsv').onclick = exportCsv;
  $('btnTheme').onclick = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  $('btnReload').innerHTML = `${ic('refresh')}Atualizar`;
  $('fnModalClose').innerHTML = ic('x');
  $('btnCsv').innerHTML = `${ic('download')}Exportar`;
}

let fitTimer;
function fit() {
  syncSideProbe();
  if (state.demo || typeof BX24 === 'undefined') return;
  clearTimeout(fitTimer);
  fitTimer = setTimeout(() => { try { BX24.fitWindow(); } catch (e) { /* fora do Bitrix */ } syncSideProbe(); }, 60);
}

// ============================================================ menu lateral fixo
// Fora do Bitrix a página rola normalmente e o CSS (position: sticky) já mantém o menu parado.
// Dentro do Bitrix o iframe é esticado até o fim do conteúdo (BX24.fitWindow): quem rola é a página do Bitrix, não esta,
// e o sticky não tem onde grudar. Então medimos que parte do iframe está visível na tela (IntersectionObserver enxerga
// a janela do Bitrix mesmo em outro domínio) e deslocamos o menu para acompanhar a rolagem.
const SIDE = { probe: null, io: null, vis: new Map(), h: 0, on: false };
function sideFitted() {
  return window.top !== window && window.innerHeight >= document.documentElement.scrollHeight - 4;
}
function placeSide() {
  const inner = document.querySelector('.side-inner');
  if (!inner) return;
  if (!SIDE.on || !SIDE.vis.size) { inner.style.transform = ''; return; }
  let top = Infinity;
  SIDE.vis.forEach((r) => { if (r.top < top) top = r.top; });
  const room = Math.max(0, $('page').closest('.shell').offsetHeight - inner.offsetHeight);
  const y = Math.max(0, Math.min(top === Infinity ? 0 : Math.round(top), room));
  inner.style.transform = y ? `translateY(${y}px)` : '';
}
function syncSideProbe() {
  const on = typeof IntersectionObserver !== 'undefined' && window.innerWidth > 860 && sideFitted();
  const shell = document.querySelector('.shell');
  const h = shell ? shell.offsetHeight : 0;
  document.body.classList.toggle('side-follow', on);
  if (!on) {
    SIDE.on = false;
    if (SIDE.io) { SIDE.io.disconnect(); SIDE.io = null; }
    SIDE.probe?.remove(); SIDE.probe = null; SIDE.vis.clear(); SIDE.h = 0;
    placeSide();
    return;
  }
  if (SIDE.on && SIDE.h === h) return;
  SIDE.on = true; SIDE.h = h;
  SIDE.io?.disconnect(); SIDE.probe?.remove(); SIDE.vis.clear();
  // tiras de 160px cobrindo a página inteira: cada uma avisa quanto dela está à vista, com precisão de poucos pixels
  const STRIP = 160;
  const probe = document.createElement('div');
  probe.className = 'side-probe';
  probe.style.height = `${h}px`;
  const thresholds = Array.from({ length: 51 }, (_, i) => i / 50);
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting && en.intersectionRect.height > 0) SIDE.vis.set(en.target, { top: en.intersectionRect.top });
      else SIDE.vis.delete(en.target);
    });
    placeSide();
  }, { threshold: thresholds });
  for (let y = 0; y < h; y += STRIP) {
    const t = document.createElement('i');
    t.style.top = `${y}px`; t.style.height = `${Math.min(STRIP, h - y)}px`;
    probe.appendChild(t); io.observe(t);
  }
  document.body.appendChild(probe);
  SIDE.probe = probe; SIDE.io = io;
}
window.addEventListener('resize', () => syncSideProbe());

async function load() {
  $('errorBox').innerHTML = '';
  $('updated').textContent = 'Atualizando…';
  try {
    state.rows = state.demo ? DEMO.build(today, buildRow) : await loadFromBitrix();
    state.loadedAt = new Date();
    render();
  } catch (err) {
    console.error(err);
    $('errorBox').innerHTML = `<div class="error">Não foi possível carregar os dados: ${esc(err.message)}</div>`;
    $('updated').textContent = 'Erro ao carregar';
  }
}

// Logo do cliente: só é carregado dentro do Bitrix24 (fora dele, no demo, a página nem pede as imagens).
function showBrandLogo() {
  const el = $('brandName');
  el.setAttribute('aria-label', 'TecHub');
  el.classList.add('has-logo');
  el.innerHTML =
    '<img class="logo-dark" src="logo-techub.png" alt="TecHub" width="278" height="48">' +
    '<img class="logo-light" src="logo-techub-light.png" alt="" aria-hidden="true" width="278" height="48">';
}

function start() {
  bind();
  setTheme(document.documentElement.dataset.theme || 'dark');
  state.page = PAGES[(location.hash || '').slice(1)] ? location.hash.slice(1) : 'geral';
  const inFrame = window.top !== window;
  state.demo = params.has('demo') || !inFrame || typeof BX24 === 'undefined';
  $('demoBanner').hidden = !state.demo;
  if (!state.demo) showBrandLogo();   // no modo demonstração fica só o texto neutro do HTML
  $('foot').textContent = 'Fonte: negócios do pipeline Testes (121) no Bitrix24, lidos com as permissões de quem abriu o painel. Regras em "Como calculamos".';
  render();
  if (state.demo) return load();
  BX24.init(() => load());
}

start();
