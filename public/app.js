/* Dash de Homologações - Tecnoset (MVP)
 * Roda dentro do Bitrix24 como app local. Os dados vêm via BX24.js com o token
 * do usuário que abriu o app, então cada um só vê os negócios que pode ver no CRM.
 */

// ---------------------------------------------------------------- configuração
const CFG = {
  F: {
    start: 'UF_CRM_1782506061324',     // Data de Início da Homologação
    limit: 'UF_CRM_1782506246229',     // Data Limite da Homologação
    enc: 'UF_CRM_HML_LIMITE_ENC',      // Data limite para encerramento
    product: 'UF_CRM_1782505925157',   // Produto / Equipamento (texto livre)
    tipo: 'UF_CRM_1795785858',         // Tipo de homologação / envio de amostras
    result: 'UF_CRM_1782506459806',    // Resultado da Homologação
    prorrog: 'UF_CRM_HML_PRORROG_STATUS',
    recolh: 'UF_CRM_HML_RECOLH_STATUS',
  },
  RESULT_IDS: { '31514': 'aprovada', '31516': 'nao_aprovada', '31517': 'sem_retorno' },
  PROXIMO_DIAS: 15,          // até 15 dias para a Data Limite = próxima do vencimento
  TOP_PRODUTOS: 8,
  PORTAL: 'https://grupotecnoset.bitrix24.com.br',
};

// cores e ícones: status sempre com ícone + texto, nunca só cor
const ICON = {
  check: '<path d="M2.5 6.2l2.3 2.3 4.7-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  clock: '<circle cx="6" cy="6" r="4.4" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M6 3.6V6l1.6 1.2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>',
  alert: '<path d="M6 1.6l4.7 8.4H1.3z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M6 5v2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><circle cx="6" cy="8.6" r=".7" fill="currentColor"/>',
  dash: '<path d="M3 6h6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  flag: '<path d="M3 10.5V1.8m0 .4h5.6L7.4 4.3l1.2 2.1H3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>',
  x: '<path d="M3.2 3.2l5.6 5.6m0-5.6L3.2 8.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
};
const icon = (name, color) => `<svg width="12" height="12" viewBox="0 0 12 12" style="color:${color}" aria-hidden="true">${ICON[name]}</svg>`;

const SIT = {
  em_dia:    { label: 'Em dia',                  color: '#0aac23', icon: 'check' },
  proxima:   { label: 'Próxima do vencimento',   color: '#f2a600', icon: 'clock' },
  vencida:   { label: 'Vencida',                 color: '#dc3c3d', icon: 'alert' },
  sem_prazo: { label: 'Aguardando prazo',        color: '#84b9f3', icon: 'dash'  },
  concluida: { label: 'Concluída',               color: '#257de0', icon: 'flag'  },
  encerrada: { label: 'Encerrada sem resultado', color: '#a8a8a8', icon: 'x'     },
};
const SIT_ORDER = ['em_dia', 'proxima', 'vencida', 'sem_prazo', 'concluida', 'encerrada'];
const EM_ANDAMENTO = ['em_dia', 'proxima', 'sem_prazo'];
const SIT_PRIORIDADE = ['vencida', 'proxima', 'em_dia', 'sem_prazo', 'concluida', 'encerrada']; // ordem da tabela: o que pede ação primeiro

const RES = {
  aprovada:     { label: 'Aprovada',             color: '#0aac23' },
  nao_aprovada: { label: 'Não aprovada',         color: '#dc3c3d' },
  sem_retorno:  { label: 'Sem retorno/Vencida',  color: '#f18a59' },
  aberto:       { label: 'Sem resultado ainda',  color: '#257de0' },
  encerrada:    { label: 'Encerrada sem resultado', color: '#a8a8a8' },
};
const RES_ORDER = ['aprovada', 'nao_aprovada', 'sem_retorno', 'aberto', 'encerrada'];

