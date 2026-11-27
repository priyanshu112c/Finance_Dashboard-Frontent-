import { formatCurrency } from './data.js';

let chartId = 0;
const esc = (value) => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
const axisCurrency = (value) => {
  const absolute = Math.abs(value);
  const sign = value < 0 ? '−' : '';
  if (absolute >= 1000) return `${sign}$${Number((absolute / 1000).toFixed(absolute >= 10000 ? 0 : 1))}k`;
  return `${sign}$${Math.round(absolute)}`;
};

function niceMaximum(value) {
  if (value <= 0) return 100;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  return Math.ceil(value / magnitude * 1.1) * magnitude;
}

function emptyChart(message = 'No data for this period') {
  return `<div class="chart-empty"><span class="empty-chart-icon">↗</span><strong>Nothing to chart yet</strong><p>${esc(message)}</p></div>`;
}

export function cashFlowChart(series) {
  if (!series.some((item) => item.income || item.expenses)) return emptyChart('Add a transaction to see your cash flow.');
  const width = 760;
  const height = 280;
  const margin = { top: 20, right: 12, bottom: 36, left: 52 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  const max = niceMaximum(Math.max(...series.flatMap((item) => [item.income, item.expenses])));
  const groupWidth = plotWidth / series.length;
  const barWidth = Math.min(18, groupWidth * 0.24);
  const y = (value) => margin.top + plotHeight - (value / max) * plotHeight;
  const ticks = Array.from({ length: 5 }, (_, index) => (max / 4) * index);

  const grid = ticks.map((tick) => `<g class="chart-grid"><line x1="${margin.left}" y1="${y(tick)}" x2="${width - margin.right}" y2="${y(tick)}"/><text x="${margin.left - 12}" y="${y(tick) + 4}" text-anchor="end">${axisCurrency(tick)}</text></g>`).join('');
  const bars = series.map((item, index) => {
    const center = margin.left + groupWidth * index + groupWidth / 2;
    const incomeHeight = Math.max(item.income ? 3 : 0, margin.top + plotHeight - y(item.income));
    const expenseHeight = Math.max(item.expenses ? 3 : 0, margin.top + plotHeight - y(item.expenses));
    return `<g class="bar-group">
      <rect class="bar-hover" x="${center - groupWidth / 2}" y="${margin.top}" width="${groupWidth}" height="${plotHeight}" rx="8"/>
      <rect class="chart-bar income-bar" x="${center - barWidth - 3}" y="${y(item.income)}" width="${barWidth}" height="${incomeHeight}" rx="${Math.min(5, barWidth / 2)}" data-tooltip="${esc(`${item.longLabel}|Income|${formatCurrency(item.income)}`)}"><title>${esc(item.longLabel)} income: ${esc(formatCurrency(item.income))}</title></rect>
      <rect class="chart-bar expense-bar" x="${center + 3}" y="${y(item.expenses)}" width="${barWidth}" height="${expenseHeight}" rx="${Math.min(5, barWidth / 2)}" data-tooltip="${esc(`${item.longLabel}|Expenses|${formatCurrency(item.expenses)}`)}"><title>${esc(item.longLabel)} expenses: ${esc(formatCurrency(item.expenses))}</title></rect>
      <text class="x-axis-label" x="${center}" y="${height - 10}" text-anchor="middle">${esc(item.label)}</text>
    </g>`;
  }).join('');

  return `<svg class="chart-svg cashflow-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="Monthly income and expense bar chart">${grid}${bars}</svg>`;
}

function lineCoordinates(series, key, width, height, margin, minimum, maximum) {
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  const range = maximum - minimum || 1;
  return series.map((item, index) => ({
    x: margin.left + (series.length === 1 ? plotWidth / 2 : (index / (series.length - 1)) * plotWidth),
    y: margin.top + plotHeight - ((item[key] - minimum) / range) * plotHeight,
    item,
  }));
}

function smoothPath(points) {
  if (!points.length) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  return points.reduce((path, point, index) => {
    if (index === 0) return `M ${point.x} ${point.y}`;
    const previous = points[index - 1];
    const controlX = (previous.x + point.x) / 2;
    return `${path} C ${controlX} ${previous.y}, ${controlX} ${point.y}, ${point.x} ${point.y}`;
  }, '');
}

export function savingsChart(series, compact = false) {
  if (!series.some((item) => item.income || item.expenses)) return emptyChart('Your savings trend will appear here.');
  const width = compact ? 460 : 760;
  const height = compact ? 190 : 270;
  const margin = compact ? { top: 18, right: 14, bottom: 30, left: 14 } : { top: 20, right: 18, bottom: 34, left: 56 };
  const values = series.map((item) => item.savings);
  const maximum = niceMaximum(Math.max(0, ...values));
  const rawMinimum = Math.min(0, ...values);
  const minimum = rawMinimum < 0 ? -niceMaximum(Math.abs(rawMinimum)) : 0;
  const points = lineCoordinates(series, 'savings', width, height, margin, minimum, maximum);
  const path = smoothPath(points);
  const baseline = height - margin.bottom;
  const areaPath = `${path} L ${points.at(-1).x} ${baseline} L ${points[0].x} ${baseline} Z`;
  const id = `savings-gradient-${chartId++}`;
  const tickValues = Array.from({ length: 4 }, (_, index) => minimum + ((maximum - minimum) / 3) * index);
  const grid = !compact ? tickValues.map((tick) => {
    const y = margin.top + (height - margin.top - margin.bottom) - ((tick - minimum) / (maximum - minimum || 1)) * (height - margin.top - margin.bottom);
    return `<g class="chart-grid"><line x1="${margin.left}" y1="${y}" x2="${width - margin.right}" y2="${y}"/><text x="${margin.left - 12}" y="${y + 4}" text-anchor="end">${axisCurrency(tick)}</text></g>`;
  }).join('') : '';
  const labels = points.map((point, index) => {
    if (series.length > 8 && index % 2 !== 0 && index !== series.length - 1) return '';
    return `<text class="x-axis-label" x="${point.x}" y="${height - 8}" text-anchor="middle">${esc(point.item.label)}</text>`;
  }).join('');
  const dots = points.map((point) => `<g class="line-point"><circle class="point-halo" cx="${point.x}" cy="${point.y}" r="10"/><circle class="savings-point" cx="${point.x}" cy="${point.y}" r="4" data-tooltip="${esc(`${point.item.longLabel}|Net savings|${formatCurrency(point.item.savings)}`)}"><title>${esc(point.item.longLabel)} savings: ${esc(formatCurrency(point.item.savings))}</title></circle></g>`).join('');

  return `<svg class="chart-svg savings-chart ${compact ? 'compact-chart' : ''}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Monthly net savings trend">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#4b8068" stop-opacity=".28"/><stop offset="100%" stop-color="#4b8068" stop-opacity="0"/></linearGradient></defs>
    ${grid}<path d="${areaPath}" fill="url(#${id})"/><path class="savings-line" d="${path}"/>${dots}${labels}
  </svg>`;
}

export function comparisonChart(series) {
  if (!series.some((item) => item.income || item.expenses)) return emptyChart('Add income and expenses to compare them.');
  const width = 760;
  const height = 280;
  const margin = { top: 20, right: 18, bottom: 34, left: 56 };
  const maximum = niceMaximum(Math.max(...series.flatMap((item) => [item.income, item.expenses])));
  const incomePoints = lineCoordinates(series, 'income', width, height, margin, 0, maximum);
  const expensePoints = lineCoordinates(series, 'expenses', width, height, margin, 0, maximum);
  const ticks = Array.from({ length: 5 }, (_, index) => (maximum / 4) * index);
  const y = (value) => margin.top + (height - margin.top - margin.bottom) - (value / maximum) * (height - margin.top - margin.bottom);
  const grid = ticks.map((tick) => `<g class="chart-grid"><line x1="${margin.left}" y1="${y(tick)}" x2="${width - margin.right}" y2="${y(tick)}"/><text x="${margin.left - 12}" y="${y(tick) + 4}" text-anchor="end">${axisCurrency(tick)}</text></g>`).join('');
  const labels = incomePoints.map((point, index) => {
    if (series.length > 8 && index % 2 !== 0 && index !== series.length - 1) return '';
    return `<text class="x-axis-label" x="${point.x}" y="${height - 8}" text-anchor="middle">${esc(point.item.label)}</text>`;
  }).join('');
  const points = (coordinates, className, key, label) => coordinates.map((point) => `<circle class="${className}" cx="${point.x}" cy="${point.y}" r="4" data-tooltip="${esc(`${point.item.longLabel}|${label}|${formatCurrency(point.item[key])}`)}"/>`).join('');
  return `<svg class="chart-svg comparison-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="Income versus expenses trend">${grid}<path class="comparison-line income-line" d="${smoothPath(incomePoints)}"/><path class="comparison-line expense-line" d="${smoothPath(expensePoints)}"/>${points(incomePoints, 'income-point', 'income', 'Income')}${points(expensePoints, 'expense-point', 'expenses', 'Expenses')}${labels}</svg>`;
}

export function categoryDonut(breakdown) {
  if (!breakdown.length) return emptyChart('Add an expense to see your category breakdown.');
  const radius = 72;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  const circles = breakdown.map((item) => {
    const length = (item.percentage / 100) * circumference;
    const gap = breakdown.length > 1 ? Math.min(3, length * 0.12) : 0;
    const circle = `<circle class="donut-segment" cx="100" cy="100" r="${radius}" stroke="${esc(item.color)}" stroke-dasharray="${Math.max(0, length - gap)} ${circumference - Math.max(0, length - gap)}" stroke-dashoffset="${-offset}" data-tooltip="${esc(`${item.category}|${formatCurrency(item.amount)}|${item.percentage.toFixed(1)}% of expenses`)}"><title>${esc(item.category)}: ${esc(formatCurrency(item.amount))}</title></circle>`;
    offset += length;
    return circle;
  }).join('');
  return `<svg class="donut-chart" viewBox="0 0 200 200" role="img" aria-label="Expense distribution by category"><g transform="rotate(-90 100 100)">${circles}</g><text class="donut-caption" x="100" y="91" text-anchor="middle">TOTAL SPENT</text><text class="donut-value" x="100" y="117" text-anchor="middle">${esc(formatCurrency(breakdown.reduce((sum, item) => sum + item.amount, 0), true))}</text></svg>`;
}

export function sparkline(values, type = 'positive') {
  const width = 94;
  const height = 38;
  const padding = 3;
  const minimum = Math.min(...values);
  const maximum = Math.max(...values);
  const range = maximum - minimum || 1;
  const points = values.map((value, index) => `${padding + (index / Math.max(1, values.length - 1)) * (width - padding * 2)},${padding + (1 - (value - minimum) / range) * (height - padding * 2)}`).join(' ');
  return `<svg class="sparkline sparkline-${type}" viewBox="0 0 ${width} ${height}" aria-hidden="true"><polyline points="${points}"/></svg>`;
}
