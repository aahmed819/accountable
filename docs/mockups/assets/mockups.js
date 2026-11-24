const stages = [
  { name: 'New', probability: 5 },
  { name: 'Qualified', probability: 15 },
  { name: 'Proposal', probability: 35 },
  { name: 'Negotiation', probability: 75 },
  { name: 'Won', probability: 100 },
  { name: 'Lost', probability: 0 },
];

const contacts = {
  mina: { name: 'Mina Patel', organization: 'Juniper Market', role: 'Retail operations lead' },
  ellis: { name: 'Ellis Morgan', organization: 'Alder Freight', role: 'Fleet manager' },
  samira: { name: 'Samira Khan', organization: 'Silver Fern Foods', role: 'Wholesale lead' },
  theo: { name: 'Theo Bennett', organization: 'Northline Events', role: 'Event producer' },
  ava: { name: 'Ava Chen', organization: 'Fieldwork Studio', role: 'Studio director' },
};

const today = '2026-11-24';
const sampleDeals = [
  ['winter', 'Winter market signage', 'Juniper Market', 0, 8200, '2026-12-16'],
  ['fleet', 'Fleet decals', 'Alder Freight', 0, 6400, '2026-12-11'],
  ['reception', 'Reception refresh', 'Wellshore Dental', 0, 3600, '2027-01-12'],
  ['wholesale', 'Wholesale launch kits', 'Silver Fern Foods', 1, 18500, '2026-12-09', [1]],
  ['wayfinding', 'Depot wayfinding', 'Alder Freight', 1, 12000, '2026-12-18'],
  ['retail', 'Retail display rollout', 'Juniper Market', 2, 28000, '2026-11-19'],
  ['workspace', 'Workspace signage', 'Fieldwork Studio', 2, 12400, '2026-12-04', [2]],
  ['refresh', 'Brand refresh', 'Copper & Clay', 2, 9700, '2026-12-10', [1, 2]],
  ['expo', 'Spring expo booth', 'Northline Events', 3, 24000, '2026-11-21'],
  ['clinic', 'Clinic opening kits', 'Wellshore Dental', 3, 16800, '2026-11-30'],
  ['flagship', 'Flagship wayfinding', 'Juniper Market', 4, 32000, '2026-11-18'],
  ['trade', 'Trade show kit', 'Northline Events', 4, 18400, '2026-11-05'],
  ['window', 'Seasonal window kit', 'Juniper Market', 4, 30600, '2026-10-21'],
  ['depot', 'Depot signs', 'Alder Freight', 4, 19200, '2026-09-25'],
  ['samples', 'Packaging samples', 'Silver Fern Foods', 4, 23000, '2026-09-09'],
  ['cafe', 'Café launch pack', 'Copper & Clay', 4, 8200, '2026-07-22'],
  ['popup', 'Pop-up kit', 'Fieldwork Studio', 4, 24800, '2026-07-10'],
  ['lobby', 'Lobby refresh', 'Wellshore Dental', 4, 14800, '2026-06-17'],
  ['kiosk', 'Regional kiosk pilot', 'Juniper Market', 5, 11200, '2026-11-13', [0, 1, 2, 5]],
  ['tasting', 'Tasting room graphics', 'Copper & Clay', 5, 7600, '2026-10-16', [0, 1, 5]],
];

let deals = sampleDeals.map(([id, name, organization, stage, value, close, reached]) => ({
  id, name, organization, stage, close, value: value * 100,
  expectedClose: close,
  probability: stages[stage].probability,
  reached: reached ?? stages.slice(0, stage + 1).map((_, index) => index),
}));

