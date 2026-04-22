const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const authenticate = require('../middleware/auth');

const prisma = new PrismaClient();

router.use(authenticate);

// GET /api/transactions
router.get('/', async (req, res) => {
  const {
    page = 1, limit = 50,
    accountId, categoryId,
    startDate, endDate,
    search, minAmount, maxAmount,
    sortBy = 'date', sortDir = 'desc',
  } = req.query;

  const where = {
    account: { userId: req.user.id },
    ...(accountId && { accountId }),
    ...(categoryId && { categoryId }),
    ...(startDate || endDate) && {
      date: {
        ...(startDate && { gte: new Date(startDate) }),
        ...(endDate && { lte: new Date(endDate) }),
      },
    },
    ...(search && {
      description: { contains: search, mode: 'insensitive' },
    }),
    ...(minAmount || maxAmount) && {
      amount: {
        ...(minAmount && { gte: parseFloat(minAmount) }),
        ...(maxAmount && { lte: parseFloat(maxAmount) }),
      },
    },
  };

  const [transactions, total] = await Promise.all([
    prisma.transaction.findMany({
      where,
      include: { category: true, account: true },
      orderBy: { [sortBy]: sortDir },
      skip: (parseInt(page) - 1) * parseInt(limit),
      take: parseInt(limit),
    }),
    prisma.transaction.count({ where }),
  ]);

  res.json({ transactions, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) });
});

// PATCH /api/transactions/:id — update category or notes
router.patch('/:id', async (req, res) => {
  const tx = await prisma.transaction.findFirst({
    where: { id: req.params.id, account: { userId: req.user.id } },
  });
  if (!tx) return res.status(404).json({ error: 'Transaction not found' });

  const { categoryId, notes, description } = req.body;
  const updated = await prisma.transaction.update({
    where: { id: req.params.id },
    data: {
      ...(categoryId !== undefined && { categoryId }),
      ...(notes !== undefined && { notes }),
      ...(description !== undefined && { description }),
    },
    include: { category: true, account: true },
  });
  res.json(updated);
});

// DELETE /api/transactions/:id
router.delete('/:id', async (req, res) => {
  const tx = await prisma.transaction.findFirst({
    where: { id: req.params.id, account: { userId: req.user.id } },
  });
  if (!tx) return res.status(404).json({ error: 'Transaction not found' });
  await prisma.transaction.delete({ where: { id: req.params.id } });
  res.json({ success: true });
});

module.exports = router;