// ---------------------------------------------------------------- estado
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const state = {
  rows: [],
  demo: false,
  loadedAt: null,
  sort: { key: 'sit', dir: 1 },   // empate: Data Limite mais próxima primeiro
  f: { de: '', ate: '', resp: '', prod: '', sit: '', tipo: '', pipe: '', busca: '' },
};

// ---------------------------------------------------------------- datas
const today = (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); })();
function parseD(v) {
  if (!v || typeof v !== 'string') return null;
  const m = v.match(/^(\d{4})-(\d{2})-(\d{2})/);           // a API devolve "2026-09-27T03:00:00+03:00": vale só a data
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
}
const days = (a, b) => Math.round((a - b) / 864e5);
const fmtD = (d) => d ? d.toLocaleDateString('pt-BR') : '—';
const isoD = (d) => d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : '';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const normProd = (s) => (s || '').trim().replace(/\s+/g, ' ');

// ---------------------------------------------------------------- regra de situação
// Concluída: resultado Aprovada/Não aprovada.
// Vencida: resultado "Sem retorno/Vencida" (o fluxo grava no D-0) ou passou da Data Limite sem resultado.
// Encerrada sem resultado: negócio em etapa final (ganho/perdido) sem resultado.
// Em andamento: em dia (>15 dias), próxima do vencimento (0-15) ou aguardando prazo (sem Data Limite).
function classify(r) {
  if (r.result === 'aprovada' || r.result === 'nao_aprovada') return 'concluida';
  if (r.result === 'sem_retorno') return 'vencida';
  if (r.semantics === 'S' || r.semantics === 'F') return 'encerrada';
  if (!r.limit) return 'sem_prazo';
  if (r.diasRestantes < 0) return 'vencida';
  if (r.diasRestantes <= CFG.PROXIMO_DIAS) return 'proxima';
  return 'em_dia';
}

function buildRow(raw, ctx) {
  const F = CFG.F;
  const r = {
    id: String(raw.ID),
    title: raw.TITLE || `Negócio #${raw.ID}`,
    stageId: raw.STAGE_ID,
    stage: ctx.stages[raw.STAGE_ID]?.name || raw.STAGE_ID,
    semantics: ctx.stages[raw.STAGE_ID]?.semantics || null,
    pipeId: String(raw.CATEGORY_ID ?? '0'),
    pipe: ctx.pipes[String(raw.CATEGORY_ID ?? '0')] || `Pipeline ${raw.CATEGORY_ID}`,
    company: ctx.companies[raw.COMPANY_ID] || '—',
    respId: String(raw.ASSIGNED_BY_ID || ''),
    resp: ctx.users[raw.ASSIGNED_BY_ID] || (raw.ASSIGNED_BY_ID ? `Usuário ${raw.ASSIGNED_BY_ID}` : '—'),
    product: normProd(raw[F.product]) || 'Sem produto informado',
    tipo: ctx.enums.tipo[raw[F.tipo]] || '—',
    start: parseD(raw[F.start]),
    limit: parseD(raw[F.limit]),
    enc: parseD(raw[F.enc]),
    result: CFG.RESULT_IDS[raw[F.result]] || null,
    resultLabel: ctx.enums.result[raw[F.result]] || '',
    prorrog: ctx.enums.prorrog[raw[F.prorrog]] || '',
    recolh: ctx.enums.recolh[raw[F.recolh]] || '',
  };
  r.productKey = r.product.toLowerCase();
  r.diasRestantes = r.limit ? days(r.limit, today) : null;
  r.sit = classify(r);
  r.aberta = r.sit !== 'concluida' && r.sit !== 'encerrada';
  r.diasAndamento = r.aberta && r.start ? Math.max(0, days(today, r.start)) : null;
  r.resKey = r.result || (r.sit === 'encerrada' ? 'encerrada' : 'aberto');
  return r;
}

// ---------------------------------------------------------------- Bitrix24 (BX24.js)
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
function batch(cmds) {
  return new Promise((resolve) => BX24.callBatch(cmds, resolve));
}