const activities = [
  { id: 'f1', kind: 'Email', text: 'Confirm final display quantities', type: 'deal', record: 'retail', at: '2026-11-17T15:20', due: '2026-11-18' },
  { id: 'f2', kind: 'Call', text: 'Review revised floor plan', type: 'deal', record: 'expo', at: '2026-11-19T11:00', due: '2026-11-20' },
  { id: 'f3', kind: 'Note', text: 'Send sample pack pricing', type: 'contact', record: 'samira', at: '2026-11-21T15:00', due: '2026-11-23' },
  { id: 'f4', kind: 'Call', text: 'Confirm depot installation dates', type: 'contact', record: 'ellis', at: '2026-11-23T11:10', due: '2026-11-24' },
  { id: 'f5', kind: 'Email', text: 'Send final colour swatches', type: 'deal', record: 'workspace', at: '2026-11-23T09:40', due: '2026-11-26' },
  { id: 'f6', kind: 'Call', text: 'Check approval for signage', type: 'deal', record: 'winter', at: '2026-11-22T10:15', due: '2026-12-01' },
  { kind: 'Stage change', text: 'Moved from Qualified to Proposal', type: 'deal', record: 'refresh', at: '2026-11-24T10:42' },
  { kind: 'Call', text: 'Confirmed first print run', type: 'contact', record: 'mina', at: '2026-11-24T09:30' },
  { kind: 'Note', text: 'Logged the revised install dates', type: 'deal', record: 'wayfinding', at: '2026-11-24T08:54' },
  { kind: 'Email', text: 'Shared booth artwork for approval', type: 'deal', record: 'expo', at: '2026-11-23T15:18' },
  { kind: 'Stage change', text: 'Moved from Proposal to Negotiation', type: 'deal', record: 'clinic', at: '2026-11-23T14:05' },
  { kind: 'Stage change', text: 'Moved from Negotiation to Won', type: 'deal', record: 'flagship', at: '2026-11-18T16:12' },
];

const workspace = document.querySelector('#workspace');
const dialog = document.querySelector('#preview');
const concept = document.body.dataset.concept;
const currency = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const monthFormat = new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'UTC' });
const longDateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const icons = {
  dashboard: 'grid', organizations: 'building', contacts: 'person', deals: 'tag', pipeline: 'board',
  arrow: 'arrow', calendar: 'calendar', plus: 'plus', check: 'check', close: 'close',
  grip: 'grip', warning: 'warning', note: 'note', call: 'call', email: 'email',
};

const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]));

const isoDate = value => new Date(`${value.slice(0, 10)}T12:00:00Z`);
const money = cents => `USD ${currency.format(cents / 100)}`;
const shortMoney = cents => `USD ${new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(cents / 100000)}k`;
const dateLabel = date => dateFormat.format(isoDate(date));
const fullDate = date => longDateFormat.format(isoDate(date));
const icon = name => `<span class="icon icon-${icons[name]}" aria-hidden="true"></span>`;
const open = deal => deal.stage < 4;
const late = deal => open(deal) && deal.close < today;
const weighted = deal => Math.round(deal.value * deal.probability / 100);
const sum = (list, read) => list.reduce((total, item) => total + read(item), 0);
const totalValue = list => sum(list.filter(open), deal => deal.value);
const totalExpected = list => sum(list.filter(open), weighted);
const getRecord = (type, id) => type === 'deal' ? deals.find(deal => deal.id === id) : contacts[id];
const dateTime = activity => `${dateLabel(activity.at)}, ${activity.at.slice(11, 16)}`;
const activityIcon = kind => ({ Email: 'email', Call: 'call', Note: 'note', 'Stage change': 'pipeline' })[kind];

function recordLink(type, id, text, page = 'dashboard', className = 'record-link') {
  return `<a class="${className}" href="#${page}/${type}/${id}">${escapeHtml(text)}</a>`;
}

function stageStyle(stage) {
  return `stage-${stage}`;
}

function monthsWon() {
  const date = isoDate(today);
  return Array.from({ length: 6 }, (_, index) => {
    const month = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + index - 5, 1));
    const key = month.toISOString().slice(0, 7);
    const wins = deals.filter(deal => deal.stage === 4 && deal.close.slice(0, 7) === key);
    return { label: monthFormat.format(month), count: wins.length, revenue: sum(wins, deal => deal.value) };
  });
}

