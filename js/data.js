export const STORAGE_KEY = 'finora-finance-v1';

export const CATEGORY_META = {
  Salary: { color: '#4d7c6b', soft: '#e6f0eb', icon: 'briefcase', kind: 'income' },
  Freelance: { color: '#7b6ba8', soft: '#efebf8', icon: 'sparkles', kind: 'income' },
  Investments: { color: '#3f7fa0', soft: '#e6f1f7', icon: 'trending', kind: 'income' },
  Gift: { color: '#b27962', soft: '#f7eee8', icon: 'gift', kind: 'income' },
  'Other Income': { color: '#66854d', soft: '#edf3e6', icon: 'plus-circle', kind: 'income' },
  Housing: { color: '#6c7fa5', soft: '#ebeff7', icon: 'home', kind: 'expense' },
  Groceries: { color: '#d08b45', soft: '#fbf0e2', icon: 'shopping', kind: 'expense' },
  Dining: { color: '#c8756c', soft: '#faece9', icon: 'coffee', kind: 'expense' },
  Transport: { color: '#658b9c', soft: '#e8f1f4', icon: 'car', kind: 'expense' },
  Shopping: { color: '#9a75a1', soft: '#f3ebf5', icon: 'bag', kind: 'expense' },
  Entertainment: { color: '#d29a45', soft: '#fbf1df', icon: 'film', kind: 'expense' },
  Health: { color: '#5a9986', soft: '#e7f3ee', icon: 'heart', kind: 'expense' },
  Utilities: { color: '#7d8b58', soft: '#f0f2e6', icon: 'zap', kind: 'expense' },
  Travel: { color: '#4e8d9c', soft: '#e6f2f4', icon: 'plane', kind: 'expense' },
  Education: { color: '#89745c', soft: '#f3eee8', icon: 'book', kind: 'expense' },
  Other: { color: '#7d8580', soft: '#eef0ed', icon: 'more', kind: 'expense' },
};

export const EXPENSE_CATEGORIES = Object.keys(CATEGORY_META).filter((key) => CATEGORY_META[key].kind === 'expense');
export const INCOME_CATEGORIES = Object.keys(CATEGORY_META).filter((key) => CATEGORY_META[key].kind === 'income');
export const PAYMENT_METHODS = ['Bank Transfer', 'Credit Card', 'Debit Card', 'Cash', 'Direct Debit', 'Digital Wallet'];

export function parseLocalDate(value) {
  if (value instanceof Date) return new Date(value.getFullYear(), value.getMonth(), value.getDate());
  const [year, month, day] = String(value).split('-').map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}

export function isoDate(date) {
  const value = parseLocalDate(date);
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
}

export function monthKey(date) {
  return isoDate(date).slice(0, 7);
}

export function shiftMonth(date, amount) {
  const value = parseLocalDate(date);
  return new Date(value.getFullYear(), value.getMonth() + amount, 1);
}

export function formatCurrency(value, compact = false) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: compact ? 0 : 2,
    maximumFractionDigits: compact ? 1 : 2,
    notation: compact && Math.abs(value) >= 10000 ? 'compact' : 'standard',
  }).format(Number(value) || 0);
}

export function formatDate(value, options = {}) {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', ...options }).format(parseLocalDate(value));
}

export function formatMonth(value, long = false) {
  return new Intl.DateTimeFormat('en-US', { month: long ? 'long' : 'short', year: 'numeric' }).format(parseLocalDate(`${monthKey(value)}-01`));
}

export function percentChange(current, previous) {
  if (!previous) return current ? 100 : 0;
  return ((current - previous) / Math.abs(previous)) * 100;
}

