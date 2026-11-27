import {
  FinanceStore,
  getPeriodRange,
  getMetrics,
  getMonthlySeries,
  getCategoryBreakdown,
  getBudgetSummaries,
  filterTransactions,
  transactionsToCsv,
  CATEGORY_META,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  monthKey,
  formatDate,
  formatCurrency,
} from './data.js';

import {
  cashFlowChart,
  savingsChart,
  comparisonChart,
  categoryDonut,
  sparkline,
} from './charts.js';

// -----------------------------------------------------------------------------
// Utilities & Icons
// -----------------------------------------------------------------------------

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-region');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<span>${escapeHtml(message)}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    setTimeout(() => toast.remove(), 300);
  }, 3200);
}

// -----------------------------------------------------------------------------
// Application State
// -----------------------------------------------------------------------------

const store = new FinanceStore();
let currentView = 'overview';

const uiState = {
  overviewPeriod: 'this-month',
  budgetMonth: monthKey(new Date()),
  txSearch: '',
  txType: 'all',
  txCategory: 'all',
  txPayment: 'all',
  txPage: 1,
  txPageSize: 8,
};

// -----------------------------------------------------------------------------
// View Renderers
// -----------------------------------------------------------------------------

function renderSidebarGoal(state) {
  const container = document.getElementById('sidebar-goal-container');
  if (!container) return;

  const now = new Date();
  const metrics = getMetrics(state.transactions, state.settings.startingBalance, 'this-month', {}, now);
  const currentSavings = Math.max(0, metrics.savings);
  const goal = state.settings.savingsGoal || 2500;
  const pct = Math.min(100, Math.round((currentSavings / goal) * 100));

  container.innerHTML = `
    <div class="savings-widget card" style="background: rgba(255, 255, 255, 0.05); border-color: rgba(255, 255, 255, 0.1); color: #fff;">
      <div class="goal-header">
        <span class="goal-title">Monthly Goal</span>
        <span class="goal-values" style="color: var(--accent-highlight);">${pct}%</span>
      </div>
      <div class="progress-container" style="background: rgba(255, 255, 255, 0.1);">
        <div class="progress-bar" style="width: ${pct}%; background: var(--accent-highlight);"></div>
      </div>
      <div class="goal-footer" style="color: rgba(255, 255, 255, 0.6); display: flex; justify-content: space-between;">
        <span>${formatCurrency(currentSavings, true)} saved</span>
        <span>Goal: ${formatCurrency(goal, true)}</span>
      </div>
    </div>
  `;
}

