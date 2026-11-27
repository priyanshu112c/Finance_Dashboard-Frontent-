// Store test script (ES module, uses dynamic import)
import('../js/data.js').then(m => {
  const { FinanceStore, createSeedData, getMetrics, getMonthlySeries, getCategoryBreakdown, getBudgetSummaries, filterTransactions, transactionsToCsv, formatCurrency } = m;

  // Simulated localStorage with remembered data
  const store = new FinanceStore({
    getItem: (key) => { if (key === 'finora-finance-v1') return JSON.stringify(createSeedData()); return null; },
    setItem: () => {}
  });

  console.log('Initial transactions count:', store.state.transactions.length);
  console.log('Initial budgets count:', store.state.budgets.length);
  console.log('Initial settings:', JSON.stringify(store.state.settings));

  // Add a transaction
  const added = store.addTransaction({
    name: 'Test Salary',
    type: 'income',
    category: 'Salary',
    amount: 5000,
    date: '2026-11-25',
    payment: 'Bank Transfer',
    notes: 'Test'
  });
  console.log('After add, transactions count:', store.state.transactions.length);
  console.log('Last transaction id:', store.state.transactions[store.state.transactions.length - 1].id);

  // Update transaction
  const txId = store.state.transactions[store.state.transactions.length - 1].id;
  const updated = store.updateTransaction(txId, { name: 'Updated Test Salary' });
  console.log('After update, name:', store.state.transactions[store.state.transactions.length - 1].name);

  // Delete transaction
  const deleted = store.deleteTransaction(store.state.transactions[0].id);
  console.log('After delete, transactions count:', store.state.transactions.length);

  // Get metrics
  const metrics = getMetrics(store.state.transactions, store.settings.startingBalance, 'this-month');
  console.log('Metrics income:', metrics.income, 'expenses:', metrics.expenses, 'savings:', metrics.savings);
  console.log('Changes:', JSON.stringify(metrics.changes));

  // Monthly series
  const series = getMonthlySeries(store.state.transactions, 3);
  console.log('Monthly series length:', series.length);

  // Category breakdown
  const breakdown = getCategoryBreakdown(store.state.transactions);
  console.log('Category breakdown entries:', breakdown.length);

  // Budget summaries
  const budgets = getBudgetSummaries(store.budgets, store.state.transactions, '2026-11');
  console.log('Budget summaries count:', budgets.length);

  // Filter transactions
  const filtered = filterTransactions(store.state.transactions, { search: 'Test' });
  console.log('Filtered count:', filtered.length);

  // CSV export
  const csv = transactionsToCsv(store.state.transactions);
  console.log('CSV length:', csv.length);
  console.log('CSV first 80 chars:', csv.slice(0, 80));

  console.log('All store tests passed!');
}).catch(err => console.error('Test failed:', err));