async function loadFromBitrix() {
  const F = CFG.F;
  const fields = (await call('crm.deal.fields')).data();
  const enumOf = (code) => Object.fromEntries((fields[code]?.items || []).map((i) => [String(i.ID), i.VALUE]));
  const enums = { tipo: enumOf(F.tipo), result: enumOf(F.result), prorrog: enumOf(F.prorrog), recolh: enumOf(F.recolh) };

  // 1 homologação = 1 negócio com Data de Início preenchida (em qualquer pipeline)
  const deals = await listAll('crm.deal.list', {
    filter: { ['!' + F.start]: '' },
    select: ['ID', 'TITLE', 'STAGE_ID', 'CATEGORY_ID', 'COMPANY_ID', 'ASSIGNED_BY_ID', ...Object.values(F)],
    order: { ID: 'ASC' },
  });

  const cats = [...new Set(deals.map((d) => String(d.CATEGORY_ID ?? '0')))];
  const userIds = [...new Set(deals.map((d) => d.ASSIGNED_BY_ID).filter(Boolean))];
  const companyIds = [...new Set(deals.map((d) => d.COMPANY_ID).filter((x) => x && x !== '0'))];

  const [catRes, stageRes, users, companies] = await Promise.all([
    call('crm.category.list', { entityTypeId: 2 }),
    cats.length ? batch(Object.fromEntries(cats.map((c) => [`s${c}`, ['crm.status.list', { filter: { ENTITY_ID: c === '0' ? 'DEAL_STAGE' : `DEAL_STAGE_${c}` } }]]))) : {},
    userIds.length ? listAll('user.get', { filter: { ID: userIds } }) : [],
    companyIds.length ? listAll('crm.company.list', { filter: { ID: companyIds }, select: ['ID', 'TITLE'] }) : [],
  ]);

  const pipes = {};
  (catRes.data().categories || []).forEach((c) => { pipes[String(c.id)] = c.name; });
  const stages = {};
  Object.values(stageRes).forEach((r) => {
    if (r.error && r.error()) return;
    (r.data() || []).forEach((s) => { stages[s.STATUS_ID] = { name: s.NAME, semantics: s.SEMANTICS || null }; });
  });
  const ctx = {
    enums, pipes, stages,
    users: Object.fromEntries(users.map((u) => [u.ID, `${u.NAME || ''} ${u.LAST_NAME || ''}`.trim() || u.EMAIL])),
    companies: Object.fromEntries(companies.map((c) => [c.ID, c.TITLE])),
  };
  return deals.map((d) => buildRow(d, ctx));
}

function loadDemo() {
  return DEMO.build(today).map((d) => buildRow(d.raw, d.ctx));
}

// ---------------------------------------------------------------- filtros
function applyFilters(rows, skip = []) {
  const f = state.f;
  const de = f.de ? parseD(f.de) : null;
  const ate = f.ate ? parseD(f.ate) : null;
  const q = f.busca.trim().toLowerCase();
  return rows.filter((r) => {
    if (de && (!r.start || r.start < de)) return false;
    if (ate && (!r.start || r.start > ate)) return false;
    if (f.resp && r.respId !== f.resp) return false;
    if (f.tipo && r.tipo !== f.tipo) return false;
    if (f.pipe && r.pipeId !== f.pipe) return false;
    if (!skip.includes('prod') && f.prod && r.productKey !== f.prod) return false;
    if (!skip.includes('sit') && f.sit) {
      if (f.sit === 'andamento' ? !EM_ANDAMENTO.includes(r.sit) : r.sit !== f.sit) return false;
    }
    if (q && !(`${r.id} ${r.title} ${r.company} ${r.product}`.toLowerCase().includes(q))) return false;
    return true;
  });
}