function renderOverview(state) {
  const now = new Date();
  const metrics = getMetrics(state.transactions, state.settings.startingBalance, uiState.overviewPeriod, {}, now);
  const series = getMonthlySeries(state.transactions, 6, now);
  const breakdown = getCategoryBreakdown(metrics.current);

  // Sparkline data
  const incomeSpark = series.map((s) => s.income);
  const expenseSpark = series.map((s) => s.expenses);

  // Recent 5 transactions
  const recentTx = [...state.transactions]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);

  const balanceTrend = metrics.changes.balance;
  const incomeTrend = metrics.changes.income;
  const expenseTrend = metrics.changes.expenses;
  const savingsTrend = metrics.changes.savings;

  return `
    <div class="overview-header">
      <div class="overview-title">
        <h1>Welcome Back, ${escapeHtml(state.settings.name.split(' ')[0])}</h1>
        <p>Here is your current financial standing and recent cash flow.</p>
      </div>
      <div class="overview-actions">
        <select class="select-input" id="overview-period-select" data-action="change-period">
          <option value="this-month" ${uiState.overviewPeriod === 'this-month' ? 'selected' : ''}>This Month</option>
          <option value="last-month" ${uiState.overviewPeriod === 'last-month' ? 'selected' : ''}>Last Month</option>
          <option value="last-3-months" ${uiState.overviewPeriod === 'last-3-months' ? 'selected' : ''}>Last 3 Months</option>
          <option value="this-year" ${uiState.overviewPeriod === 'this-year' ? 'selected' : ''}>This Year</option>
          <option value="all-time" ${uiState.overviewPeriod === 'all-time' ? 'selected' : ''}>All Time</option>
        </select>
        <button class="button primary" data-action="open-add-tx">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12h14"/></svg>
          Add Transaction
        </button>
      </div>
    </div>

    <!-- Overview Metrics Cards -->
    <div class="overview-cards">
      <!-- Total Balance -->
      <div class="card metric-card dark">
        <div class="metric-top">
          <div class="metric-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/></svg>
          </div>
          <span class="metric-trend ${balanceTrend >= 0 ? 'trend-up' : 'trend-down'}">
            ${balanceTrend >= 0 ? '+' : ''}${balanceTrend.toFixed(1)}%
          </span>
        </div>
        <div>
          <div class="metric-value">${formatCurrency(metrics.balance)}</div>
          <div class="text-muted" style="margin-top: 4px; font-weight: 500;">Total Balance</div>
        </div>
        <div class="metric-sparkline">${sparkline(incomeSpark, 'positive')}</div>
      </div>

      <!-- Income -->
      <div class="card metric-card">
        <div class="metric-top">
          <div class="metric-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m3 16 7-7 4 4 7-7"/><path d="M14 6h7v7"/></svg>
          </div>
          <span class="metric-trend ${incomeTrend >= 0 ? 'trend-up' : 'trend-down'}">
            ${incomeTrend >= 0 ? '+' : ''}${incomeTrend.toFixed(1)}%
          </span>
        </div>
        <div>
          <div class="metric-value" style="color: var(--status-positive);">${formatCurrency(metrics.income)}</div>
          <div class="text-muted" style="margin-top: 4px; font-weight: 500;">Total Income</div>
        </div>
      </div>

      <!-- Expenses -->
      <div class="card metric-card">
        <div class="metric-top">
          <div class="metric-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m3 8 7 7 4-4 7 7"/><path d="M21 12v6h-6"/></svg>
          </div>
          <span class="metric-trend ${expenseTrend <= 0 ? 'trend-up' : 'trend-down'}">
            ${expenseTrend >= 0 ? '+' : ''}${expenseTrend.toFixed(1)}%
          </span>
        </div>
        <div>
          <div class="metric-value" style="color: var(--status-negative);">${formatCurrency(metrics.expenses)}</div>
          <div class="text-muted" style="margin-top: 4px; font-weight: 500;">Total Expenses</div>
        </div>
      </div>

      <!-- Savings -->
      <div class="card metric-card">
        <div class="metric-top">
          <div class="metric-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 5c-1.5 0-2.8 1.4-3 2-3.5-1.5-11-.3-11 5 0 1.8 0 3 2 4.5V20h4v-2h3v2h4v-4c1-.5 1.7-1 2-1.8.3-.7.5-1.5.5-2.2 0-2.7-1.3-4.5-2.5-5z"/></svg>
          </div>
          <span class="metric-trend ${savingsTrend >= 0 ? 'trend-up' : 'trend-down'}">
            ${savingsTrend >= 0 ? '+' : ''}${savingsTrend.toFixed(1)}%
          </span>
        </div>
        <div>
          <div class="metric-value" style="color: var(--accent-secondary);">${formatCurrency(metrics.savings)}</div>
          <div class="text-muted" style="margin-top: 4px; font-weight: 500;">Net Savings (${metrics.savingsRate.toFixed(0)}%)</div>
        </div>
      </div>
    </div>

    <!-- Charts Section -->
    <div class="dashboard-grid">
      <!-- Cash Flow -->
      <div class="card chart-card">
        <div class="chart-header">
          <div>
            <h3>Monthly Cash Flow</h3>
            <p style="font-size: 0.85rem; color: var(--text-muted); margin-top: 2px;">Comparison of income vs expenses</p>
          </div>
        </div>
        <div class="chart-container">
          ${cashFlowChart(series)}
        </div>
      </div>

      <!-- Expense Category Donut -->
      <div class="card chart-card">
        <div class="chart-header">
          <div>
            <h3>Expense Breakdown</h3>
            <p style="font-size: 0.85rem; color: var(--text-muted); margin-top: 2px;">Distribution across categories</p>
          </div>
        </div>
        <div class="chart-container" style="display: flex; align-items: center; justify-content: center;">
          ${categoryDonut(breakdown)}
        </div>
      </div>
    </div>

    <!-- Bottom Row: Recent Transactions -->
    <div class="card recent-activity" style="margin-top: 32px;">
      <div class="chart-header">
        <div>
          <h3>Recent Transactions</h3>
          <p style="font-size: 0.85rem; color: var(--text-muted); margin-top: 2px;">Latest financial records</p>
        </div>
        <button class="button secondary small" data-action="nav-transactions">View All Transactions</button>
      </div>

      <div class="activity-list">
        ${recentTx.map((tx) => {
          const isIncome = tx.type === 'income';
          const meta = CATEGORY_META[tx.category] || { color: '#666', icon: 'more' };
          return `
            <div class="activity-item">
              <div class="activity-icon" style="color: ${meta.color}; background: ${isIncome ? 'var(--status-positive-bg)' : 'var(--bg-surface-soft)'};">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="${isIncome ? 'm16 12-4-4-4 4M12 16V8' : 'm8 12 4 4 4-4M12 8v8'}"/></svg>
              </div>
              <div class="activity-info">
                <span class="activity-name">${escapeHtml(tx.name)}</span>
                <span class="activity-meta">${formatDate(tx.date)} • ${escapeHtml(tx.category)} • ${escapeHtml(tx.payment)}</span>
              </div>
              <div class="activity-amount ${isIncome ? 'amount-positive' : 'amount-negative'}">
                ${isIncome ? '+' : '-'}${formatCurrency(tx.amount)}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function renderTransactions(state) {
  const filtered = filterTransactions(state.transactions, {
    search: uiState.txSearch,
    type: uiState.txType,
    category: uiState.txCategory,
    payment: uiState.txPayment,
  });

  // Sort descending by date
  filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

  const totalPages = Math.max(1, Math.ceil(filtered.length / uiState.txPageSize));
  const currentPage = Math.min(uiState.txPage, totalPages);
  const startIdx = (currentPage - 1) * uiState.txPageSize;
  const pageTransactions = filtered.slice(startIdx, startIdx + uiState.txPageSize);

  return `
    <div class="overview-header">
      <div class="overview-title">
        <h1>Transaction Management</h1>
        <p>Review, filter, edit, or record all income and expenditures.</p>
      </div>
      <div class="overview-actions">
        <button class="button secondary" data-action="export-csv">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          Export CSV
        </button>
        <button class="button primary" data-action="open-add-tx">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12h14"/></svg>
          Add Transaction
        </button>
      </div>
    </div>

    <!-- Filters Bar -->
    <div class="card" style="padding: 16px 24px; margin-bottom: 24px;">
      <div class="filters-bar" style="margin-bottom: 0;">
        <div class="filter-group" style="flex: 2; min-width: 240px;">
          <input
            type="search"
            class="input-field"
            placeholder="Search transactions by title or notes..."
            value="${escapeHtml(uiState.txSearch)}"
            id="tx-search-input"
            style="padding: 8px 16px;"
          />
        </div>

        <div class="filter-group">
          <select class="select-input" id="tx-type-filter">
            <option value="all" ${uiState.txType === 'all' ? 'selected' : ''}>All Types</option>
            <option value="income" ${uiState.txType === 'income' ? 'selected' : ''}>Income</option>
            <option value="expense" ${uiState.txType === 'expense' ? 'selected' : ''}>Expense</option>
          </select>
        </div>

        <div class="filter-group">
          <select class="select-input" id="tx-category-filter">
            <option value="all" ${uiState.txCategory === 'all' ? 'selected' : ''}>All Categories</option>
            ${Object.keys(CATEGORY_META).map((c) => `
              <option value="${c}" ${uiState.txCategory === c ? 'selected' : ''}>${c}</option>
            `).join('')}
          </select>
        </div>

        <div class="filter-group">
          <select class="select-input" id="tx-payment-filter">
            <option value="all" ${uiState.txPayment === 'all' ? 'selected' : ''}>All Payment Methods</option>
            ${PAYMENT_METHODS.map((p) => `
              <option value="${p}" ${uiState.txPayment === p ? 'selected' : ''}>${p}</option>
            `).join('')}
          </select>
        </div>
      </div>
    </div>

    <!-- Table Container -->
    <div class="card" style="padding: 0; overflow: hidden;">
      <div class="table-container" style="border: none; margin-top: 0; border-radius: 0;">
        <table class="data-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Type</th>
              <th>Category</th>
              <th>Date</th>
              <th>Payment</th>
              <th>Amount</th>
              <th style="text-align: right;">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${pageTransactions.length === 0 ? `
              <tr>
                <td colspan="7" style="text-align: center; padding: 48px; color: var(--text-muted);">
                  No transactions match your search or filter criteria.
                </td>
              </tr>
            ` : pageTransactions.map((tx) => {
              const isIncome = tx.type === 'income';
              const meta = CATEGORY_META[tx.category] || { color: '#666' };
              return `
                <tr>
                  <td>
                    <strong>${escapeHtml(tx.name)}</strong>
                    ${tx.notes ? `<div style="font-size: 0.8rem; color: var(--text-muted);">${escapeHtml(tx.notes)}</div>` : ''}
                  </td>
                  <td>
                    <span class="badge ${isIncome ? 'income' : 'expense'}">${tx.type}</span>
                  </td>
                  <td>
                    <span style="display: inline-flex; align-items: center; gap: 6px;">
                      <span style="width: 8px; height: 8px; border-radius: 50%; background: ${meta.color};"></span>
                      ${escapeHtml(tx.category)}
                    </span>
                  </td>
                  <td>${formatDate(tx.date)}</td>
                  <td>${escapeHtml(tx.payment)}</td>
                  <td>
                    <strong style="color: ${isIncome ? 'var(--status-positive)' : 'inherit'};">
                      ${isIncome ? '+' : '-'}${formatCurrency(tx.amount)}
                    </strong>
                  </td>
                  <td style="text-align: right;">
                    <button class="button secondary small" data-action="edit-tx" data-id="${tx.id}" style="padding: 4px 8px;">Edit</button>
                    <button class="button secondary small" data-action="delete-tx" data-id="${tx.id}" style="padding: 4px 8px; color: var(--status-negative);">Delete</button>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div class="pagination" style="padding: 16px 24px; border-top: 1px solid var(--border-subtle);">
        <div class="pagination-info">
          Showing <strong>${filtered.length ? startIdx + 1 : 0}</strong> to <strong>${Math.min(startIdx + uiState.txPageSize, filtered.length)}</strong> of <strong>${filtered.length}</strong> transactions
        </div>
        <div class="pagination-buttons">
          <button class="button secondary small" data-action="tx-prev-page" ${currentPage <= 1 ? 'disabled' : ''}>Previous</button>
          <span style="align-self: center; font-size: 0.9rem; font-weight: 600; padding: 0 8px;">${currentPage} / ${totalPages}</span>
          <button class="button secondary small" data-action="tx-next-page" ${currentPage >= totalPages ? 'disabled' : ''}>Next</button>
        </div>
      </div>
    </div>
  `;
}

function renderBudgets(state) {
  const summaries = getBudgetSummaries(state.budgets, state.transactions, uiState.budgetMonth);
  const totalBudget = summaries.reduce((sum, b) => sum + b.limit, 0);
  const totalSpent = summaries.reduce((sum, b) => sum + b.spent, 0);
  const totalRemaining = totalBudget - totalSpent;

  return `
    <div class="overview-header">
      <div class="overview-title">
        <h1>Monthly Budget Planner</h1>
        <p>Set spending limits and prevent overspending across distinct categories.</p>
      </div>
      <div class="overview-actions">
        <input type="month" class="select-input" id="budget-month-input" value="${uiState.budgetMonth}" />
        <button class="button primary" data-action="open-add-budget">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12h14"/></svg>
          New Budget
        </button>
      </div>
    </div>

    <!-- Summary Row -->
    <div class="overview-cards" style="margin-bottom: 32px;">
      <div class="card metric-card">
        <div class="text-muted" style="font-weight: 600;">Total Allocated</div>
        <div class="metric-value" style="margin-top: 8px;">${formatCurrency(totalBudget)}</div>
      </div>
      <div class="card metric-card">
        <div class="text-muted" style="font-weight: 600;">Total Spent</div>
        <div class="metric-value" style="margin-top: 8px; color: var(--status-negative);">${formatCurrency(totalSpent)}</div>
      </div>
      <div class="card metric-card">
        <div class="text-muted" style="font-weight: 600;">Remaining Balance</div>
        <div class="metric-value" style="margin-top: 8px; color: ${totalRemaining >= 0 ? 'var(--status-positive)' : 'var(--status-negative)'};">
          ${formatCurrency(totalRemaining)}
        </div>
      </div>
    </div>

    <!-- Budgets Grid -->
    <div class="budgets-grid">
      ${summaries.map((b) => {
        const isOver = b.status === 'over';
        const isWarning = b.status === 'warning';
        return `
          <div class="card budget-card">
            <div class="budget-top">
              <div class="budget-cat-info">
                <span class="badge ${isOver ? 'expense' : isWarning ? 'warning' : 'income'}" style="margin-bottom: 8px; display: inline-block;">
                  ${isOver ? 'Over Limit' : isWarning ? 'Near Limit' : 'On Track'}
                </span>
                <h4>${escapeHtml(b.category)}</h4>
                <p>Monthly Cap: ${formatCurrency(b.limit)}</p>
              </div>
              <div>
                <button class="button secondary small" data-action="edit-budget" data-id="${b.id}" style="padding: 4px 8px;">Edit</button>
                <button class="button secondary small" data-action="delete-budget" data-id="${b.id}" style="padding: 4px 8px; color: var(--status-negative);">Delete</button>
              </div>
            </div>

            <div class="progress-container" style="height: 12px; margin-bottom: 0;">
              <div class="progress-bar" style="width: ${Math.min(100, b.percentage)}%; background: ${isOver ? 'var(--status-negative)' : isWarning ? 'var(--status-warning)' : 'var(--status-positive)'};"></div>
            </div>

            <div class="budget-progress-info">
              <span>${b.percentage.toFixed(0)}% utilized</span>
              <span style="color: ${isOver ? 'var(--status-negative)' : 'var(--text-muted)'};">
                ${isOver ? `${formatCurrency(Math.abs(b.remaining))} over` : `${formatCurrency(b.remaining)} remaining`}
              </span>
            </div>

            <div class="budget-stats" style="border-top: 1px solid var(--border-subtle); padding-top: 16px;">
              <div class="stat-box">
                <span>Spent</span>
                <strong>${formatCurrency(b.spent)}</strong>
              </div>
              <div class="stat-box">
                <span>Daily Avg</span>
                <strong>${formatCurrency(b.dailyAverage)}/day</strong>
              </div>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderInsights(state) {
  const series = getMonthlySeries(state.transactions, 6, new Date());
  const breakdown = getCategoryBreakdown(state.transactions);

  return `
    <div class="overview-header">
      <div class="overview-title">
        <h1>Financial Insights & Trends</h1>
        <p>In-depth analysis of your cash flow, savings rate, and category dynamics.</p>
      </div>
    </div>

    <div class="dashboard-grid">
      <!-- Income vs Expenses Area Line Chart -->
      <div class="card chart-card">
        <div class="chart-header">
          <div>
            <h3>Income vs Expenses (6-Month Trend)</h3>
            <p style="font-size: 0.85rem; color: var(--text-muted); margin-top: 2px;">Line comparison showing earning vs burn trajectory</p>
          </div>
        </div>
        <div class="chart-container">
          ${comparisonChart(series)}
        </div>
      </div>

      <!-- Savings Trends -->
      <div class="card chart-card">
        <div class="chart-header">
          <div>
            <h3>Cumulative Savings Trend</h3>
            <p style="font-size: 0.85rem; color: var(--text-muted); margin-top: 2px;">Net savings progression over the past 6 months</p>
          </div>
        </div>
        <div class="chart-container">
          ${savingsChart(series)}
        </div>
      </div>
    </div>

    <!-- Monthly Financial Summary Table -->
    <div class="card" style="margin-top: 32px; padding: 0; overflow: hidden;">
      <div style="padding: 24px; border-bottom: 1px solid var(--border-subtle);">
        <h3>Historical Monthly Summary</h3>
        <p style="font-size: 0.85rem; color: var(--text-muted); margin-top: 2px;">Tabular breakdown of performance and savings efficiency</p>
      </div>
      <div class="table-container" style="border: none; margin-top: 0; border-radius: 0;">
        <table class="data-table">
          <thead>
            <tr>
              <th>Month</th>
              <th>Total Income</th>
              <th>Total Expenses</th>
              <th>Net Savings</th>
              <th>Savings Rate</th>
            </tr>
          </thead>
          <tbody>
            ${series.slice().reverse().map((item) => `
              <tr>
                <td><strong>${escapeHtml(item.longLabel)}</strong></td>
                <td style="color: var(--status-positive); font-weight: 600;">${formatCurrency(item.income)}</td>
                <td style="color: var(--status-negative); font-weight: 600;">${formatCurrency(item.expenses)}</td>
                <td style="font-weight: 700; color: ${item.savings >= 0 ? 'var(--accent-secondary)' : 'var(--status-negative)'};">
                  ${formatCurrency(item.savings)}
                </td>
                <td>
                  <span class="badge ${item.savingsRate >= 20 ? 'income' : item.savingsRate > 0 ? 'warning' : 'expense'}">
                    ${item.savingsRate.toFixed(1)}%
                  </span>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// -----------------------------------------------------------------------------
// Modals Manager
// -----------------------------------------------------------------------------

function openModal(html) {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;
  modalRoot.innerHTML = `
    <div class="modal-backdrop" id="modal-backdrop">
      <div class="modal-content">
        ${html}
      </div>
    </div>
  `;
  document.getElementById('modal-backdrop').addEventListener('click', (e) => {
    if (e.target.id === 'modal-backdrop') closeModal();
  });
}

function closeModal() {
  const modalRoot = document.getElementById('modal-root');
  if (modalRoot) modalRoot.innerHTML = '';
}

function openTransactionModal(editId = null) {
  const tx = editId ? store.state.transactions.find((t) => t.id === editId) : null;
  const isEdit = !!tx;

  openModal(`
    <div class="modal-header">
      <h3>${isEdit ? 'Edit Transaction' : 'Record New Transaction'}</h3>
      <button class="icon-button" data-action="close-modal" aria-label="Close">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
      </button>
    </div>
    <form id="transaction-form">
      <div class="modal-body">
        <input type="hidden" name="id" value="${isEdit ? tx.id : ''}">

        <div class="form-group">
          <label>Transaction Type</label>
          <select class="input-field" name="type" id="modal-tx-type" required>
            <option value="expense" ${!isEdit || tx.type === 'expense' ? 'selected' : ''}>Expense</option>
            <option value="income" ${isEdit && tx.type === 'income' ? 'selected' : ''}>Income</option>
          </select>
        </div>

        <div class="form-group">
          <label>Title / Description</label>
          <input type="text" class="input-field" name="name" placeholder="e.g. Whole Foods Groceries" value="${isEdit ? escapeHtml(tx.name) : ''}" required>
        </div>

        <div class="form-group">
          <label>Category</label>
          <select class="input-field" name="category" id="modal-tx-category" required>
            ${(!isEdit || tx.type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES).map((c) => `
              <option value="${c}" ${isEdit && tx.category === c ? 'selected' : ''}>${c}</option>
            `).join('')}
          </select>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
          <div class="form-group">
            <label>Amount ($)</label>
            <input type="number" step="0.01" min="0.01" class="input-field" name="amount" placeholder="0.00" value="${isEdit ? tx.amount : ''}" required>
          </div>
          <div class="form-group">
            <label>Date</label>
            <input type="date" class="input-field" name="date" value="${isEdit ? tx.date : new Date().toISOString().slice(0, 10)}" required>
          </div>
        </div>

        <div class="form-group">
          <label>Payment Method</label>
          <select class="input-field" name="payment" required>
            ${PAYMENT_METHODS.map((p) => `
              <option value="${p}" ${isEdit && tx.payment === p ? 'selected' : ''}>${p}</option>
            `).join('')}
          </select>
        </div>

        <div class="form-group" style="margin-bottom: 0;">
          <label>Notes (Optional)</label>
          <textarea class="input-field" name="notes" rows="2" placeholder="Add additional details...">${isEdit ? escapeHtml(tx.notes || '') : ''}</textarea>
        </div>
      </div>

      <div class="modal-footer">
        <button type="button" class="button secondary" data-action="close-modal">Cancel</button>
        <button type="submit" class="button primary">${isEdit ? 'Update Transaction' : 'Save Transaction'}</button>
      </div>
    </form>
  `);
}

function openBudgetModal(editId = null) {
  const budget = editId ? store.state.budgets.find((b) => b.id === editId) : null;
  const isEdit = !!budget;

  openModal(`
    <div class="modal-header">
      <h3>${isEdit ? 'Edit Budget Cap' : 'Create Category Budget'}</h3>
      <button class="icon-button" data-action="close-modal" aria-label="Close">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
      </button>
    </div>
    <form id="budget-form">
      <div class="modal-body">
        <input type="hidden" name="id" value="${isEdit ? budget.id : ''}">

        <div class="form-group">
          <label>Category</label>
          <select class="input-field" name="category" ${isEdit ? 'disabled' : ''} required>
            ${EXPENSE_CATEGORIES.map((c) => `
              <option value="${c}" ${isEdit && budget.category === c ? 'selected' : ''}>${c}</option>
            `).join('')}
          </select>
        </div>

        <div class="form-group" style="margin-bottom: 0;">
          <label>Monthly Spending Limit ($)</label>
          <input type="number" step="10" min="10" class="input-field" name="limit" placeholder="e.g. 500" value="${isEdit ? budget.limit : ''}" required>
        </div>
      </div>

      <div class="modal-footer">
        <button type="button" class="button secondary" data-action="close-modal">Cancel</button>
        <button type="submit" class="button primary">${isEdit ? 'Save Changes' : 'Create Budget'}</button>
      </div>
    </form>
  `);
}

function openSettingsModal() {
  const { settings } = store.state;
  openModal(`
    <div class="modal-header">
      <h3>Account & Dashboard Settings</h3>
      <button class="icon-button" data-action="close-modal" aria-label="Close">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
      </button>
    </div>
    <form id="settings-form">
      <div class="modal-body">
        <div class="form-group">
          <label>Your Name</label>
          <input type="text" class="input-field" name="name" value="${escapeHtml(settings.name)}" required>
        </div>

        <div class="form-group">
          <label>Starting Portfolio Balance ($)</label>
          <input type="number" step="100" class="input-field" name="startingBalance" value="${settings.startingBalance}" required>
        </div>

        <div class="form-group">
          <label>Monthly Savings Goal ($)</label>
          <input type="number" step="50" min="100" class="input-field" name="savingsGoal" value="${settings.savingsGoal}" required>
        </div>

        <div style="border-top: 1px solid var(--border-subtle); padding-top: 16px; margin-top: 16px;">
          <button type="button" class="button secondary" data-action="reset-demo-data" style="color: var(--status-negative); width: 100%;">
            Reset to Initial Sample Data
          </button>
        </div>
      </div>

      <div class="modal-footer">
        <button type="button" class="button secondary" data-action="close-modal">Cancel</button>
        <button type="submit" class="button primary">Save Preferences</button>
      </div>
    </form>
  `);
}

// -----------------------------------------------------------------------------
// Global Navigation & Main Render
// -----------------------------------------------------------------------------

function renderApp() {
  const viewRoot = document.getElementById('view-root');
  if (!viewRoot) return;

  const state = store.state;
  const now = new Date();

  // Update topbar & sidebar identity
  const initials = state.settings.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const sidebarName = document.getElementById('sidebar-name');
  const sidebarAvatar = document.getElementById('sidebar-avatar');
  const topbarAvatar = document.getElementById('topbar-avatar');
  const todayLabel = document.getElementById('today-label');

  if (sidebarName) sidebarName.textContent = state.settings.name;
  if (sidebarAvatar) sidebarAvatar.textContent = initials;
  if (topbarAvatar) topbarAvatar.textContent = initials;
  if (todayLabel) {
    todayLabel.textContent = new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(now);
  }

  // Update Navigation Active State
  document.querySelectorAll('.main-nav .nav-item').forEach((item) => {
    item.classList.toggle('active', item.dataset.view === currentView);
  });

  // Render Sidebar Savings Goal
  renderSidebarGoal(state);

  // Render Root View
  switch (currentView) {
    case 'overview':
      viewRoot.innerHTML = renderOverview(state);
      break;
    case 'transactions':
      viewRoot.innerHTML = renderTransactions(state);
      break;
    case 'budgets':
      viewRoot.innerHTML = renderBudgets(state);
      break;
    case 'insights':
      viewRoot.innerHTML = renderInsights(state);
      break;
    default:
      viewRoot.innerHTML = renderOverview(state);
  }
}

// -----------------------------------------------------------------------------
// Event Handling Delegation
// -----------------------------------------------------------------------------

function setupEventListeners() {
  // Hash routing
  window.addEventListener('hashchange', () => {
    const hash = window.location.hash.replace('#', '');
    if (['overview', 'transactions', 'budgets', 'insights'].includes(hash)) {
      currentView = hash;
      renderApp();
    }
  });

  // Global click delegate
  document.addEventListener('click', (e) => {
    const target = e.target.closest('[data-action]');
    if (!target) return;

    const { action, id } = target.dataset;

    // View navigation buttons
    if (action.startsWith('nav-')) {
      const view = action.replace('nav-', '');
      currentView = view;
      window.location.hash = view;
      renderApp();
      return;
    }

    // Sidebar controls
    if (action === 'toggle-sidebar') {
      document.getElementById('sidebar')?.classList.toggle('open');
      return;
    }
    if (action === 'close-sidebar') {
      document.getElementById('sidebar')?.classList.remove('open');
      return;
    }

    // Theme toggle
    if (action === 'toggle-theme') {
      const currentTheme = document.documentElement.dataset.theme || 'light';
      const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = newTheme;
      store.updateSettings({ theme: newTheme });
      showToast(`Switched to ${newTheme} theme`);
      return;
    }

    // Notifications
    if (action === 'toggle-notifications') {
      const dot = document.getElementById('notification-dot');
      if (dot) dot.style.display = 'none';
      showToast('No new notifications');
      return;
    }


    // Modals
    if (action === 'close-modal') {
      closeModal();
      return;
    }
    if (action === 'open-add-tx') {
      openTransactionModal();
      return;
    }
    if (action === 'edit-tx') {
      openTransactionModal(id);
      return;
    }
    if (action === 'delete-tx') {
      if (confirm('Are you sure you want to delete this transaction record?')) {
        store.deleteTransaction(id);
        showToast('Transaction removed successfully');
      }
      return;
    }

    if (action === 'open-add-budget') {
      openBudgetModal();
      return;
    }
    if (action === 'edit-budget') {
      openBudgetModal(id);
      return;
    }
    if (action === 'delete-budget') {
      if (confirm('Delete this budget cap?')) {
        store.deleteBudget(id);
        showToast('Budget removed');
      }
      return;
    }

    if (action === 'open-settings') {
      openSettingsModal();
      return;
    }

    if (action === 'reset-demo-data') {
      if (confirm('Reset all financial transactions and budgets back to original demo values?')) {
        store.reset();
        closeModal();
        showToast('Data reset to original defaults');
      }
      return;
    }

    // Pagination
    if (action === 'tx-prev-page') {
      if (uiState.txPage > 1) {
        uiState.txPage -= 1;
        renderApp();
      }
      return;
    }
    if (action === 'tx-next-page') {
      uiState.txPage += 1;
      renderApp();
      return;
    }

    // Export CSV
    if (action === 'export-csv') {
      const csv = transactionsToCsv(store.state.transactions);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `finora-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      showToast('Transactions exported to CSV');
      return;
    }
  });

  // Form Submissions
  document.addEventListener('submit', (e) => {
    const form = e.target;

    // Transaction form
    if (form.id === 'transaction-form') {
      e.preventDefault();
      const fd = new FormData(form);
      const id = fd.get('id');
      const data = {
        name: fd.get('name').trim(),
        type: fd.get('type'),
        category: fd.get('category'),
        amount: parseFloat(fd.get('amount')),
        date: fd.get('date'),
        payment: fd.get('payment'),
        notes: fd.get('notes').trim(),
      };

      if (id) {
        store.updateTransaction(id, data);
        showToast('Transaction updated');
      } else {
        store.addTransaction(data);
        showToast('Transaction recorded');
      }
      closeModal();
      return;
    }

    // Budget form
    if (form.id === 'budget-form') {
      e.preventDefault();
      const fd = new FormData(form);
      const id = fd.get('id');
      const category = fd.get('category');
      const limit = parseFloat(fd.get('limit'));

      if (id) {
        store.updateBudget(id, { limit });
        showToast('Budget updated');
      } else {
        // Check for duplicates
        const existing = store.state.budgets.find((b) => b.category === category);
        if (existing) {
          alert(`A budget for ${category} already exists. Please edit the existing budget.`);
          return;
        }
        store.addBudget({ category, limit });
        showToast(`Budget for ${category} created`);
      }
      closeModal();
      return;
    }

    // Settings form
    if (form.id === 'settings-form') {
      e.preventDefault();
      const fd = new FormData(form);
      store.updateSettings({
        name: fd.get('name').trim(),
        startingBalance: parseFloat(fd.get('startingBalance')),
        savingsGoal: parseFloat(fd.get('savingsGoal')),
      });
      showToast('Settings saved');
      closeModal();
      return;
    }
  });

  // Modal Category Dynamic Switch
  document.addEventListener('change', (e) => {
    if (e.target.id === 'modal-tx-type') {
      const type = e.target.value;
      const catSelect = document.getElementById('modal-tx-category');
      if (catSelect) {
        const cats = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
        catSelect.innerHTML = cats.map((c) => `<option value="${c}">${c}</option>`).join('');
      }
    }

    // Overview period select
    if (e.target.id === 'overview-period-select') {
      uiState.overviewPeriod = e.target.value;
      renderApp();
    }

    // Budget month select
    if (e.target.id === 'budget-month-input') {
      uiState.budgetMonth = e.target.value;
      renderApp();
    }

    // Transactions filters
    if (e.target.id === 'tx-type-filter') {
      uiState.txType = e.target.value;
      uiState.txPage = 1;
      renderApp();
    }
    if (e.target.id === 'tx-category-filter') {
      uiState.txCategory = e.target.value;
      uiState.txPage = 1;
      renderApp();
    }
    if (e.target.id === 'tx-payment-filter') {
      uiState.txPayment = e.target.value;
      uiState.txPage = 1;
      renderApp();
    }
  });

  // Search Input in Transactions
  document.addEventListener('input', (e) => {
    if (e.target.id === 'tx-search-input') {
      uiState.txSearch = e.target.value.trim();
      uiState.txPage = 1;
      renderApp();
    }

    // Global Topbar Search Input
    if (e.target.id === 'global-search-input') {
      uiState.txSearch = e.target.value.trim();
      if (currentView !== 'transactions') {
        currentView = 'transactions';
        window.location.hash = 'transactions';
      }
      renderApp();
    }
  });

  // Keyboard shortcut '/' to search
  window.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
      e.preventDefault();
      const input = document.getElementById('global-search-input');
      input?.focus();
    }
  });

  // Chart Tooltips Delegation
  const tooltip = document.getElementById('chart-tooltip');
  document.addEventListener('mouseover', (e) => {
    const elWithTooltip = e.target.closest('[data-tooltip]');
    if (!elWithTooltip || !tooltip) return;

    const parts = elWithTooltip.dataset.tooltip.split('|');
    tooltip.innerHTML = parts.map((p, i) => i === 0 ? `<strong>${escapeHtml(p)}</strong>` : `<div>${escapeHtml(p)}</div>`).join('');
    tooltip.hidden = false;
  });

  document.addEventListener('mousemove', (e) => {
    if (!tooltip || tooltip.hidden) return;
    tooltip.style.left = `${e.clientX + 12}px`;
    tooltip.style.top = `${e.clientY + 12}px`;
  });

  document.addEventListener('mouseout', (e) => {
    if (e.target.closest('[data-tooltip]') && tooltip) {
      tooltip.hidden = true;
    }
  });
}

// -----------------------------------------------------------------------------
// Bootstrap
// -----------------------------------------------------------------------------

function bootstrap() {
  // Apply saved theme
  const initialTheme = store.state.settings.theme || 'light';
  document.documentElement.dataset.theme = initialTheme;

  // Initialize hash route
  const hash = window.location.hash.replace('#', '');
  if (['overview', 'transactions', 'budgets', 'insights'].includes(hash)) {
    currentView = hash;
  }

  setupEventListeners();

  // Re-render whenever store mutates
  store.subscribe(renderApp);

  // Initial render
  renderApp();
}

bootstrap();