function nav(page) {
  const items = [
    ['dashboard', 'Dashboard'], ['organizations', 'Organizations'], ['contacts', 'Contacts'],
    ['deals', 'Deals'], ['pipeline', 'Pipeline'],
  ];
  return `<aside class="sidebar">
    <a class="brand" href="#dashboard" aria-label="Accountable dashboard"><span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span><span>Accountable</span></a>
    <nav aria-label="Main navigation">${items.map(([key, label]) => {
      const content = `${icon(key)}<span>${label}</span>`;
      if (key === 'dashboard' || key === 'pipeline') {
        return `<a class="nav-item" href="#${key}" aria-label="${label}"${key === page ? ' aria-current="page"' : ''}>${content}</a>`;
      }
      return `<span class="nav-item" aria-disabled="true" title="${label}">${content}</span>`;
    }).join('')}</nav>
    <div class="sidebar-footer"><span class="local-indicator" aria-hidden="true"></span>Local workspace</div>
  </aside>`;
}

function pageHeader(title, action = '') {
  return `<header class="page-header"><h1>${title}</h1>${action || `<time class="page-date" datetime="${today}">${icon('calendar')}${fullDate(today)}</time>`}</header>`;
}

function portfolioMetrics() {
  const openDeals = deals.filter(open);
  const segments = stages.slice(0, 4).map(({ name }, index) => {
    const items = deals.filter(deal => deal.stage === index);
    const value = totalValue(items);
    return { name, count: items.length, value, index };
  });
  const stageMix = concept === 'stage-view' ? `<div class="stage-mix" aria-label="Open deals by stage">${segments.map(stage =>
    `<a href="#pipeline" class="mix-segment ${stageStyle(stage.index)}"><span class="mix-name"><i class="stage-dot"></i>${stage.name}<b>${stage.count}</b></span><span class="mix-value">${money(stage.value)}</span></a>`,
  ).join('')}</div>` : '';

  return `<section class="portfolio ${stageMix ? 'has-mix' : ''}" aria-label="Pipeline totals">
    <div class="portfolio-content">
      <div class="metric metric-primary"><h2>Open pipeline</h2><strong>${money(totalValue(deals))}</strong><span>${openDeals.length} open deals</span></div>
      <div class="metric metric-secondary"><h2>Expected revenue</h2><strong>${money(totalExpected(deals))}</strong><span>Weighted by close probability</span></div>
      <a class="button portfolio-link" href="#pipeline">View pipeline ${icon('arrow')}</a>
    </div>${stageMix}
  </section>`;
}

function followupPanel(isOverdue) {
  const items = activities.filter(item => item.due && !item.done && (item.due < today) === isOverdue)
    .sort((a, b) => a.due.localeCompare(b.due));
  const title = isOverdue ? 'Overdue follow-ups' : 'Upcoming follow-ups';
  return `<section class="panel followups ${isOverdue ? 'overdue' : 'upcoming'}" aria-label="${title}">
    <div class="panel-heading"><h2>${title}</h2><span class="count ${isOverdue && items.length ? 'alert' : ''}">${items.length}</span></div>
    ${items.length ? `<ul class="rows followup-rows">${items.map(item => {
      const record = getRecord(item.type, item.record);
      return `<li class="followup-row"><button type="button" class="task-check" data-done="${item.id}" aria-label="Mark ${escapeHtml(item.text)} done" title="Mark done">${icon('check')}</button>
        <div class="row-text"><p>${escapeHtml(item.text)}</p>${recordLink(item.type, item.record, record.name)}</div>
        <time class="date-label ${isOverdue ? 'late-text' : item.due === today ? 'today' : ''}" datetime="${item.due}">${item.due === today ? 'Today' : dateLabel(item.due)}</time>
      </li>`;
    }).join('')}</ul>` : `<p class="empty">No ${isOverdue ? 'overdue' : 'upcoming'} follow-ups.</p>`}
  </section>`;
}

function latePanel() {
  const items = deals.filter(late).sort((a, b) => a.close.localeCompare(b.close));
  return `<section class="panel late-deals" aria-label="Late open deals">
    <div class="panel-heading"><h2>Late open deals</h2><span class="count ${items.length ? 'alert' : ''}">${items.length}</span></div>
    ${items.length ? `<ul class="rows late-rows">${items.map(deal => `<li class="late-row">
      <span class="row-symbol late-symbol">${icon('warning')}</span>
      <div class="row-text">${recordLink('deal', deal.id, deal.name, 'dashboard', 'record-title')}<span>${escapeHtml(deal.organization)}</span></div>
      <span class="row-stage ${stageStyle(deal.stage)}"><i class="stage-dot"></i>${stages[deal.stage].name}</span>
      <div class="row-amount"><strong>${money(deal.value)}</strong><time class="date-label late-text" datetime="${deal.close}">${dateLabel(deal.close)}</time></div>
    </li>`).join('')}</ul>` : '<p class="empty">No late open deals.</p>'}
  </section>`;
}