function fillSelect(el, options, value) {
  el.innerHTML = options.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('');
  el.value = options.some(([v]) => v === value) ? value : '';
}
function buildFilterOptions() {
  const rows = state.rows;
  const uniq = (fn) => [...new Map(rows.map((r) => fn(r))).entries()].sort((a, b) => a[1].localeCompare(b[1], 'pt-BR'));
  fillSelect($('fResp'), [['', 'Todos'], ...uniq((r) => [r.respId, r.resp])], state.f.resp);
  fillSelect($('fProd'), [['', 'Todos'], ...uniq((r) => [r.productKey, r.product])], state.f.prod);
  fillSelect($('fSit'), [['', 'Todas'], ['andamento', 'Em andamento (todas)'], ...SIT_ORDER.map((k) => [k, SIT[k].label])], state.f.sit);
  fillSelect($('fTipo'), [['', 'Todos'], ...uniq((r) => [r.tipo, r.tipo])], state.f.tipo);
  fillSelect($('fPipe'), [['', 'Todos'], ...uniq((r) => [r.pipeId, r.pipe])], state.f.pipe);
}

// ---------------------------------------------------------------- render
function render() {
  const all = state.rows;
  const rows = applyFilters(all);
  renderKpis(applyFilters(all, ['sit']));
  renderSitChart(applyFilters(all, ['sit']));
  renderProdChart(applyFilters(all, ['prod']));
  renderTable(rows);
  const hora = state.loadedAt ? state.loadedAt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
  $('sub').textContent = `${all.length} homologações registradas · atualizado às ${hora}`;
  fit();
}

function renderKpis(rows) {
  const n = (k) => rows.filter((r) => (Array.isArray(k) ? k.includes(r.sit) : r.sit === k)).length;
  const comResultado = rows.filter((r) => r.result);
  const aprov = comResultado.filter((r) => r.result === 'aprovada').length;
  const abertas = rows.filter((r) => r.diasAndamento != null);
  const media = abertas.length ? Math.round(abertas.reduce((s, r) => s + r.diasAndamento, 0) / abertas.length) : null;
  const cards = [
    { key: 'andamento', label: 'Em andamento', value: n(EM_ANDAMENTO), note: `${n('sem_prazo')} aguardando prazo`, dot: '#257de0' },
    { key: 'proxima', label: 'Próximas do vencimento', value: n('proxima'), note: `até ${CFG.PROXIMO_DIAS} dias da Data Limite`, ic: 'proxima' },
    { key: 'vencida', label: 'Vencidas', value: n('vencida'), note: 'passaram da Data Limite', ic: 'vencida' },
    { key: 'concluida', label: 'Concluídas', value: n('concluida'), note: 'com resultado Aprovada ou Não aprovada', ic: 'concluida' },
    { label: 'Resultado positivo', value: comResultado.length ? `${Math.round((aprov / comResultado.length) * 100)}%` : '—', note: `${aprov} aprovadas de ${comResultado.length} com resultado` },
    { label: 'Tempo médio em aberto', value: media != null ? `${media} d` : '—', note: 'desde a Data de Início, das não concluídas' },
  ];
  $('kpis').innerHTML = cards.map((c) => {
    const mark = c.ic ? icon(SIT[c.ic].icon, SIT[c.ic].color) : c.dot ? `<span class="dot" style="background:${c.dot}"></span>` : '';
    const inner = `<div class="label">${mark}${esc(c.label)}</div><div class="value">${c.value}</div><div class="note">${esc(c.note)}</div>`;
    return c.key
      ? `<button class="kpi${state.f.sit === c.key ? ' active' : ''}" data-sit="${c.key}" title="Filtrar: ${esc(c.label)}">${inner}</button>`
      : `<div class="kpi">${inner}</div>`;
  }).join('');
}

function renderSitChart(rows) {
  const counts = SIT_ORDER.map((k) => [k, rows.filter((r) => r.sit === k).length]).filter(([, v]) => v > 0);
  const max = Math.max(1, ...counts.map(([, v]) => v));
  if (!counts.length) { $('chartSit').innerHTML = '<div class="empty">Nenhuma homologação no filtro.</div>'; return; }
  $('chartSit').innerHTML = `<div class="hbars">${counts.map(([k, v]) => `
    <button class="hbar${state.f.sit === k ? ' active' : ''}" data-sit="${k}" data-tip="sit:${k}:${v}">
      <span class="name">${icon(SIT[k].icon, SIT[k].color)}${esc(SIT[k].label)}</span>
      <span class="track"><span class="seg" style="width:${(v / max) * 100}%;background:${SIT[k].color};border-radius:0 4px 4px 0"></span></span>
      <span class="num">${v}</span>
    </button>`).join('')}</div>`;
}

