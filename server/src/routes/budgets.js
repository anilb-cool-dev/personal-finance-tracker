const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const authenticate = require('../middleware/auth');

const prisma = new PrismaClient();
router.use(authenticate);

// GET /api/budgets?month=YYYY-MM
router.get('/', async (req, res) => {
  const { month } = req.query;
  const budgets = await prisma.budget.findMany({
    where: { userId: req.user.id, ...(month && { month }) },
    include: { category: true },
  });
  res.json(budgets);
});

// PUT /api/budgets  — upsert
router.put('/', async (req, res) => {
  const { categoryId, month, amount } = req.body;
  if (!categoryId || !month || amount === undefined)
    return res.status(400).json({ error: 'categoryId, month, and amount are required' });

  const budget = await prisma.budget.upsert({
    where: { categoryId_userId_month: { categoryId, userId: req.user.id, month } },
    update: { amount: parseFloat(amount) },
    create: { categoryId, userId: req.user.id, month, amount: parseFloat(amount) },
    include: { category: true },
  });
  res.json(budget);
});

// DELETE /api/budgets/:id
router.delete('/:id', async (req, res) => {
  const budget = await prisma.budget.findFirst({ where: { id: req.params.id, userId: req.user.id } });
  if (!budget) return res.status(404).json({ error: 'Budget not found' });
  await prisma.budget.delete({ where: { id: req.params.id } });
  res.json({ success: true });
});

module.exports = router;