function recentPanel() {
  const recent = [...activities].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 10);
  return `<section class="panel recent" aria-label="Recent activity">
    <div class="panel-heading"><h2>Recent activity</h2></div>
    <ul class="rows activity-rows">${recent.map(activity => {
      const record = getRecord(activity.type, activity.record);
      return `<li class="activity-row"><span class="row-symbol activity-symbol" title="${activity.kind}">${icon(activityIcon(activity.kind))}</span>
        <div class="row-text"><p>${escapeHtml(activity.text)}</p>${recordLink(activity.type, activity.record, record.name)}</div>
        <time class="date-label" datetime="${activity.at}">${dateTime(activity)}</time>
      </li>`;
    }).join('')}</ul>
  </section>`;
}

function revenueChart(months) {
  const current = months.at(-1);
  return `<section class="panel chart-panel revenue-chart" aria-label="Revenue won">
    <div class="panel-heading"><h2>Revenue won</h2><span>Last 6 months</span></div>
    <div class="chart-metric"><strong>${money(current.revenue)}</strong><span>in ${current.label}</span></div>
    <figure class="line-figure"><canvas id="revenue-line" aria-label="Revenue won by close month" aria-describedby="revenue-summary" role="img"></canvas>
    <figcaption id="revenue-summary" class="visually-hidden">${months.map(month => `${month.label} ${money(month.revenue)}`).join(', ')}.</figcaption></figure>
  </section>`;
}

function winsChart(months) {
  const max = Math.max(3, ...months.map(month => month.count));
  return `<section class="panel chart-panel wins-chart" aria-label="Deals won">
    <div class="panel-heading"><h2>Deals won</h2><span>Last 6 months</span></div>
    <div class="chart-metric"><strong>${sum(months, month => month.count)}</strong><span>deals closed</span></div>
    <figure class="bars-figure" aria-label="Number of won deals by close month">
      <div class="column-chart">${months.map(month => `<div class="chart-column" style="--bar-height:${month.count / max * 100}%"><div class="column-track"><div class="chart-bar"${month.count ? '' : ' data-zero'}><span>${month.count}</span></div></div><span class="axis-label">${month.label}</span></div>`).join('')}</div>
    </figure>
  </section>`;
}

function funnelChart() {
  const values = stages.slice(0, 5).map((stage, index) => ({
    ...stage, value: sum(deals.filter(deal => deal.reached.includes(index)), deal => deal.value),
  }));
  const max = Math.max(1, ...values.map(stage => stage.value));
  return `<section class="panel chart-panel funnel-chart" aria-label="Sales funnel">
    <div class="panel-heading"><h2>Sales funnel</h2></div>
    <p class="chart-note">Value of deals that entered each stage${concept === 'stage-view' ? '. Deals can start at any stage.' : ''}</p>
    <ol class="funnel-rows">${values.map((stage, index) => `<li class="funnel-row ${stageStyle(index)}">
      <span class="funnel-label">${stage.name}</span><div class="funnel-track" aria-hidden="true"><div style="--funnel-width:${stage.value / max * 100}%"></div></div><strong>${money(stage.value)}</strong>
    </li>`).join('')}</ol>
  </section>`;
}

function dashboard() {
  const months = monthsWon();
  return `${pageHeader('Dashboard')}${portfolioMetrics()}
    <div class="priority-grid">${followupPanel(true)}${latePanel()}</div>
    <div class="dashboard-content">
      ${revenueChart(months)}${winsChart(months)}${funnelChart()}${followupPanel(false)}${recentPanel()}
    </div>`;
}