function renderProdChart(rows) {
  const groups = new Map();
  rows.forEach((r) => {
    if (!groups.has(r.productKey)) groups.set(r.productKey, { key: r.productKey, name: r.product, total: 0, by: {} });
    const g = groups.get(r.productKey);
    g.total++; g.by[r.resKey] = (g.by[r.resKey] || 0) + 1;
  });
  let list = [...groups.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'pt-BR'));
  if (list.length > CFG.TOP_PRODUTOS) {
    const rest = list.slice(CFG.TOP_PRODUTOS - 1);
    const outros = { key: '', name: `Outros (${rest.length} produtos)`, total: 0, by: {}, outros: true };
    rest.forEach((g) => { outros.total += g.total; Object.entries(g.by).forEach(([k, v]) => { outros.by[k] = (outros.by[k] || 0) + v; }); });
    list = [...list.slice(0, CFG.TOP_PRODUTOS - 1), outros];
  }
  const used = RES_ORDER.filter((k) => list.some((g) => g.by[k]));
  $('legendProd').innerHTML = used.map((k) => `<span><i style="background:${RES[k].color}"></i>${RES[k].label}</span>`).join('');
  if (!list.length) { $('chartProd').innerHTML = '<div class="empty">Nenhuma homologação no filtro.</div>'; return; }
  const max = Math.max(1, ...list.map((g) => g.total));
  $('chartProd').innerHTML = `<div class="hbars">${list.map((g, gi) => {
    const segs = RES_ORDER.filter((k) => g.by[k]);
    return `<button class="hbar${state.f.prod && state.f.prod === g.key ? ' active' : ''}" ${g.outros ? 'data-noop="1"' : `data-prod="${esc(g.key)}"`} data-tip="prod:${gi}">
      <span class="name" title="${esc(g.name)}">${esc(g.name)}</span>
      <span class="track" style="width:${(g.total / max) * 100}%">${segs.map((k) => `<span class="seg" style="flex:${g.by[k]};background:${RES[k].color}"></span>`).join('')}</span>
      <span class="num">${g.total}</span>
    </button>`;
  }).join('')}</div>`;
  $('chartProd').__list = list;
}

const COLS = [
  { key: 'id', label: 'ID', num: true, val: (r) => +r.id, html: (r) => `<a href="#" data-open="${r.id}">${r.id}</a>` },
  { key: 'title', label: 'Negócio', cls: 'title', val: (r) => r.title, html: (r) => `<span title="${esc(r.title)}">${esc(r.title)}</span>` },
  { key: 'sit', label: 'Situação', val: (r) => SIT_PRIORIDADE.indexOf(r.sit),
    html: (r) => `<span class="badge">${icon(SIT[r.sit].icon, SIT[r.sit].color)}${SIT[r.sit].label}</span>` },
  { key: 'product', label: 'Produto', val: (r) => r.product },
  { key: 'resp', label: 'GC responsável', val: (r) => r.resp },
  { key: 'start', label: 'Início', val: (r) => r.start, html: (r) => fmtD(r.start) },
  { key: 'limit', label: 'Data limite', val: (r) => r.limit, html: (r) => fmtD(r.limit) },
  { key: 'diasRestantes', label: 'Dias p/ limite', num: true, val: (r) => (r.aberta ? r.diasRestantes : null),
    html: (r) => (!r.aberta || r.diasRestantes == null ? '<span class="muted">—</span>' : r.diasRestantes < 0 ? `<span class="late">${r.diasRestantes}</span>` : r.diasRestantes) },
  { key: 'diasAndamento', label: 'Dias em andamento', num: true, val: (r) => r.diasAndamento, html: (r) => r.diasAndamento ?? '<span class="muted">—</span>' },
  { key: 'resultLabel', label: 'Resultado', val: (r) => r.resultLabel, html: (r) => esc(r.resultLabel) || '<span class="muted">—</span>' },
  { key: 'enc', label: 'Encerramento', val: (r) => r.enc, html: (r) => fmtD(r.enc) },
  { key: 'company', label: 'Empresa', val: (r) => r.company },
  { key: 'tipo', label: 'Tipo', val: (r) => r.tipo },
  { key: 'prorrog', label: 'Prorrogação', val: (r) => r.prorrog, html: (r) => esc(r.prorrog) || '<span class="muted">—</span>' },
  { key: 'recolh', label: 'Devolução', val: (r) => r.recolh, html: (r) => esc(r.recolh) || '<span class="muted">—</span>' },
  { key: 'pipe', label: 'Pipeline', val: (r) => r.pipe },
  { key: 'stage', label: 'Fase', cls: 'title', val: (r) => r.stage, html: (r) => `<span title="${esc(r.stage)}">${esc(r.stage)}</span>` },
];

