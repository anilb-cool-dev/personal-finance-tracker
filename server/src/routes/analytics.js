const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const authenticate = require('../middleware/auth');

const prisma = new PrismaClient();
router.use(authenticate);

// GET /api/analytics/spending-by-category?month=YYYY-MM
router.get('/spending-by-category', async (req, res) => {
  const { month } = req.query;
  const [year, mon] = (month || currentMonth()).split('-').map(Number);
  const start = new Date(year, mon - 1, 1);
  const end   = new Date(year, mon, 0, 23, 59, 59);

  const txs = await prisma.transaction.findMany({
    where: {
      account: { userId: req.user.id },
      date: { gte: start, lte: end },
      amount: { lt: 0 }, // expenses only
    },
    include: { category: true },
  });

  const map = {};
  for (const tx of txs) {
    const key = tx.category?.name || 'Uncategorized';
    const color = tx.category?.color || '#64748b';
    if (!map[key]) map[key] = { name: key, color, amount: 0, count: 0 };
    map[key].amount += Math.abs(tx.amount);
    map[key].count += 1;
  }

  res.json(Object.values(map).sort((a, b) => b.amount - a.amount));
});

// GET /api/analytics/monthly-trends?months=12
router.get('/monthly-trends', async (req, res) => {
  const monthsBack = parseInt(req.query.months || '12');
  const results = [];

  for (let i = monthsBack - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - i);
    const year = d.getFullYear();
    const mon  = d.getMonth() + 1;
    const start = new Date(year, mon - 1, 1);
    const end   = new Date(year, mon, 0, 23, 59, 59);
    const label = `${year}-${String(mon).padStart(2, '0')}`;

    const txs = await prisma.transaction.findMany({
      where: { account: { userId: req.user.id }, date: { gte: start, lte: end } },
      select: { amount: true },
    });

    const income   = txs.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0);
    const expenses = txs.filter(t => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);

    results.push({ month: label, income, expenses, net: income - expenses });
  }

  res.json(results);
});

// GET /api/analytics/budget-vs-actuals?month=YYYY-MM
router.get('/budget-vs-actuals', async (req, res) => {
  const month = req.query.month || currentMonth();
  const [year, mon] = month.split('-').map(Number);
  const start = new Date(year, mon - 1, 1);
  const end   = new Date(year, mon, 0, 23, 59, 59);

  const budgets = await prisma.budget.findMany({
    where: { userId: req.user.id, month },
    include: { category: true },
  });

  const result = await Promise.all(budgets.map(async (b) => {
    const txs = await prisma.transaction.findMany({
      where: {
        account: { userId: req.user.id },
        categoryId: b.categoryId,
        date: { gte: start, lte: end },
        amount: { lt: 0 },
      },
      select: { amount: true },
    });
    const actual = txs.reduce((s, t) => s + Math.abs(t.amount), 0);
    return {
      categoryId: b.categoryId,
      categoryName: b.category.name,
      categoryColor: b.category.color,
      budget: b.amount,
      actual,
      percent: b.amount > 0 ? Math.round((actual / b.amount) * 100) : 0,
    };
  }));

  res.json(result.sort((a, b) => b.percent - a.percent));
});

// GET /api/analytics/summary?month=YYYY-MM
router.get('/summary', async (req, res) => {
  const month = req.query.month || currentMonth();
  const [year, mon] = month.split('-').map(Number);
  const start = new Date(year, mon - 1, 1);
  const end   = new Date(year, mon, 0, 23, 59, 59);

  const txs = await prisma.transaction.findMany({
    where: { account: { userId: req.user.id }, date: { gte: start, lte: end } },
    select: { amount: true },
  });

  const income   = txs.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0);
  const expenses = txs.filter(t => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);

  res.json({ income, expenses, net: income - expenses, txCount: txs.length, month });
});

function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

module.exports = router;