function dealCard(deal) {
  return `<article class="deal-card${late(deal) ? ' is-late' : ''}" draggable="true" data-deal="${deal.id}">
    <div class="deal-card-title">${recordLink('deal', deal.id, deal.name, 'pipeline', 'record-title')}<button type="button" class="move-card" data-move="${deal.id}" aria-label="Move ${escapeHtml(deal.name)}" title="Move deal">${icon('grip')}</button></div>
    <p class="deal-organization">${escapeHtml(deal.organization)}</p>
    <div class="deal-value"><strong>${money(deal.value)}</strong><span aria-label="${deal.probability} percent probability">${deal.probability}%</span></div>
    <div class="deal-dates"><time datetime="${deal.close}">${icon('calendar')}${dateLabel(deal.close)}</time>${late(deal) ? '<span class="late-badge">Late</span>' : ''}</div>
  </article>`;
}

function columns() {
  return stages.map(({ name }, index) => {
    const items = deals.filter(deal => deal.stage === index);
    return `<section class="board-lane ${stageStyle(index)} ${index >= 4 ? 'closed-lane' : ''}" aria-label="${name} stage">
      <header class="lane-head">
        <div class="lane-heading"><h2><i class="stage-dot"></i>${name}</h2><span class="count">${items.length}</span></div>
        <dl class="lane-totals"><div><dt>Open value</dt><dd>${money(totalValue(items))}</dd></div><div><dt>Expected</dt><dd>${money(totalExpected(items))}</dd></div></dl>
      </header>
      <div class="lane-cards" data-stage="${index}">${items.map(dealCard).join('')}${items.length ? '' : '<p class="empty">No deals</p>'}</div>
      <button class="add-lane" data-add="${index}" type="button" aria-label="Add deal in ${name}">${icon('plus')} Add deal</button>
    </section>`;
  });
}

function pipeline() {
  const lanes = columns();
  const board = concept === 'stage-view'
    ? `<div class="stage-group open-group"><h2>Open stages</h2><div>${lanes.slice(0, 4).join('')}</div></div><div class="stage-group closed-group"><h2>Closed stages</h2><div>${lanes.slice(4).join('')}</div></div>`
    : lanes.join('');
  return `${pageHeader('Pipeline', `<button class="button primary-button" type="button" data-add="0">${icon('plus')} Add deal</button>`)}
    <section class="board-summary" aria-label="Board totals"><div class="summary-metric"><h2>Open pipeline</h2><strong>${money(totalValue(deals))}</strong></div><div class="summary-metric"><h2>Expected revenue</h2><strong>${money(totalExpected(deals))}</strong></div><div class="board-open-count"><span class="local-indicator"></span>${deals.filter(open).length} open deals</div></section>
    <div class="board-scroll" tabindex="0" aria-label="Pipeline board"><div class="stage-board">${board}</div></div>`;
}