function sortRows(rows) {
  const col = COLS.find((c) => c.key === state.sort.key) || COLS[0];
  const dir = state.sort.dir;
  return [...rows].sort((a, b) => {
    let x = col.val(a), y = col.val(b);
    if (x instanceof Date) x = +x; if (y instanceof Date) y = +y;
    const ex = x == null || x === '', ey = y == null || y === '';
    if (ex || ey) return ex && ey ? 0 : ex ? 1 : -1;   // vazios sempre no fim
    const c = (typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'pt-BR')) * dir;
    return c || ((a.limit ? +a.limit : Infinity) - (b.limit ? +b.limit : Infinity));
  });
}

function renderTable(rows) {
  $('count').textContent = `(${rows.length})`;
  $('thead').innerHTML = COLS.map((c) => `<th data-sort="${c.key}" class="${c.num ? 'num' : ''}">${c.label}${state.sort.key === c.key ? ` <span class="arrow">${state.sort.dir > 0 ? '▲' : '▼'}</span>` : ''}</th>`).join('');
  if (!rows.length) { $('tbody').innerHTML = `<tr><td colspan="${COLS.length}" class="muted">Nenhuma homologação encontrada com esses filtros.</td></tr>`; return; }
  $('tbody').innerHTML = sortRows(rows).map((r) => `<tr data-open="${r.id}">${COLS.map((c) =>
    `<td class="${c.num ? 'num' : ''} ${c.cls || ''}">${c.html ? c.html(r) : esc(c.val(r))}</td>`).join('')}</tr>`).join('');
}

// ---------------------------------------------------------------- interação
function openDeal(id) {
  const path = `/crm/deal/details/${id}/`;
  if (!state.demo && typeof BX24 !== 'undefined') BX24.openPath(path);
  else window.open(CFG.PORTAL + path, '_blank');
}