export function createId(prefix = 'txn') {
  const id = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}-${id}`;
}

export function createSeedData(now = new Date()) {
  const today = parseLocalDate(now);
  const transactions = [];
  let sequence = 0;
  const add = (monthOffset, day, name, type, category, amount, payment, notes = '') => {
    const date = new Date(today.getFullYear(), today.getMonth() - monthOffset, day);
    if (date > today) return;
    transactions.push({
      id: `sample-${sequence++}`,
      name,
      type,
      category,
      amount,
      date: isoDate(date),
      payment,
      notes,
      createdAt: date.toISOString(),
    });
  };

  const freelance = [1200, 0, 1650, 900, 2100, 1250, 1800, 1450];
  const groceryTotals = [468, 512, 435, 548, 491, 526, 462, 438];
  const diningTotals = [212, 185, 264, 198, 236, 207, 252, 176];
  const shoppingTotals = [320, 149, 410, 275, 185, 360, 225, 290];
  const utilityTotals = [168, 172, 159, 181, 176, 164, 170, 162];
  const merchantCycle = ['Whole Foods Market', 'Trader Joe’s', 'Greenway Market', 'Whole Foods Market'];

  for (let offset = 7; offset >= 0; offset -= 1) {
    const index = 7 - offset;
    add(offset, 1, 'Aster Studio — Salary', 'income', 'Salary', 6850, 'Bank Transfer', 'Monthly salary');
    if (freelance[index]) add(offset, 12, index % 2 ? 'Brand identity project' : 'Product design consultation', 'income', 'Freelance', freelance[index], 'Bank Transfer', 'Independent client work');
    if (offset % 2 === 0) add(offset, 18, 'Dividend payment', 'income', 'Investments', 120 + index * 15, 'Direct Debit', 'Quarterly portfolio distribution');

    add(offset, 2, 'Maple Street Apartment', 'expense', 'Housing', 1650, 'Bank Transfer', 'Monthly rent');
    add(offset, 4, merchantCycle[index % merchantCycle.length], 'expense', 'Groceries', Math.round(groceryTotals[index] * 0.58), 'Debit Card', 'Weekly groceries');
    add(offset, 17, 'Greenway Market', 'expense', 'Groceries', Math.round(groceryTotals[index] * 0.42), 'Credit Card', 'Groceries and household supplies');
    add(offset, 6, 'City Power & Water', 'expense', 'Utilities', utilityTotals[index], 'Direct Debit', 'Electricity and water');
    add(offset, 8, 'City transit & rideshare', 'expense', 'Transport', 86 + index * 4, 'Digital Wallet', 'Commuting and local travel');
    add(offset, 9, 'Blue Bottle Coffee', 'expense', 'Dining', Math.round(diningTotals[index] * 0.32), 'Digital Wallet', 'Coffee and breakfast');
    add(offset, 20, 'Dinner with friends', 'expense', 'Dining', Math.round(diningTotals[index] * 0.68), 'Credit Card', 'Restaurants');
    add(offset, 14, index % 2 ? 'Muji' : 'Everlane', 'expense', 'Shopping', shoppingTotals[index], 'Credit Card', 'Personal and home essentials');
    add(offset, 16, index % 2 ? 'Cinema & live music' : 'Streaming and books', 'expense', 'Entertainment', 72 + index * 5, 'Credit Card', 'Leisure');
    add(offset, 19, 'Wellness pharmacy', 'expense', 'Health', 78 + index * 6, 'Debit Card', 'Health and wellness');
    add(offset, 11, 'Design course subscription', 'expense', 'Education', 49, 'Credit Card', 'Professional development');
    if (offset === 5 || offset === 2) add(offset, 21, 'Weekend getaway', 'expense', 'Travel', 385, 'Credit Card', 'Transport and accommodation');
  }

  return {
    version: 1,
    settings: { name: 'Alex Morgan', startingBalance: 9500, savingsGoal: 2500, currency: 'USD', theme: 'light' },
    transactions,
    budgets: [
      { id: 'budget-housing', category: 'Housing', limit: 1800 },
      { id: 'budget-groceries', category: 'Groceries', limit: 600 },
      { id: 'budget-dining', category: 'Dining', limit: 250 },
      { id: 'budget-transport', category: 'Transport', limit: 200 },
      { id: 'budget-shopping', category: 'Shopping', limit: 350 },
      { id: 'budget-entertainment', category: 'Entertainment', limit: 150 },
      { id: 'budget-utilities', category: 'Utilities', limit: 200 },
    ],
  };
}

export function getPeriodRange(period = 'this-month', custom = {}, now = new Date()) {
  const today = parseLocalDate(now);
  let start = new Date(today.getFullYear(), today.getMonth(), 1);
  let end = new Date(today);
  let previousStart;
  let previousEnd;

  if (period === 'last-month') {
    start = shiftMonth(today, -1);
    end = new Date(start.getFullYear(), start.getMonth() + 1, 0);
    previousStart = shiftMonth(start, -1);
    previousEnd = new Date(start.getFullYear(), start.getMonth(), 0);
  } else if (period === 'last-3-months') {
    start = shiftMonth(today, -2);
    previousStart = shiftMonth(start, -3);
    previousEnd = new Date(start.getFullYear(), start.getMonth(), 0);
  } else if (period === 'this-year') {
    start = new Date(today.getFullYear(), 0, 1);
    previousStart = new Date(today.getFullYear() - 1, 0, 1);
    previousEnd = new Date(today.getFullYear() - 1, today.getMonth(), today.getDate());
  } else if (period === 'all-time') {
    start = new Date(2000, 0, 1);
    previousStart = new Date(1999, 0, 1);
    previousEnd = new Date(1999, 11, 31);
  } else if (period === 'custom') {
    start = parseLocalDate(custom.start || isoDate(today));
    end = parseLocalDate(custom.end || isoDate(today));
    const days = Math.max(1, Math.round((end - start) / 86400000) + 1);
    previousEnd = new Date(start.getFullYear(), start.getMonth(), start.getDate() - 1);
    previousStart = new Date(previousEnd.getFullYear(), previousEnd.getMonth(), previousEnd.getDate() - days + 1);
  } else {
    previousStart = shiftMonth(start, -1);
    previousEnd = new Date(today.getFullYear(), today.getMonth(), 0);
    previousEnd = new Date(previousEnd.getFullYear(), previousEnd.getMonth(), Math.min(today.getDate(), previousEnd.getDate()));
  }

  if (period === 'last-3-months') {
    previousStart = shiftMonth(start, -3);
    previousEnd = new Date(start.getFullYear(), start.getMonth(), 0);
  }
  if (period === 'this-month') {
    previousStart = shiftMonth(start, -1);
    const lastPreviousDay = new Date(today.getFullYear(), today.getMonth(), 0).getDate();
    previousEnd = new Date(today.getFullYear(), today.getMonth() - 1, Math.min(today.getDate(), lastPreviousDay));
  }

  return { start: isoDate(start), end: isoDate(end), previousStart: isoDate(previousStart), previousEnd: isoDate(previousEnd) };
}

export function inRange(transaction, start, end) {
  return transaction.date >= start && transaction.date <= end;
}

export function sumByType(transactions, type) {
  return transactions.filter((transaction) => transaction.type === type).reduce((sum, transaction) => sum + Number(transaction.amount), 0);
}

export function getMetrics(transactions, startingBalance = 0, period = 'this-month', custom = {}, now = new Date()) {
  const range = getPeriodRange(period, custom, now);
  const current = transactions.filter((transaction) => inRange(transaction, range.start, range.end));
  const previous = transactions.filter((transaction) => inRange(transaction, range.previousStart, range.previousEnd));
  const income = sumByType(current, 'income');
  const expenses = sumByType(current, 'expense');
  const previousIncome = sumByType(previous, 'income');
  const previousExpenses = sumByType(previous, 'expense');
  const balance = startingBalance + transactions.filter((transaction) => transaction.date <= range.end).reduce((sum, transaction) => sum + (transaction.type === 'income' ? Number(transaction.amount) : -Number(transaction.amount)), 0);
  const previousBalance = startingBalance + transactions.filter((transaction) => transaction.date <= range.previousEnd).reduce((sum, transaction) => sum + (transaction.type === 'income' ? Number(transaction.amount) : -Number(transaction.amount)), 0);
  const savings = income - expenses;

  return {
    range,
    current,
    balance,
    income,
    expenses,
    savings,
    savingsRate: income ? (savings / income) * 100 : 0,
    changes: {
      balance: percentChange(balance, previousBalance),
      income: percentChange(income, previousIncome),
      expenses: percentChange(expenses, previousExpenses),
      savings: percentChange(savings, previousIncome - previousExpenses),
    },
  };
}

export function getMonthlySeries(transactions, count = 6, endDate = new Date()) {
  const end = parseLocalDate(endDate);
  return Array.from({ length: count }, (_, index) => {
    const month = shiftMonth(end, index - count + 1);
    const key = monthKey(month);
    const items = transactions.filter((transaction) => transaction.date.startsWith(key));
    const income = sumByType(items, 'income');
    const expenses = sumByType(items, 'expense');
    return {
      key,
      label: new Intl.DateTimeFormat('en-US', { month: 'short' }).format(month),
      longLabel: formatMonth(key, true),
      income,
      expenses,
      savings: income - expenses,
      savingsRate: income ? ((income - expenses) / income) * 100 : 0,
    };
  });
}

export function getCategoryBreakdown(transactions) {
  const totals = transactions.filter((transaction) => transaction.type === 'expense').reduce((result, transaction) => {
    result[transaction.category] = (result[transaction.category] || 0) + Number(transaction.amount);
    return result;
  }, {});
  const total = Object.values(totals).reduce((sum, value) => sum + value, 0);
  return Object.entries(totals)
    .map(([category, amount]) => ({ category, amount, percentage: total ? (amount / total) * 100 : 0 }))
    .sort((a, b) => b.amount - a.amount);
}

export function getBudgetSummaries(budgets, transactions, selectedMonth) {
  return budgets.map((budget) => {
    const spent = transactions
      .filter((transaction) => transaction.type === 'expense' && transaction.category === budget.category && transaction.date.startsWith(selectedMonth))
      .reduce((sum, transaction) => sum + Number(transaction.amount), 0);
    const percentage = budget.limit ? (spent / budget.limit) * 100 : 0;
    return { ...budget, spent, remaining: budget.limit - spent, percentage, status: percentage > 100 ? 'over' : percentage >= 80 ? 'warning' : 'good' };
  }).sort((a, b) => b.percentage - a.percentage);
}

export function filterTransactions(transactions, filters = {}) {
  const search = (filters.search || '').trim().toLowerCase();
  return transactions.filter((transaction) => {
    if (search && ![transaction.name, transaction.category, transaction.payment, transaction.notes].some((value) => String(value || '').toLowerCase().includes(search))) return false;
    if (filters.type && filters.type !== 'all' && transaction.type !== filters.type) return false;
    if (filters.category && filters.category !== 'all' && transaction.category !== filters.category) return false;
    if (filters.payment && filters.payment !== 'all' && transaction.payment !== filters.payment) return false;
    if (filters.start && transaction.date < filters.start) return false;
    if (filters.end && transaction.date > filters.end) return false;
    return true;
  });
}

export function transactionsToCsv(transactions) {
  const escape = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
  const headers = ['Name', 'Type', 'Category', 'Date', 'Payment Method', 'Amount', 'Notes'];
  const rows = transactions.map((transaction) => [transaction.name, transaction.type, transaction.category, transaction.date, transaction.payment, Number(transaction.amount).toFixed(2), transaction.notes]);
  return `\uFEFF${[headers, ...rows].map((row) => row.map(escape).join(',')).join('\r\n')}`;
}

export class FinanceStore {
  constructor(storage = globalThis.localStorage) {
    this.storage = storage;
    this.listeners = new Set();
    this.state = this.load();
  }

  load() {
    try {
      const saved = this.storage?.getItem(STORAGE_KEY);
      if (!saved) return createSeedData();
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed.transactions) || !Array.isArray(parsed.budgets)) throw new Error('Invalid saved data');
      return {
        ...createSeedData(),
        ...parsed,
        settings: { ...createSeedData().settings, ...(parsed.settings || {}) },
      };
    } catch {
      return createSeedData();
    }
  }

  persist() {
    try {
      this.storage?.setItem(STORAGE_KEY, JSON.stringify(this.state));
      return true;
    } catch {
      return false;
    }
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  commit() {
    const persisted = this.persist();
    this.listeners.forEach((listener) => listener(this.state));
    return persisted;
  }

  addTransaction(transaction) {
    this.state.transactions.push({ ...transaction, id: createId(), createdAt: new Date().toISOString() });
    return this.commit();
  }

  updateTransaction(id, updates) {
    const index = this.state.transactions.findIndex((transaction) => transaction.id === id);
    if (index < 0) throw new Error('Transaction not found');
    this.state.transactions[index] = { ...this.state.transactions[index], ...updates, id };
    return this.commit();
  }

  deleteTransaction(id) {
    this.state.transactions = this.state.transactions.filter((transaction) => transaction.id !== id);
    return this.commit();
  }

  addBudget(budget) {
    this.state.budgets.push({ ...budget, id: createId('budget') });
    return this.commit();
  }

  updateBudget(id, updates) {
    const index = this.state.budgets.findIndex((budget) => budget.id === id);
    if (index < 0) throw new Error('Budget not found');
    this.state.budgets[index] = { ...this.state.budgets[index], ...updates, id };
    return this.commit();
  }

  deleteBudget(id) {
    this.state.budgets = this.state.budgets.filter((budget) => budget.id !== id);
    return this.commit();
  }

  updateSettings(updates) {
    this.state.settings = { ...this.state.settings, ...updates };
    return this.commit();
  }

  reset() {
    this.state = createSeedData();
    return this.commit();
  }
}