function drawRevenue() {
  const canvas = document.querySelector('#revenue-line');
  if (!canvas) return;

  const months = monthsWon();
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const ratio = window.devicePixelRatio || 1;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  const ctx = canvas.getContext('2d');
  ctx.scale(ratio, ratio);

  const maximum = Math.ceil(Math.max(1000000, ...months.map(month => month.revenue)) / 3000000) * 3000000;
  const bounds = { left: 67, right: width - 15, top: 20, bottom: height - 28 };
  const x = index => bounds.left + (bounds.right - bounds.left) * index / (months.length - 1);
  const y = value => bounds.bottom - (bounds.bottom - bounds.top) * value / maximum;

  ctx.font = '10px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (let index = 0; index <= 3; index++) {
    const value = maximum * index / 3;
    const level = y(value);
    ctx.fillStyle = '#4b666e';
    ctx.fillText(value ? shortMoney(value) : 'USD 0', 0, level);
    ctx.strokeStyle = '#dfe8e9';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(bounds.left, level);
    ctx.lineTo(bounds.right, level);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.fillStyle = '#4b666e';
  ctx.textAlign = 'center';
  months.forEach((month, index) => ctx.fillText(month.label, x(index), height - 8));

  ctx.beginPath();
  ctx.moveTo(x(0), bounds.bottom);
  months.forEach((month, index) => ctx.lineTo(x(index), y(month.revenue)));
  ctx.lineTo(x(months.length - 1), bounds.bottom);
  ctx.closePath();
  ctx.fillStyle = '#dff8ee';
  ctx.fill();

  ctx.beginPath();
  months.forEach((month, index) => {
    if (index === 0) ctx.moveTo(x(index), y(month.revenue));
    else ctx.lineTo(x(index), y(month.revenue));
  });
  ctx.strokeStyle = '#087e67';
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.stroke();

  months.forEach((month, index) => {
    ctx.beginPath();
    ctx.arc(x(index), y(month.revenue), index === months.length - 1 ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fillStyle = index === months.length - 1 ? '#06d6a0' : '#fff';
    ctx.fill();
    ctx.stroke();
  });
}

function render() {
  const [route, type, id] = location.hash.slice(1).split('/');
  const page = route === 'pipeline' ? 'pipeline' : 'dashboard';
  const main = document.querySelector('main');
  if (!main || main.dataset.page !== page) {
    workspace.innerHTML = `${nav(page)}<main id="main" data-page="${page}"></main>`;
  }
  document.querySelector('main').innerHTML = page === 'pipeline' ? pipeline() : dashboard();
  document.title = `Accountable · ${page === 'pipeline' ? 'Pipeline' : 'Dashboard'}`;
  drawRevenue();
  if ((type === 'deal' || type === 'contact') && getRecord(type, id)) openRecord(type, id);
  else if (dialog.open) dialog.close();
}

function showDialog(title, content) {
  dialog.innerHTML = `<header class="dialog-header"><h2 id="preview-title">${escapeHtml(title)}</h2><button type="button" class="icon-button" data-close aria-label="Close">${icon('close')}</button></header>${content}`;
  if (!dialog.open) dialog.showModal();
}

function openRecord(type, id) {
  const record = getRecord(type, id);
  const history = activities.filter(activity => activity.type === type && activity.record === id)
    .sort((a, b) => b.at.localeCompare(a.at));
  const details = type === 'deal'
    ? `<dl class="record-details"><div><dt>Stage</dt><dd>${stages[record.stage].name}</dd></div><div><dt>Value</dt><dd>${money(record.value)}</dd></div><div><dt>Probability</dt><dd>${record.probability}%</dd></div><div><dt>Close date</dt><dd>${fullDate(record.close)}</dd></div></dl>`
    : `<p>${escapeHtml(record.role)}</p>`;
  showDialog(record.name, `<p class="dialog-context">${escapeHtml(record.organization)}</p>${details}<h3>Timeline</h3>${history.length ? `<ul class="rows dialog-history">${history.map(item => `<li><span>${escapeHtml(item.text)}</span><small>${item.kind} · ${dateTime(item)}${item.done ? ' · Follow-up done' : ''}</small></li>`).join('')}</ul>` : '<p class="empty">No activity yet.</p>'}`);
}

function openAdd(stage) {
  showDialog('Add deal', `<form id="add-form" class="mock-form">
    <label>Deal name<input name="name" required maxlength="65" autofocus></label>
    <label>Organization<input name="organization" required maxlength="65"></label>
    <div class="form-row"><label>Value (USD)<input name="value" type="number" min="0" max="1000000000" step="0.01" required></label><label>Expected close date<input name="close" type="date" value="${today}" required></label></div>
    <div class="form-field"><label for="add-stage">Stage</label><select id="add-stage" name="stage">${options(stage)}</select></div>
    <button class="button primary-button" type="submit">Add deal</button>
  </form>`);
}

function options(current) {
  return stages.map(({ name }, stage) => `<option value="${stage}"${stage === current ? ' selected' : ''}>${name}</option>`).join('');
}

function positionOptions(stage, id) {
  return `<option value="">End of column</option>${deals.filter(deal => deal.stage === stage && deal.id !== id).map(deal => `<option value="${deal.id}">Before ${escapeHtml(deal.name)}</option>`).join('')}`;
}

function openMove(id) {
  const deal = getRecord('deal', id);
  showDialog('Move deal', `<p class="dialog-context">${escapeHtml(deal.name)}</p><form id="move-form" class="mock-form" data-id="${id}">
    <div class="form-field"><label for="move-stage">Stage</label><select id="move-stage" name="stage" autofocus>${options(deal.stage)}</select></div>
    <div class="form-field"><label for="move-position">Position</label><select id="move-position" name="position">${positionOptions(deal.stage, id)}</select></div>
    <button class="button primary-button" type="submit">Move deal</button>
  </form>`);
}

function moveDeal(id, stage, before) {
  const deal = getRecord('deal', id);
  if (!deal || before === id) return;

  const previousStage = deal.stage;
  if (previousStage !== stage) {
    deal.stage = stage;
    deal.probability = stages[stage].probability;
    deal.close = open(deal) ? deal.expectedClose : today;
    if (!deal.reached.includes(stage)) deal.reached.push(stage);
    activities.push({ kind: 'Stage change', text: `Moved from ${stages[previousStage].name} to ${stages[stage].name}`, type: 'deal', record: id, at: `${today}T11:45` });
  }
  deals = deals.filter(item => item.id !== id);
  const index = deals.findIndex(item => item.id === before);
  deals.splice(index < 0 ? deals.length : index, 0, deal);
  render();
  document.querySelector(`[data-move="${id}"]`)?.focus({ preventScroll: true });
}

workspace.addEventListener('click', event => {
  const action = event.target.closest('button');
  if (!action) return;
  if ('add' in action.dataset) openAdd(Number(action.dataset.add));
  if ('move' in action.dataset) openMove(action.dataset.move);
  if ('done' in action.dataset) {
    activities.find(item => item.id === action.dataset.done).done = true;
    render();
  }
});

dialog.addEventListener('click', event => {
  if (event.target.closest('[data-close]')) dialog.close();
});

dialog.addEventListener('change', event => {
  const form = event.target.form;
  if (form?.id === 'move-form' && event.target.name === 'stage') {
    form.elements.position.innerHTML = positionOptions(Number(event.target.value), form.dataset.id);
  }
});

dialog.addEventListener('submit', event => {
  const form = event.target;
  event.preventDefault();
  const fields = new FormData(form);
  const stage = Number(fields.get('stage'));
  if (form.id === 'move-form') {
    dialog.close();
    moveDeal(form.dataset.id, stage, fields.get('position'));
    return;
  }
  const name = fields.get('name').trim();
  const organization = fields.get('organization').trim();
  if (!name || !organization) return;
  const expectedClose = fields.get('close');
  deals.push({ id: `deal-${Date.now()}`, name, organization, stage, value: Math.round(Number(fields.get('value')) * 100),
    close: stage < 4 ? expectedClose : today, expectedClose, probability: stages[stage].probability, reached: [stage] });
  dialog.close();
  render();
});

dialog.addEventListener('close', () => {
  const [page, recordType] = location.hash.slice(1).split('/');
  if (recordType) history.replaceState(null, '', `#${page}`);
});

let draggedId = '';
workspace.addEventListener('dragstart', event => {
  const card = event.target.closest('[data-deal]');
  if (!card) return;
  draggedId = card.dataset.deal;
  event.dataTransfer.setData('text/plain', draggedId);
  event.dataTransfer.effectAllowed = 'move';
  card.classList.add('dragging');
});

function clearDropFeedback() {
  workspace.querySelectorAll('.drop-before, .drop-after, .drop-lane').forEach(element => {
    element.classList.remove('drop-before', 'drop-after', 'drop-lane');
  });
}

workspace.addEventListener('dragover', event => {
  const lane = event.target.closest('[data-stage]');
  if (!lane || !draggedId) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = 'move';
  clearDropFeedback();
  const card = event.target.closest('[data-deal]');
  if (card) {
    const bounds = card.getBoundingClientRect();
    card.classList.add(event.clientY < bounds.top + bounds.height / 2 ? 'drop-before' : 'drop-after');
  } else lane.classList.add('drop-lane');
});

workspace.addEventListener('drop', event => {
  const lane = event.target.closest('[data-stage]');
  if (!lane || !draggedId) return;
  event.preventDefault();
  const card = event.target.closest('[data-deal]');
  const before = card?.classList.contains('drop-after') ? card.nextElementSibling : card;
  const id = draggedId;
  draggedId = '';
  clearDropFeedback();
  moveDeal(id, Number(lane.dataset.stage), before?.dataset.deal);
});

workspace.addEventListener('dragend', () => {
  draggedId = '';
  clearDropFeedback();
  workspace.querySelector('.dragging')?.classList.remove('dragging');
});

window.addEventListener('hashchange', render);
window.addEventListener('resize', drawRevenue);
document.fonts.ready.then(drawRevenue);
render();