function exportCsv() {
  const rows = sortRows(applyFilters(state.rows));
  const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const head = COLS.map((c) => cell(c.label)).join(';');
  const body = rows.map((r) => COLS.map((c) => {
    let v = c.val(r);
    if (c.key === 'sit') v = SIT[r.sit].label;
    if (v instanceof Date) v = fmtD(v);
    return cell(v);
  }).join(';')).join('\r\n');
  const blob = new Blob(['﻿' + head + '\r\n' + body], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `homologacoes-${isoD(today)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function showTip(e, html) {
  const t = $('tooltip');
  t.innerHTML = html; t.hidden = false;
  const pad = 14, w = t.offsetWidth, h = t.offsetHeight;
  let x = e.clientX + pad, y = e.clientY + pad;
  if (x + w > innerWidth - 8) x = e.clientX - w - pad;
  if (y + h > innerHeight - 8) y = e.clientY - h - pad;
  t.style.left = `${x}px`; t.style.top = `${y}px`;
}
function tipHtml(spec) {
  const [kind, a, b] = spec.split(':');
  if (kind === 'sit') return `<b>${SIT[a].label}</b><div>${b} homologaç${b === '1' ? 'ão' : 'ões'}</div>`;
  const g = $('chartProd').__list?.[+a];
  if (!g) return '';
  return `<b>${esc(g.name)}</b> · ${g.total}` + RES_ORDER.filter((k) => g.by[k])
    .map((k) => `<div class="row"><i style="background:${RES[k].color}"></i>${RES[k].label}: ${g.by[k]}</div>`).join('');
}

function bind() {
  const map = { fDe: 'de', fAte: 'ate', fResp: 'resp', fProd: 'prod', fSit: 'sit', fTipo: 'tipo', fPipe: 'pipe', fBusca: 'busca' };
  Object.entries(map).forEach(([id, k]) => $(id).addEventListener(id === 'fBusca' ? 'input' : 'change', (e) => { state.f[k] = e.target.value; render(); }));
  $('btnLimpar').onclick = () => { Object.keys(state.f).forEach((k) => (state.f[k] = '')); Object.keys(map).forEach((id) => ($(id).value = '')); render(); };
  $('btnReload').onclick = () => load();
  $('btnCsv').onclick = exportCsv;

  document.addEventListener('click', (e) => {
    const sitEl = e.target.closest('[data-sit]');
    if (sitEl) { state.f.sit = state.f.sit === sitEl.dataset.sit ? '' : sitEl.dataset.sit; $('fSit').value = state.f.sit; return render(); }
    const prodEl = e.target.closest('[data-prod]');
    if (prodEl) { state.f.prod = state.f.prod === prodEl.dataset.prod ? '' : prodEl.dataset.prod; $('fProd').value = state.f.prod; return render(); }
    const th = e.target.closest('th[data-sort]');
    if (th) { const k = th.dataset.sort; state.sort = { key: k, dir: state.sort.key === k ? -state.sort.dir : 1 }; return renderTable(applyFilters(state.rows)); }
    const open = e.target.closest('[data-open]');
    if (open) { e.preventDefault(); openDeal(open.dataset.open); }
  });
  document.addEventListener('mousemove', (e) => {
    const el = e.target.closest('[data-tip]');
    if (el) showTip(e, tipHtml(el.dataset.tip)); else $('tooltip').hidden = true;
  });
}

let fitTimer;
function fit() {
  if (state.demo || typeof BX24 === 'undefined') return;
  clearTimeout(fitTimer);
  fitTimer = setTimeout(() => { try { BX24.fitWindow(); } catch (e) { /* fora do Bitrix */ } }, 50);
}

// ---------------------------------------------------------------- início
async function load() {
  $('sub').textContent = 'Carregando dados do CRM…';
  document.querySelector('.error')?.remove();
  try {
    state.rows = state.demo ? loadDemo() : await loadFromBitrix();
    state.loadedAt = new Date();
    buildFilterOptions();
    render();
  } catch (err) {
    console.error(err);
    const box = document.createElement('div');
    box.className = 'error';
    box.textContent = `Não foi possível carregar os dados: ${err.message}`;
    document.querySelector('.filters').before(box);
    $('sub').textContent = 'Erro ao carregar.';
  }
}

function start() {
  bind();
  const inFrame = window.top !== window;
  state.demo = params.has('demo') || !inFrame || typeof BX24 === 'undefined';
  $('demoBanner').hidden = !state.demo;
  $('foot').textContent = `Regras: 1 homologação = 1 negócio com Data de Início preenchida. Próxima do vencimento = até ${CFG.PROXIMO_DIAS} dias da Data Limite. ` +
    'Vencida = passou da Data Limite sem resultado, ou resultado "Sem retorno/Vencida". Os dados respeitam as permissões de quem abriu o painel.';
  if (state.demo) return load();
  BX24.init(() => load());
}

start();
